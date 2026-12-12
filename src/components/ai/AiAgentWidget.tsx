"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Send,
  Share2,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toggleLike } from "@/lib/actions/websites";
import type { AiConfirmation, AiResponse } from "@/lib/types";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: AiConfirmation[];
  sources?: AiResponse["sources"];
  provider?: string;
}

interface AiAgentWidgetProps { locale: Locale; dict: Dictionary }
type VoiceGender = "female" | "male";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function newId(): string { return `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
function readStorage<T>(key: string, fallback: T): T { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; } }
function writeStorage(key: string, value: unknown): void { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } }
function plainText(text: string): string { return text.replace(/```[\s\S]*?```/g, "").replace(/[`*_#>\[\]()]/g, "").replace(/\s+/g, " ").trim(); }

function detectVoiceGender(voice: SpeechSynthesisVoice): VoiceGender | "other" {
  const n = `${voice.name} ${voice.lang}`.toLowerCase();
  if (/(female|woman|mujer|femenin|zira|hazel|sabina|lucia|helena|paulina|monica|samantha|karen|veena|tessa)/.test(n)) return "female";
  if (/(male|man|hombre|masculin|david|mark|pablo|jorge|diego|juan|carlos|thomas|daniel|fred|alex)/.test(n)) return "male";
  return "other";
}

const RECOGNITION_LANGS: Record<Locale, string> = { en: "en-US", es: "es-ES", fr: "fr-FR", pt: "pt-PT", de: "de-DE" };

function recognitionLang(locale: Locale): string { return RECOGNITION_LANGS[locale]; }
function speechLang(locale: Locale): string { return recognitionLang(locale); }

interface WidgetLabels {
  pro: string; proTooltip: string;
  femaleVoice: string; maleVoice: string; speak: string; stopSpeech: string;
  listen: string; stopListen: string; autoSendVoice: string; expand: string;
  shrink: string; copy: string; copyConversation: string; paste: string;
  share: string; shareRRSS: string; clear: string; nativeShare: string;
  twitter: string; linkedin: string; facebook: string; whatsapp: string;
  telegram: string; email: string; copied: string; shareTitle: string;
  shareText: string; unsupported: string;
}

const SHARE_NETWORKS = { twitter: "X / Twitter", linkedin: "LinkedIn", facebook: "Facebook", whatsapp: "WhatsApp", telegram: "Telegram", email: "Email" };

const WIDGET_LABELS: Record<Locale, WidgetLabels> = {
  en: {
    pro: "PRO", proTooltip: "Top Chess IA",
    femaleVoice: "Female voice", maleVoice: "Male voice", speak: "Read aloud", stopSpeech: "Stop speech", listen: "Speak", stopListen: "Stop listening",
    autoSendVoice: "Send after speaking", expand: "Expand card", shrink: "Shrink card", copy: "Copy", copyConversation: "Copy conversation",
    paste: "Paste", share: "Share", shareRRSS: "Share RRSS", clear: "Clear", nativeShare: "System share", ...SHARE_NETWORKS,
    copied: "Copied", shareTitle: "Conversation · TopChessWebsites", shareText: "Conversation shared from TopChessWebsites",
    unsupported: "Not supported in this browser",
  },
  es: {
    pro: "PRO", proTooltip: "Top Chess IA",
    femaleVoice: "Voz femenina", maleVoice: "Voz masculina", speak: "Leer en voz alta", stopSpeech: "Parar voz", listen: "Hablar", stopListen: "Parar escucha",
    autoSendVoice: "Enviar al terminar", expand: "Expandir tarjeta", shrink: "Disminuir tarjeta", copy: "Copiar", copyConversation: "Copiar conversación",
    paste: "Pegar", share: "Compartir", shareRRSS: "Compartir RRSS", clear: "Limpiar", nativeShare: "Compartir sistema", ...SHARE_NETWORKS,
    copied: "Copiado", shareTitle: "Conversación · TopChessWebsites", shareText: "Conversación compartida desde TopChessWebsites",
    unsupported: "No compatible en este navegador",
  },
  fr: {
    pro: "PRO", proTooltip: "Top Chess IA",
    femaleVoice: "Voix féminine", maleVoice: "Voix masculine", speak: "Lire à voix haute", stopSpeech: "Arrêter la voix", listen: "Parler", stopListen: "Arrêter l’écoute",
    autoSendVoice: "Envoyer après avoir parlé", expand: "Agrandir la carte", shrink: "Réduire la carte", copy: "Copier", copyConversation: "Copier la conversation",
    paste: "Coller", share: "Partager", shareRRSS: "Partager sur les réseaux", clear: "Effacer", nativeShare: "Partage système", ...SHARE_NETWORKS,
    copied: "Copié", shareTitle: "Conversation · TopChessWebsites", shareText: "Conversation partagée depuis TopChessWebsites",
    unsupported: "Non pris en charge par ce navigateur",
  },
  pt: {
    pro: "PRO", proTooltip: "Top Chess IA",
    femaleVoice: "Voz feminina", maleVoice: "Voz masculina", speak: "Ler em voz alta", stopSpeech: "Parar voz", listen: "Falar", stopListen: "Parar escuta",
    autoSendVoice: "Enviar ao terminar", expand: "Expandir cartão", shrink: "Reduzir cartão", copy: "Copiar", copyConversation: "Copiar conversa",
    paste: "Colar", share: "Partilhar", shareRRSS: "Partilhar nas redes", clear: "Limpar", nativeShare: "Partilha do sistema", ...SHARE_NETWORKS,
    copied: "Copiado", shareTitle: "Conversa · TopChessWebsites", shareText: "Conversa partilhada de TopChessWebsites",
    unsupported: "Não suportado neste navegador",
  },
  de: {
    pro: "PRO", proTooltip: "Top Chess IA",
    femaleVoice: "Weibliche Stimme", maleVoice: "Männliche Stimme", speak: "Vorlesen", stopSpeech: "Sprache stoppen", listen: "Sprechen", stopListen: "Zuhören beenden",
    autoSendVoice: "Nach dem Sprechen senden", expand: "Karte vergrößern", shrink: "Karte verkleinern", copy: "Kopieren", copyConversation: "Gespräch kopieren",
    paste: "Einfügen", share: "Teilen", shareRRSS: "In Netzwerken teilen", clear: "Löschen", nativeShare: "Systemfreigabe", ...SHARE_NETWORKS,
    copied: "Kopiert", shareTitle: "Gespräch · TopChessWebsites", shareText: "Gespräch geteilt von TopChessWebsites",
    unsupported: "In diesem Browser nicht unterstützt",
  },
};

function labels(locale: Locale): WidgetLabels { return WIDGET_LABELS[locale]; }

export function AiAgentWidget({ locale, dict }: AiAgentWidgetProps) {
  const agent = dict.agent;
  const L = labels(locale);
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [pendingConfirmation, setPendingConfirmation] = useState<AiConfirmation | null>(null);
  const [actionStatus, setActionStatus] = useState("");
  const [voiceGender, setVoiceGender] = useState<VoiceGender>("female");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [autoSendVoice, setAutoSendVoice] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [conversationId, setConversationId] = useState<string>(() => readStorage<string>(`topchesswebsites-agent-pro-${locale}-conversation`, ""));
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const storageKey = `topchesswebsites-agent-pro-${locale}`;
  const conversationStorageKey = `${storageKey}-conversation`;
  const prefsKey = "topchesswebsites-agent-pro-prefs";

  useEffect(() => {
    const saved = readStorage<AgentMessage[]>(storageKey, []);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore persisted browser conversation
    setMessages(saved.length ? saved : [{ id: "welcome", role: "assistant", content: agent.welcome }]);
  }, [storageKey, agent.welcome]);
  useEffect(() => { if (messages.length) writeStorage(storageKey, messages.slice(-60)); }, [messages, storageKey]);
  useEffect(() => {
    const prefs = readStorage<{ voiceGender?: VoiceGender; expanded?: boolean; autoSendVoice?: boolean; open?: boolean; minimized?: boolean }>(prefsKey, {});
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore persisted preferences
    if (prefs.voiceGender) setVoiceGender(prefs.voiceGender);
     
    if (typeof prefs.expanded === "boolean") setExpanded(prefs.expanded);
     
    if (typeof prefs.autoSendVoice === "boolean") setAutoSendVoice(prefs.autoSendVoice);
     
    if (typeof prefs.open === "boolean") setOpen(prefs.open);
     
    if (typeof prefs.minimized === "boolean") setMinimized(prefs.minimized);
  }, []);
  useEffect(() => { writeStorage(prefsKey, { voiceGender, expanded, autoSendVoice, open, minimized }); }, [voiceGender, expanded, autoSendVoice, open, minimized]);
  useEffect(() => { writeStorage(conversationStorageKey, conversationId); }, [conversationStorageKey, conversationId]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, loading, pendingConfirmation]);
  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const update = () => setVoices(window.speechSynthesis.getVoices());
    update(); window.speechSynthesis.onvoiceschanged = update;
    return () => { if (window.speechSynthesis.onvoiceschanged === update) window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  const append = useCallback((message: AgentMessage) => setMessages((current) => [...current, message]), []);

  async function sendMessage(content: string) {
    const text = content.trim(); if (!text || loading) return;
    setInput(""); setPendingConfirmation(null); setActionStatus(""); setNotice("");
    const userMessage: AgentMessage = { id: newId(), role: "user", content: text };
    const nextMessages = [...messages.filter((m) => m.id !== "welcome"), userMessage];
    setMessages((current) => [...current, userMessage]); setLoading(true);
    try {
      const response = await fetch("/api/ai/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text, locale, currentPath: pathname, conversationId, history: nextMessages.slice(-12).map((m) => ({ role: m.role, content: m.content })) }) });
      const data = await response.json() as AiResponse & { conversationId?: string | null };
      if (data.conversationId) setConversationId(data.conversationId);
      append({ id: newId(), role: "assistant", content: data.answer || data.error || agent.noAnswer, actions: data.actions ?? [], sources: data.sources ?? [], provider: data.provider });
      const confirmation = (data.actions ?? []).find((action) => action.type === "like" || action.type === "unlike");
      if (confirmation) setPendingConfirmation(confirmation);
    } catch { append({ id: newId(), role: "assistant", content: agent.error }); } finally { setLoading(false); }
  }

  function dispatchAction(action: AiConfirmation) { if (!action.href) return; router.push(action.href); setOpen(false); }

  async function confirmLike(action: AiConfirmation) {
    if (!action.websiteId) return; setLoading(true); setActionStatus("");
    try {
      const result = await toggleLike(action.websiteId, locale);
      if (result.ok) { setActionStatus(agent.actionDone); append({ id: newId(), role: "assistant", content: agent.actionDone }); router.refresh(); }
      else if (result.error === "max_likes") setActionStatus(`${dict.likes.maxReached} ${dict.likes.maxReachedHelp}`);
      else if (result.error === "email_not_confirmed") setActionStatus(dict.likes.emailNotConfirmed);
      else if (result.error === "login_required") setActionStatus(dict.likes.loginRequired);
      else setActionStatus(dict.likes.likeError + (result.message ? ` ${result.message}` : ""));
    } catch { setActionStatus(agent.error); } finally { setPendingConfirmation(null); setLoading(false); }
  }

  function speakText(text: string) {
    if (typeof window === "undefined" || !window.speechSynthesis) { setNotice(L.unsupported); return; }
    window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(plainText(text)); utterance.lang = speechLang(locale); utterance.rate = 0.92; utterance.pitch = voiceGender === "female" ? 1.12 : 0.82;
    const available = window.speechSynthesis.getVoices().length ? window.speechSynthesis.getVoices() : voices;
    const langPrefix = utterance.lang.slice(0, 2); const langVoices = available.filter((voice) => voice.lang.toLowerCase().startsWith(langPrefix)); const pool = langVoices.length ? langVoices : available;
    const chosen = pool.find((voice) => detectVoiceGender(voice) === voiceGender) ?? pool.find((voice) => detectVoiceGender(voice) === (voiceGender === "female" ? "male" : "female")) ?? pool[0]; if (chosen) utterance.voice = chosen;
    utterance.onend = () => setSpeaking(false); utterance.onerror = () => setSpeaking(false); setSpeaking(true); window.speechSynthesis.speak(utterance);
  }

  function stopSpeech() { if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel(); setSpeaking(false); }

  function startListening() {
    if (typeof window === "undefined") return; const w = window as unknown as { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor }; const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) { setNotice(L.unsupported); return; }
    const recognition = new Recognition(); recognition.lang = recognitionLang(locale); recognition.interimResults = false; recognition.maxAlternatives = 1;
    recognition.onresult = (event) => { const transcript = event.results?.[0]?.[0]?.transcript ?? ""; if (!transcript) return; if (autoSendVoice) void sendMessage(transcript); else setInput(transcript); };
    recognition.onerror = () => setListening(false); recognition.onend = () => setListening(false); recognitionRef.current = recognition; setListening(true); recognition.start();
  }

  function stopListening() { recognitionRef.current?.stop(); setListening(false); }

  async function copyText(text: string) {
    try { await navigator.clipboard.writeText(text); setNotice(L.copied); } catch { const area = document.createElement("textarea"); area.value = text; document.body.appendChild(area); area.select(); document.execCommand("copy"); area.remove(); setNotice(L.copied); }
  }
  async function pasteIntoInput() { try { const text = await navigator.clipboard.readText(); setInput((current) => current + text); } catch { setNotice(L.unsupported); } }

  const sharePayload = useMemo(() => { const conversation = messages.filter((m) => m.id !== "welcome").map((m) => `${m.role === "user" ? "User" : "Agent"}: ${plainText(m.content)}`).join("\n\n") || agent.welcome; return { title: L.shareTitle, text: `${L.shareText}\n\n${conversation.slice(0, 5000)}`, url: typeof window !== "undefined" ? window.location.href : "" }; }, [messages, agent.welcome, L.shareTitle, L.shareText]);
  function socialUrls() { const url = sharePayload.url || ""; const text = `${sharePayload.title}\n${sharePayload.text}`.slice(0, 1800); const encText = encodeURIComponent(text); const encUrl = encodeURIComponent(url); const encTitle = encodeURIComponent(sharePayload.title); return { twitter: `https://twitter.com/intent/tweet?text=${encText}`, linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}&summary=${encText}`, facebook: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encText}`, whatsapp: `https://wa.me/?text=${encText}${url ? `%20${encUrl}` : ""}`, telegram: `https://t.me/share/url?url=${encUrl}&text=${encText}`, email: `mailto:?subject=${encTitle}&body=${encText}` }; }
  async function nativeShare() { if (navigator.share) { try { await navigator.share(sharePayload); } catch { /* cancelled */ } } else { await copyText(`${sharePayload.title}\n${sharePayload.text}`); } }
  function clearConversation() { const welcome = { id: "welcome", role: "assistant" as const, content: agent.welcome }; setMessages([welcome]); writeStorage(storageKey, [welcome]); setConversationId(""); writeStorage(conversationStorageKey, ""); setPendingConfirmation(null); setActionStatus(""); }

  const proTooltip = "Top Chess IA";
  const proBadge = <span className="absolute -right-1 -top-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold leading-none text-amber-950 shadow ring-1 ring-background" aria-hidden="true">{L.pro}</span>;
  if (!open) return <button type="button" onClick={() => { setOpen(true); setMinimized(false); }} className="fixed bottom-4 right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full border bg-primary text-primary-foreground shadow-xl transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Top Chess IA ${L.pro}`} title={proTooltip} data-testid="agent-pro-toggle"><Bot className="h-6 w-6" aria-hidden="true" />{proBadge}</button>;
  if (minimized) return <button type="button" onClick={() => setMinimized(false)} className="fixed bottom-4 right-4 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full border bg-background shadow-lg transition hover:scale-105" aria-label={`Top Chess IA ${L.pro}`} title={proTooltip}><Bot className="h-5 w-5" aria-hidden="true" />{proBadge}</button>;

  const social = socialUrls();
  return (
    <section className={cn("fixed bottom-4 right-4 z-50 flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl transition-all", expanded ? "max-h-[92vh] w-[min(760px,calc(100vw-2rem))]" : "max-h-[78vh] w-[min(420px,calc(100vw-2rem))]")} aria-label={agent.title}>
      <header className="flex items-center justify-between gap-2 border-b bg-card px-4 py-3">
        <div className="flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground"><Bot className="h-4 w-4" aria-hidden="true" /></span><div><div className="font-serif text-sm font-semibold">{agent.title} <BadgeText>{L.pro}</BadgeText></div></div></div>
        <div className="flex items-center gap-1"><button type="button" onClick={() => setExpanded((v) => !v)} className="rounded-md p-1 hover:bg-muted" aria-label={expanded ? L.shrink : L.expand} title={expanded ? L.shrink : L.expand}>{expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</button><button type="button" onClick={() => setMinimized(true)} className="rounded-md p-1 hover:bg-muted" aria-label={agent.minimize} title={agent.minimize}><ChevronDown className="h-4 w-4" /></button><button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 hover:bg-muted" aria-label={agent.close} title={agent.close}><X className="h-4 w-4" /></button></div>
      </header>

      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/30 px-3 py-2 text-xs">
        <span className="mr-1 text-muted-foreground">TTS/STT</span><button type="button" onClick={() => setVoiceGender("female")} className={cn("rounded-full border px-2 py-1", voiceGender === "female" ? "bg-primary text-primary-foreground" : "")}>{L.femaleVoice}</button><button type="button" onClick={() => setVoiceGender("male")} className={cn("rounded-full border px-2 py-1", voiceGender === "male" ? "bg-primary text-primary-foreground" : "")}>{L.maleVoice}</button><label className="ml-2 flex items-center gap-1"><input type="checkbox" checked={autoSendVoice} onChange={(e) => setAutoSendVoice(e.target.checked)} />{L.autoSendVoice}</label>
      </div>

      <div className="flex flex-wrap items-center gap-1 border-b px-3 py-2 text-xs"><Button type="button" size="sm" variant="ghost" onClick={() => void copyText(messages.map((m) => `${m.role}: ${m.content}`).join("\n\n"))} className="gap-1"><Copy className="h-3 w-3" />{L.copyConversation}</Button><Button type="button" size="sm" variant="ghost" onClick={() => void pasteIntoInput()} className="gap-1"><ClipboardPaste className="h-3 w-3" />{L.paste}</Button><Button type="button" size="sm" variant="ghost" onClick={() => setShareOpen((v) => !v)} className="gap-1"><Share2 className="h-3 w-3" />{L.shareRRSS}</Button><Button type="button" size="sm" variant="ghost" onClick={clearConversation} className="gap-1"><Trash2 className="h-3 w-3" />{L.clear}</Button></div>

      {shareOpen ? <div className="border-b bg-card p-3 text-xs"><div className="mb-2 flex gap-2"><Button type="button" size="sm" onClick={() => void nativeShare()} className="gap-1"><Share2 className="h-3 w-3" />{L.nativeShare}</Button><Button type="button" size="sm" variant="outline" onClick={() => void copyText(sharePayload.text)}>{L.copy}</Button></div><div className="flex flex-wrap gap-2">{[{ name: L.twitter, href: social.twitter }, { name: L.linkedin, href: social.linkedin }, { name: L.facebook, href: social.facebook }, { name: L.whatsapp, href: social.whatsapp }, { name: L.telegram, href: social.telegram }, { name: L.email, href: social.email }].map((item) => <a key={item.name} href={item.href} target={item.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" className="rounded-full border px-2 py-1 hover:bg-muted">{item.name}</a>)}</div></div> : null}

      <div ref={scrollRef} className="min-h-[240px] flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((message) => <div key={message.id} className={cn("rounded-xl px-3 py-2 text-sm", message.role === "user" ? "ml-8 bg-primary text-primary-foreground" : "mr-4 bg-muted")}><div className="whitespace-pre-wrap">{message.content}</div><div className="mt-2 flex flex-wrap gap-1"><button type="button" onClick={() => void copyText(message.content)} className="rounded border px-1.5 py-0.5 text-[10px] opacity-80 hover:opacity-100" title={L.copy}><Copy className="inline h-3 w-3" /></button>{message.role === "assistant" ? <button type="button" onClick={() => speaking ? stopSpeech() : speakText(message.content)} className="rounded border px-1.5 py-0.5 text-[10px] opacity-80 hover:opacity-100" title={speaking ? L.stopSpeech : L.speak}>{speaking ? <Square className="inline h-3 w-3" /> : <Volume2 className="inline h-3 w-3" />}</button> : null}</div>{message.sources?.length ? <div className="mt-2 space-y-1 text-xs opacity-80">{message.sources.slice(0, 5).map((item) => <button key={item.id} type="button" onClick={() => dispatchAction({ type: "open_ficha", href: item.href, message: item.name })} className="block underline">{item.name}</button>)}</div> : null}{message.actions?.filter((action) => action.type !== "like" && action.type !== "unlike").length ? <div className="mt-2 flex flex-wrap gap-2">{message.actions.filter((action) => action.type !== "like" && action.type !== "unlike").map((action, index) => <Button key={`${action.type}-${index}`} type="button" size="sm" variant="outline" onClick={() => dispatchAction(action)}>{action.message || action.type}</Button>)}</div> : null}</div>)}
        {loading ? <div className="mr-4 rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">{agent.thinking}</div> : null}
      </div>

      {messages.length <= 1 ? <div className="flex flex-wrap gap-2 border-t p-3">{agent.suggestions.slice(0, 4).map((suggestion) => <button key={suggestion} type="button" onClick={() => void sendMessage(suggestion)} className="rounded-full border px-3 py-1 text-xs hover:bg-muted">{suggestion}</button>)}</div> : null}
      {pendingConfirmation ? <div className="border-t bg-card p-3 text-sm"><p className="mb-2">{pendingConfirmation.type === "unlike" ? agent.confirmLikeRemove : agent.confirmLikeAdd}{pendingConfirmation.websiteName ? ` ${pendingConfirmation.websiteName}` : ""}</p><div className="flex gap-2"><Button size="sm" type="button" onClick={() => void confirmLike(pendingConfirmation)} disabled={loading}>{agent.confirm}</Button><Button size="sm" type="button" variant="outline" onClick={() => setPendingConfirmation(null)} disabled={loading}>{agent.cancel}</Button></div></div> : null}
      {(actionStatus || notice) ? <div className="border-t px-3 py-2 text-xs text-muted-foreground">{actionStatus || notice}</div> : null}
      <form className="flex gap-2 border-t p-3" onSubmit={(event) => { event.preventDefault(); void sendMessage(input); }}><Input value={input} onChange={(event) => setInput(event.target.value)} placeholder={agent.placeholder} aria-label={agent.placeholder} /><Button type="button" size="icon" variant="outline" onClick={listening ? stopListening : startListening} aria-label={listening ? L.stopListen : L.listen} title={listening ? L.stopListen : L.listen}>{listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</Button><Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label={agent.send} title={agent.send}><Send className="h-4 w-4" /></Button></form>
    </section>
  );
}

function BadgeText({ children }: { children: React.ReactNode }) { return <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[9px] text-primary-foreground">{children}</span>; }
