import { beforeEach, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  fetchDocuments: vi.fn(),
  updateDocument: vi.fn(),
  createDocument: vi.fn()
}))
vi.mock('./useAuth.js', () => ({ dpClient: api, currentUserId: { value: 'me' } }))

import { loadSessions, persist, submitVotes } from './useConsensusData.js'
import {
  consensusStructure,
  consensusVoteStructure,
  isConfigLoaded
} from './useConsensusConfig.js'

const session = (id, caseId) => ({
  _id: id,
  owner: 'me',
  content: { question: id, options: ['A', 'B'], ...(caseId ? { caseId } : {}) }
})
const openIn = (caseId) => window.history.replaceState({}, '', caseId ? `/?case=${caseId}` : '/')

beforeEach(() => {
  vi.clearAllMocks()
  consensusStructure.value = { type: 12, subType: 3 }
  consensusVoteStructure.value = { type: 12, subType: 4 }
  isConfigLoaded.value = true
  api.fetchDocuments.mockImplementation(async ({ subType }) =>
    subType === 3 ? [session('own', 'case-1'), session('other', 'case-2'), session('global')] : []
  )
  openIn('case-1')
})

it('hides sessions of other cases', async () => {
  expect((await loadSessions()).map((s) => s._id)).toEqual(['own', 'global'])
  openIn('')
  expect((await loadSessions()).map((s) => s._id)).toEqual(['global'])
})

it('keeps the case binding when a session is saved again', async () => {
  const [own] = await loadSessions()
  await persist(own)
  expect(api.updateDocument.mock.calls[0][1].content.caseId).toBe('case-1')
})

it('binds a vote to the case of its session', async () => {
  const [own] = await loadSessions()
  openIn('')
  await submitVotes(own, 'Ada', { A: 1, B: 2 })
  expect(api.createDocument.mock.calls[0][0].content.caseId).toBe('case-1')
})
