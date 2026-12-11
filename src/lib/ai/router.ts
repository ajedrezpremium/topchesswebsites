import "server-only";

export type AiRole = "system" | "user" | "assistant" | "tool";
export type AiTask = "fast" | "reasoning" | "multimodal" | "long-context" | "auto";

export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface ChatMessage {
  role: AiRole;
  content: string;
  name?: string;
  toolCallId?: string;
  toolCalls?: ToolCall[];
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ChatCompletionRequest {
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  toolChoice?: "auto" | "none" | "required";
  task?: AiTask;
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

export interface ChatCompletionResponse {
  content: string;
  toolCalls: ToolCall[];
  provider: string;
  model: string;
}

export interface AiProvider {
  id: "groq" | "openrouter" | "gemini";
  label: string;
  isConfigured(): boolean;
  chat(request: ChatCompletionRequest, timeoutMs: number): Promise<ChatCompletionResponse>;
}

export class AiProviderError extends Error {
  provider: string;
  status?: number;
  retryable: boolean;

  constructor(message: string, provider: string, status?: number, retryable = true) {
    super(message);
    this.name = "AiProviderError";
    this.provider = provider;
    this.status = status;
    this.retryable = retryable;
  }
}

const DEFAULT_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS ?? 20_000) || 20_000;
const DEFAULT_MAX_RETRIES = Number(process.env.AI_MAX_RETRIES ?? 1) || 0;

function jsonHeaders(apiKey: string, extra?: Record<string, string>): Record<string, string> {
  return { authorization: `Bearer ${apiKey}`, "content-type": "application/json", ...extra };
}

async function fetchJsonWithTimeout(url: string, init: RequestInit, timeoutMs: number, provider: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text.slice(0, 500) };
    }
    if (!response.ok) {
      const message =
        typeof data === "object" && data !== null
          ? JSON.stringify((data as { error?: unknown }).error ?? data).slice(0, 600)
          : response.statusText;
      throw new AiProviderError(message || response.statusText, provider, response.status, response.status === 429 || response.status >= 500);
    }
    return data;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new AiProviderError("timeout", provider, undefined, true);
    }
    throw new AiProviderError(error instanceof Error ? error.message : "network_error", provider, undefined, true);
  } finally {
    clearTimeout(timer);
  }
}

function toOpenAiMessages(messages: ChatMessage[]): Array<Record<string, unknown>> {
  return messages.map((message) => {
    if (message.role === "assistant") {
      return {
        role: "assistant",
        content: message.content || null,
        ...(message.toolCalls?.length
          ? {
              tool_calls: message.toolCalls.map((call) => ({
                id: call.id,
                type: "function",
                function: { name: call.name, arguments: call.arguments || "{}" },
              })),
            }
          : {}),
      };
    }
    if (message.role === "tool") {
      return {
        role: "tool",
        content: message.content,
        tool_call_id: message.toolCallId ?? message.name ?? "tool",
        ...(message.name ? { name: message.name } : {}),
      };
    }
    return { role: message.role, content: message.content };
  });
}

function toOpenAiTools(tools: ToolDefinition[] | undefined): Array<Record<string, unknown>> | undefined {
  if (!tools?.length) return undefined;
  return tools.map((tool) => ({
    type: "function",
    function: { name: tool.name, description: tool.description, parameters: tool.parameters },
  }));
}

async function openAiCompatibleChat(
  provider: "groq" | "openrouter",
  baseUrl: string,
  apiKey: string,
  model: string,
  request: ChatCompletionRequest,
  timeoutMs: number,
  extraHeaders?: Record<string, string>,
): Promise<ChatCompletionResponse> {
  const data = (await fetchJsonWithTimeout(
    `${baseUrl.replace(/\/$/, "")}/chat/completions`,
    {
      method: "POST",
      headers: jsonHeaders(apiKey, extraHeaders),
      body: JSON.stringify({
        model: request.model ?? model,
        messages: toOpenAiMessages(request.messages),
        tools: toOpenAiTools(request.tools),
        tool_choice: request.tools?.length ? (request.toolChoice ?? "auto") : undefined,
        temperature: request.temperature ?? 0.35,
        max_tokens: request.maxTokens ?? 1200,
      }),
    },
    timeoutMs,
    provider,
  )) as {
    choices?: Array<{ message?: { content?: string | null; tool_calls?: Array<{ id?: string; function?: { name?: string; arguments?: string } }> } }>;
  };

  const message = data.choices?.[0]?.message;
  return {
    content: message?.content ?? "",
    toolCalls: (message?.tool_calls ?? []).map((call, index) => ({
      id: call.id ?? `${provider}-call-${index}`,
      name: call.function?.name ?? "",
      arguments: call.function?.arguments ?? "{}",
    })).filter((call) => call.name),
    provider,
    model: request.model ?? model,
  };
}

