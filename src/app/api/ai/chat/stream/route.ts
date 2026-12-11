import { NextRequest } from "next/server";
import { runAgent } from "@/lib/ai/agent";
import { persistAgentExchange } from "@/lib/ai/persistence";
import { normalizeLocale } from "@/lib/i18n/locales";
import { sanitizePlainText } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as { message?: string; locale?: string; currentPath?: string; history?: Array<{ role: "user" | "assistant"; content: string }>; conversationId?: string };
  const message = sanitizePlainText(String(body.message ?? ""), 2000).trim();
  const locale = normalizeLocale(body.locale);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      try {
        if (!message) { send({ type: "error", error: "empty_message" }); controller.close(); return; }
        const result = await runAgent({ message, locale, currentPath: sanitizePlainText(String(body.currentPath ?? "/"), 300), history: body.history ?? [] });
        const chunks = result.answer.match(/[\s\S]{1,32}/g) ?? [];
        for (const chunk of chunks) send({ type: "delta", value: chunk });
        const conversationId = await persistAgentExchange({ conversationId: body.conversationId, message, response: result, locale });
        send({ type: "done", conversationId, actions: result.actions ?? [], sources: result.sources ?? [], provider: result.provider ?? null, answer: result.answer });
      } catch { send({ type: "error", error: "agent_error" }); } finally { controller.close(); }
    },
  });

  return new Response(stream, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", connection: "keep-alive" } });
}
