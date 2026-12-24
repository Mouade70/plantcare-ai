<div align="center">

<img src="assets/banner.svg" alt="PlantCare AI — One photo. One clear answer." width="100%" />

# 🌿 PlantCare AI

### Photograph a leaf. Know what's hurting it. Know exactly what to do next.

<p>
  <a href="https://plantcare-ai-mu.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/▶_Live_Demo-plantcare--ai--mu.vercel.app-1DB954?style=for-the-badge&logo=vercel&logoColor=white" /></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-FFD23F?style=for-the-badge" /></a>
  <img alt="PWA" src="https://img.shields.io/badge/PWA-Installable-4ECDC4?style=for-the-badge&logo=pwa&logoColor=white" />
  <img alt="No build step" src="https://img.shields.io/badge/Build-None_Required-111111?style=for-the-badge" />
</p>

<p>
  <img alt="ONNX Runtime Web" src="https://img.shields.io/badge/Local_Engine-ONNX_Runtime_Web-005CED?style=flat-square&logo=onnx&logoColor=white" />
  <img alt="Gemini free tier" src="https://img.shields.io/badge/Gemini-Free_Tier_Only-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" />
  <img alt="Groq" src="https://img.shields.io/badge/Groq-Qwen3.8--27B_Vision-F55036?style=flat-square" />
  <img alt="Languages" src="https://img.shields.io/badge/Languages-English_·_Français-FF6B6B?style=flat-square" />
</p>

