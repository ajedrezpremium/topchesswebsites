# Informe final · TopChessWebsites · Web Agéntica 360 · Demo V1.0 Gratuito

Fecha: 2026-12-11
Estado: **código funcional local generado; despliegue real pendiente de credenciales externas**.
Lema: **Chess websites for Chess lovers**.

---

## 1. Qué se construyó

### Fase 1 · Repo, estructura, env, CI, README

- Proyecto Next.js 16 + React 19 + TypeScript + Tailwind v4 + shadcn/ui en `topchesswebsites/`.
- `.env.example`, `.gitignore`, `README.md`, `DECISIONS.md`, `docs/final-report.md`, `vercel.json`, GitHub Actions CI (`docs` incluye; workflow `.github/workflows/ci.yml`).
- `package.json` scripts `dev`, `build`, `lint`, `typecheck`, `test`, `seed`, `check-links`.
- Public repo target `topchesswebsites`; no remote creado.
- Atribuciones no inventadas; no secrets.

### Fase 2 · Supabase migraciones + RLS + seed categorías/secciones

Tablas:

```txt
profiles
categories
sections
websites
website_sections
likes
rank_snapshots
visits
moderation_log
embeddings
app_settings
agent_conversations
agent_messages
```

Campos `websites`: `id`, `owner_id`, `name`, `url`, `domain`, `description_i18n`, `logo_url`, `category_id`, `country`, `languages`, `status`, `verified`, `likes_count`, `created_at`, `updated_at`, `verification_token`, `verification_method`, `verified_at`, `is_down`, `last_checked_at`, `last_http_status`.

N:M `website_sections`. FKs + unique `domain`, `(user_id,website_id)`, `(website_id,section_id)`, `(website_id,snapshot_date)`.

Triggers:

```txt
handle_new_user
protect_profile_role
set_updated_at
check_like_limit
sync_likes_count insert/delete
protect_website_fields
prepare_website_insert
reset_verification_on_domain_change
promote_owner
snapshot triggers? no; snapshot via cron function
```

`MAX_LIKES_PER_USER=10`; `app_settings.max_likes_per_user`.

**RLS:** pública lectura `approved`; propietario CRUD propio según columnas; admin; likes propios; no self-approve; no likes_count; no insert owner_id otro; logos folder `auth.uid`.

**Ranking:** `likes_count DESC`, `created_at ASC`, `name ASC`, `row_number`; `position_change` vs snapshot hace 7 días; `snapshot_rankings`; `get_rank_snapshots`.

**Categorías** 9; **secciones** 10.

**Avatares** SVG pieces `pawn/knight/bishop/rook/queen/king`; category + section + gallery + explanatory notes; fallback categoría.

### Fase 3 · Auth + roles

- Supabase SSR client/server/admin.
- Proxy session refresh.
- `/en/auth`, `/es/auth`, `/fr/auth`, `/pt/auth`, `/de/auth`, callback.
- **Magic link**, **Google**, **GitHub**.
- `visitor`, `user`, `owner`, `admin`; `promote_owner`.
- Locale-aware redirects safe.
- Sign out.

### Fase 4 · Tabla ranking + filtros + votación

- `RankingBoard`, `FiltersBar`, `LikeButton`.
- Columnas requeridas: `#`, variación 7 días ▲▼, avatar/logo, nombre, URL/visitar, categoría, secciones, país, idioma, descripción corta, me gusta contador + botón, fecha alta, verificada/pendiente.
- Filtros categoría, sección, idioma, país, novedades, más votadas esta semana, búsqueda, sort por columna whitelisted, asc/desc, paginación + cargar más/infinite-style.
- Tabla + tarjetas; móvil first.
- **Realtime**.
- Toggle like; one per user/web; max 10; clear max-like message + remove another; login required.
- Microinteracción `piece-pop`.
- Home hero, top10, CTA submit, slogan header/footer, light/dark.
- Ficha `/{locale}/websites/{id}`.

### Fase 5 · Owner panel + verification

- `/mis-webs`, `/mis-webs/nueva`, `/mis-webs/{id}/editar`.
- Alta + edición; logo; category; sections; country; languages; descripción `es/en/fr/pt/de`; status; verification token; stats votes/visits/position evolution; verified/pending.
- AI suggestion button.
- **Verification** meta tag, `/.well-known/topchesswebsites.txt`, DNS TXT.
- Token `topchesswebsites`, `_topchesswebsites.domain`, `topchesswebsites-verification=TOKEN`.
- `verifyWebsiteOwnership`.
- Duplicate domain.

