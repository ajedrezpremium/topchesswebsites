# DECISIONS · TopChessWebsites V1.0

Decisiones razonables tomadas donde el megaprompt no fija detalle. No se piden confirmaciones intermedias.

## Producto / scope

- **Nombre proyecto:** `topchesswebsites`; **app:** `TopChessWebsites`; **agente:** `Top Chess IA`.
- **Proyecto:** `TopChessWebsites · Web Agéntica 360 · Proyecto Demo V1.0 Gratuito`.
- **Producto agency:** `Chess AI Agency` (solo footer `© 2026`); el agente no expone motor ni marca interna. Documento de referencia leído en `C:\Users\param\Documents\CHESS AI AGENCY`. No se copia su contenido ni se commitea.
- **Lema obligatorio** header/footer y metadatos: `Chess websites for Chess lovers`.
- **Demo gratuita coste 0 € objetivo:** no se introducen servicios de pago; Vercel Hobby + Supabase Free + AI free tiers si el usuario configura claves. No se promete coste 0 absoluto de proveedor si límites/políticas cambian.
- **No se crea repo GitHub remoto, no se despliega Vercel, no se provisiona Supabase** sin credenciales/autorización. Se genera repo local + código desplegable + guía. No se inventa URL demo ni credenciales.

## Stack

- Next.js App Router + TypeScript + Tailwind + shadcn/ui (Radix).
- Supabase Postgres + RLS + Auth + Storage + Realtime + pgvector; no usar Supabase Edge Functions porque Next API routes cubren cron/verificación/AI en V1.
- Vercel `vercel.json` crons; pg_cron opcional.
- GitHub Actions CI.
- Zod validation; server actions + route handlers; no confiar cliente.
- Vitest + pgTAP + Playwright E2E + axe + Lighthouse CI.

## i18n

- Rutas `/en` (oficial/por defecto), `/es`, `/fr`, `/pt`, `/de`; **no** `next-intl`, implementación ligera propia por menos dependencias.
- `descripción multi-idioma`: `description_i18n` `{es,en,fr,pt,de}`. Website categories/sections `name_i18n` (es/en + fr/pt/de opcionales).
- Content legal EN/ES/FR/PT/DE mínimo; textos admin partial.
- `MAX_LIKES_PER_USER=10`, configurable app env + DB `app_settings`. Realmente el trigger lee DB `app_settings`, no env cliente. Para cambiar DB `app_settings`. `.env` documenta valor.

## Ranking

- Ranking **infinito** 1..N con paginación; no lista cerrada. Las 100 Founders son solo seed inicial.
- Nuevas webs entran por propietarios y pasan por la cola de moderación (`pending` = lista de espera); admin aprueba.
- `snapshot_rankings` diario conserva el histórico y la variación de posición.
- `likes_count DESC`, `traffic_rank ASC NULLS LAST` (desempate de popularidad), `name ASC` (alfabético). El megaprompt pide empate antigüedad; el usuario pidió popularidad y después alfabético.
- `position` `row_number` no `rank`, empates no comparten posición; orden total.
- Orden de `position` (0016): `likes_count DESC`, `traffic_rank ASC NULLS LAST` (popularidad como desempate), `name ASC` (alfabético).
- `position_change` `previous_position - current_position`; positivo ▲ subida, negativo ▼ bajada. `position_change=null` si no hay snapshot de hace 7 días.
- `position_7d` y `position_change`. `rank_snapshots` uno por web/día. Snapshot diario.
- `likes_week`, `likes_month`, `visits_count`.
- Filtros permitidos; `sort` whitelist; pagination `page/pageSize`, infinite “Cargar más”.
- Realtime actualización re-fetch en cambios `websites`, `likes`. No se actualiza directamente por datos no verificados.
- Sort `sections`, `language`, `description`, `url`, `status`, `category`, `country`, `change`, `created_at`, `name`, `likes`, `likes_week`, `position`.

## Votación

