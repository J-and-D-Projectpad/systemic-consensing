// Keeps the case context (?case=…&instance=…) across the sign-in redirect,
// which returns to the bare tool address. Same file in every toolchain tool.
const KEY = 'toolchain_case_query'
const OIDC_PARAMS = ['code', 'state', 'session_state', 'iss', 'error', 'error_description']

const hasContext = (params) => params.has('case') || params.has('tdd')
const isSignInReturn = (params) => params.has('code') || params.has('error')

// Call directly before the redirect to the sign-in page.
export function rememberCaseQuery() {
  const params = new URLSearchParams(window.location.search)
  if (hasContext(params)) {
    OIDC_PARAMS.forEach((name) => params.delete(name))
    sessionStorage.setItem(KEY, '?' + params)
  } else if (!isSignInReturn(params)) {
    sessionStorage.removeItem(KEY)
  }
}

// Call on start: only a returning sign-in may restore its case, not a later visit.
export function dropStaleCaseQuery() {
  if (!isSignInReturn(new URLSearchParams(window.location.search))) sessionStorage.removeItem(KEY)
}

// Call after a successful sign-in, before the tool loads any document.
export function restoreCaseQuery() {
  const query = sessionStorage.getItem(KEY)
  sessionStorage.removeItem(KEY)
  if (!query || hasContext(new URLSearchParams(window.location.search))) return
  window.history.replaceState({}, '', window.location.pathname + query + window.location.hash)
}