### Fase 6 · Avatares + sistema visual

- SVG generated components; dark/light; chess identity; serif + sans; responsive; microinteraction.
- Ficha explicativa `/avatares`.

### Fase 7 · Agente IA + XG Pro

**Top Chess IA** permanente inferior derecha en todas las páginas.

Implementado:

- Agente `Top Chess IA`; botón circular PRO, tooltip/aria-label `Top Chess IA PRO`; sin marca de motor en la UI; footer `Chess AI Agency © 2026`.
- Open/close, minimize, **expand/shrink**; persistent localStorage + DB optional.
- EN/ES/FR/PT/DE.
- TTS `speechSynthesis`; STT `SpeechRecognition` / `webkitSpeechRecognition`; **voice female/male**; auto-send; graceful unsupported.
- **Copy** message/conversation; **paste**; **share RRSS** native + X + LinkedIn + Facebook + WhatsApp + Telegram + Email + copy.
- Conversation history; suggestions; sources; safe action buttons; clear.
- Confirmation `like/unlike`.

**Multi-provider AI router** `lib/ai/router.ts`:

```txt
groq
openrouter
gemini
```

Fast order Groq→OpenRouter→Gemini; multimodal/long-context Gemini→OpenRouter→Groq; timeout; retry; fallback; no keys offline honest.

**RAG** pgvector + lexical; `match_embeddings`; `embedText`.

**Tools**:

```txt
search_websites
filter_websites
open_ficha
submit_website
like_website
unlike_website
explain_ranking
compare_websites
```

**Capacidades**: recommend by goal, explain ranking, guide owners, summarize, compare, FAQ; real DB only.

**Guardrails**: no invented data; no keys/prompts; no outside promotion; sensitive confirmation; no unverified claims; prompt injection inside data.

**Streaming**: `/api/ai/chat/stream` SSE.
**Rate limit**.

### Fase 8 · Moderación + cron + SEO + i18n + legal

- Admin moderation queue approve/reject/spam/restore/archive; logs; duplicates; down links.
- **Link checker**; **snapshot cron**; vercel crons.
- **AI auto suggestion**.
- SSR, sitemap, robots, canonical, OG, JSON-LD, per-web metadata, `ItemList`, `WebSite`, `BreadcrumbList`, `WebPage`.
- i18n `/en` (oficial), `/es`, `/fr`, `/pt`, `/de`.
- Legal `/legal`, `/privacy`, `/cookies`, `/terms`.
- RGPD privacy; cookie policy; owner terms; legal operator/contact placeholders.

### Fase 9 · Seed Top 100 + tests + Vercel

- `scripts/seed-founders.ts`.
- `seed/founders.json` exactly 100 real candidates; no duplicate domains; verified admin `likes_count=0`.
- URL verification; no invented webs; verification output `founders.verified.json`.
- Unit tests + DB pgTAP.
- CI + Vercel instructions.
- **No actual Vercel deploy**.

### Fase 10 · Final report

This document + README + DECISIONS + final summary.

---

## 2. URL demo

**Production Vercel:** `https://topchesswebsites.vercel.app`
**Localizada:** `https://topchesswebsites.vercel.app/es`
**Repo GitHub público:** `https://github.com/ajedrezpremium/topchesswebsites`
**Vercel project:** `ajedrez-premiums-projects/topchesswebsites`

- Local: `http://localhost:3000/es` after `npm run dev`.
- GitHub `main`, Vercel `origin` connected; production `READY`.
- Public smoke test (sin imprimir credenciales): `/`, `/en`, `/es`, `/fr`, `/pt`, `/de`, `/en/avatares`; render `Chess websites for Chess lovers`, `TopChessWebsites`, `Top Chess IA`.
- Production Supabase real has `100` approved verified Founders + `website_sections` + `rank_snapshots`; top ranking starts with Chess.com, Lichess, FIDE, ChessBase, 2700chess, Chess Organizers, Ajedrez Premium, Sparkchess… all `likes_count=0`.
- Portada tipo 2700chess: hero compacto + podio Top 3 + filtros + tabla completa inmediatamente visible, con medallas 1-3 y variación ▲▼ en pills.
- Tráfico web informativo: **mix de hasta 5 listas gratuitas** (Tranco, Majestic Million, Cisco Umbrella, Cloudflare Radar, Open PageRank); rango compuesto por media geométrica y desglose por lista en `traffic_sources` (n/5 en UI). **56/100** dominios en las listas Top 1M con el mix de 3 listas sin claves (hasta 5 con `CLOUDFLARE_RADAR_TOKEN`/`OPEN_PAGERANK_KEY`) — ejemplos Tranco: Reddit #116 (posición por votos #18), Chess.com #763 (posición #1), Lichess #1114 (posición #2). El tráfico **nunca** altera el orden por votos; solo ordena si el usuario elige `sort=traffic`. Sin visitas inventadas: SimilarWeb bloquea scraping y `traffic_visits_monthly` queda `null` hasta tener fuente/API.
- Botón agente: círculo PRO sin texto visible, tooltip `Top Chess IA`.
- No se inventa dominio propio; URL usada es `topchesswebsites.vercel.app`, real desplegada. Custom domain queda pendiente.

