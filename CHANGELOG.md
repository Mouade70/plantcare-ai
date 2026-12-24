# Changelog

All notable changes to PlantCare AI are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versions follow SemVer.

## [Unreleased] — documentation

- Professional README: banner, badges, feature table with SVG icons, UI
  preview screenshots, detailed how-it-works, Mermaid architecture/flow/
  sequence diagrams, engine setup guides, privacy, testing and deployment.
- Added `docs/icons/` (SVG feature icons) and `docs/screenshots/` (SVG UI
  previews of Diagnose, Result, My plants, Settings).
- Verified every app source file is present in the repository; generated
  folders (`node_modules/`, `dist/`, `public/assets/`) stay out of git and
  are explained in the README.

## [2.0.2] — 2026-12-24

- Fixed on-device analysis: the runtime loads its WebAssembly glue as an
  ES module (`ort-wasm-simd-threaded.mjs`, now shipped) and asset paths are
  absolute same-origin URLs, so the module specifier resolves. Previously:
  "Failed to resolve module specifier 'assets/ort-wasm-simd-threaded.mjs'".
- Product language in the UI: no framework/runtime jargon, engine named
  "On this device", footer/version cleaned.
- Organized mobile flow: compact hero, no pill clutter, engine picker as a
  compact radio list, sticky Analyze above the bottom nav with progress and
  retry on error, grouped Settings.

## [2.0.1] — 2026-12-24

- Real icons, no emoji: every emoji used as UI iconography (engines, nav,
  buttons, chips, doctor, reminders, settings, results) replaced with inline
  SVG stroke icons from `src/icons.jsx` (currentColor, 24 viewBox, no new
  dependency). A test now fails if emoji codepoints return to `src/` or
  `index.html`.

## [2.0.0] — 2026-12-24

Complete rebuild in **React + Vite** (the old static HTML app is gone).

- Component architecture: `src/App.jsx`, `src/engines.js` (Gemini free-tier,
  Groq, Ollama, LM Studio/llama.cpp, payload builders/parsers),
  `src/localEngine.js` (bundled ONNX MobileNetV2, 4-view TTA, quality gate,
  model size + SHA-256 verification, self-test), `src/storage.js`
  (IndexedDB, keys never persisted), `src/i18n.js` (EN/FR + Terms/Privacy).
- All V1.2 features preserved: multi-photo diagnosis, top-3 + category +
  insufficient-image, Compare, engine manager with explained fallback,
  plant profiles, Plant Doctor, reminders, history, PWA + service worker.
- Mobile-first layout: compact one-row header, unclipped hero, small chips,
  visible step tabs, one-row 4-item bottom nav with safe-area.
- Build: `npm run build` → `dist/`; model/runtime copied from `assets/`
  into `public/assets/` at build time and served same-origin.

## [1.2.2] — 2026-12-24

Mobile UX repair from a real-device report (Galaxy S10e): header, hero and
status pills were enormous, the hero clipped under the sticky header, step
tabs were overlapped, the sticky Analyze bar squeezed its hint, and the
bottom nav wrapped to two rows.

- Root cause: `app-v12.css` was linked **before** the inline `<style>`, so
  every compact-mobile rule lost the CSS cascade to the desktop base rules
  (e.g. bottom nav stayed `repeat(3,1fr)`). The sheet is now linked after
  the inline styles, with a `?v=1.2.2` cache-bust, and the inline nav rule
  itself is 4-column as a belt-and-braces fix.
- Phone layout (≤640px): ~52px single-row header (version badge hidden,
  small EN/FR), 28–30px hero with no clipping, small status chips, fully
  visible step tabs, sticky Analyze as hint-above-full-width-button parked
  above the nav, one-row 4-item bottom nav (~62px + safe area), content
  padding so nothing hides behind either bar.
- Service worker shell v8: install fetches bypass HTTP cache and shell
  assets use stale-while-revalidate, so style fixes reach installed phones.

## [1.2.1] — 2026-12-24

> Requested as the "1.2.0 update"; 1.2.0 already shipped earlier today, so
> this is versioned 1.2.1.

### Added
- 🦙 **Ollama engine**: diagnosis with a vision model on your own computer
  (default `http://localhost:11434`, model `llava`, both editable). Test
  button lists installed models via `/api/tags`; same structured report as
  Gemini/Groq; Compare can verify Local against Ollama; Plant Doctor can
  answer through Ollama. No API key.
