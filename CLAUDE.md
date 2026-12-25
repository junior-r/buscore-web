# buscore-web — CLAUDE.md

Web application of **BusCore**, a multimodal study platform ("Second Brain") for Advanced Computer
Electronics: study repository, visual/auditory/interactive study views, admin/access portal, and
the protected APK download portal.

This is a **self-contained repository** (`buscore-web`). When checked out inside
`~/dev/bus-core/`, see `../CLAUDE.md` and `../PROJECT_PROPOSAL.md` (v3) for cross-repo context;
§x.y references point to that proposal.

---

## 1. Non-Negotiable Rules

1. **The backend is the only server this app talks to.** Same-origin `/api/*` (Cloudflare routes
   it to the backend). Never call Avra, OpenRouter, Ollama, workers or any AI service from the
   browser or from Next.js server code.
2. **No secrets in this repo or its bundles.** No API keys, tokens or internal URLs. Server
   components only forward the user's session cookie to the backend.
3. **Free-first, $0.** Only free/open-source libraries. No paid SaaS (analytics, auth, hosting).
4. **Strict FSD.** Layer and slice boundaries are enforced by Steiger in CI.
5. **Generated API client is read-only.** Types come from the backend's `contracts/openapi.json`;
   regenerate, never hand-edit.

---

## 2. Stack

