
/**
 * Central model configuration for Gemini.
 * Sanitizes the model name by removing any leading "models/" prefix.
 */
export function getGeminiModel(): string {
  // Use Deno.env for Edge Functions (Deno environment)
  // or a fallback if not set.
  const raw = Deno.env.get("GEMINI_MODEL") ?? "gemini-3-flash-preview";
  return raw.replace(/^models\//, "");
}



