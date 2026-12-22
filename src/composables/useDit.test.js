import { describe, it, expect, vi, beforeEach } from 'vitest'

const { fetchDocuments, getStructures } = vi.hoisted(() => ({
  fetchDocuments: vi.fn(),
  getStructures: vi.fn(() => Promise.resolve([]))
}))

vi.mock('./useAuth.js', () => ({
  dpClient: { fetchDocuments, getStructures }
}))

import { resolveImportString, loadDitImports, importFromDit, ditImports } from './useDit.js'
import { configDocId } from './useConsensusConfig.js'

const TDD_DOC = {
  _id: 'tdd-1',
  content: {
    name: 'Systemic Consensing',
    assignments: {
      consensusSession: { structureId: 'struct-1', type: 12, subType: 3 }
    }
  }
}

const DIT_DOC = {
  _id: 'dit-1',
  content: {
    toolID: 'tdd-1',
    structures: [
      {
        incomingStructureId: 'source-struct-1',
        templateName: 'SWOT factors',
        importString: '[name]'
      }
    ]
  }
}

const SOURCE_DOCS = [
  { _id: 'src-1', content: { name: 'Option A' } },
  { _id: 'src-2', content: { name: 'Option B' } }
]

describe('useDit — Data Import Templates', () => {
  beforeEach(() => {
    configDocId.value = 'tdd-1'
    fetchDocuments.mockReset()
    getStructures.mockReset()
    getStructures.mockResolvedValue([])
  })

  it('resolves bracketed import strings', () => {
    expect(resolveImportString('[name] (2026)', { name: 'Option A' })).toBe('Option A (2026)')
    expect(resolveImportString('[meta.owner]', { meta: { owner: 'Ada' } })).toBe('Ada')
  })

  it('loads DITs for the own TDD and resolves the source structure', async () => {
    fetchDocuments.mockImplementation((query) => {
      if (query.type === 0 && query.subType === 1) return Promise.resolve([DIT_DOC])
      if (query.type === 0 && query.subType === 0)
        return Promise.resolve([
          TDD_DOC,
          {
            _id: 'source-tdd',
            content: {
              name: 'Upstream Tool',
              assignments: {
                sourceRole: { structureId: 'source-struct-1', type: 9, subType: 2 }
              }
            }
          }
        ])
      return Promise.resolve([])
    })

    const imports = await loadDitImports()

    expect(imports).toHaveLength(1)
    expect(imports[0]).toMatchObject({
      templateName: 'SWOT factors',
      sourceType: 9,
      sourceSubType: 2,
      sourceToolName: 'Upstream Tool',
      structureName: 'sourceRole'
    })
    expect(ditImports.value).toHaveLength(1)
  })

  it('imports options and records one sourceDocs entry per direct input', async () => {
    fetchDocuments.mockImplementation((query) => {
      if (query.type === 9 && query.subType === 2) return Promise.resolve(SOURCE_DOCS)
      return Promise.resolve([])
    })

    const payload = await importFromDit({
      sourceType: 9,
      sourceSubType: 2,
      incomingStructureId: 'source-struct-1',
      sourceToolName: 'Upstream Tool',
      structureName: 'sourceRole',
      importString: '[name]',
      importTarget: 'options',
      fieldMappings: []
    })

    expect(payload.options).toEqual(['Option A', 'Option B'])
    expect(payload.inheritedData).toEqual({})
    expect(payload.sourceDocs).toEqual([
      {
        docId: 'src-1',
        tool: 'Upstream Tool',
        structure: 'source-struct-1',
        importedAt: expect.any(String),
        fields: { options: ['Option A'] }
      },
      {
        docId: 'src-2',
        tool: 'Upstream Tool',
        structure: 'source-struct-1',
        importedAt: expect.any(String),
        fields: { options: ['Option B'] }
      }
    ])
  })
})

describe('Gen-2: fieldMappings-Präzedenz', () => {
  it('fieldMappings verdrängen importString und liefern strukturierte Werte als Optionen', async () => {
    fetchDocuments.mockImplementation((query) => {
      if (query.type === 9 && query.subType === 2) return Promise.resolve(SOURCE_DOCS)
      return Promise.resolve([])
    })

    const payload = await importFromDit({
      sourceType: 9,
      sourceSubType: 2,
      incomingStructureId: 'source-struct-1',
      sourceToolName: 'Upstream Tool',
      importString: '[name] — SOLLTE IGNORIERT WERDEN',
      importTarget: 'options',
      fieldMappings: [
        { source: 'options[0]', target: 'options' },
        { source: 'name', target: 'options' },
      ],
    })

    expect(payload.options).toEqual(['Option A', 'Option B'])
  })
})
