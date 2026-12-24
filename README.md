<div align="center">

<img src="assets/banner.svg" alt="PlantCare AI banner" width="100%"/>

# PlantCare AI

**Snap a leaf. Know what's wrong.**

Diagnose plant problems from a photo — on your device, on your own computer,
or with your own cloud key. English and French. No account, no tracking,
works offline.

[![Live demo](https://img.shields.io/badge/Live%20demo-plantcare--ai--mu.vercel.app-1DB954?style=for-the-badge)](https://plantcare-ai-mu.vercel.app)
[![Version](https://img.shields.io/badge/version-2.0.2-111111?style=for-the-badge)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-FFD23F?style=for-the-badge)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-installable-B8F135?style=for-the-badge)](#offline--pwa)
[![Offline](https://img.shields.io/badge/offline-on--device%20engine-1DB954?style=for-the-badge)](#how-it-works)
[![EN / FR](https://img.shields.io/badge/languages-EN%20%2F%20FR-FFF6E3?style=for-the-badge)](#features)

</div>

> PlantCare AI is a **screening aid**, not a definitive diagnosis. It shows
> the most likely possibilities with honest confidence, and tells you when a
> photo is not enough.

## Table of contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Engines](#engines)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Engine setup guides](#engine-setup-guides)
- [Configuration](#configuration)
- [Privacy and security](#privacy-and-security)
- [Offline and PWA](#offline-and-pwa)
- [Testing](#testing)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Acknowledgements](#acknowledgements)

## Screenshots

UI previews of the four main screens (phone layout, Neo-Brutalist design):

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/diagnose.svg" width="200" alt="Diagnose screen preview"/><br/><b>Diagnose</b></td>
    <td align="center"><img src="docs/screenshots/result.svg" width="200" alt="Result screen preview"/><br/><b>Result — top 3</b></td>
    <td align="center"><img src="docs/screenshots/my-plants.svg" width="200" alt="My plants screen preview"/><br/><b>My plants</b></td>
    <td align="center"><img src="docs/screenshots/settings.svg" width="200" alt="Settings and engines screen preview"/><br/><b>Settings · Engines</b></td>
  </tr>
</table>

## Features

| | Feature | What it does |
|---|---|---|
| <img src="docs/icons/camera.svg" width="22"/> | **Multi-photo diagnosis** | Add up to 4 photos of the same plant (camera, gallery, drag-and-drop, paste). Results are combined instead of guessing from one angle. |
| <img src="docs/icons/scale.svg" width="22"/> | **Top 3, honestly** | The three most likely possibilities with confidence, a category chip (disease / nutrient / environmental / pest / healthy), and a clear note when the photo may not be enough. |
| <img src="docs/icons/cpu.svg" width="22"/> | **On-device engine** | A bundled model runs in your browser. No key, no network, photo never leaves the device. |
| <img src="docs/icons/cloud.svg" width="22"/> | **Your own cloud key** | Gemini (free-tier models only) or Groq vision, with a key you paste in Settings. The key lives only in the tab session. |
| <img src="docs/icons/server.svg" width="22"/> | **Your own computer** | Ollama or any OpenAI-compatible local server (LM Studio, llama.cpp, LocalAI) on `localhost`. |
| <img src="docs/icons/scale.svg" width="22"/> | **Compare mode** | Run the on-device engine side by side with another engine and see whether they agree. |
| <img src="docs/icons/sprout.svg" width="22"/> | **My plants** | A profile per plant: photo, category, notes, observations, watering log, linked diagnoses. |
| <img src="docs/icons/stethoscope.svg" width="22"/> | **Plant Doctor** | Ask questions answered from the selected plant's profile, past diagnoses and care history — through your chosen engine, or locally from saved data. |
| <img src="docs/icons/bell.svg" width="22"/> | **Care reminders** | Watering, fertilizing, light checks and custom reminders with editable intervals. Pause all, mark done, optional notifications. |
| <img src="docs/icons/history.svg" width="22"/> | **History** | Past diagnoses with photos, engine and model used, before/after follow-up photos, shareable reports. |
| <img src="docs/icons/wifi-off.svg" width="22"/> | **Offline PWA** | Installable, app shell and model cached, model integrity verified by size and SHA-256 before use. |
| <img src="docs/icons/languages.svg" width="22"/> | **English / French** | Full interface, results, Terms and Privacy in both languages. |
| <img src="docs/icons/shield.svg" width="22"/> | **Private by design** | No account, no analytics, no backend. History and profiles stay in your browser storage. |

## Engines

Six ways to analyze, one result format. Pick in **Diagnose → Engine**, manage
and test them in **Settings → Engines**.

| Engine | Where it runs | Key needed | Offline | Notes |
|---|---|---|---|---|
| **On this device** | In your browser (bundled model) | No | Yes | 38 crop/disease classes across 14 crops. Best with a single clear leaf photo. |
| **Gemini** | Google | Your own free key | No | Free-tier models only, default `gemini-4-hydrogen`, with an automatic fallback chain that names the model that answered. |
| **Groq** | Groq | Your own key | No | `qwen/qwen3.8-27b` vision model, up to 3 images per diagnosis. |
| **Ollama** | Your computer, `http://localhost:11434` | No | Local network | Any vision model you have pulled, e.g. `llava`. |
| **Local server** | Your computer, `http://localhost:1234/v1` | Optional | Local network | LM Studio, llama.cpp server, LocalAI, or any OpenAI-compatible endpoint. |
| **Compare** | On-device + one of the above | Depends | Depends | Shows both results and an agreement indicator. |

**Fallback is controlled and always explained.** If a cloud or local-server
engine fails, the app can fall back to the on-device engine and says so in the
result. It never switches silently, and a bad-key error is never masked by a
fallback.

## How it works

### The user flow

1. **Photo** — add 1–4 photos. A quality check looks at blur, exposure,
   resolution and how much of the frame is leaf, and suggests a retake when
   the photo is likely to mislead. You can always proceed anyway.
2. **Engine and context** — choose an engine and optionally add context:
   plant name or linked profile, indoor/outdoor, watering, sunlight, symptoms.
   Context improves cloud/local-server answers and is stored with the result.
3. **Result** — top 3 possibilities, confidence, category, likely causes,
   care steps, and an explicit note when more photos are needed. Save it to a
   plant profile, share a report, or add a follow-up photo later to compare
   before and after.

### On-device inference pipeline

The bundled engine is a MobileNetV2 model fine-tuned on the PlantVillage
dataset (38 classes, 14 crops), quantized and shipped inside this repository
in [`assets/`](assets/) together with its runtime, served from the same
origin. Nothing is downloaded from a third party at analysis time.

Step by step, in the browser:

1. The model file is fetched from the same origin (or the service-worker
   cache) and verified: exact byte size and **SHA-256** must match the values
   compiled into the app. A corrupted cache entry is detected and refetched.
2. The runtime loads its WebAssembly backend from the same origin.
3. Each photo is checked for quality, then prepared as four views — center
   crop, wider crop, mirrored, brightness-normalized — resized to the model's
   input size and normalized.
4. The model runs on every view of every photo; the probability outputs are
   averaged (test-time augmentation). Averaging views reduces the effect of
   framing and lighting on a single shot.
5. The averaged scores produce the top 3. A reliability level
   (high / medium / low) is derived from the top score, the margin over the
   runner-up, the spread of the distribution, agreement between views, and
   photo quality — so a weak result looks weak instead of certain.
6. An approximate affected-area estimate is computed from lesion-like color
   segmentation and labeled as an estimate.
7. Care guidance is attached per category: healthy, fungal, bacterial,
   viral, pest/mite, nutrient-like.

Honest limits: the model was trained mostly on single-leaf, lab-style photos.
Field photos, whole plants, heavy shadow, or species outside its 14 crops
will be less accurate. Its evaluation accuracy on its own dataset is about
95%; that number does not transfer to garden photos, and the app never
presents a result as a confirmed diagnosis.

### Cloud and local-server request flow

Gemini, Groq, Ollama and local-server engines share one structured diagnosis
schema, so every engine returns the same result shape:

- Photos are resized and compressed in the browser before sending.
- The prompt includes your context and instructs the model to return JSON
  only: plant, top-3 possibilities with confidence, category, causes, care
  steps, severity, and whether the image is insufficient. It also forbids
  confirmed-diagnosis claims.
- The response is validated and normalized; malformed JSON triggers one
  stricter retry, then a clear error.
- Gemini: on quota (429) or model-unavailable (404) responses, the app walks
  a free-tier fallback chain and tells you which model actually answered.
- Timeouts and retries are bounded; the provider's real error message is
  shown with a specific fix hint instead of a generic failure.

### Engine decision and fallback

```mermaid
flowchart TD
    A[Photos + context] --> B{Engine selected}
    B -->|On this device| C[Verify model size + SHA-256]
    C --> D[4-view inference per photo]
    D --> E[Average scores, top 3 + reliability]
    B -->|Gemini / Groq| F[Send photos + prompt with your key]
    B -->|Ollama / Local server| G[Send photos to localhost]
    F --> H{Response OK?}
    G --> H
    H -->|Yes| I[Validate JSON, normalize result]
    H -->|No, fallback enabled| J[Explain why, run on-device engine]
    J --> E
    H -->|Bad key| K[Show the real error, never mask it]
    E --> L[Result screen]
    I --> L
    L --> M[Save to history / plant profile]
```

### Diagnosis sequence

```mermaid
sequenceDiagram
    participant U as You
    participant App as PlantCare AI
    participant Engine as Chosen engine
    participant Store as Browser storage
    U->>App: Add 1-4 photos
    App->>App: Quality check (blur, light, leaf coverage)
    U->>App: Pick engine, add context, tap Analyze
    App->>Engine: Photos + context + structured prompt
    Engine-->>App: Top-3 JSON (or on-device scores)
    App->>App: Validate, compute reliability, attach care steps
    App-->>U: Result with confidence and next steps
    App->>Store: Save diagnosis, link to plant profile
```

### Storage and privacy model

- **IndexedDB** (with a localStorage fallback) stores history, plant
  profiles, reminders and settings on the device. History is capped at 50
  entries; photos are stored as compressed images.
- **API keys are session-only.** They live in tab memory, are stripped by a
  guard before anything is persisted, and are gone when the tab closes.
- Endpoint and model names for Ollama/local server persist on-device so you
  do not retype them; an optional local-server key does not.
- There is no backend and no analytics. The only network calls are the ones
  your chosen engine makes.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[src/App.jsx<br/>Diagnose · My plants · History · Settings]
        ENG[src/engines.js<br/>Gemini · Groq · Ollama · Local server]
        LOC[src/localEngine.js<br/>bundled model inference]
        STO[src/storage.js<br/>IndexedDB]
        I18N[src/i18n.js<br/>EN / FR + legal]
        SW[public/sw.js<br/>offline cache]
    end
    UI --> ENG
    UI --> LOC
    UI --> STO
    UI --> I18N
    LOC --> MODEL[assets/plant-model.onnx<br/>+ runtime, same origin]
    SW --> MODEL
    ENG -->|your key| GEM[Google Gemini]
    ENG -->|your key| GROQ[Groq]
    ENG -->|localhost| OLL[Ollama]
    ENG -->|localhost| LMS[LM Studio / llama.cpp]
```

## Repository structure

```text
plantcare-ai/
├── index.html              Entry page only (root div + module script)
├── package.json            Scripts and dependencies
├── package-lock.json       Locked dependency versions
├── vite.config.js          Build configuration
├── vercel.json             Deployment configuration
├── .gitignore              node_modules/, dist/ and secrets stay out of git
├── LICENSE                 MIT
├── CHANGELOG.md            Version history
├── CONTRIBUTING.md         How to contribute
├── SECURITY.md             Security policy
├── README.md               This file
├── assets/                 Bundled engine, served same-origin
│   ├── plant-model.onnx    On-device model (size + SHA-256 verified)
│   ├── ort.wasm.min.js     Inference runtime loader
│   ├── ort-wasm-simd-threaded.mjs
│   ├── ort-wasm-simd-threaded.js
│   ├── ort-wasm-simd-threaded.wasm
│   ├── banner.svg          Repository banner
│   └── icon-*.png          PWA icons
├── public/
│   ├── sw.js               Service worker (offline shell + model cache)
│   └── manifest.webmanifest
├── scripts/
│   └── copy-assets.mjs     Copies assets/ into the build output
├── src/
│   ├── main.jsx            App entry
│   ├── App.jsx             Screens and interaction flow
│   ├── engines.js          Cloud / local-server engines, fallback logic
│   ├── localEngine.js      On-device inference, quality, reliability
│   ├── storage.js          IndexedDB persistence, key-stripping guard
│   ├── i18n.js             English / French strings, Terms, Privacy
│   ├── icons.jsx           Hand-drawn SVG icon set (no emoji)
│   └── styles.css          Neo-Brutalist, mobile-first design system
├── docs/
│   ├── icons/              README feature icons (SVG)
│   └── screenshots/        UI previews (SVG)
└── tests/
    └── run-tests.mjs       Dependency-free test suite
```

`node_modules/` and `dist/` are **not** committed: they are generated by
`npm install` and `npm run build`, and committing them would bloat the
repository and go stale. Everything needed to rebuild them is in
`package.json` and `package-lock.json`. Likewise `public/assets/` is
generated from `assets/` by `scripts/copy-assets.mjs` at dev/build time.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| UI | React 19 + Vite 6 | Component structure, fast builds, static output |
| Styling | Hand-written CSS | Neo-Brutalist identity, mobile-first, no framework look |
| Icons | Inline SVG components | Crisp at any size, inherit color, zero emoji |
| On-device ML | ONNX Runtime Web (WASM) | Runs the bundled model fully offline |
| Model | MobileNetV2 fine-tuned on PlantVillage | Small (2.6 MB), 38 classes, quantized for the browser |
| Storage | IndexedDB | Profiles, history, reminders survive reloads, on-device only |
| PWA | Service worker + manifest | Installable, offline shell and model |
| Hosting | Vercel (static) | Push to `main` deploys production |
| Tests | Node, no test dependencies | Payload/parsers, fallback, storage, i18n, CSS regressions |

## Getting started

Requirements: Node.js 18+ and npm.

```bash
git clone https://github.com/Mouade70/plantcare-ai.git
cd plantcare-ai
npm install
npm run dev        # local development server
```

Other scripts:

```bash
npm test           # run the test suite (no extra dependencies)
npm run build      # production build into dist/
npm run preview    # preview the production build locally
```

Open the dev URL, add a leaf photo, keep the engine on **On this device**,
and tap **Analyze my plant** — no key or account needed.

## Engine setup guides

### Gemini (free key)

1. Create a free API key in Google AI Studio.
2. In the app: **Settings → Engines → Gemini**, paste the key, tap **Test**.
3. The app only offers free-tier models and names the one that answered.

The key is sent from your browser directly to Google and is never stored.

### Groq (free key)

1. Create a key in the Groq console.
2. **Settings → Engines → Groq**, paste the key, tap **Test**.

### Ollama (your computer)

```bash
ollama pull llava
OLLAMA_ORIGINS=* ollama serve
```

`OLLAMA_ORIGINS=*` lets the browser page talk to Ollama. Then in the app:
**Settings → Engines → Ollama**, keep `http://localhost:11434`, set the model
name, tap **Test** — the app lists your installed models and warns if the
configured one is missing.

### LM Studio / llama.cpp / LocalAI

1. Start the local server (LM Studio default: `http://localhost:1234/v1`) and
   enable CORS in its settings.
2. Load a vision-capable model.
3. **Settings → Engines → Local server**, set the base URL and model, tap
   **Test**.

> On a phone, `localhost` is the phone itself, not your PC. Ollama and
> local-server engines work when the app is open on the same machine as the
> server. For security, only `localhost` / `127.0.0.1` endpoints are allowed
> by the app's content security policy — LAN addresses are deliberately
> blocked.

## Configuration

There are no environment variables and no `.env` file. Everything is
configured in the app's Settings and stored on-device:

| Setting | Default | Persisted |
|---|---|---|
| Language | English | Yes |
| Active engine | On this device | Yes |
| Gemini model | `gemini-4-hydrogen` (free-tier chain) | Yes |
| Gemini / Groq API key | — | **No, session only** |
| Ollama endpoint | `http://localhost:11434` | Yes |
| Ollama model | `llava` | Yes |
| Local server base URL | `http://localhost:1234/v1` | Yes |
| Local server model | — | Yes |
| Local server key (optional) | — | **No, session only** |
| Controlled fallback | On | Yes |
| Reminders / notifications | On / permission-based | Yes |

## Privacy and security

- No account, no backend, no analytics, no ads.
- On-device analysis never uploads your photo.
- Cloud analysis sends the photo only to the provider you chose, with your
  own key, directly from your browser.
- Local-server analysis sends the photo only to your own machine.
- API keys are session-only and stripped before any persistence.
- Content Security Policy restricts scripts and connections to the app origin,
  the two cloud providers, and `localhost` for local engines.
- Endpoint URLs are validated (http/https only, no embedded credentials).
- Dynamic content is escaped; stored photos are restricted to image data URLs.
- The bundled model's size and SHA-256 are verified before use.
- Terms of Use and Privacy Policy are in the app, in English and French.

See [SECURITY.md](SECURITY.md) for the security policy.

## Offline and PWA

- Installable from the browser (manifest + icons + install prompt).
- The service worker caches the app shell, icons, runtime and model under its
  own versioned caches only — it never deletes unrelated browser caches.
- After the first load, the on-device engine, profiles, history and
  reminders work fully offline. Cloud engines obviously need a network;
  Ollama/local server need your machine reachable.
- An online/offline indicator is always visible, and an update banner
  appears when a new version is ready.

## Testing

```bash
npm test
```

The suite runs with plain Node — no test framework to install. It covers:

- Request payload builders and response parsers for every engine (mocked)
- Endpoint validation, including rejected schemes and credentials
- Fallback rules: explained fallback, bad-key never masked
- Storage key-stripping: keys can never be persisted
- Top-3 aggregation and on-device inference logic (mocked session)
- English/French string and legal-text completeness
- No-emoji / real-SVG-icons regression, no tech jargon in user-facing text
- Mobile CSS regressions: one-row bottom nav, compact header, sticky Analyze
- Model file size, CSP, version consistency, no secrets in source

Live Gemini/Groq/Ollama calls are not part of the suite: they need your own
keys or server. Test those from **Settings → Engines → Test**.

## Deployment

Production: **https://plantcare-ai-mu.vercel.app**

The repository is connected to Vercel. Pushing to `main` triggers a production
deployment: Vercel runs `npm install`, then `npm run build` (which copies
`assets/` into the output), and serves `dist/` as a static site. Deployment
settings live in [`vercel.json`](vercel.json).

To deploy your own copy: fork the repository, import it into Vercel, keep the
default Vite settings, and deploy. No environment variables are required.

## Roadmap

- More crops and field-photo robustness for the on-device model
- Optional LAN endpoint support with explicit user consent
- Export/import of plant profiles and history
- More languages
- Richer before/after health tracking per plant

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md),
keep the Neo-Brutalist identity and English/French parity, use real SVG
icons instead of emoji, and run `npm test` before opening a pull request.
Never commit API keys, `node_modules/`, or `dist/`.

## License

[MIT](LICENSE) © Mouade

## Acknowledgements

- **PlantVillage** dataset — the training data behind the on-device model
- **ONNX Runtime Web** — in-browser inference
- The open-source creative-coding community that inspired the design care
