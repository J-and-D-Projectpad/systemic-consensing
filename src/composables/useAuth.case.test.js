import { beforeEach, describe, expect, it, vi } from 'vitest'

// Fake docPouch client: `ok` is the result of the sign-in callback.
const fake = vi.hoisted(() => ({ ok: true, searchAtLoad: null }))
vi.mock('docpouch-client', () => {
  const recordSearch = () => {
    fake.searchAtLoad = window.location.search
  }
  return {
    default: class {
      setOidcConfig() {}
      loginWithOidc() {}
      handleOidcCallback = async () => fake.ok
      isAuthenticated = () => false
      restoreOidcSession = () => false
      getToken = () => (recordSearch(), 'token')
      getUserInfo = async () => (recordSearch(), { name: 'Test' })
    }
  }
})

import { initAuth, isAuthenticated, loginOidc } from './useAuth.js'

const visit = (address) => window.history.replaceState({}, '', address)

beforeEach(() => {
  sessionStorage.clear()
  isAuthenticated.value = false
  Object.assign(fake, { ok: true, searchAtLoad: null })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => ({ _id: 'u', name: 'Test' }) }))
  )
})

describe('case context across the sign-in redirect', () => {
  it('is back in the address before the tool loads anything', async () => {
    visit('/?case=A&instance=2')
    await initAuth()
    loginOidc()
    visit('/?code=x&state=y')
    await initAuth()
    expect(isAuthenticated.value).toBe(true)
    expect(window.location.search).toBe('?case=A&instance=2')
    expect(fake.searchAtLoad).toBe('?case=A&instance=2')
  })

  it('survives a failed sign-in and a second try', async () => {
    visit('/?case=A')
    loginOidc()
    fake.ok = false
    visit('/?code=x&state=y')
    await initAuth()
    loginOidc()
    fake.ok = true
    visit('/?code=z&state=y')
    await initAuth()
    expect(window.location.search).toBe('?case=A')
  })

  it('stays empty when the tool was opened without a case', async () => {
    visit('/')
    loginOidc()
    visit('/?code=x&state=y')
    await initAuth()
    expect(window.location.search).toBe('')
  })

  it('does not bring back the case of an abandoned sign-in', async () => {
    visit('/?case=A')
    loginOidc()
    visit('/')
    await initAuth()
    visit('/?code=x&state=y')
    await initAuth()
    expect(window.location.search).toBe('')
  })
})
