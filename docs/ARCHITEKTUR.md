# Architektur (SysKonsens)

- `composables/useAuth.js` (JWT lokal / OIDC remote), `useConsensusConfig.js`
  (findet das TDD URL-first und löst die assignments auf; ohne gültige
  Registrierung werden Datenoperationen verweigert), `useDit.js` (Import
  ausschliesslich über Data Import Templates inkl. `sourceDocs`-Provenienz),
  `useConsensusData.js` (Save/Load/Lösch-Aktionen am DocPouch), App.vue
  (Tabs Voting/Results, SessionSidebar), Komponente
  VotingPanel/ResultsPanel/SessionSidebar/LoginView, familienharmonisierte Modals.
- Kein Pinia in diesem Tool (App-Status reicht); `stores/`/`utils/`-Ordner sind leer und
  wurden als Skelett belassen (leere Ordner: dokumentiert).