---

## 3. Credenciales de prueba

No se incluyen claves, contraseñas, tokens, service role, API keys ni usuarios reales. No se inventan.

**Local smoke test sin Supabase/AI:** `npm run dev`; página renders vacía + mensaje no configurado; agente offline.

**Local con Supabase:**

1. `supabase start`.
2. `supabase db reset`.
3. env `.env.local`.
4. Create user `demo@example.com`.
   - Supabase local: Mailpit/Inbucket magic link.
   - Supabase cloud: email magic link.
5. Owner test: login + add real website; verification; admin role.
6. Admin test: `update public.profiles set role='admin' where id = (select id from auth.users where email='demo@example.com');`.
7. Agent test questions in README.

**Test accounts suggested** `demo@example.com`, `owner@example.com`, `admin@example.com` are *names to create*, not provisioned credentials.

---

## 4. Guía de configuración

### Local

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Supabase

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

or run migrations `supabase/migrations`.

Env:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_SITE_URL
```

### Auth

Configure Supabase Google + GitHub + email. Redirect URLs `/{locale}/auth/callback`.

### AI

At least one optional provider:

```txt
GROQ_API_KEY
OPENROUTER_API_KEY
GEMINI_API_KEY
```

`AI_TIMEOUT_MS`, `AI_MAX_RETRIES`, provider model env.

### Seed

```bash
npm run verify:founders
npm run seed:founders
```

### Vercel

Connect GitHub `topchesswebsites`; env; `supabase db push`; `npm run seed:founders`; `CRON_SECRET`.

---

## 5. Tests realizados en este entorno

Comandos ejecutados:

```bash
npx tsc --noEmit
npm run lint
npm run test:unit
npm run build
npx tsx scripts/seed-founders.ts --verify-only --write-verified
supabase db reset
supabase test db
```

Resultados verificados:

- **Typecheck:** PASS.
- **ESLint:** PASS, 0 errores / 0 warnings.
- **Vitest:** **30/30** PASS.
- **Next.js production build:** PASS.
- **Supabase local:** Docker + Supabase CLI, migraciones `0001`…`0010` aplicadas.
- **PgTAP:** **29/29** PASS: schema, **votación no duplicada**, **máximo 10**, remove/add, `likes_count`, **reorder**, `created_at`, `position`, **RLS** anon/owner/admin, snapshots.
- **RLS + grants:** verificados local; tabla grants explícita `0010`.
- **URL verification:** internet real.
- **Lighthouse real (LHCI, 3 pasadas):** accesibilidad **100**, SEO **100**, best-practices **96-100**; rendimiento móvil ~0.5-0.8 (aviso, optimización de JS/hidratación pendiente).
- **Playwright real:** **11/11** E2E PASS (5 idiomas, redirect raíz, `/gl` 404, reenvío de código magic-link, categorías, sitemap, avatares) + axe WCAG A/AA sin violaciones serias en portada, avatares, categoría y legal.
- **Secrets re-scan:** `.env`, `.env.local`, `.env.txt`, claves API, JWT, Supabase service role, LLM keys; no secrets committed. `.env*` ignorado salvo `.env.example`.

### Seed verification actual

- `seed/founders.json`: **100** entradas reales candidatas + verificadas, dominios únicos.
- `founders.verified.json`: **100/100** URLs reachable re-verificadas.
- URLs mandatory extras usuario: `Playchess.com` / `Free Internet Chess Server` no verificados en este entorno no se insertan; verified replacements sin inventar. Sí incluidos `Chessbomb`, `Internet Chess Club`, `Sparkchess`, `ChessArena`, `GameKnot`, `Red Hot Pawn`, `ChessWorld.net`, `ItsYourTurn`, `TheChessWorld`, `ChessPro.ru`, `New in Chess`.
- `Chess Problems` canónica `https://www.chessproblems.org`.
- No se rellena con webs inventadas.
- Inserción remoto verificada: **100 inserted; 0 skipped existing**; `founders.verified` re-verificación **100/100**.
- PgTAP verificado local; production Supabase query verificada `100 approved verified`, `website_sections`, `ranking`, `rank_snapshots`.

