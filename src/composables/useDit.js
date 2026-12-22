// Data Import Templates (DIT) — the only permitted way for this tool to import
// data produced by another tool. A DIT is a docPouch document of type 0 /
// subType 1 whose content.toolID points at this tool's Tool Definition
// Document (TDD). Its structures[] entries reference a source structure and
// describe (via importString) how a source document becomes an option.
//
// Contract: docs "Tool Runtime Data Access" / "The Role of the Toolchain
// Dashboard". No local file uploads, no hard-coded tool names, no imports
// without a DIT.
import { ref } from 'vue'
import { dpClient } from './useAuth.js'
import { configDocId } from './useConsensusConfig.js'
import { getFieldMappings, applyFieldMappings, resolveDitEntries } from '@j-and-d/toolchain-helpers'

const TDD = { type: 0, subType: 0 }
const DIT = { type: 0, subType: 1 }

export const ditImports = ref([])
export const ditLoading = ref(false)
export const ditError = ref('')

const asArray = (value) => {
  if (Array.isArray(value)) return value
  if (value && Array.isArray(value.structures)) return value.structures
  if (value && Array.isArray(value.docs)) return value.docs
  if (value && Array.isArray(value.data)) return value.data
  return []
}

// Read a (possibly dotted) field path from a source document's content.
function readPath(content, path) {
  const parts = String(path || '')
    .split('.')
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.reduce((cur, key) => {
    if (cur === undefined || cur === null) return undefined
    if (Array.isArray(cur)) return cur.map((item) => (item == null ? undefined : item[key]))
    return cur[key]
  }, content)
}

const stringify = (value) => {
  if (value === undefined || value === null) return ''
  if (Array.isArray(value)) return value.map(stringify).filter(Boolean).join(', ')
  if (typeof value === 'object') {
    return String(value.label || value.name || value.title || value.text || value.description || '')
  }
  return String(value)
}

// Replace every [fieldKey] (or [nested.path]) in an import string with the
// corresponding value from the source document.
export function resolveImportString(template, content) {
  return String(template || '').replace(/\[([^\]]+)\]/g, (_match, path) => {
    const value = readPath(content || {}, path)
    return stringify(value)
  })
}

// DIT structures[] may either inline the Data Import String fields or point to
// a type 0 / subType 2 document (older/other Dashboard variants).
async function resolveStructureEntry(entry) {
  if (!entry) return null
  if (typeof entry === 'string') {
    const [doc] = await dpClient.fetchDocuments({ _id: entry })
    return doc?.content || null
  }
  if (typeof entry === 'object') {
    if (entry.incomingStructureId || entry.importString || entry.templateName) return entry
    const id = entry._id || entry.id
    if (id) {
      const [doc] = await dpClient.fetchDocuments({ _id: id })
      return doc?.content || null
    }
  }
  return null
}

function buildAssignmentIndex(tdds) {
  const index = new Map()
  ;(tdds || []).forEach((tdd) => {
    const c = tdd.content || {}
    const toolName = c.name || c.tool || tdd.title || ''
    Object.entries(c.assignments || {}).forEach(([role, a]) => {
      if (a && a.structureId && !index.has(a.structureId)) {
        index.set(a.structureId, {
          type: a.type,
          subType: a.subType,
          toolName,
          role,
          toolDocId: tdd._id
        })
      }
    })
  })
  return index
}

