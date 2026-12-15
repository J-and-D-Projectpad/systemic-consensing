const IS_LOCAL = window.location.hostname === 'localhost'

export const AUTH_METHOD = IS_LOCAL ? 'jwt' : 'oidc'

export const DOCPOUCH_URL = IS_LOCAL ? 'http://localhost:3031' : 'https://docpouch.pantek.app'

export const OIDC_CONFIG = {
  issuer: `${DOCPOUCH_URL}/oidc`,
  clientId: '-JU31pfHpF6sNaPFYPUkOrXsXHky8Gz023pizHNLhjf',
  redirectUri: IS_LOCAL
    ? 'http://localhost:3001/tc/SysConsens/'
    : window.location.origin + window.location.pathname,
  scope: 'openid profile email offline_access'
}

// Display name of the tool (matches manifest.tool / TDD content.name).
// The concrete type/subType/structureId are always resolved from the TDD at
// runtime (useConsensusConfig.js) — never hard-coded here.
export const TOOL_NAME = 'Systemic Consensing'