- Toggle like. Requiere auth.
- PK `(user_id,website_id)`.
- Email confirmado obligatorio para votar: comprobación en app y trigger DB `likes_check_identity` (0015); cuentas sin confirmar reciben `EMAIL_NOT_CONFIRMED`.
- DB check `check_like_limit`; no depender de frontend. `likes_count` trigger.
- `check_like_limit` error `MAX_LIKES_REACHED`, `ALREADY_LIKED`, `RATE_LIMITED`.
- Rate limit básico DB `recent_likes >=30/min`; app route rate limit agente. Anti-Sybil: email confirmado obligatorio (app + trigger DB). No anti-Sybil completo V1.
- Conteo nuevas cuentas / ráfagas básico no convierte en fraude proof; roadmap anti-abuso.
- **No permitir auto-like si no verificado**: verified es propiedad, no necesaria para votar web aprobada.
- No permitir votar web pending/rejected/spam por RLS + query.
- Cuentas nuevas pueden votar si admin aprueba web; no mínimo antigüedad para no romper tests; abuso documentado.

## Websites / verification / moderation

- URL canonical `normalizeUrl`; domain lower + strip `www`; duplicate `domain`.
- País ISO 3166-1 alpha-2; languages codes; sanitización.
- Logo max 1 MB; solo raster PNG/JPEG/WebP (0014 desactiva SVG: puede contener contenido activo desde bucket público).
- Owner insert pending + unverified. Owner no puede self-approve, self-verify, likes_count, owner_id, status.
- `protect_website_fields`, `prepare_website_insert`, `reset_verification_on_domain_change`.
- Owner `archive`/delete policy V1; app owner form archive not wired, admin archive + DB delete policy.
- Admin no auto-creación; `profiles.role='admin'`.
- `promote_owner`.
- Verification token random 18 bytes.
- Verification checks homepage `<meta name="topchesswebsites" content="TOKEN">`, `/.well-known/topchesswebsites.txt`, DNS TXT `_topchesswebsites.domain`.
- `verification_method` DB enum permite `meta`, `well-known`, `dns`. Seed admin usa `meta`.
- Verification `verified_at`.
- URL fetch SSRF guards `assertSafeExternalUrl`, `isPrivateHostname`, timeout. DNS rebinding / redirect-to-private IP cubierto por `lib/safe-fetch.ts`: resuelve DNS, bloquea rangos privados y revalida cada redirect.
- Automatic checks best-effort.
- `fetchSafeText`, `checkMeta`, `checkWellKnown`, `checkDns`.
- Verification failure messages don't reveal token to non-owner; owner panel shows token.
- AI suggestions never assert verification.

## AI Agent

- `runAgent`.
- Tool schemas.
- Confirmation type `like/unlike`.
- **No promoción externa**; tools only directory.
- **No inventar webs**; `match_embeddings` + `fetchRanking`.
- `retrieveRagContext`.
- RAG embeddings dimension **768**; `GEMINI_EMBEDDING_MODEL=gemini-embedding-001`. Other provider embeddings can insert matching vectors.
- Groq + OpenRouter + Gemini order by task; timeout + retry + fallback.
- Defaults verified in this environment: Groq `openai/gpt-oss-120b`, OpenRouter `openrouter/free`, Gemini `gemini-flash-lite-latest`. Free model pools include `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`, OpenRouter `:free`, `gemini-2.5-flash-lite`, etc.; `AI_ROTATION=true`, automatic per-provider/model fallback. Provider model names may change; env overrides.
- No provider keys → offline agent, clearly `provider=offline-directory`, not claiming external AI.
- Secrets/prompts hard guardrails + output `redactSecrets`.
- Agent rate limit.
- Agent persistence local `localStorage`, DB `agent_*`; `conversationId`.
- **Voice:** browser TTS/STT, female/male. No cloud voice cost.
- **Card:** expanded/minimized/open + persisted.
- **Share:** native + social links + copy.
- **Streaming:** SSE `/api/ai/chat/stream`, V1 widget uses `/api/ai/chat`.
- `submit_website` action only prepares form; no silent creation.
- `like/unlike` action requires explicit confirmation; toggle API rechecks.

## SEO / legal

