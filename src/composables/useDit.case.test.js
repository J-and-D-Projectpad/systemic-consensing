import { it, expect, vi, beforeEach } from 'vitest'
const { fetchDocuments } = vi.hoisted(() => ({ fetchDocuments: vi.fn() }))
vi.mock('./useAuth.js', () => ({
  dpClient: { fetchDocuments, getStructures: () => Promise.resolve([]) }
}))
import { loadDitImports } from './useDit.js'
import { configDocId } from './useConsensusConfig.js'

const entry = (templateName) => ({
  incomingStructureId: 's1',
  templateName,
  importString: '[name]'
})
const dit = (id, caseId, updatedAt, structures) => ({
  _id: id,
  content: { toolID: 'tdd-1', caseId, updatedAt, structures }
})
const run = async (dits, refs = {}) => {
  fetchDocuments.mockImplementation((q) => {
    if (q._id) return Promise.resolve(refs[q._id] ? [{ _id: q._id, content: refs[q._id] }] : [])
    if (q.subType === 1) return Promise.resolve(dits)
    return Promise.resolve([
      { _id: 'tdd-1', content: { name: 'SysCon', assignments: {} } },
      {
        _id: 'tdd-2',
        content: { name: 'SWOT', assignments: { r: { structureId: 's1', type: 9, subType: 2 } } }
      }
    ])
  })
  return (await loadDitImports()).map((i) => i.templateName)
}
beforeEach(() => {
  configDocId.value = 'tdd-1'
  window.history.replaceState({}, '', '/?case=case-1')
})
it('inline: case DIT replaces the template', async () => {
  expect(
    await run([dit('t', undefined, '1', [entry('T')]), dit('c', 'case-1', '1', [entry('C')])])
  ).toEqual(['C'])
})
it('ID reference (dashboard form): case DIT replaces the template', async () => {
  expect(
    await run([dit('t', undefined, '1', ['mT']), dit('c', 'case-1', '1', ['mC'])], {
      mT: entry('T'),
      mC: entry('C')
    })
  ).toEqual(['C'])
})
it('most recently saved template wins', async () => {
  expect(
    await run([
      dit('a', undefined, '2026-01-01', [entry('old')]),
      dit('b', undefined, '2026-02-01', [entry('new')])
    ])
  ).toEqual(['new'])
})
it('falls back to the template without a matching case DIT', async () => {
  expect(
    await run([dit('t', undefined, '1', [entry('T')]), dit('x', 'case-2', '1', [entry('X')])])
  ).toEqual(['T'])
})
