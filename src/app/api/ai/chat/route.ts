import { NextRequest, NextResponse } from "next/server";
import { runAgent } from "@/lib/ai/agent";
import { sanitizePlainText } from "@/lib/validation";
import { normalizeLocale } from "@/lib/i18n/locales";
import { getAuthUser } from "@/lib/supabase/server";
import { persistAgentExchange } from "@/lib/ai/persistence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const hits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const current = hits.get(key);
  if (!current || current.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  current.count += 1;
  return current.count <= MAX_REQUESTS_PER_WINDOW;
}

export async function POST(request: NextRequest) {
  const { user } = await getAuthUser();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
  const key = user?.id ? `user:${user.id}` : `ip:${ip}`;
  if (!checkRateLimit(key)) {
    return NextResponse.json({ answer: "Demasiadas preguntas seguidas. Espera un momento.", error: "rate_limited" }, { status: 429 });
  }

  let body: {
    message?: string;
    locale?: string;
    currentPath?: string;
    history?: Array<{ role: "user" | "assistant"; content: string }>;
    conversationId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ answer: "Solicitud no válida.", error: "invalid_json" }, { status: 400 });
  }

  const message = sanitizePlainText(String(body.message ?? ""), 2000).trim();
  if (!message) return NextResponse.json({ answer: "", error: "empty_message" }, { status: 400 });

  const history = (body.history ?? []).slice(-12).map((item) => ({
    role: item.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: sanitizePlainText(String(item.content ?? ""), 1200),
  }));

  const locale = normalizeLocale(body.locale);
  const result = await runAgent({
    message,
    locale,
    currentPath: sanitizePlainText(String(body.currentPath ?? "/"), 300),
    history,
  });
  const conversationId = await persistAgentExchange({ conversationId: body.conversationId, message, response: result, locale });
  return NextResponse.json({ ...result, conversationId });
}
