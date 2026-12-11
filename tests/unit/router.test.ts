import { afterEach, describe, expect, it, vi } from "vitest";
import { AiProviderError, chatCompletion, geminiProvider, groqProvider, openRouterProvider, providersForTask } from "@/lib/ai/router";

const original = {
  groqConfigured: groqProvider.isConfigured,
  groqChat: groqProvider.chat,
  openRouterConfigured: openRouterProvider.isConfigured,
  openRouterChat: openRouterProvider.chat,
  geminiConfigured: geminiProvider.isConfigured,
  geminiChat: geminiProvider.chat,
};

afterEach(() => { vi.restoreAllMocks(); groqProvider.isConfigured = original.groqConfigured; groqProvider.chat = original.groqChat; openRouterProvider.isConfigured = original.openRouterConfigured; openRouterProvider.chat = original.openRouterChat; geminiProvider.isConfigured = original.geminiConfigured; geminiProvider.chat = original.geminiChat; });

describe("AI router", () => {
  it("orders providers per task", () => { expect(providersForTask("fast").map((p) => p.id)).toEqual(["groq", "openrouter", "gemini"]); expect(providersForTask("multimodal")[0]?.id).toBe("gemini"); expect(providersForTask("long-context")[0]?.id).toBe("gemini"); });
  it("falls back automatically on provider failure", async () => { groqProvider.isConfigured = () => true; openRouterProvider.isConfigured = () => true; geminiProvider.isConfigured = () => false; groqProvider.chat = vi.fn(async () => { throw new AiProviderError("boom", "groq", 500, true); }); openRouterProvider.chat = vi.fn(async () => ({ content: "ok", toolCalls: [], provider: "openrouter", model: "free" })); const result = await chatCompletion({ messages: [{ role: "user", content: "hola" }], task: "fast" }); expect(result.provider).toBe("openrouter"); expect(result.content).toBe("ok"); });
  it("retries retryable errors", async () => { groqProvider.isConfigured = () => true; openRouterProvider.isConfigured = () => false; geminiProvider.isConfigured = () => false; let calls = 0; groqProvider.chat = vi.fn(async () => { calls += 1; if (calls === 1) throw new AiProviderError("rate", "groq", 429, true); return { content: "recovered", toolCalls: [], provider: "groq", model: "fast" }; }); const result = await chatCompletion({ messages: [{ role: "user", content: "x" }] }); expect(result.content).toBe("recovered"); expect(calls).toBe(2); });
  it("throws when no provider is configured", async () => { groqProvider.isConfigured = () => false; openRouterProvider.isConfigured = () => false; geminiProvider.isConfigured = () => false; await expect(chatCompletion({ messages: [] })).rejects.toThrow("no_ai_provider_configured"); });
});
