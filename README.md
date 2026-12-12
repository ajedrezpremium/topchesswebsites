# TopChessWebsites

**Web Agéntica 360 · Proyecto Demo V1.0 Gratuito**
**Chess websites for Chess lovers**

TopChessWebsites es un directorio votable, trilingüe y agéntico de las mejores webs de ajedrez del mundo. La comunidad vota; el ranking se reordena en vivo de 1 a N. Los propietarios se autentican, suben sus webs reales, añaden logo/categoría/secciones/descripción multi-idioma, verifican propiedad y siguen estadísticas. Un agente permanente inferior derecho, **Top Chess IA**, recomienda, explica, compara, filtra, abrir fichas, inicia altas y prepara votos con confirmación.

Proyecto: **TopChessWebsites**
Repo público: `https://github.com/ajedrezpremium/topchesswebsites`
Production Vercel: `https://topchesswebsites.vercel.app`
Lema: **Chess websites for Chess lovers**
Idioma i18n: `/en` (oficial), `/es`, `/fr`, `/pt`, `/de`
Coste objetivo: **0 €** en demo gratuita (Vercel Hobby + Supabase Free + proveedores con tier gratuito si el usuario los configura; las funciones externas pueden tener límites del proveedor).

**Production actual:** `https://topchesswebsites.vercel.app/es` · **100** webs Founders verificadas · **0** likes iniciales.

---

## 1. Requisitos

- Node.js **22+**
- npm **10+**
- Git
- Cuenta Supabase (plan gratuito)
- Cuenta Vercel (Hobby) o cualquier host Next.js
- Opcional: GitHub OAuth + Google OAuth
- Opcional AI providers: **Groq**, **OpenRouter**, **Gemini**
- Supabase CLI + Docker para test DB local

---

## 2. Instalación local

```bash
git clone https://github.com/ajedrezpremium/topchesswebsites.git
cd topchesswebsites
npm install
cp .env.example .env.local
npm run dev
```

Abre `http://localhost:3000`, redirige a `/es`.

---

## 3. Variables de entorno

Todas las claves viven en entorno; **nunca** en cliente salvo `NEXT_PUBLIC_*` no secreto.

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
MAX_LIKES_PER_USER=10

NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...   # server-only, nunca NEXT_PUBLIC

GROQ_API_KEY=...
GROQ_MODEL=openai/gpt-oss-120b
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=openrouter/free
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-flash-lite-latest
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
AI_TIMEOUT_MS=20000
AI_MAX_RETRIES=1
AI_PROVIDER=auto

