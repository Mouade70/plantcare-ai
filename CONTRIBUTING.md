# Contributing to PlantCare AI 🌿

Thanks for helping plants (and their humans)!

## Ground rules

- **No build step, ever.** The app is one `index.html` plus `assets/`. Keep it that way.
- **Privacy first.** Local mode must never upload a photo. Keys stay session-only unless a change is explicitly opt-in and documented.
- **English & French parity.** Every user-facing string needs both languages.
- **Honest UX.** Confidence, limits and estimates must be labeled as what they are. No false certainty.
- **No purple.** House design rule. Neo-Brutalism: bold borders, hard shadows, clear states.

## Workflow

1. Fork, branch from `main`, make a focused change.
2. Test locally: `python3 -m http.server 8000` → http://localhost:8000
3. Check: Local diagnosis, one cloud engine, language switch, mobile width, offline reload.
4. Open a pull request describing *what* changed and *how you tested it*.

## Reporting bugs

Include: device/browser, engine used, language, steps to reproduce, and —
if it's a wrong diagnosis — the plant, conditions, and (only if you're
comfortable) the photo.
