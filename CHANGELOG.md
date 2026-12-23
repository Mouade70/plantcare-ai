# Changelog

All notable changes to PlantCare AI are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versions follow SemVer.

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