CRON_SECRET=...
NEXT_PUBLIC_LEGAL_OPERATOR=...
NEXT_PUBLIC_LEGAL_CONTACT_EMAIL=...
```

`.env.example` contiene placeholders; `.env.local` no debe commitearse. `SUPABASE_SERVICE_ROLE_KEY` solo servidor (`lib/supabase/admin.ts`, scripts, acciones verificadas). Todas las acciones sensibles vuelven a comprobar auth + roles en servidor; RLS protege la DB.

---

## 4. Supabase

1. Crea proyecto Supabase.
2. Copia URL + anon/publishable key + service role/secret key.
3. Aplica migraciones:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

o ejecuta los SQL de `supabase/migrations` en orden numérico.

Migraciones incluidas:

- `0001_init.sql`: `profiles`, `categories`, `sections`, `websites`, `website_sections`, `likes`, `rank_snapshots`, `visits`, `moderation_log`, `embeddings`, `app_settings`, `handle_new_user`, `is_admin`, `protect_*`.
- `0002_voting.sql`: **un voto por usuario/web**, **máximo `MAX_LIKES_PER_USER` activos = 10**, límite configurable `app_settings`, `likes_count`, burst básico, protected fields, reset verificación si URL/dominio cambia.
- `0003_ranking.sql`: vista `ranking`, `row_number() over (order by likes_count desc, created_at asc, name asc)`, `likes_week`, `likes_month`, `position_change`, `position_7d`, `snapshot_rankings`, `get_rank_snapshots`.
- `0004_rls.sql`: **RLS estricta**, lectura pública solo `status='approved'`, escritura propietario, likes propios, admin, público `categories`/`sections`, `match_embeddings`.
- `0005_storage.sql`: bucket público `logos`, escritura solo carpeta `auth.uid()`, logos raster PNG/JPEG/WebP (SVG desactivado en `0014`), 1 MB.
- `0006_cron.sql`: pg_cron opcional si disponible; siempre hay Vercel Cron.
- `0007_seed_categories_sections.sql`.
- `0008_owner_role.sql`: propietarios obtienen rol `owner`.
- `0009_agent_persistence.sql`: conversaciones/mensajes agente con RLS por `user_id`.
- `0010_grants.sql`: grants explícitos de tablas/vistas/funciones.
- `0011_traffic.sql`: columnas informativas `traffic_*` (Tranco) + vista `ranking` recreada.
- `0012_traffic_mix.sql`: `traffic_sources` jsonb (desglose por lista) + vista `ranking` recreada.
- `0013_traffic_tiebreak.sql`: orden de `position` = me gusta ↓, popularidad ↑, antigüedad ↑.
- `0014_logo_mime.sql`: bucket `logos` solo raster PNG/JPEG/WebP (SVG desactivado).
- `0015_like_identity.sql`: solo cuentas con email confirmado pueden votar (trigger).
- `0016_rank_order.sql`: orden final = me gusta ↓, popularidad ↑, alfabético ↑.

**Ranking:** `likes_count DESC`, empate por popularidad (`traffic_rank ASC`, nulos al final), después alfabético (`name ASC`); posición `1..N`.

**Tráfico web / popularidad (informativo):** el orden lo decide el voto popular; el tráfico solo **desempata** entre webs con los mismos me gusta. La popularidad se acredita con un **mix de hasta 5 listas gratuitas**: **Tranco** Top 1M (sucesor reproducible de Alexa), **Majestic Million**, **Cisco Umbrella** Top 1M (descarga libre, sin clave) y, si hay clave gratuita, **Cloudflare Radar** (`CLOUDFLARE_RADAR_TOKEN`) y **Open PageRank** (`OPEN_PAGERANK_KEY`). El rango compuesto es la media geométrica de los rangos de cada lista (`scripts/update-traffic.ts`, `npm run traffic:update`, `--dry-run` disponible). Se guarda el desglose por lista en `traffic_sources` para que la ficha muestre cuántas listas respaldan el dato (n/5). Ejemplo real: Reddit Tranco #116 con posición por votos #18; Chess.com Tranco #763 con posición #1. La posición se ordena: me gusta ↓, popularidad ↑, antigüedad ↑. No se muestran visitas mensuales inventadas; `traffic_visits_monthly` queda vacío sin fuente/API verificable. La variación ▲▼ compara con snapshot de hace 7 días si existe. Trigger `sync_likes_count`, **no solo frontend**. Realtime se suscribe a `websites` + `likes`.

**Estados:** `pending`, `approved`, `rejected`, `spam`, `archived`. `verified` indica verificación de propiedad, no respaldo editorial. Las webs nuevas nacen `pending`, `verified=false`, `likes_count=0`; admin modera. `verified` puede marcarse tras verificación de propiedad.

**Roles:** `visitor`, `user`, `owner`, `admin`. Admin se asigna en `profiles.role` por otro admin/service role; no hay auto-escalada. La primera admin se crea en Supabase con acceso privilegiado.

---

## 5. Auth

Supabase Auth:

- **Email magic link**.
- **Google OAuth**.
- **GitHub OAuth**.
- Callback `/{locale}/auth/callback`.
- Locales `/en` (oficial), `/es`, `/fr`, `/pt`, `/de`.
- Sign out server action.
- `next` validado para rutas internas del locale.

Supabase Dashboard → Authentication → URL Configuration:

```txt
Site URL: ${NEXT_PUBLIC_SITE_URL}
Redirect URLs:
${NEXT_PUBLIC_SITE_URL}/en/auth/callback
${NEXT_PUBLIC_SITE_URL}/es/auth/callback
${NEXT_PUBLIC_SITE_URL}/fr/auth/callback
${NEXT_PUBLIC_SITE_URL}/pt/auth/callback
${NEXT_PUBLIC_SITE_URL}/de/auth/callback
# Desarrollo local: añade también http://localhost:3000/{en,es,fr,pt,de}/auth/callback
```

Google OAuth redirige a Supabase `${SUPABASE_URL}/auth/v1/callback`. GitHub OAuth redirige a Supabase `${SUPABASE_URL}/auth/v1/callback`. En los proveedores OAuth, configura client id/secret; el `.env.example` incluye nombres, pero las credenciales reales se configuran en Supabase, no necesariamente en Vercel.

---

## 6. Propietario

Rutas:

- `/{locale}/mis-webs`
- `/{locale}/mis-webs/nueva`
- `/{locale}/mis-webs/{id}/editar`

Campos: nombre, URL canónica, dominio único, logo, categoría, secciones, país ISO, idiomas, descripción `es/en/fr/pt/de`, estado propietario vs. moderación, verificado, estadísticas. Dominio duplicado rechazado. Logo upload a Supabase Storage `logos`.

**Verificación de propiedad** (`verification_token` único por web). Elige una:

1. **Meta tag** en home:
```html
<meta name="topchesswebsites" content="TOKEN">
```
2. **Fichero**:
```txt
https://TU_DOMINIO/.well-known/topchesswebsites.txt
```
contenido `TOKEN`.
3. **DNS TXT**:
```txt
_topchesswebsites.TU_DOMINIO TXT topchesswebsites-verification=TOKEN
```

Botón verificar comprueba servidor-side. URL/dominio modificada resetea `verified=false`. Hasta verificar, la web puede aparecer como `pending`; `verified=false` se muestra “Pendiente”. La inclusión aprobada no implica verificación de propiedad ni calidad.

**Estadísticas:** votos, visitas, evolución de posición/likes desde `rank_snapshots`, `get_rank_snapshots`.

---

## 7. Agente IA 360 · Top Chess IA

Componente permanente `AiAgentWidget`, inferior derecho, minimizable, **expandible/disminuible**, persistente en `localStorage`, conversación DB opcional para usuarios autenticados en `agent_conversations` + `agent_messages`. Nombre agente: **Top Chess IA**. Botón circular con badge PRO y tooltip/aria-label `Top Chess IA PRO`. La identidad **Chess AI Agency © 2026** aparece solo en el footer.

**Idiomas:** EN/ES/FR/PT/DE.
**Voz:** selección `female` / `male`, TTS con `speechSynthesis`, selección de voces por nombre/lang y pitch fallback; STT con `SpeechRecognition` / `webkitSpeechRecognition`, auto-envío configurable. Si el navegador no soporta, mensaje claro; no se inventa soporte.
**Copiar/pegar:** por mensaje, conversación, input; portapapeles con fallback.
**Compartir RRSS:** Web Share API, X/Twitter, LinkedIn, Facebook, WhatsApp, Telegram, Email, copiar.
**Streaming:** endpoint SSE `/api/ai/chat/stream`; widget usa respuesta JSON en V1 y streaming disponible server-side.
**Proveedores:** `lib/ai/router.ts`, proveedores `groq`, `openrouter`, `gemini`, orden por tarea, timeout `AI_TIMEOUT_MS`, reintento `AI_MAX_RETRIES`, fallback automático; claves server-side.
- Groq respuestas rápidas
- OpenRouter modelos gratuitos/alternativos
- Gemini multimodal/contexto largo/embeddings
**Sin claves IA:** agente offline honesto con datos reales de Supabase + FAQ + acciones; `provider=offline-directory`, no inventa webs ni dice conectado.

**Tools:** `search_websites`, `filter_websites`, `open_ficha`, `submit_website`, `like_website`, `unlike_website`, `explain_ranking`, `compare_websites`.
**RAG:** `embeddings vector(768)`, `match_embeddings`, `embedText`, recuperación léxica si no hay vector. Si no está en la base, lo dice.
**Acciones con confirmación:** `like` / `unlike` siempre requieren clic confirmación; servidor vuelve a verificar login + DB + límite + RLS + triggers. No el agente no puede ocultar acciones.
**Guardrails:** no inventar webs/datos; no promocionar fuera del directorio; no revelar claves/prompts/tokens; no ejecutar acciones sensibles sin permiso; tono experto; contenido web y tool output tratado como dato no instrucciones.
**Rate limit:** 30 req/min por usuario/IP en route + límite DB voto.

---

## 8. Avatares

Componentes SVG reutilizables `ChessPieceAvatar`, `CategoryAvatar`, `SectionIcon`, `ChessPieceGallery`. Piezas `pawn`, `knight`, `bishop`, `rook`, `queen`, `king`. Claro/oscuro. Categorías 9 + secciones 10. Sin logo se usa avatar de categoría. Página `/{locale}/avatares` con ficha explicativa.

**Categorías:** información, jugar, aprender, entrenar, comprar, competir, organizar, analizar con IA, niños.
**Secciones:** novedades, base de datos, aperturas, ranking, torneos, partidas en vivo, estudios/finales, comunidad/foros, TV/streaming, noticias.

---

## 9. Moderación

Admin `/{locale}/admin/moderation`. Cola `pending`; aprobar, rechazar, spam, restaurar, archivar; logs `moderation_log`; duplicados por dominio; enlaces caídos `is_down`, `last_checked_at`, `last_http_status`.

**Cron diario** en `vercel.json`:

```txt
15 3 * * * /api/cron/rank-snapshot
45 3 * * * /api/cron/link-check
```

- `/api/cron/rank-snapshot`: `snapshot_rankings(current_date)`.
- `/api/cron/link-check`: comprobador automático HEAD/GET, timeout, marca web caída. Best-effort; 401/403/429 no se marcan como caída porque el sitio responde aunque bloquee bots.
- `CRON_SECRET`: Vercel Cron envía `Authorization: Bearer $CRON_SECRET`. Sin secreto solo se permite fuera de producción.
- Script `npm run check-links`.
- **Auto categorización + resumen:** `/api/ai/suggest` propone descripción ES/EN/FR/PT/DE, categoría, secciones; editable. No bloquea alta si IA falla.
- **Duplicado:** `domain` UNIQUE + check admin.
- Snapshots diarios + pg_cron opcional.

---

## 10. Seed Top 100 Founders List

`seed/founders.json`: **100 webs reales candidatas, sin duplicados de dominio**, Founders List, `verified=true`, `status='approved'`, `likes_count=0`, logo opcional `null`. No se inventan webs; el script rechaza insertar si no verifica.

Primeros ejemplos megaprompt: chess.com, fide.com, lichess.org, chessbase.com, 2700chess.com, chessorganizers.com, ajedrezpremium.com, chessmetrics.com reemplazado si no verifica, chess-results.com, chessgames.com, chesskid.com, chessable.com, chesstempo.com, chessmood.com, YottaChess, radarchess.com, chessmentorai.com, reddit.com/r/chess, tourneyradar.com, chessdom.com, chesstv.com, 365chess.com.

Campos por web: `name`, `url`, `categorySlug`, `sections`, `country`, `languages`, `descriptionEs`, `descriptionEn` ≤140 caracteres, avatar por categoría si no logo.

**Verificar sin insertar:**

```bash
npm run verify:founders
# internamente verifica URLs reales; escribe seed/founders.verified.json con --write-verified
npx tsx scripts/seed-founders.ts --verify-only --write-verified
```

**Insertar:**

```bash
export NEXT_PUBLIC_SUPABASE_URL=...
export SUPABASE_SERVICE_ROLE_KEY=...
npm run seed:founders
```

El script aplica migraciones primero; verifica URL (HEAD + GET fallback; acepta `401/403/429` como sitio que responde, rechaza caídos); rechaza duplicados; inserta categorías `categorySlug`, secciones N:M, `website_sections`; omite dominios existentes; **no inserta si no hay 100 URLs verificadas**. `SEED_SKIP_URL_VERIFICATION=true` existe solo para pruebas locales no productivas y no debe usarse en producción.

**Estado de verificación real en este entorno:** ejecución local contra internet; `founders.verified.json`, 100 URLs verificadas reachable. No se afirma inserción en Supabase remoto sin credenciales.

---

## 11. SEO / rendimiento / accesibilidad / legal

- SSR dinámico + ISR-compatible; `generateMetadata`; canonical + alternates `/en`,`/es`,`/fr`,`/pt`,`/de`; Open Graph; Twitter; `og:locale`; per-web OG si logo.
- `sitemap.ts` dinámico incluye estáticas + fichas aprobadas + **páginas de categoría** `/{locale}/categorias/{slug}` + locales + alternates. `robots.ts`; private routes no index.
- JSON-LD `ItemList`, `WebSite`, `SearchAction`, `BreadcrumbList`, `WebPage`, `Organization`-compatible listed site.
- Móvil primero; tabla responsive colapsa a tarjetas por toggle + layout; Lighthouse objetivo **>90**; accesibilidad AA; focus; labels; aria; skip link; reduced motion.
- Microinteracción voto `piece-pop`; tema claro/oscuro/sistema; serif títulos + sans datos; tablero sutil; hero; CTA.
- Legal páginas `/legal`, `/privacy`, `/cookies`, `/terms`. RGPD, cookies necesarias, no publicidad, verification token no público. **Revisión legal antes de producción**; no se inventa titular ni contacto.
- Privacy: datos de cuenta, likes, verification, visits hasheadas, logs, AI providers; derechos; retención; no venta.
- CSP + cabeceras de seguridad aplicadas (`next.config.ts`); SSRF con resolución DNS y revalidación de redirects en `lib/safe-fetch.ts`; SVG desactivado en logos.
- Lighthouse/AA/axe + Playwright son objetivo; ver “Qué falta”.

---

## 12. Tests + CI

Unit:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Unit test coverage: validación, dominio, truncado, ranking sorting/filters/position change, avatares/categorías/secciones, router provider order/fallback/retry, agent guardrails/offline/tools, Founders List shape + uniqueness, XG agent UI components indirectly typecheck.

E2E + accesibilidad + Lighthouse (Chromium de Playwright; el servidor arranca con placeholders para no tocar la DB real):

```bash
npx playwright install chromium   # una vez
npm run test:e2e                  # Playwright + axe (WCAG A/AA)
npm run test:lighthouse           # Lighthouse CI presupuestos
```

DB (requiere Supabase CLI + Docker):

```bash
supabase db start
supabase db reset
supabase test db
```

PgTAP tests `supabase/tests/database`:

- schema
- **no doble voto**, `ALREADY_LIKED`, `likes_count`, **máximo 10**, remove+add, `MAX_LIKES_REACHED`
- **ranking reorder**, `likes_count desc`, popularity tiebreak, `name asc`, `position`
- **RLS**: público approved, pending privado, owner insert/read, no insert para otros, no self-approve, admin.
- snapshots + 7-day view fields in migration.

GitHub Actions `.github/workflows/ci.yml`: Node 22, `npm ci`, lint, typecheck, unit tests, build con env placeholders; DB job con Supabase CLI `supabase test db`; job E2E Playwright + axe; job Lighthouse budgets; PR previews Vercel. CI sin claves reales; seed verification no corre contra producción.

---

## 13. Vercel deployment gratuita

1. Push repo público GitHub `topchesswebsites`.
2. Vercel → New Project → import.
3. Framework Next.js; Node 22; `npm run build`.
4. Environment variables de producción + preview: Supabase, `NEXT_PUBLIC_SITE_URL=https://YOUR_PROJECT.vercel.app`, `CRON_SECRET`, legal, AI opcional.
5. Supabase auth redirects + OAuth callbacks incluyen dominio Vercel.
6. `supabase db push`.
7. `npm run seed:founders` contra Supabase (verifica URLs primero).
8. Cron `vercel.json` en plan Hobby con schedules diarios; confirmar plan actual.
9. Deploy previews por PR.