export async function loadDitImports() {
  ditImports.value = []
  ditError.value = ''
  if (!configDocId.value) {
    ditError.value = 'Data import is unavailable until this tool is registered in the toolchain.'
    return []
  }
  ditLoading.value = true
  try {
    const [allDits, allTdds, allStructures] = await Promise.all([
      dpClient.fetchDocuments(DIT),
      dpClient.fetchDocuments(TDD),
      typeof dpClient.getStructures === 'function'
        ? dpClient.getStructures().catch(() => [])
        : Promise.resolve([])
    ])

    const ownDits = asArray(allDits).filter((d) => (d.content || {}).toolID === configDocId.value)
    // Gen-2: Case-DITs verdrängen Vorlagen pro Quell-Struktur — der DIT des
    // aktiven Case (?case=…) gilt vor der Vorlage; Vorlagen für andere Cases
    // gelten nicht.
    const activeCaseId = typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('case') || ''
      : ''
    const caseOwned = activeCaseId
      ? ownDits.filter((d) => (d.content || {}).caseId === activeCaseId)
      : []
    const covered = new Set()
    for (const d of caseOwned) {
      const c = d.content || {}
      for (const e of (Array.isArray(c.structures) ? c.structures : [])) {
        if (e && e.incomingStructureId) covered.add(e.incomingStructureId)
      }
    }
    if (!ownDits.length) {
      ditError.value =
        'No Data Import Template (DIT) is defined for this tool. An administrator must create one in the Toolchain Dashboard before data can be imported.'
      return []
    }

    const assignments = buildAssignmentIndex(asArray(allTdds))
    const structures = new Map(
      asArray(allStructures)
        .filter((s) => s && s._id)
        .map((s) => [s._id, s])
    )

    const selectedDits = [
      ...caseOwned,
      ...ownDits.filter((d) => {
        const c = d.content || {}
        if (c.caseId) return false
        return true
      }),
    ]

    const imports = []
    for (const dit of selectedDits) {
      const c = dit.content || {}
      const isCaseDit = !!(c.caseId && activeCaseId && c.caseId === activeCaseId)
      const entries = Array.isArray(c.structures) ? c.structures : []
      for (let i = 0; i < entries.length; i++) {
        const entry = await resolveStructureEntry(entries[i])
        if (!entry || !entry.incomingStructureId) continue
        // Vorlagen-Einträge, deren Quell-Struktur ein Case-DIT abdeckt, sind verdrängt.
        if (!isCaseDit && covered.has(entry.incomingStructureId)) continue

        const info = assignments.get(entry.incomingStructureId) || {}
        const structure = structures.get(entry.incomingStructureId) || {}
        const sourceType = info.type !== undefined ? info.type : structure.type
        const sourceSubType = info.subType !== undefined ? info.subType : structure.subType
        if (sourceType === undefined || sourceSubType === undefined) continue

        const sourceToolName =
          info.toolName || structure.name || entry.templateName || 'upstream tool'
        const structureName =
          info.role || structure.name || entry.incomingStructureId || 'structure'

        imports.push({
          id: `${dit._id}:${i}`,
          ditId: dit._id,
          ditName: c.name || dit.title || 'Data Import Template',
          templateName: entry.templateName || structure.name || c.name || 'Import',
          incomingStructureId: entry.incomingStructureId,
          sourceType,
          sourceSubType,
          sourceToolName,
          structureName,
          importString: entry.importString || '',
          fieldMappings: Array.isArray(entry.fieldMappings) ? entry.fieldMappings : [],
          importTarget: entry.importTarget || 'options'
        })
      }
    }

    ditImports.value = imports
    if (!imports.length) {
      ditError.value =
        'The Data Import Templates for this tool do not reference a resolvable source structure. Please check the registration in the Toolchain Dashboard.'
    }
    return imports
  } catch (e) {
    ditError.value = e?.message || 'Data Import Templates could not be loaded.'
    return []
  } finally {
    ditLoading.value = false
  }
}

// Alias used by the integration contract / documentation.
export const fetchDits = loadDitImports

// Fetch the source documents for one DIT entry and turn them into options,
// recording one sourceDocs entry per direct input document.
export async function importFromDit(importDef) {
  if (!importDef || importDef.sourceType === undefined || importDef.sourceSubType === undefined) {
    throw new Error('Invalid Data Import Template: missing source structure.')
  }
  const docs = await dpClient.fetchDocuments({
    type: importDef.sourceType,
    subType: importDef.sourceSubType
  })
  if (!docs || !docs.length) {
    throw new Error('The source structure of this Data Import Template contains no documents.')
  }

  const importedAt = new Date().toISOString()
  const options = []
  const sourceDocs = []

  for (const doc of docs) {
    const content = doc.content || {}
    const values = []

    // Normative Präzedenz (Gen-2): fieldMappings sind maßgeblich, sobald sie
    // vorhanden sind — importString wird in dem Fall ignoriert. Ohne
    // fieldMappings gilt der importString (Legacy-Vertrag).
    const mappingFields = getFieldMappings(importDef)
    if (mappingFields.length) {
      const mapped = applyFieldMappings(content, mappingFields)
      for (const value of Object.values(mapped)) {
        if (Array.isArray(value)) {
          value.forEach((v) => {
            const text = stringify(v).trim()
            if (text) values.push(text)
          })
        } else {
          const text = stringify(value).trim()
          if (text) values.push(text)
        }
      }
    } else if (importDef.importString) {
      const resolved = resolveImportString(importDef.importString, content).trim()
      if (resolved) values.push(resolved)
    }

    // A DIT without importString/fieldMappings is invalid, but a readable
    // name/title fallback keeps the UI from producing an empty import.
    if (!values.length) {
      const fallback = stringify(content.name || content.title || doc.title).trim()
      if (fallback) values.push(fallback)
    }

    const unique = [...new Set(values.map((v) => v.trim()).filter(Boolean))]
    if (!unique.length) continue

    options.push(...unique)
    sourceDocs.push({
      docId: doc._id,
      tool: importDef.sourceToolName,
      structure: importDef.incomingStructureId || importDef.structureName,
      importedAt,
      fields: { [importDef.importTarget || 'options']: unique }
    })
  }

  const finalOptions = [...new Set(options)]
  if (finalOptions.length < 2) {
    throw new Error('The Data Import Template produced fewer than two options.')
  }

  const label = importDef.templateName || importDef.sourceToolName || 'upstream data'
  return {
    question: `Which ${label} option meets the least resistance?`,
    options: finalOptions,
    sourceDocs,
    inheritedData: {}
  }
}
