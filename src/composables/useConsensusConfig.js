import { ref } from 'vue'
import { dpClient } from './useAuth.js'

// Display name from public/manifest.json (content.name of the TDD fixture).
export const CONSENSUS_TOOL_NAME = 'Systemic Consensing'

const normalizeToolUrl = (url) =>
  (url || '')
    .trim()
    .replace(/\/tools\//i, '/tc/')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '')
    .toLowerCase()

const currentToolUrl = () => window.location.origin + window.location.pathname

// Optional deployment-time configuration: the docPouch ID of this tool's TDD.
// When set, discovery is skipped and this document is used directly.
const configuredTddId = () => import.meta.env?.VITE_TDD_ID || ''

const toolUrlOf = (doc) => {
  const c = doc?.content || {}
  return c.toolUrl || c.url
}

const nameOf = (doc) => {
  const c = doc?.content || {}
  return c.tool || c.name || ''
}

export const consensusStructure = ref(null)
// Optional second role: one vote document per participant. Required for
// collaborative voting with docPouch >= 2.0, where shared readers can no longer
// update the session document's content.
export const consensusVoteStructure = ref(null)
export const configDocId = ref('')
export const isConfigLoaded = ref(false)
export const configLoadError = ref('')

function resetConfig() {
  consensusStructure.value = null
  consensusVoteStructure.value = null
  configDocId.value = ''
  isConfigLoaded.value = false
}

function readAssignment(assignment) {
  if (!assignment || assignment.type === undefined || assignment.subType === undefined) return null
  if (!assignment.structureId) return null
  return {
    type: assignment.type,
    subType: assignment.subType,
    structureId: assignment.structureId
  }
}

export async function loadConsensusConfig() {
  configLoadError.value = ''
  resetConfig()
  if (!dpClient.getToken()) return null
  try {
    const all = await dpClient.fetchDocuments({ type: 0, subType: 0 })
    const docs = Array.isArray(all) ? all : []

    // 1) URL-first: the contract in Tool-Runtime-Data-Access.md.
    const here = normalizeToolUrl(currentToolUrl())
    let doc = null

    const tddId = configuredTddId()
    if (tddId) {
      doc = docs.find((d) => d._id === tddId) || null
      if (!doc) {
        configLoadError.value =
          'This tool is not registered in the toolchain: the configured Tool Definition Document (VITE_TDD_ID) was not found.'
        return null
      }
    } else {
      doc = docs.find((d) => normalizeToolUrl(toolUrlOf(d)) === here) || null
    }

    // 2) Name fallback only when it is unambiguous. Never adopt an arbitrary
    //    first candidate: a foreign/ambiguous TDD must not be used.
    if (!doc) {
      const sameName = docs.filter(
        (d) => nameOf(d).trim().toLowerCase() === CONSENSUS_TOOL_NAME.toLowerCase()
      )
      if (sameName.length === 1) doc = sameName[0]
    }

    if (!doc) {
      configLoadError.value =
        'This tool is not registered in the toolchain (no Tool Definition Document with a matching URL was found).'
      return null
    }

    const c = doc.content || {}
    const sessionAssignment = readAssignment(c.assignments?.consensusSession)
    if (!sessionAssignment) {
      configLoadError.value =
        'This tool is not registered correctly: the "consensusSession" assignment is missing type, subType or structureId.'
      return null
    }

    consensusStructure.value = sessionAssignment
    // The vote role is optional for backwards compatibility with TDDs created
    // before docPouch 2.0. Without it the tool falls back to the legacy
    // session-embedded votes (single-owner mode).
    consensusVoteStructure.value = readAssignment(c.assignments?.consensusVote)
    configDocId.value = doc._id
    isConfigLoaded.value = true
    return consensusStructure.value
  } catch (e) {
    configLoadError.value = e?.message || 'Failed to load the SysConsens configuration'
    return null
  }
}