**[▶ Open the live app](https://plantcare-ai-mu.vercel.app)** ·
**[🧠 Local model](#-the-local-engine)** ·
**[🚀 Quick start](#-quick-start)** ·
**[🏗️ Architecture](#️-architecture)** ·
**[🔐 Privacy](#-privacy-by-design)**

</div>

---

> [!NOTE]
> PlantCare AI is a **zero-backend, installable PWA**. There is no server to run,
> no account to create, and no build step. The local diagnosis engine — model
> **and** runtime — ships inside this repository under [`assets/`](assets/).

## ✨ Why PlantCare AI?

| | |
|---|---|
| 📸 **Multi-photo diagnosis (V1.2)** | Up to 4 photos of the same plant — camera, gallery, drag-and-drop or paste — with a leaf-framing guide and an image-quality gate. Local aggregates per photo; Gemini gets all, Groq up to 3. |
| 🌿 **My plants + Plant Doctor (V1.2)** | Plant profiles with observations and watering log, contextual Plant Doctor, and editable care reminders — all saved on-device (IndexedDB). |
| 🧠 **Five engines, your choice** | On-device **Local**, **Ollama** or any **local server** (LM Studio / llama.cpp) on your own PC, Google **Gemini** (free-tier only), or **Groq** vision — plus **Compare** cross-checking Local against any of them. |
| 🔒 **Private by default** | Local mode never uploads your photo. Cloud keys are *yours*, kept only in session memory, and sent only to the provider you chose. |
| 📴 **Works offline** | Installable PWA with a service worker that caches the app shell **and** the local model for full offline diagnosis. |
| 🌍 **English & French** | The whole interface — and the diagnosis itself — switches language. |
| 🎨 **Neo-Brutalism UI** | Bold borders, hard shadows, honest states: loading skeletons, empty states, error hints, 48px+ touch targets, safe-area aware. |

## 🔀 Choose your engine

| Engine | Runs where | Key needed | Best for |
|---|---|---|---|
| 🟢 **Local** | 100% on your device | ❌ None | Fast, private screening of the 14 trained crops — even offline |
| 🔵 **Gemini** | Google AI Studio | ✅ Your free key | Full report + treatment plan for *any* plant |
| 🟠 **Groq** | Groq Cloud (`qwen/qwen3.8-27b`) | ✅ Your Groq key | Very fast full vision report |
| 🦙 **Ollama** (V1.2.1) | Your PC (`localhost:11434`) | ❌ None | Vision model you run yourself (e.g. `llava`); photo never leaves your network |
| 🖥 **Local server** (V1.2.1) | Your PC (LM Studio / llama.cpp, OpenAI-compatible) | ❌ Optional | Same, via `/v1/chat/completions` |
| 🟣 **Compare** | Local + Gemini/Groq/Ollama/local server | Cloud key only for Gemini/Groq | A second opinion, with an agreement indicator |

> [!TIP]
> Not sure? Start with **Local** — it's instant and private. Switch to
> **Compare** when the plant is outside the 14 trained crops or the result
> looks uncertain.

## 🦙 Ollama & local servers (V1.2.1)

Run a vision model on your own computer and PlantCare will use it — no key,
no cloud. In **Settings**, set the address/model and press **Test** (it lists
the models your server reports):

- **Ollama:** `ollama pull llava`, keep Ollama running, default
  `http://localhost:11434`. From the https site, Ollama must allow this
  origin: start it with `OLLAMA_ORIGINS=*`.
- **LM Studio / llama.cpp:** load a vision model, start the server with CORS
  enabled (LM Studio: Server settings → Enable CORS), default
  `http://localhost:1234/v1`.

Notes: Chrome usually allows an https page to call `http://localhost`
(potentially trustworthy); some browsers block it — then serve PlantCare
locally or use the bundled Local engine. On your phone, `localhost` is the
phone itself, not your PC. The CSP allows `localhost`/`127.0.0.1` only, so
LAN addresses (e.g. `192.168.x.x`) are blocked by design.

## 🧠 The local engine

The engine lives **in this repository** — no CDN, no download-on-first-use:

```text
assets/
├── plant-model.onnx                  # MobileNetV2 · uint8-quantized · 2.6 MB
├── ort.wasm.min.js                   # ONNX Runtime Web 1.22.0 (loader)
├── ort-wasm-simd-threaded.js         # ONNX Runtime Web glue
└── ort-wasm-simd-threaded.wasm       # ONNX Runtime Web binary · 11 MB
```

- **Model:** [`onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX`](https://huggingface.co/onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX) — MobileNetV2 fine-tuned on **PlantVillage**, **38 crop/disease classes** across **14 crops**, ~**95.4%** accuracy on its evaluation set.
- **Smarter inference:** 4-view test-time augmentation (center crop, wide crop, mirrored, brightness-normalized) with averaged softmax top-3 and per-view agreement.
- **Honest confidence:** reliability level (High / Medium / Low) from confidence, margin, entropy, view agreement and image quality — with an out-of-distribution caution instead of false certainty.
- **Quality gate:** blur, exposure, resolution and green-leaf coverage checks, with specific retake guidance in English and French.
- **Severity estimate:** approximate affected-leaf-area from lesion-like color segmentation, clearly labeled as an estimate.
- **Care guidance:** per-category plans — healthy, fungal, bacterial, viral, pest/mite, nutrient-like.

> [!WARNING]
> **Honest limit:** the model was trained mostly on single-leaf, lab-style
> photos. Cluttered field photos, shadows, multiple leaves or unusual cameras
> will be less accurate. For anything outside the 14 crops, use Gemini, Groq, Ollama/local server,
> or Compare.

## 🚀 Quick start

### ▶ Use it now

Open **[plantcare-ai-mu.vercel.app](https://plantcare-ai-mu.vercel.app)** — on
Android Chrome: menu **⋮ → Install app**. On iPhone/iPad Safari:
**Share → Add to Home Screen**.

### 💻 Run it locally

No dependencies, no build:

```bash
git clone https://github.com/Mouade70/plantcare-ai.git
cd plantcare-ai
python3 -m http.server 8000
# → http://localhost:8000
```

> [!IMPORTANT]
> Serve it over `http://localhost` or HTTPS — browsers only allow camera,
> service workers and WASM caching in secure contexts. Opening `index.html`
> as a `file://` page will not give you the full PWA.

### 🔑 Add a cloud key (optional)

1. Open **Settings** in the app.
2. Paste your own **Gemini** key from [Google AI Studio](https://aistudio.google.com) (free tier) and/or your **Groq** key from the [Groq Console](https://console.groq.com).
3. Tap **Test connection**, then diagnose.

Keys live only in the tab's session memory — they are never stored, never
sent anywhere except the provider's own API, and disappear on reload.

## 🏗️ Architecture

```mermaid
flowchart TD
    A["📸 Photo<br/>camera · gallery · drop · paste"] --> B["🔎 Quality gate<br/>blur · exposure · leaf coverage"]
    B --> C{"Engine"}
    C -->|Local| D["🧠 ONNX Runtime Web<br/>MobileNetV2 · 4-view TTA"]
    C -->|Gemini| E["🔵 Gemini free-tier<br/>structured JSON diagnosis"]
    C -->|Groq| F["🟠 Qwen3.8-27B vision<br/>JSON mode"]
    C -->|Compare| G["🟣 Local + Cloud<br/>agreement check"]
    D --> H["📋 Diagnosis report<br/>severity · treatment · prevention"]
    E --> H
    F --> H
    G --> H
    H --> I["🕘 Session history<br/>follow-up photo · before/after · share"]
```

**Design decisions**

- **Static-first:** one `index.html` app + `assets/` engine. Deploys anywhere static files are served; currently on **Vercel** with automatic production deploys from `main`.
- **Resilient cloud calls:** structured-JSON schema with a no-schema retry, image resizing, 45s timeout, backoff on network/5xx, and automatic fallback across free Gemini models on quota (429) or model-unavailable (404) — always naming the model that actually answered.
- **On-device persistence (V1.2):** history, plant profiles, reminders and settings persist in IndexedDB on the device. **API keys stay session-only** and are never written to storage. Privacy text in the app matches this behavior exactly.
- **Controlled fallback:** if a cloud engine fails (or you are offline), PlantCare can fall back to Local — always explained in the result, never silent, and never masking a bad-key error.
- **Model integrity:** the bundled ONNX model is verified by exact size + SHA-256 before use; a corrupted cached copy is discarded and refetched.

## 📁 Repository structure

```text
plantcare-ai/
├── index.html              # Core app: UI, i18n (EN/FR), engines, legal pages
├── app-v12.js              # V1.2+ module: profiles, Doctor, reminders, engine manager, Ollama/local-server engines, IndexedDB
├── app-v12.css             # V1.2 polish + compact mobile density (linked after inline CSS)
├── tests/run-tests.mjs     # Dependency-free Node tests (npm test)
├── manifest.webmanifest    # PWA manifest (icons, theme, standalone display)
├── sw.js                   # Service worker: shell + local-model offline cache
├── icon.svg                # Vector app icon
├── package.json            # Metadata only — no dependencies, no build
├── vercel.json             # Static deployment config (no install/build command)
├── assets/
│   ├── banner.svg          # README banner
│   ├── plant-model.onnx    # 🧠 Local model (MobileNetV2, PlantVillage 38 classes)
│   ├── ort.wasm.min.js     # ONNX Runtime Web loader
│   ├── ort-wasm-simd-threaded.js
│   ├── ort-wasm-simd-threaded.wasm
│   ├── icon-192.png · icon-512.png · icon-maskable-512.png
│   └── apple-touch-icon.png
├── README.md
├── CONTRIBUTING.md
├── CHANGELOG.md
├── SECURITY.md
└── LICENSE
```

## 🔐 Privacy by design

- 🟢 **Local mode:** your photo never leaves the device. Period.
- 🔑 **Cloud modes:** your photo goes only to the provider *you* selected, with *your* key. Free-tier Gemini content may be used by Google to improve its products — the app says so, in plain language.
- 🗄️ **No accounts, no tracking, no backend.** History/profiles/reminders persist only in your browser (IndexedDB); API keys are session-only and never stored.
- 📜 In-app **Terms of Use** and **Privacy Policy** (English & French), with a first-launch consent notice before the first diagnosis.

## 🗺️ Roadmap

- [x] On-device persistence for history/profiles/reminders (V1.2; keys stay session-only)
- [ ] More crops via a larger local model
- [ ] Arabic / Darija interface
- [ ] Shareable diagnosis cards
- [x] Care reminders (V1.2) · [ ] Follow-up timeline

## 🤝 Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Found a security issue? Please read [SECURITY.md](SECURITY.md) first.

## 📄 License

Released under the [MIT License](LICENSE) © Mouade.

The local model is derived from
[`onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX`](https://huggingface.co/onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX)
(PlantVillage dataset); ONNX Runtime Web is © Microsoft. Their respective
licenses apply to those components.

---

<div align="center">

**🌿 PlantCare AI** — built by [Mouade](https://github.com/Mouade70) ·
[Live app](https://plantcare-ai-mu.vercel.app) ·
One photo. One clear answer.

</div>