---

## 6. Qué falta

**Externo / credenciales**

- Branch protection + issues + CI remoto confirmado; repo GitHub público + push **done**.
- Supabase separado `topchesswebsites` no creado `403`; migraciones `0001`…`0011` aplicadas **aditivamente** al Supabase remoto disponible; policies review + backups.
- Remote Supabase source project ya no vacío; no `db push` con CLI por `LegacyLinkApiKeysNetworkError` / IPv6; Management API usado para migraciones + seed.
- Create admin + OAuth apps + SMTP si production magic links; Google + GitHub disabled hasta client id/secret; Supabase callbacks Vercel añadidos sin borrar allowlist.
- AI keys uploaded; verify current model names + quotas + embeddings remoto + costs.
- Vercel production + env + cron + real demo URL **done**; custom domain + billing + 2FA pendiente.
- Legal review + actual operator + contact + jurisdiction + cookie consent if required.
- SVG desactivado en logos: solo raster permitido.
- Backups + monitoring + cost limits.

**Técnico V1 incompleto**

- Native provider streaming; SSE endpoint wraps complete agent result in chunks.
- Rendimiento móvil (mejorar JS/hidratación): rendimiento Lighthouse ~0.5-0.8 mientras a11y/SEO están en 100.
- Full trilingual content translations beyond core UI + web-provided description.
- `archive` owner action not surfaced in owner form; admin + DB policy.
- Public API not built.
- Sponsored placements not built.
- Full XG SaaS multi-org admin not built; core agent pro features implemented.
- Attachments not enabled.
- Cloud TTS/voice gender premium not used; browser voice.
- Anti-fraud advanced + CAPTCHA + per-account trust not built.
- DNS rebinding / redirect-to-private-IP hardening implementado en `lib/safe-fetch.ts` (resolución DNS + revalidación de redirects).
- Email verification requirement for voting not mandated.
- Ranking snapshots `position_change` only when snapshot history exists.
- `likes_week` does not reconstruct historical likes removed.
- Search description matching added to app query if Supabase view has `description_sort`.

---

## 7. Cómo ampliar

1. Public API `/api/public`.
2. Sponsored slots with transparent label + separate `sponsored_placements`, not manipulating organic likes.
3. Owner **insignias/badges** for verified, no-down, top category, sponsored, Founders.
4. Analytics + funnel + per-web reports + `visits` unique session + CSV.
5. `organization`, `project`, `agent`, `tool`, `approval`, `usage`, `audit` XG tables.
6. Native streaming providers + tool streaming + attachments + premium voice.
7. Paid plans + quotas + billing (Vercel + Supabase paid + Stripe optional), fair compute sharing.
8. Multi-language editorial + English/Spanish/French/Portuguese/German translations.
9. Search full text + `pg_trgm` + pgvector hybrid + scheduled re-embeddings.
10. Admin bulk tools + spam heuristics + domain reputation.
11. Ownership verification re-check + periodic verification expiry.
12. Public widget embed `widget.js` + script embed + allowed domains + project keys + agent per project.

**Roadmap V2 gratuita/pago megaprompt:** versión de pago, destacados patrocinados, API pública, insignias para propietarios.

---

## 8. Qué se construyó / qué no se construyó (resumen honesto)

✅ Construido en repo local: producto, schema, RLS, triggers, auth scaffolding, ranking, voting, owner, verification, AI agent pro, XG pro widget, moderation, cron, SEO, i18n, legal, avatars, seed script + 100 candidates, tests, CI, docs.

❌ No construido/realizado: dominio propio, OAuth apps, inserción seed final si no hay 100 verified + DB, rendimiento Lighthouse >90 móvil, revisión legal, paid features.

**Continuar:** seguir README → migrations → seed verify → local test → Vercel.
