# AUDIT.md — SysKonsens (Systemic Consensing)

> AUDIT-01 · 2026-10-30 · Prüfung: src/ komplett, Historie sauber (RUNBOOK/dp_token nie committet), build, npm audit, Lighthouse.

## Zweck
Systemisches Konsensieren: Vorschläge bewerten (0-10 Skala mit Veto-Kultur), Sessions
verwalten, Ergebnisse visualisieren. DocPouch-Speicherung, harmonisierte UI.

## Befunde → alle behoben
- Ops-01: `__pycache__`/`backend/`-Altlasten aus dem Lint ausgenommen, `.gitignore` korrigiert
- SEC-01: setup-local.py mit `admin/adminSecret` → ENV (`DP_PASSWORD` Pflicht, .env.example)
- SEC-05/Stack: vue ^3.4.21/vite ^5.2 → Familien-Stack (vue 3.5.35, vite 8.3.5, plugin-vue 6), audit 0
- PERF: sourcemap aus; **Lighthouse 99/100**
- SEC-03: HelpModal Familien-v-html-Lücke → Escape-vor-Markdown + Nullguard
- CODE-01/03: ESLint+Prettier 0/0; tote `backToStart`/route-Imports/props-assign entfernt
- TEST-01..03: Vitest 1 App-BootTest (ohne pinia: App nutzt kein Pinia!) ✓
