import { describe, expect, it, vi } from "vitest";
import { applyGuardrails } from "@/lib/ai/guardrails";

describe("agent guardrails and offline mode", () => {
  it("redacts secrets", () => { expect(applyGuardrails("key=sk-abc1234567890xyz Bearer abcdef1234567890")).not.toContain("sk-abc"); expect(applyGuardrails("SUPABASE_SERVICE_ROLE_KEY=secret")).not.toContain("secret"); });
  it("answers ranking offline with real formula and limits when no DB/AI", async () => { vi.stubEnv("GROQ_API_KEY", ""); vi.stubEnv("OPENROUTER_API_KEY", ""); vi.stubEnv("GEMINI_API_KEY", ""); vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", ""); const { runAgent } = await import("@/lib/ai/agent"); const result = await runAgent({ message: "Explica el ranking", locale: "es" }); expect(result.answer).toContain("created_at"); expect(result.answer).toContain("10"); expect(result.answer).toContain("likes_count"); vi.unstubAllEnvs(); });
  it("offers submit action offline", async () => { vi.stubEnv("GROQ_API_KEY", ""); vi.stubEnv("OPENROUTER_API_KEY", ""); vi.stubEnv("GEMINI_API_KEY", ""); const { runAgent } = await import("@/lib/ai/agent"); const result = await runAgent({ message: "Quiero subir mi web", locale: "es" }); expect(result.actions?.[0]?.type).toBe("submit_website"); vi.unstubAllEnvs(); });
});