- `generateMetadata`, canonical, alternates, OG, Twitter, JSON-LD `ItemList`, `WebSite`, `SearchAction`, `BreadcrumbList`, `WebPage`.
- dynamic sitemap + robots.
- SEO category pages not built V1; filters use query params.
- Accesibilidad axe WCAG A/AA sin violaciones serias (verificado); rendimiento móvil Lighthouse pendiente de optimización (>90 objetivo).
- Legal templates not legal advice. `NEXT_PUBLIC_LEGAL_OPERATOR`, `NEXT_PUBLIC_LEGAL_CONTACT_EMAIL`.
- No advertising; essential auth + local preferences; visits hashed session.
- `CSP` y cabeceras de seguridad aplicadas en `next.config.ts` (nosniff, DENY frame, referrer, permissions, HSTS). `script-src` mantiene `'unsafe-inline'` por los scripts inline de Next/tema; endurecer con nonce es roadmap.

## Seed

- `scripts/seed-founders.ts`.
- `seed/founders.json`.
- `canonicalDomain`, `canonicalUrl`, `truncate140`.
- **No invented webs.** Candidate URLs checked; replace rejected.
- `verifyUrl` HEAD + GET fallback; timeout; user-agent; reachable statuses.
- **ChessMetrics** from megaprompt removed from Founders insert if domain doesn't verify; note README.
- `founders.verified.json` generated only with `--write-verified`.
- `SEED_SKIP_URL_VERIFICATION` test-only.
- No logos invented; `logoUrl=null`.
- No verified domain check ownership for Founders; `verified=true` means admin-seeded Founders List per megaprompt, `verification_method='meta'` technical placeholder; `verified_at`. Future improvement separate `verified_source`.
- Seed `owner_id=null`.
- `created_at` default now; Founders verified admin votes 0.
- `description_i18n` es/en ≤140; not full editorial claims.

## Cron / visits / stats

- `recordVisit`.
- `session_hash`, referrer, locale, country.
- `snapshot_rankings`.
- `check-links`.
- `CRON_SECRET`.
- Vercel Hobby schedule `daily`.
- `last_checked_at`, `is_down`, `last_http_status`.
- `moderation_log`.

## Git / repo

- Repo intended `topchesswebsites`.
- Atomic commits locally if `git` available; no remote push.
- `.env*` ignored except `.env.example`; no secrets in commit.
- `DECISIONS.md`, `docs/final-report.md`, `AGENTS.md` scaffold.

## Ambigüedades resueltas

- `visitor` no tiene profile; `user` auth no voto + no web; `owner` auto-promote; `admin` manual.
- `pending` web oculta pública pero propietario puede ver; `verified` no equivale `approved`.
- `novedades` = created_at últimos 7 días.
- `más votadas esta semana` = `likes_week`, likes activos creados últimos 7 días; no tracking histórico de unlike si like posteriormente retirado.
- `visits` contador total, no uniques; session_hash disponible para uniques.
- `logo` por defecto avatar categoría.
- `YottaChess` canonical check; replazos documentados si URL no verifica.
- Voices: `en-US`, `es-ES`, `fr-FR`, `pt-PT`, `de-DE`; fallback browser voices.
- `formatPositionChange` `– 0`, `–` sin snapshot.
- `categorySlug` `analizar-ia`, `ninos`, etc.
- `Donate/paid` no incluido.


## Tráfico web (mix de 5 listas gratuitas)

- Alexa fue descontinuado; el mix usa listas Top 1M reproducibles: Tranco, Majestic Million y Cisco Umbrella (descarga libre) + Cloudflare Radar y Open PageRank (API gratuita con clave opcional).
- Rango compuesto = media geométrica de los rangos disponibles por dominio; el desglose por lista se guarda en `traffic_sources` y la UI muestra n/5.
- El ranking público sigue ordenado solo por votos; traffic_rank es informativo y solo ordena con sort=traffic explícito.
- 56/100 Founders en las listas Top 1M con el mix de 3 listas sin claves (hasta 5 con claves); el resto se muestra sin rango, nunca con visitas inventadas.
- Botón del agente: círculo PRO sin texto visible, tooltip Top Chess IA; nombre accesible Top Chess IA PRO.
- Portada tipo 2700chess: hero compacto, podio Top 3, filtros y tabla completa inmediatamente visible.
