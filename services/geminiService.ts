
import { ProfileContext, RizzStyle, AppMode, GeneratedRizz, DB_InputType } from "../types";
import { supabase } from "./supabaseClient";

// ---------------------------------------------------------
// HELPERS
// ---------------------------------------------------------

const mapStyleToGerman = (style: RizzStyle): string => {
  switch (style) {
    case RizzStyle.FUNNY: return "verspielt";
    case RizzStyle.CHARMING: return "charmant";
    case RizzStyle.DIRECT: return "direkt";
    case RizzStyle.DEEP: return "intellektuell";
    case RizzStyle.TOXIC: return "push_pull";
    default: return "verspielt";
  }
};

// ---------------------------------------------------------
// SERVICE
// ---------------------------------------------------------

/**
 * Uploads the screenshot to Supabase Storage and returns the path.
 */
export const uploadScreenshot = async (userId: string, file: File): Promise<string> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}/${Date.now()}.${fileExt}`;

  const { error } = await supabase.storage
    .from('screenshots')
    .upload(fileName, file);

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  return fileName;
};

/**
 * Invokes the Supabase Edge Function to generate Rizz.
 */
export const generateRizz = async (
  userId: string,
  inputType: DB_InputType,
  context: ProfileContext,
  style: RizzStyle,
  mode: AppMode,
  screenshotPath?: string,
  signal?: AbortSignal,
  requestId?: string
): Promise<{ success: boolean; data: GeneratedRizz[]; remaining?: number; error?: string; code?: string }> => {
  
  // Guard: Ensure session exists (Task C)
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { success: false, data: [], code: 'UNAUTH', error: "Bitte erneut einloggen." };
  }

  // HARD TIMEOUT: 45 SECONDS
  const TIMEOUT_MS = 45000;
  const controller = new AbortController();
  
  if (signal) {
      signal.addEventListener('abort', () => controller.abort());
  }
  
  const timer = setTimeout(() => {
      console.warn(`[geminiService] Hard timeout of ${TIMEOUT_MS}ms reached`);
      controller.abort();
  }, TIMEOUT_MS);

  try {
    const payload = {
        mode: mode === AppMode.REPLY ? "reply" : "opener",
        inputType: inputType,
        selectedStyle: mapStyleToGerman(style),
        context: {
            name: context.name || "",
            age: context.age || "",
            platform: context.platform || "Tinder",
            bio: context.bio || "",
            interests: context.interests || "",
            lastMessage: context.lastMessageReceived || ""
        },
        screenshotPath: screenshotPath
    };

    const finalRequestId = requestId || Math.random().toString(36).substring(7);

    // Invoke Edge Function
    const invokePromise = supabase.functions.invoke("generate-rizz", {
            body: payload,
        headers: {
            'x-client-request-id': finalRequestId
        }
    });

    // Race invoke against timeout
    const { data, error } = await Promise.race([
        invokePromise,
        new Promise<any>((_, reject) => {
            if (controller.signal.aborted) {
                reject(new Error("TIMEOUT"));
            }
            controller.signal.addEventListener('abort', () => reject(new Error("TIMEOUT")));
        })
    ]);

    if (error) {
        // Map common errors
        const status = (error as any).context?.status;
        if (status === 402) return { success: false, data: [], code: 'PAYWALL', remaining: 0, error: "Limit erreicht." };
        if (status === 429) return { success: false, data: [], code: 'RATE_LIMIT', error: "Zu viele Anfragen. Bitte kurz warten." };
        if (status === 401) return { success: false, data: [], code: 'UNAUTH', error: "Bitte erneut einloggen." };
        if (status === 409) return { success: false, data: [], code: 'DUPLICATE', error: "Doppelte Anfrage." };
        if (status === 503) return { success: false, data: [], code: 'MAINTENANCE', error: "Service im Wartungsmodus. Bitte später erneut." };
        
        throw error;
    }

    if (data && data.success === false) {
        return {
            success: false,
            data: [],
            error: data.error || data.message || "Unbekannter Fehler",
            code: data.code
        };
    }

    return {
        success: true,
        data: data.results || [],
        remaining: data.remaining 
    };

  } catch (error: any) {
    if (error.message === 'TIMEOUT' || error.name === 'AbortError') {
        return { success: false, data: [], code: 'TIMEOUT', error: "Zeitüberschreitung. Bitte erneut versuchen." };
    }
    
    console.error("❌ Rizz Generation Error:", error);
    return {
      success: false,
      data: [],
      error: "Gerade nicht verfügbar. Bitte erneut versuchen.",
      code: 'UNKNOWN'
    };
  } finally {
      clearTimeout(timer);
  }
};
