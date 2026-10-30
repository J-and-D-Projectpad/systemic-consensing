# Architektur (SysKonsens)

- `composables/useAuth.js` (JWT lokal / OIDC remote), `useConsensusConfig.js`
  (findet Session-Struktur via assignments), `useConsensusData.js` (Save/Load/Lösch-
  Aktionen am DocPouch), App.vue (Tabs Voting/Results, SessionSidebar), Komponente
  VotingPanel/ResultsPanel/SessionSidebar/LoginView, familienharmonisierte Modals.
- Kein Pinia in diesem Tool (App-Status reicht); `stores/`/`utils/`-Ordner sind leer und
  wurden als Skelett belassen (leere Ordner: dokumentiert).
