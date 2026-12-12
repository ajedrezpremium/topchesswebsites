import { describe, expect, it, vi } from "vitest";
import { applyGuardrails } from "@/lib/ai/guardrails";

describe("agent guardrails and offline mode", () => {
  it("redacts secrets", () => { expect(applyGuardrails("key=sk-abc1234567890xyz Bearer abcdef1234567890")).not.toContain("sk-abc"); expect(applyGuardrails("SUPABASE_SERVICE_ROLE_KEY=secret")).not.toContain("secret"); });
  it("answers ranking offline with real formula and limits when no DB/AI", async () => { vi.stubEnv("GROQ_API_KEY", ""); vi.stubEnv("OPENROUTER_API_KEY", ""); vi.stubEnv("GEMINI_API_KEY", ""); vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", ""); const { runAgent } = await import("@/lib/ai/agent"); const result = await runAgent({ message: "Explica el ranking", locale: "es" }); expect(result.answer).toContain("popularidad"); expect(result.answer).toContain("10"); expect(result.answer).toContain("likes_count"); vi.unstubAllEnvs(); });
  it("offers submit action offline", async () => { vi.stubEnv("GROQ_API_KEY", ""); vi.stubEnv("OPENROUTER_API_KEY", ""); vi.stubEnv("GEMINI_API_KEY", ""); const { runAgent } = await import("@/lib/ai/agent"); const result = await runAgent({ message: "Quiero subir mi web", locale: "es" }); expect(result.actions?.[0]?.type).toBe("submit_website"); vi.unstubAllEnvs(); });
  it("detects deterministic action intents without triggering on explanations", async () => { const { hasDeterministicActionIntent } = await import("@/lib/ai/agent"); expect(hasDeterministicActionIntent("Quiero subir mi web")).toBe(true); expect(hasDeterministicActionIntent("Dame me gusta a chess.com")).toBe(true); expect(hasDeterministicActionIntent("Explica el ranking y los me gusta")).toBe(false); });
  it("merges a submit action when the model replies in prose without tool calls", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-groq-key");
    vi.stubEnv("OPENROUTER_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    const { groqProvider, openRouterProvider, geminiProvider } = await import("@/lib/ai/router");
    const originalGroqChat = groqProvider.chat;
    const originalGroqConfigured = groqProvider.isConfigured;
    const originalOpenRouterConfigured = openRouterProvider.isConfigured;
    const originalGeminiConfigured = geminiProvider.isConfigured;
    groqProvider.isConfigured = () => true;
    openRouterProvider.isConfigured = () => false;
    geminiProvider.isConfigured = () => false;
    groqProvider.chat = async () => ({ content: "Claro, puedes subir tu web desde Mis webs.", toolCalls: [], provider: "groq", model: "test" });
    try {
      const { runAgent } = await import("@/lib/ai/agent");
      const result = await runAgent({ message: "Quiero subir mi web", locale: "es" });
      expect(result.provider).toBe("groq");
      expect(result.actions?.[0]?.type).toBe("submit_website");
      expect(result.actions?.[0]?.href).toContain("/mis-webs/nueva");
    } finally {
      groqProvider.chat = originalGroqChat;
      groqProvider.isConfigured = originalGroqConfigured;
      openRouterProvider.isConfigured = originalOpenRouterConfigured;
      geminiProvider.isConfigured = originalGeminiConfigured;
      vi.unstubAllEnvs();
    }
  });
});