export const groqProvider: AiProvider = {
  id: "groq",
  label: "Groq",
  isConfigured: () => Boolean(process.env.GROQ_API_KEY),
  async chat(request, timeoutMs) {
    return openAiCompatibleChat(
      "groq",
      process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1",
      process.env.GROQ_API_KEY ?? "",
      process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
      request,
      timeoutMs,
    );
  },
};

export const openRouterProvider: AiProvider = {
  id: "openrouter",
  label: "OpenRouter",
  isConfigured: () => Boolean(process.env.OPENROUTER_API_KEY),
  async chat(request, timeoutMs) {
    return openAiCompatibleChat(
      "openrouter",
      process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
      process.env.OPENROUTER_API_KEY ?? "",
      process.env.OPENROUTER_MODEL ?? "openrouter/free",
      request,
      timeoutMs,
      {
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
        "X-Title": "TopChessWebsites",
      },
    );
  },
};

function geminiContents(messages: ChatMessage[]): { systemInstruction?: { parts: Array<{ text: string }> }; contents: Array<Record<string, unknown>> } {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents: Array<Record<string, unknown>> = [];
  messages
    .filter((m) => m.role !== "system")
    .forEach((message) => {
      if (message.role === "assistant") {
        const parts: Array<Record<string, unknown>> = [];
        if (message.content) parts.push({ text: message.content });
        message.toolCalls?.forEach((call) => {
          let args: unknown = {};
          try {
            args = JSON.parse(call.arguments || "{}");
          } catch {
            args = {};
          }
          parts.push({ functionCall: { name: call.name, args } });
        });
        contents.push({ role: "model", parts: parts.length ? parts : [{ text: "" }] });
      } else if (message.role === "tool") {
        let response: unknown = message.content;
        try {
          response = JSON.parse(message.content);
        } catch {
          response = { result: message.content };
        }
        contents.push({
          role: "user",
          parts: [{ functionResponse: { name: message.name ?? "tool", response } }],
        });
      } else {
        contents.push({ role: "user", parts: [{ text: message.content }] });
      }
    });
  return { ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}), contents };
}

export const geminiProvider: AiProvider = {
  id: "gemini",
  label: "Gemini",
  isConfigured: () => Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY),
  async chat(request, timeoutMs) {
    const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "";
    const model = request.model ?? process.env.GEMINI_MODEL ?? "gemini-flash-lite-latest";
    const baseUrl = process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta";
    const { systemInstruction, contents } = geminiContents(request.messages);
    const body: Record<string, unknown> = {
      ...(systemInstruction ? { systemInstruction } : {}),
      contents,
      generationConfig: { temperature: request.temperature ?? 0.35, maxOutputTokens: request.maxTokens ?? 1200 },
    };
    if (request.tools?.length && request.toolChoice !== "none") {
      body.tools = [{ functionDeclarations: request.tools.map((tool) => ({ name: tool.name, description: tool.description, parameters: tool.parameters })) }];
      body.toolConfig = { functionCallingConfig: { mode: request.toolChoice === "required" ? "ANY" : "AUTO" } };
    }

    const data = (await fetchJsonWithTimeout(
      `${baseUrl.replace(/\/$/, "")}/models/${model}:generateContent`,
      { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": apiKey }, body: JSON.stringify(body) },
      timeoutMs,
      "gemini",
    )) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string; functionCall?: { name?: string; args?: unknown } }> } }>;
    };

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    return {
      content: parts.map((part) => part.text ?? "").join("").trim(),
      toolCalls: parts
        .filter((part) => part.functionCall?.name)
        .map((part, index) => ({
          id: `gemini-call-${index}`,
          name: part.functionCall?.name ?? "",
          arguments: JSON.stringify(part.functionCall?.args ?? {}),
        })),
      provider: "gemini",
      model,
    };
  },
};

export const ALL_PROVIDERS: AiProvider[] = [groqProvider, openRouterProvider, geminiProvider];

