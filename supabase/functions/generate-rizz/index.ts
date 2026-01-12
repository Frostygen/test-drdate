
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { encodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";
import { getGeminiModel } from "./geminiModel.ts";

// --- CONFIG & DEPLOY_MARKER ---
const DEPLOY_MARKER = "2026-01-10T00:10-MINIMAL-FIX"; // Updated marker
const MAX_WEEKLY_FREE = 3;

// --- IN-MEMORY RATE LIMITING & IDEMPOTENCY ---
const REQUEST_CACHE = new Map<string, { timestamp: number; requestId: string }>();
const USER_HISTORY = new Map<string, number[]>(); 

// --- CORS HELPERS ---
const ALLOWED_ORIGINS = [
  "https://app.derdatedr.de",
  "http://localhost:5173",
  "http://localhost:3000",
];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const isAllowed = origin && (ALLOWED_ORIGINS.includes(origin) || origin.startsWith("http://localhost:"));
  
  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : "https://app.derdatedr.de",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-client-request-id",
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
  };
}

function jsonResponse(data: unknown, status = 200, req: Request) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...getCorsHeaders(req),
      "Content-Type": "application/json",
    },
  });
}

function fail(status: number, code: string, message: string, req: Request) {
  return jsonResponse({ success: false, ok: false, code, error: message }, status, req);
}

// --- LOGIC HELPERS ---
function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function startOfWeekUTC(d = new Date()) {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay(); 
  const diffToMonday = (day + 6) % 7;
  date.setUTCDate(date.getUTCDate() - diffToMonday);
  return date;
}

function toStringList(v: any): string[] {
  if (Array.isArray(v)) return v.map(String).map((s) => s.trim()).filter((s) => s.length > 0);
  if (typeof v === "string") return v.split("\n").map((s) => s.replace(/^[-\u2022]\s*/, "").trim()).filter((s) => s.length > 0);
  return [];
}

function toFewShots(v: any): Array<{ user: any; model: any }> {
  if (!Array.isArray(v)) return [];
  const shots: Array<{ user: any; model: any }> = [];
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    if ("user" in item && "model" in item) shots.push({ user: item.user, model: item.model });
    else if ("input" in item && "output" in item) shots.push({ user: item.input, model: item.output });
  }
  return shots;
}

