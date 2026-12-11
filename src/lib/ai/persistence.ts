import "server-only";

import { createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n/locales";
import type { AiResponse } from "@/lib/types";

export async function persistAgentExchange(options: { conversationId?: string; message: string; response: AiResponse; locale: Locale }): Promise<string | null> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return null;
  let conversationId = options.conversationId;
  if (conversationId) {
    const { data } = await supabase.from("agent_conversations").select("id").eq("id", conversationId).eq("user_id", user.id).maybeSingle();
    if (!data) conversationId = undefined;
  }
  if (!conversationId) {
    const { data, error } = await supabase.from("agent_conversations").insert({ user_id: user.id, project_key: "topchesswebsites", locale: options.locale, title: options.message.slice(0, 80) }).select("id").single();
    if (error || !data) return null;
    conversationId = data.id as string;
  }
  await supabase.from("agent_messages").insert([
    { conversation_id: conversationId, user_id: user.id, role: "user", content: options.message.slice(0, 12000), metadata: { locale: options.locale } },
    { conversation_id: conversationId, user_id: user.id, role: "assistant", content: (options.response.answer ?? "").slice(0, 12000), metadata: { provider: options.response.provider ?? null, sources: options.response.sources ?? [], actions: options.response.actions ?? [] } },
  ]);
  await supabase.from("agent_conversations").update({ updated_at: new Date().toISOString(), locale: options.locale }).eq("id", conversationId);
  return conversationId;
}

export async function loadAgentHistory(conversationId: string): Promise<Array<{ role: "user" | "assistant"; content: string }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { user } = await getAuthUser();
  if (!user) return [];
  const { data } = await supabase.from("agent_messages").select("role,content,created_at").eq("conversation_id", conversationId).eq("user_id", user.id).order("created_at", { ascending: true }).limit(60);
  return ((data ?? []) as Array<{ role: string; content: string }>).filter((m) => m.role === "user" || m.role === "assistant").map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
}
