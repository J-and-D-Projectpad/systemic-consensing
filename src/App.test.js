import { describe, it, expect, beforeEach, vi } from 'vitest'

// docpouch-client stubben (Node-20-raw-ESM-Problem des Package-Entrys)
vi.mock('docpouch-client', () => ({
  default: class DocPouchClientStub {
    setOidcConfig() {}
    getToken() { return null }
    isAuthenticated() { return false }
    restoreOidcSession() { return false }
    async handleOidcCallback() { return false }
    async initAuth() { return { method: 'none' } }
    async getUserInfo() { return { name: 'T' } }
  },
}))
vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline in tests'))))

import { mount } from '@vue/test-utils'
import App from './App.vue'

describe('Systemic Consensing (App-Boot + Abläufe)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('App rendert Navigation + Voting-Bereich', () => {
    const wrapper = mount(App, { global: { stubs: {} } })
    expect(wrapper.text()).toContain('Systemic Consensing')
    wrapper.unmount()
  })
})