- 🖥 **Local server engine**: any OpenAI-compatible local server — LM Studio,
  llama.cpp server, LocalAI… (default `http://localhost:1234/v1`). Test via
  `/models`, optional session-only API key, Compare + Plant Doctor support.
- Honest connection guidance in-app (EN/FR): CORS (`OLLAMA_ORIGINS=*`,
  LM Studio Enable CORS), https→localhost browser differences, and the fact
  that on a phone `localhost` is the phone, not your PC.

### Fixed
- 📱 **Mobile UI was far too big**: compact density at phone widths
  (smaller hero/cards/buttons/inputs/nav, 2-column engine grid, smaller
  result typography) while keeping ≥44px touch targets. Bottom nav now
  fits all 4 destinations in one row (was a 3-column grid wrapping).

### Changed
- CSP `connect-src` additionally allows `http://localhost:*` and
  `http://127.0.0.1:*` for the local engines (LAN addresses are not allowed
  by the CSP — documented limitation). Endpoint URLs are validated
  (http/https only, no credentials). Endpoint/model names persist on-device;
  the optional local-server key stays session-only. Privacy/Terms updated
  EN/FR for the local-server data flow. Service-worker shell v7.

## [1.2.0] — 2026-12-24

### Added
- 🌿 **My plants**: plant profiles (name, photo, category, notes, observations,
  watering log, linked diagnoses) with full create/edit/delete.
- ✚ **Plant Doctor**: contextual answers from a plant's profile, past diagnoses
  and care history — via Gemini/Groq when a key is present, otherwise an honest
  local rule-based answer from saved data.
- ⏰ **Care reminders**: watering / fertilizing / light / custom, editable
  intervals, pause-all, in-app due list, optional browser notifications
  (permission-gated, no push server).
- 📸 **Multi-photo diagnosis**: up to 4 photos of the same plant. Local runs
  per photo and aggregates; Gemini receives all, Groq up to 3.
- 🎛️ **Engine manager**: active engine, connection status, per-engine test,
  and controlled cloud→Local fallback that is always explained in the result
  (never a silent switch; bad-key errors are not masked).
- 🔎 **Top-3 possibilities** for cloud results with confidence explanation,
  disease vs nutrient vs environmental vs pest classification, and an
  explicit "photo may not be enough" state requesting specific extra photos.

### Changed
- 💾 History, profiles, reminders and settings now persist on-device in
  IndexedDB across reloads. **API keys remain session-only and are never stored.**
- 📴 Offline mode 2.0: service-worker shell v6 (caches `app-v12.js/css` + icons),
  activation deletes only old `plantcare-*` caches, bundled model verified by
  exact size + SHA-256 before use (cached copy re-verified, refetched if bad).
- 🔐 Security: Content-Security-Policy meta (ONNX WASM + Gemini/Groq endpoints),
  image-source allowlisting for stored photos, escaped IDs in history rendering,
  stricter input validation. Terms/Privacy updated (EN/FR, 24 Dec 2026).
- 🎨 UI polish inside the existing Neo-Brutalism identity (no redesign):
  version badge, focus states, thumbnail strip, profile/reminder cards.

### Tests
- `tests/run-tests.mjs`: 30 dependency-free Node tests (pure helpers, fallback
  logic, XSS guards, CSP/version/model checks). Run `npm test`.

## [1.0.0] — 2026-12-23

### Added
- 📸 One-photo diagnosis: camera, gallery, drag-and-drop, paste, leaf-framing guide.
- 🧠 Local engine bundled in-repo: MobileNetV2 (PlantVillage, 38 classes / 14 crops)
  on ONNX Runtime Web, 4-view test-time augmentation, quality gate, reliability levels.
- 🔵 Google Gemini engine, free-tier models only, with quota/unavailable fallback chain.
- 🟠 Groq engine (`qwen/qwen3.8-27b` vision, JSON mode).
- 🟣 Compare mode: Local vs cloud with agreement indicator.
- 🌍 Full English/French interface and diagnosis output.
- 📴 Installable PWA: manifest, maskable icons, service worker offline shell + model cache.
- 📜 Terms of Use & Privacy Policy (EN/FR) with first-launch consent.
- 🕘 Session history with follow-up photo, before/after, copy/download/share report.
- 🚀 Public repository and Vercel production deployment from `main`.