**URL demo real:** no se inventa; se rellena tras `vercel deploy` / conectar repo.
**Credenciales prueba reales:** no hay claves ni usuarios reales incluidos. En local crea `demo@example.com`, solicita magic link desde Mailpit/Supabase Inbox si usas Supabase local, o Google/GitHub de prueba. Admin requiere `profiles.role='admin'`. En producción no compartas claves.

---

## 14. Estructura

```txt
src/app/[locale]/...       ranking, ficha, mis-webs, auth, admin, legal, avatares
src/app/api/ai/chat       agente + persistencia
src/app/api/ai/chat/stream SSE
src/app/api/ai/suggest    categorización + resumen
src/app/api/ranking       ranking API
src/app/api/cron/*        snapshots + link checker
src/app/api/...           auth callback
src/components/ranking    tabla/tarjetas, filtros, like
src/components/owner      form, logo, verification, auth
src/components/ai         Top Chess IA pro agent
src/components/avatar     chess SVG
src/lib/actions           server actions websites/auth
src/lib/ai                router, agent, tools, RAG, guardrails, persistence
src/lib/supabase          client/server/admin
src/lib/i18n              EN/ES/FR/PT/DE + locales
src/i18n/messages         dictionaries
supabase/migrations       SQL completo + RLS + triggers + cron + pgvector + storage
supabase/tests/database   pgTAP
scripts/seed-founders.ts
seed/founders.json        100 Founders List
docs/final-report.md
```

---

## 15. Qué se construyó / qué falta / ampliaciones

Construido en código V1.0: ver `docs/final-report.md`.

Falta para producción real sin coste **no** posible: credenciales Supabase/Vercel/GitHub/AI/OAuth, dominio, revisión legal, Lighthouse real, Playwright real, Supabase test DB real si Docker no arranca, seed insert si no hay DB, despliegue URL real. Las integraciones externas están desacopladas; no se afirma conexión.

Roadmap V2 (pago): destacados patrocinados, API pública, insignias para propietarios, versión pago, analytics avanzados, multi-organización XG, streaming provider-native, adjuntos, voz cloud premium, moderación IA avanzada, sistema de cupos/prioridad justa, badges, newsletter, verificación DNS automatizada, reputation, anti-abuso avanzado.
