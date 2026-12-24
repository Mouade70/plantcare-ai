# PlantCare AI **V2.0.2.** Diagnose plant problems from a photo,
in English or French, with a Neo-Brutalist mobile-first UI.

Live: https://plantcare-ai-mu.vercel.app

## Engines

| Engine | Where it runs | Key |
|---|---|---|
| Local | Bundled ONNX MobileNetV2 (PlantVillage, 38 classes) in your browser, offline | none |
| Gemini | Google, free-tier models only (default `gemini-4-hydrogen`) | your own |
| Groq | `qwen/qwen3.8-27b` vision | your own |
| Ollama | Your computer (`http://localhost:11434`, e.g. `llava`) | none |
| Local server | LM Studio / llama.cpp (`http://localhost:1234/v1`) | optional |
| Compare | Local vs any engine above | depends |

Fallback to Local is controlled and always explained — never silent, and
bad-key errors are never masked. API keys live only in the tab session.

### Ollama / local server notes
- Ollama: start it with `OLLAMA_ORIGINS=*` so the browser may connect, and
  `ollama pull llava` (or another vision model).
- LM Studio: enable CORS in the server settings.
- On a phone, `localhost` is the phone itself, not your PC — local-server
  engines are for when the app is open on the same machine as the server.

## Features
Multi-photo diagnosis (≤4) · top-3 with honest confidence · disease /
nutrient / environmental / pest category · insufficient-image guidance ·
photo quality gate · plant profiles with observations + watering log ·
contextual Plant Doctor · care reminders · history · IndexedDB persistence
(profiles/history/reminders/settings; keys never persisted) · PWA offline
with model SHA-256 verification · Terms/Privacy EN/FR.

## Repository layout
`index.html` at the root is only the Vite entry page (a root div plus the
module script); the whole app lives in `src/`. There is no old static
HTML app in this repository.

## Architecture
```
src/App.jsx        UI: Diagnose / My plants / History / Settings
src/engines.js     Gemini/Groq/Ollama/local-server payloads, parsers, tests
src/localEngine.js ONNX labels, 4-view TTA inference, quality, self-test
src/storage.js     IndexedDB + key-stripping guard
src/i18n.js        EN/FR strings + legal texts
src/styles.css     Neo-Brutalism, mobile-first
public/sw.js       service worker (own caches only, model cached)
assets/            bundled model + ONNX runtime + icons (copied to
                   public/assets/ at build time, served same-origin)
```

## Develop / build / deploy
```bash
npm install
npm run dev      # local dev
npm test         # Node tests, no extra deps
npm run build    # → dist/
```
Deploy: push to `main` — Vercel Git integration builds with
`npm run build` and serves `dist/` (see `vercel.json`).

## Honest limits
The local model is a PlantVillage screening aid (14 crops, single-leaf
lab-style photos, ~95.4% on its evaluation set), not a definitive
diagnosis. Cloud/local-server quality depends on the model you choose.

MIT licensed. See `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`.