export function providersForTask(task: AiTask = "auto"): AiProvider[] {
  const forced = process.env.AI_PROVIDER?.toLowerCase();
  if (forced && forced !== "auto") {
    const provider = ALL_PROVIDERS.find((item) => item.id === forced);
    if (provider) return [provider, ...ALL_PROVIDERS.filter((item) => item.id !== provider.id)];
  }
  if (task === "multimodal") return [geminiProvider, openRouterProvider, groqProvider];
  if (task === "long-context") return [geminiProvider, openRouterProvider, groqProvider];
  if (task === "reasoning") return [groqProvider, openRouterProvider, geminiProvider];
  return [groqProvider, openRouterProvider, geminiProvider];
}

export function isAiConfigured(): boolean {
  return ALL_PROVIDERS.some((provider) => provider.isConfigured());
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function envList(name: string): string[] {
  return (process.env[name] ?? "").split(",").map((item) => item.trim()).filter(Boolean);
}

function unique(items: Array<string | undefined>): string[] {
  return [...new Set(items.filter((item): item is string => Boolean(item && item.trim())).map((item) => item.trim()))];
}

function providerModels(provider: AiProvider, request: ChatCompletionRequest): string[] {
  if (request.model) return [request.model];
  if (provider.id === "groq") return unique([...envList("GROQ_MODELS"), process.env.GROQ_MODEL, "openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"]);
  if (provider.id === "openrouter") return unique([...envList("OPENROUTER_MODELS"), process.env.OPENROUTER_MODEL, "openrouter/free", "nvidia/nemotron-3-ultra-550b-a55b:free", "google/gemma-4-31b-it:free", "scaledown/toolcall:free"]);
  return unique([...envList("GEMINI_MODELS"), process.env.GEMINI_MODEL, "gemini-flash-lite-latest", "gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-flash-latest"]);
}

let requestCounter = 0;

function rotateProviders(providers: AiProvider[]): AiProvider[] {
  const rotationEnabled = (process.env.AI_ROTATION ?? process.env.FEELBACK ?? "true").toLowerCase() !== "false";
  if (!rotationEnabled || providers.length < 2 || process.env.AI_PROVIDER) return providers;
  const shift = requestCounter++ % providers.length;
  return [...providers.slice(shift), ...providers.slice(0, shift)];
}

export function resetAiRouterRotation(): void { requestCounter = 0; }

async function callWithRetry(provider: AiProvider, request: ChatCompletionRequest, timeoutMs: number, retries: number): Promise<ChatCompletionResponse> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await provider.chat(request, timeoutMs);
    } catch (error) {
      lastError = error;
      const retryable = error instanceof AiProviderError ? error.retryable : true;
      if (!retryable || attempt >= retries) break;
      await sleep(Math.min(1000, 150 * 2 ** attempt));
    }
  }
  throw lastError instanceof Error ? lastError : new AiProviderError("unknown_ai_error", provider.id);
}

export async function chatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
  const timeoutMs = DEFAULT_TIMEOUT_MS;
  const retries = Math.max(0, Math.floor(DEFAULT_MAX_RETRIES));
  const providers = rotateProviders(providersForTask(request.task ?? "auto").filter((provider) => provider.isConfigured()));
  if (providers.length === 0) throw new AiProviderError("no_ai_provider_configured", "router", undefined, false);

  const errors: string[] = [];
  for (const provider of providers) {
    for (const model of providerModels(provider, request)) {
      try {
        return await callWithRetry(provider, { ...request, model }, timeoutMs, retries);
      } catch (error) {
        errors.push(`${provider.id}/${model}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  throw new AiProviderError(`all_providers_failed: ${errors.join(" | ").slice(0, 800)}`, "router", undefined, true);
}

export async function embedText(text: string): Promise<number[] | null> {
  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey || !text.trim()) return null;
  const baseUrl = process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta";
  const model = process.env.GEMINI_EMBEDDING_MODEL ?? "gemini-embedding-001";
  try {
    const data = (await fetchJsonWithTimeout(
      `${baseUrl.replace(/\/$/, "")}/models/${model}:embedContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text: text.slice(0, 8000) }] },
          outputDimensionality: 768,
        }),
      },
      DEFAULT_TIMEOUT_MS,
      "gemini-embeddings",
    )) as { embedding?: { values?: number[] } };
    const values = data.embedding?.values;
    return Array.isArray(values) && values.length > 0 ? values : null;
  } catch {
    return null;
  }
}