async function callGemini(model: string, payload: any, timeoutMs: number, apiKey: string) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// --- MAIN HANDLER ---
serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const requestId = req.headers.get("x-client-request-id");
  const currentModel = getGeminiModel();
  
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeaders(req) });
  }

  try {
    console.log(`[generate-rizz] ${DEPLOY_MARKER} | method:${req.method} | requestId:${requestId}`);

    if (Deno.env.get("RIZZ_MAINTENANCE_MODE") === "1") {
      return fail(503, "MAINTENANCE", "Service kurzzeitig nicht verfügbar.", req);
    }

    if (req.method !== "POST") return fail(405, "METHOD_NOT_ALLOWED", "Method not allowed", req);

    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace("Bearer ", "");
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    
    const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
    if (userErr || !userData?.user) return fail(401, "UNAUTH", "Bitte einloggen.", req);
    
    const userId = userData.user.id;
    const now = Date.now();

    // Rate Limiting
    const history = USER_HISTORY.get(userId) || [];
    const recentRequests = history.filter(ts => now - ts < 60000);
    const lastReqTs = history.length > 0 ? history[history.length - 1] : 0;
    if (now - lastReqTs < 3000) return fail(429, "THROTTLED", "Bitte kurz warten.", req);
    if (recentRequests.length >= 10) return fail(429, "RATE_LIMIT", "Zu viele Anfragen.", req);
    recentRequests.push(now);
    USER_HISTORY.set(userId, recentRequests);

    // Idempotency
    if (requestId) {
      const cached = REQUEST_CACHE.get(userId);
      if (cached && cached.requestId === requestId && (now - cached.timestamp < 60000)) {
        return fail(409, "DUPLICATE", "Doppelte Anfrage.", req);
      }
      REQUEST_CACHE.set(userId, { timestamp: now, requestId });
    }

    let body: any;
    try { body = await req.json(); } catch { return fail(400, "BAD_REQUEST", "Ungültige Anfrage.", req); }

    // --- CREDITS LOGIC ---
    const { data: userRow, error: dbErr } = await admin.from("users").select("*").eq("user_id", userId).single();
    if (dbErr || !userRow) {
        console.error("[generate-rizz] DB Error fetching user", dbErr);
        return fail(500, "INTERNAL", "Fehler beim Laden der Credits.", req);
    }

    const currentWeekStart = isoDate(startOfWeekUTC());
    let currentUsed = Number(userRow.daily_credits_used ?? 0);
    const dbResetDate = userRow.last_credit_reset ? userRow.last_credit_reset.toString().slice(0, 10) : "";

    console.log(`[generate-rizz] Credits Check | user:${userId} | used:${currentUsed} | dbReset:${dbResetDate} | targetReset:${currentWeekStart}`);

    // Check if we need to reset (Week changed)
    if (dbResetDate !== currentWeekStart) {
      console.log(`[generate-rizz] Week reset triggered | user:${userId}`);
      const { error: resetErr } = await admin.from("users")
        .update({ daily_credits_used: 0, last_credit_reset: currentWeekStart })
        .eq("user_id", userId);
      
      if (resetErr) console.error("[generate-rizz] Reset failed", resetErr);
      else currentUsed = 0;
    }

    const tier = (userRow.subscription_tier ?? "rookie").toLowerCase();
    const isPro = tier !== "free" && tier !== "rookie";
    
    if (!isPro && currentUsed >= MAX_WEEKLY_FREE) {
      console.warn(`[generate-rizz] Paywall hit | user:${userId} | used:${currentUsed}`);
      return jsonResponse({ ok: false, code: "PAYWALL", remaining: 0 }, 402, req);
    }

    // --- CONSUME CREDIT (Moved up & sanitized) ---
    const nextUsed = isPro ? currentUsed : currentUsed + 1;
    const { data: updatedRows, error: updateErr } = await admin.from("users")
      .update({ 
        daily_credits_used: nextUsed, 
        total_requests: (userRow.total_requests ?? 0) + 1
        // last_generation_at removed because column does not exist
      })
      .eq("user_id", userId)
      .select();

    if (updateErr) {
        console.error("[generate-rizz] Credits update error", updateErr);
        return fail(500, "CREDITS_UPDATE_FAILED", "Credits konnten nicht abgezogen werden.", req);
    }
    if (!updatedRows || updatedRows.length === 0) {
        console.error("[generate-rizz] Credits update failed: No rows affected", { userId });
        return fail(500, "CREDITS_UPDATE_NO_ROWS", "Benutzerkonto wurde nicht gefunden.", req);
    }

    // --- PREPARE GENERATION ---
    let imageBase64: string | null = null;
    let mimeType = "image/jpeg";
    if (body.inputType === "screenshot" && body.screenshotPath) {
      const { data: file } = await admin.storage.from("screenshots").download(body.screenshotPath);
      if (file) {
        imageBase64 = encodeBase64(new Uint8Array(await file.arrayBuffer()));
        if (body.screenshotPath.toLowerCase().endsWith(".png")) mimeType = "image/png";
      }
    }

    const { data: styleProfile } = await admin.from("styles").select("*").eq("key", (body.selectedStyle || "verspielt").toLowerCase()).eq("is_active", true).order("version", { ascending: false }).limit(1).maybeSingle();
    const activeProfile = styleProfile || { key: "verspielt", system_rules: [], do_rules: [], dont_rules: [], tone: {}, output_contract: {}, few_shots: [], temperature: 0.9, top_p: 0.95 };

    const systemText = `SYSTEM: ${toStringList(activeProfile.system_rules).join(", ")}\nDO: ${toStringList(activeProfile.do_rules).join(", ")}\nDONT: ${toStringList(activeProfile.dont_rules).join(", ")}\nTONE: ${JSON.stringify(activeProfile.tone)}\nOutput strictly JSON: { "results": [{"text":"...", "explanation":"...", "riskScore": 1}, ...] } (Exactly 3 results).`;

    const contents: any[] = [];
    for (const shot of toFewShots(activeProfile.few_shots)) {
      contents.push({ role: "user", parts: [{ text: JSON.stringify(shot.user) }] });
      contents.push({ role: "model", parts: [{ text: JSON.stringify(shot.model) }] });
    }
    const userParts: any[] = [{ text: JSON.stringify(body.context) + "\nGenerate results now." }];
    if (imageBase64) userParts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
    contents.push({ role: "user", parts: userParts });

    const payload = {
      systemInstruction: { parts: [{ text: systemText }] },
      contents,
      generationConfig: { temperature: activeProfile.temperature ?? 0.9, topP: activeProfile.top_p ?? 0.95, responseMimeType: "application/json" }
    };

    // --- EXECUTE ---
    const apiKey = Deno.env.get("GEMINI_API_KEY")!;
    const modelRes = await callGemini(currentModel, payload, 40000, apiKey);

    if (!modelRes.ok) {
      const errTxt = await modelRes.text();
      console.error(`[generate-rizz] Gemini API Error | status:${modelRes.status} | body:${errTxt}`);
      return fail(502, "GEMINI_ERROR", "Die KI ist gerade nicht verfügbar.", req);
    }

    const modelJson = await modelRes.json();
    const rawText = modelJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    
    let results: any[] = [];
    try {
      const parsed = JSON.parse(rawText);
      results = parsed.results || [];
    } catch {
      console.error(`[generate-rizz] Parse error | raw:${rawText}`);
      return fail(502, "PARSE_ERROR", "Fehler bei der KI-Verarbeitung.", req);
    }

    // --- LOG REQUEST ---
    await admin.from("requests").insert([{ user_id: userId, mode: body.mode, input_type: body.inputType, selected_style: activeProfile.key, profile_data: body.context, generated_responses: results, credits_used: 1 }]);

    const remaining = isPro ? 999 : Math.max(0, MAX_WEEKLY_FREE - nextUsed);
    console.log(`[generate-rizz] Success | user:${userId} | remaining:${remaining}`);

    return jsonResponse({ ok: true, success: true, results, remaining }, 200, req);

  } catch (err: any) {
    console.error("[generate-rizz] uncaught error", { message: err?.message, requestId });
    return fail(500, "INTERNAL", "Ein unbekannter Fehler ist aufgetreten.", req);
  }
});