| Concern | Choice |
|---|---|
| Framework | **Next.js 16 (App Router)**, React 19, TypeScript 5.9 strict, `output: 'standalone'` |
| Server state | **TanStack Query v5** + SSE-driven invalidation |
| API client | `openapi-typescript` + `openapi-fetch` (generated from backend contract, pinned in `contracts.lock`) |
| UI | Tailwind CSS 4 + own kit in `shared/ui` (Button, Card, Badge, Field, Notice, Skeleton…); icons `lucide-react` (ISC); fonts Host Grotesk + JetBrains Mono via `@fontsource-variable` (OFL, self-hosted for the CSP) |
| Forms / validation | React Hook Form + Zod |
| Diagrams | `mermaid` (Mermaid text), own SVG views (timing, interactive schematic/simulation via `@dagrejs/dagre`), `@xyflow/react` (concept map), 3D with `three` + `@react-three/fiber` + `@react-three/drei` (all MIT, lazy-loaded). DOT is not drawn on web yet |
| Audio | Native `<audio>` + `shared/ui` `Waveform` (canvas from the backend's `/peaks`, no extra dependency), MediaRecorder (push-to-talk) |
| Uploads | `tus-js-client` 4 (MIT; resumable, 16 MB chunks, fingerprints in localStorage) |
| i18n | `next-intl` 4 (MIT), es/en, no locale in URLs (see §4.2) |
| Architecture lint | **Steiger** (`@feature-sliced/steiger-plugin`); ESLint 9 with `eslint-config-next` |
| Tests | Vitest + Testing Library, Playwright, MSW |

---

## 3. Feature-Sliced Design with the App Router

Next.js reserves `app/` and `pages/`; FSD also has `app` and `pages` layers. Fix:

- **Root `app/`** = Next.js routing **only**. Route files are thin: import a page from
  `src/pages/*` and re-export it. No business logic, no data fetching beyond prefetch +
  `HydrationBoundary`.
- **Root `pages/`** exists **empty** with a `README.md`, so Next.js ignores `src/pages`.
- **FSD layers live in `src/`.**

```
web/
├── app/                      # Next.js routes (thin): (auth), (study), (admin), downloads
├── pages/README.md           # intentionally empty
└── src/
    ├── app/                  # FSD app: index.tsx composes providers; segments by purpose: query/, styles/
    │                         # (Phase 1+: sse/, i18n/, theme/). Steiger rejects a generic providers/ segment
    ├── pages/                # page compositions: dashboard, category, topic, session, concept,
    │                         # search, ask, review, downloads, admin-*
    ├── widgets/              # app-shell, knowledge-tree, session-player, concept-panel, concept-map,
    │                         # schematic-viewer, search-panel, ask-panel, review-deck, job-status-tray
    ├── features/             # auth, audio-upload, hybrid-search, voice-query, listen-tts, review-card,
    │                         # run-drill, jump-to-timestamp, manage-category/topic, invite-user,
    │                         # grant-access, retry-audio-job, apk-publish, apk-download
    ├── entities/             # user, category, topic, class-session, transcript, concept, schematic,
    │                         # study-card, audio-job, apk-release — each with api/ model/ ui/
    └── shared/               # api (generated client, error mapping), lib, ui (shadcn), config, i18n
```

**Import rule:** `app → pages → widgets → features → entities → shared`. Import only from lower
layers, and only through a slice's `index.ts` public API. No cross-imports between slices of the
same layer.

---

## 4. Data Fetching Rules

- Query keys are owned by entities (`audioJobKeys.detail(id)`, `conceptKeys.byTopic(topicId)`).
- **SSE first**: `src/app/sse/SseBridge.tsx` listens to `/api/v1/events` (event schemas in the
  backend's `contracts/events/`) and invalidates entity queries; on a closed stream it refreshes the
  session and reconnects with backoff. `shared/lib` `useSseConnected()` tells queries whether to poll.
- **Smart polling** only while SSE is down or for job views:
  - terminal states (`COMPLETED`, `FAILED_PERMANENT`, `CANCELLED`) → stop;
  - `WAITING_TRANSCRIPTION_API` → 30 s (show "Waiting for transcription service — resumes
    automatically");
  - `TRANSCRIBING_REMOTE` → 10 s; other active states → 3 s; never poll in the background.
  - The rule lives in `entities/audio-job` `pollInterval(state, sseConnected)` (unit-tested).
- Session: HttpOnly cookies; `shared/api` adds `X-CSRF-Token` to mutations and refreshes once on 401.
- Routes so far: `/` (recent sessions), `/sign-in`, `/upload` (needs `audio:upload`),
  `/sessions/[id]?t=<sec>` (waveform + player + transcript), `/search?q=` (hybrid: concept chips,
  ranked moments with the branches that matched, `degraded` notice), `/concepts`,
  `/concepts/[id]` (definition, cited moments, relations, values), `/admin/concepts` (review
  queue, `features/concept-review`) and `/admin/ai` (AI provider state and latest calls); admin
  links need `system:read`. Jobs keep polling after the transcript (INDEXING/ENRICHING); an
  ENRICHING job with `lastErrorCode = AI_QUOTA_WAIT` is shown as normal waiting.
- Diagrams: the session page shows `widgets/session-diagrams` (`entities/schematic`: Mermaid
  rendered client-side with `mermaid` (MIT, lazy-loaded, `securityLevel: 'strict'`), power
  sequences as a small SVG timing view from the WaveDrom waves; `features/schematic-request` for
  `system:read` viewers). Polls every 5 s while a diagram is PENDING/WAITING_QUOTA.
- Session workspace (`pages/session`): desktop = player + transcript left, sticky right panel with
  tabs Visuals / Concept map; phones = player on top, tabs Transcript / Visuals / Concept map
  (`SessionPlayer` props `aside`, `tabBar`, `showTranscript`). Visual kinds (`entities/schematic/model/kinds.ts`):
  study (MIND_MAP, KEY_COMPONENTS, DIAGNOSTIC_FLOW, CLASS_TIMELINE) + circuit graphs. Mermaid via
  `useMermaidSvg` (theme tokens); `DiagramViewer` = full-screen pan/zoom (pure math in
  `model/pan-zoom.ts`, no library), SVG download. `KeyComponentsView` draws inline schematic
  symbols (`ComponentSymbol`); `ClassTimelineView` and component quotes jump the player through
  `shared/lib/seek.ts` (`requestSeek` → `useSeekRequests` in the player; slices never import the
  player). `features/schematic-request`: `VisualPicker` (every kind with what/example + optional
  focus) and `VisualSuggestions` (AI suggestions, one tap to generate). Circuit graphs (BSG) get a
  **Diagrama | Interactivo** switch (Mermaid stays the default): `BsgInteractiveView` draws the
  graph as inspectable pieces (`model/graph-layout.ts`, dagre, deterministic; `InteractiveGraph`
  SVG, every box a keyboard button) with a side panel (type, voltage, links, concept definition,
  jump to its first mention; graphs generated with node `evidence` show the quote and seek to
  the node's `startMs`). `POWER_SEQUENCE` plays step by step from `graph.sequence`
  (`model/power-sequence.ts`: active-low aware levels; `model/stepper.ts` + `StepControls`:
  play/pause, ←/→, Space, 0.5–2×, `aria-live` step). Looping effects check `shared/ui`
  `usePrefersReducedMotion()` (live `matchMedia`) and render static. The player publishes its time
  (`shared/lib/playback.ts` `publishPlaybackTime` → `usePlaybackTime`); the interactive view shows
  the current class-timeline section (`sectionAt`). `SIMULATION` (sim.v1) renders with
  `SimulationView` on the same engine (`model/simulation.ts`: frame per step, `stepAt`):
  topic/phase, narration + readings (`aria-live`), "Seguir la clase" (steps follow
  `usePlaybackTime`; any manual control stops following), "Ir a este momento", timed step list,
  shared `PieceInspector` (symbol, role, notes, reading, links with active/passive wording,
  grounded quote + seek, concept). Failed visuals and suggestion runs show
  `diagrams.statusCode.<CODE>` when the backend sends `statusCode`. **Schematic + 3D:** `InteractiveGraph` draws pieces as their glyph (`model/glyph.ts`: part symbol,
  chip with pins, rail/signal net tag, connector; only stages/blocks are boxes; old visuals without
  `symbol` get one guessed from the name, `symbolOf`), orthogonal wires coloured by edge type with a
  legend, junction dots, moving charges on `flow` wires, and a hover card (`PartHoverCard`: 3D
  thumbnail of the physical package). `CircuitStage` switches **Esquema | Placa 3D** with the same
  selection and simulation state; `three/BoardScene` places the packages on a PCB (`model/board.ts`:
  layout px → mm, small parts magnified, copper traces between pads, turned landscape and fitted to
  the canvas), full screen, top/angled camera. Pieces can be dragged on the board (by the body or the label; arrow keys on a focused label move 2 mm, R turns it 90°), pads and traces follow (`buildBoard(…, placement)`, `turn`, `clampToBoard`); "Volver al orden del esquema" resets. Labels are plain HTML buttons over the canvas (no drei `Html`: its extra React roots broke unmounting under React 19), lifted when they would overlap. Live wires carry a slow charge stream, the step's own wire a fast one. `three/PartViewer` (in `Part3dButton`'s wide dialog,
  from `PieceInspector` and `KeyComponentsView`) rotates, explodes and X-rays one package and explains
  each part. Visible parts get exploded-view callouts (tag at the left/right edge + leader line, no overlap).
  Performance: catalog geometries are shared across parts (`disposePart` keeps them), repeated shapes
  are one `InstancedMesh`, each trace is one merged mesh, `dpr` [1, 2], frames only on change
  unless something animates. Shapes come from the backend's procedural catalog `contracts/parts.v1.json` (pulled
  with the OpenAPI contract, `model/parts.ts` `packageFor`: named package → symbol default → node
  type default). No CDN assets (no drei environments/fonts): lights and label textures are local.
  Thumbnails share one offscreen renderer (`three/snapshot.ts`). `widgets/concept-map`:
  `@xyflow/react` 12 (MIT) + `@dagrejs/dagre` (MIT) layout from `GET /sessions/:id/concept-map`.
- Job progress: `entities/audio-job` `JobProgress` (percent bar, place in the upload queue, GPU
  queue, plain step hint) from `SessionJob.progress/queueAhead/remoteStatus`; SSE progress-only
  events (state = previousState) refresh the session without reloading the transcript.
- `/study` (needs `study:use`): `entities/study-card` + `features/review-card` (reveal with space,
  grade 1–4, UUIDv7 review ids; "Otra vez" repeats the card at the end of the session).
- `/ask`: `features/ask-question` (text → `/qa/ask`; push-to-talk MediaRecorder Opus ≤ 15 s →
  `/voice/ask`; 503 `LIVE_ENGINE_UNAVAILABLE` → ask to type; no server audio → `speechSynthesis`).
- Uploads: `features/audio-upload` (`AudioUploader` wraps tus-js-client; same-origin `/files/`,
  session cookie + `X-CSRF-Token`; metadata per backend CONVENTIONS "Audio uploads"). Dev:
  `next.config.ts` rewrites `/files/*` to BusCore's tusd (:8085) and raises
  `experimental.proxyClientMaxBodySize` to 100 MB (the 10 MB default truncates tus chunks and APK uploads). Search snippets mark matches with U+E000/U+E001; render as text + `<mark>`, never HTML.
- `next.config.ts` has `skipTrailingSlashRedirect` (tus clients POST to `/files/`).
- Server components prefetch with the user's cookie and hydrate.
- Optimistic updates only for low-risk actions (rename, review grade).
- Mutations send an `Idempotency-Key` (UUID) header.
- Errors arrive as RFC 9457 problem+json; map them in `shared/api`.

---

## 4.1 Design System

- Tokens live in `src/app/styles/globals.css` as CSS variables, mapped to semantic Tailwind colours
  (`bg-surface`, `text-muted`, `border-line`, `bg-accent`, `bg-warn-soft` …). Never use raw palette
  classes (`zinc-*`, `amber-*`) in components; both themes come from the tokens.
- Theme: `<html data-theme="light|dark">`, set before paint by `ThemeScript` (`shared/config`
  `THEME_BOOT_SCRIPT`); `shared/lib` `useTheme`/`setThemePreference`; `features/theme-switch` UI.
  Canvas/Mermaid read the CSS variables and redraw on theme change.
- Motion (hover/press layer): `.lift` (linked cards, 2px), `.step` (buttons, 1px up / press),
  `.draw` (underline), `animate-enter` (page/route entrance). Transform/opacity/colour only; all
  of it rests under `prefers-reduced-motion`. No scroll-triggered reveals.
- Motion library: `motion` (MIT) through `shared/ui` (`MotionProvider` = `LazyMotion` + `domMax`,
  `strict`, `MotionConfig reducedMotion="user"`; use `m.*`, never `motion.*`). Uses: toast stack
  (enter/exit/layout), "Más" sheet (slide, drag down to close), active nav pill/bar (`layoutId`),
  list add/remove (`listItem`: catalog tree, class parts, upload files), skeleton → content
  (`FadeIn`). With dnd-kit, rows animate opacity/height only (dnd-kit owns `transform`).
- Shell: sidebar on `lg+`; on phones a top search bar, bottom tab bar (4 tabs + "Más" sheet).
  Nav items and permissions live in `widgets/app-shell/model/nav.ts`.

## 4.2 i18n and Error Messages

- Locale per request (`src/app/i18n/request.ts`): `NEXT_LOCALE` cookie (language switcher,
  `features/locale-switch`, per device) → `Accept-Language` → **`es`** fallback
  (`shared/i18n` `resolveLocale`, unit-tested). Messages: `src/shared/i18n/messages/{es,en}.json`,
  typed via `next-intl.d.ts` (`es.json` is the source); a test keeps both key sets equal.
- No user-facing literals in components: `useTranslations` / `getTranslations`; label maps are
  message keys (`jobState.*`, `concepts.kind.*`, `study.rating.*` …). Dates use `useLocale()`.
- Errors: copy is chosen by the backend problem `code`, never its `title`
  (`shared/i18n` `errorMessageKey` / `useDescribeError`): screen override (`errors.<context>.<CODE>`)
  → `errors.codes.<CODE>` → network / 5xx → screen fallback → generic.
- Toasts (`shared/ui` `notify` + `Toaster`, rendered once in `src/app`): X to dismiss, pause on
  hover/focus, max 3, top-right on desktop / above the tab bar on phones; duration
  `clamp(4 s, 1.5 s + 60 ms × chars, 10 s)`, errors ≥ 6 s, none with an action (same rule on Android).
- Global error toasts in `src/app/query/QueryProvider.tsx`: every failed mutation, and background
  refetch failures while data is on screen. `meta: { silent: true }` opts out; `meta.errorContext`
  picks screen wording. Inline `Notice` stays for states (offline, waiting, empty), not for errors
  of an action.

## 5. Product Areas

- **Study repository:** Category → Topic → Session tree; session page with waveform player,
  speaker-labelled transcript, click-to-seek, concepts mentioned.
- **Visual:** concept page = definition + diagram (Mermaid/DOT/WaveDrom tabs, zoom, SVG export) +
  mentions with timestamps; interactive concept map with level drill-down (max ~40 nodes per view).
- **Auditory:** play from the exact second; push-to-talk voice query (`/api/v1/voice/ask`, Opus
  clip ≤ 15 s); "listen" buttons for spoken summaries; fallback to `speechSynthesis` if TTS fails.
- **Interactive:** hybrid search with facets; FSRS review deck; interleaved drills; Ask BusCore
  with streamed answers and citations that link to `session/{id}?t=<sec>`. If no AI quota is left,
  show ranked excerpts instead of an answer.
- **Admin:** users, invites, category-scoped grants, audit log, jobs (retry/cancel), system page
  (queues, Avra breaker, AI provider quota).
- **APK portal (`/downloads`, no Play Store):** requires `apk:download`; lists versions, date,
  size, **SHA-256** (copy button), release notes (plain text, never HTML); downloads via
  short-lived signed links from the backend (`features/apk-download`). Admin (`apk:publish`)
  uploads the signed APK as a raw POST with progress (`features/apk-publish`), edits notes /
  minimum supported version, withdraws releases. QR code: not implemented yet.
  Badges: newest stable = "Última versión", the one before = "Estable anterior" (both visible);
  older ones collapsed. The backend keeps the newest 3 per channel (older = `ARCHIVED`). Owner:
  `features/manage-deploy-tokens` (create → token shown once + where to paste it in GitHub
  secrets; revoke with confirmation) for the Android CI release job.

RBAC: hide what the user cannot use, but never rely on the UI for security — the backend enforces it.

---

## 6. Security & Deployment

- Served behind the **Cloudflare Tunnel** (free) at `buscore.juniorz.dev`; `/api/*` and `/files/*`
  go to the backend, the rest to this app. `next.config.ts` rewrites mirror this for local dev only.
- Session cookies are `HttpOnly; Secure; SameSite=Lax`, set by the backend; CSRF token on
  mutations.
- CSP: `default-src 'self'; connect-src 'self'; frame-ancestors 'none'`; `https://challenges.cloudflare.com`
  only in `script-src` and `frame-src` (Turnstile). Turnstile (free) on `/sign-in` and `/invite/[token]`:
  the site key comes from `GET /api/v1/auth/config` at runtime (null = no widget, e.g. dev);
  `features/auth` `useHumanCheck` (token, `reset()` after each attempt) + `shared/ui` `Turnstile`.
- Passkeys (WebAuthn, `@simplewebauthn/browser` MIT, wrapped in `shared/lib/webauthn.ts`):
  `features/auth` `PasskeySignIn` ("Entrar con passkey", usernameless, same HttpOnly cookies) on
  `/sign-in`; `features/manage-passkeys` on `/account` (reached from the user name in the shell):
  add (current password, then the system prompt: Windows Hello, Touch ID, phone lock, security key),
  list, remove. A closed system prompt is a cancel, never a toast. RP id = the page's host, so it
  works on `buscore.juniorz.dev` and `localhost`. QA: Chromium virtual authenticator over CDP
  (`WebAuthn.addVirtualAuthenticator`, `ctap2`, `internal`, resident key, UV).
- The Docker image is built here and run by the backend repo's compose stack.

---

## 7. Working Rules for Claude Code

- Read existing slices before creating new ones; put code in the lowest layer that fits.
- Keep route files thin; keep business logic out of `app/` and `pages/`.
- After a backend contract change: update `contracts.lock`, regenerate `shared/api`, fix types.
- **SOLID** and **Boy Scout Rule**: improve what you touch, within scope; flag larger refactors.
- New dependency must be free/open-source; state its license. No telemetry SaaS.
- Run Steiger, typecheck and tests before declaring a change done.
- Do not commit or push unless asked.
