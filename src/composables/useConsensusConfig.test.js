import { describe, it, expect, vi, beforeEach } from 'vitest'

const { docs, fetchDocuments } = vi.hoisted(() => {
  const docs = []
  return { docs, fetchDocuments: vi.fn(() => Promise.resolve(docs)) }
})

vi.mock('./useAuth.js', () => ({
  dpClient: {
    getToken: () => 'test-token',
    fetchDocuments
  }
}))

import {
  loadConsensusConfig,
  consensusStructure,
  configDocId,
  isConfigLoaded,
  configLoadError
} from './useConsensusConfig.js'

const tdd = (overrides = {}) => ({
  _id: 'tdd-1',
  content: {
    name: 'Systemic Consensing',
    url: window.location.origin + '/tc/SysConsens/',
    assignments: {
      consensusSession: { structureId: 'struct-1', type: 12, subType: 3 }
    },
    ...overrides
  }
})

describe('useConsensusConfig — TDD discovery', () => {
  beforeEach(() => {
    docs.length = 0
    fetchDocuments.mockClear()
    window.history.replaceState({}, '', '/tc/SysConsens/')
  })

  it('selects the TDD by URL, not by a hard-coded candidate name', async () => {
    docs.push(tdd({ _id: 'other', name: 'Other Tool', url: 'https://example.org/other/' }))
    docs.push(tdd())

    const result = await loadConsensusConfig()

    expect(result).toEqual({ type: 12, subType: 3, structureId: 'struct-1' })
    expect(isConfigLoaded.value).toBe(true)
    expect(configDocId.value).toBe('tdd-1')
    expect(consensusStructure.value).toEqual({ type: 12, subType: 3, structureId: 'struct-1' })
  })

  it('does not adopt the first foreign TDD when no URL matches', async () => {
    docs.push(tdd({ _id: 'other', name: 'Other Tool', url: 'https://example.org/other/' }))

    const result = await loadConsensusConfig()

    expect(result).toBeNull()
    expect(isConfigLoaded.value).toBe(false)
    expect(consensusStructure.value).toBeNull()
    expect(configLoadError.value).toMatch(/not registered/i)
  })

  it('refuses an assignment without structureId', async () => {
    docs.push(
      tdd({
        assignments: { consensusSession: { type: 12, subType: 3 } }
      })
    )

    const result = await loadConsensusConfig()

    expect(result).toBeNull()
    expect(isConfigLoaded.value).toBe(false)
    expect(configLoadError.value).toMatch(/structureId/)
  })
})
