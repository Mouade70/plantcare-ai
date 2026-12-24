# Changelog

All notable changes to PlantCare AI are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versions follow SemVer.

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
