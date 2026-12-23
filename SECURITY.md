# Security Policy 🔐

## Reporting a vulnerability

Please **do not** open a public issue for security problems.
Contact the maintainer privately via GitHub
([@Mouade70](https://github.com/Mouade70)) with steps to reproduce.

## Security model

- No backend, no accounts, no tracking.
- API keys are user-supplied, kept only in tab session memory, and sent
  only to the selected provider's official API endpoint.
- Local mode performs inference entirely on-device; photos are never uploaded.
- The service worker caches only the app shell and the local model files —
  never photos, keys, or results.
