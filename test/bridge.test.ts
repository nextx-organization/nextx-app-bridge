import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BridgeError, createApp, resolveHostOrigin } from '../src/index'

const HOST = 'https://app.nextx.vn'

describe('resolveHostOrigin', () => {
  it('trusts NextX and Gym Master hosts only', () => {
    expect(resolveHostOrigin('?nx_origin=https://app.nextx.vn')).toBe('https://app.nextx.vn')
    expect(resolveHostOrigin('?nx_origin=https://app.gymmaster.vn')).toBe('https://app.gymmaster.vn')
    expect(resolveHostOrigin('?nx_origin=https://evil.com')).toBeNull()
    expect(resolveHostOrigin('?nx_origin=https://nextx.vn.evil.com')).toBeNull()
    expect(resolveHostOrigin('?nx_origin=http://app.nextx.vn')).toBeNull()
    expect(resolveHostOrigin('')).toBeNull()
  })
  it('localhost only in dev, extra origins only when listed', () => {
    expect(resolveHostOrigin('?nx_origin=http://localhost:3000')).toBeNull()
    expect(resolveHostOrigin('?nx_origin=http://localhost:3000', { dev: true })).toBe('http://localhost:3000')
    expect(resolveHostOrigin('?nx_origin=https://erp.acme.com', { allowedOrigins: ['https://erp.acme.com'] })).toBe('https://erp.acme.com')
  })
})

// Fake NextX host: answers commands like the real AppModal host.
type Msg = { nx: 2; id: string; cmd: string; args: Record<string, unknown> }
let sent: Msg[] = []
let answer: (m: Msg) => unknown
const fakeParent = {
  postMessage(msg: Msg, origin: string) {
    expect(origin).toBe(HOST)
    sent.push(msg)
    const reply = answer(msg)
    if (reply === undefined) return
    queueMicrotask(() => {
      const ev = new MessageEvent('message', { data: reply, origin: HOST })
      Object.defineProperty(ev, 'source', { value: fakeParent })
      window.dispatchEvent(ev)
    })
  },
}

beforeEach(() => {
  sent = []
  answer = (m) => ({ nx: 2, id: m.id, ok: true, data: m.cmd === 'context' ? { bridge: 2, surface: 'crm.contact.more' } : null })
  Object.defineProperty(window, 'parent', { value: fakeParent, configurable: true })
  window.history.replaceState({}, '', `/p?nx_surface=crm.contact.more&nx_bridge=2&nx_origin=${encodeURIComponent(HOST)}`)
})
afterEach(() => { Object.defineProperty(window, 'parent', { value: window, configurable: true }) })

describe('createApp', () => {
  it('handshakes and posts only to the host origin', async () => {
    const nx = await createApp({ autoResize: false })
    expect(nx.hostOrigin).toBe(HOST)
    expect(sent[0]?.cmd).toBe('context')
    nx.destroy()
  })

  it('not embedded without trusted nx_origin', async () => {
    window.history.replaceState({}, '', '/p?nx_origin=https://evil.com')
    await expect(createApp()).rejects.toBeInstanceOf(BridgeError)
  })

  it('caches the session token and adds Authorization to fetch', async () => {
    answer = (m) => ({ nx: 2, id: m.id, ok: true,
      data: m.cmd === 'getSessionToken' ? { token: 'tk1', expiresAt: new Date(Date.now() + 60_000).toISOString() } : {} })
    const nx = await createApp({ autoResize: false })
    expect(await nx.getSessionToken()).toBe('tk1')
    expect(await nx.getSessionToken()).toBe('tk1')
    expect(sent.filter((m) => m.cmd === 'getSessionToken')).toHaveLength(1)
    let auth = ''
    globalThis.fetch = (async (_i: unknown, init?: RequestInit) => { auth = new Headers(init?.headers).get('Authorization') ?? ''; return new Response('{}') }) as typeof fetch
    await nx.fetch('https://api.example.com/x')
    expect(auth).toBe('Bearer tk1')
    nx.destroy()
  })

  it('maps host errors to BridgeError codes and cancelled picker to null', async () => {
    answer = (m) => m.cmd === 'context' ? { nx: 2, id: m.id, ok: true, data: {} }
      : m.cmd === 'pickRecords' ? { nx: 2, id: m.id, ok: false, error: { code: 'cancelled' } }
      : { nx: 2, id: m.id, ok: false, error: { code: 'capability_not_declared', message: 'navigate' } }
    const nx = await createApp({ autoResize: false })
    expect(await nx.pickRecords({ type: 'sales.product' })).toBeNull()
    await expect(nx.navigate('/crm')).rejects.toMatchObject({ code: 'capability_not_declared' })
    nx.destroy()
  })

  it('ignores messages from other origins and delivers host events', async () => {
    const nx = await createApp({ autoResize: false })
    const got: unknown[] = []
    nx.on('theme.changed', (d) => got.push(d))
    const bad = new MessageEvent('message', { data: { nx: 2, event: 'theme.changed', data: 'x' }, origin: 'https://evil.com' })
    Object.defineProperty(bad, 'source', { value: fakeParent })
    window.dispatchEvent(bad)
    const good = new MessageEvent('message', { data: { nx: 2, event: 'theme.changed', data: { theme: 'dark' } }, origin: HOST })
    Object.defineProperty(good, 'source', { value: fakeParent })
    window.dispatchEvent(good)
    expect(got).toEqual([{ theme: 'dark' }])
    nx.destroy()
  })

  it('times out silent hosts but never times out confirm', async () => {
    const nx = await createApp({ autoResize: false, timeoutMs: 20 })
    answer = () => undefined
    await expect(nx.toast.show('x')).rejects.toMatchObject({ code: 'timeout' })
    let settled = false
    void nx.confirm({ title: 'ok?' }).then(() => { settled = true }, () => undefined)
    await new Promise((r) => setTimeout(r, 60))
    expect(settled).toBe(false)
    nx.destroy()
  })
})
