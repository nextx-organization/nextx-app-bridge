/**
 * @nextxai/app-bridge — App Bridge v2 for pages embedded in NextX / Gym Master.
 *
 *   import { createApp } from '@nextxai/app-bridge'
 *   const nx = await createApp()
 *   const { record, user } = await nx.context()
 *   const res = await nx.fetch('/api/orders')       // Authorization: Bearer <session token>
 *   nx.toast.show('Saved', { tone: 'success' })
 *
 * Protocol: page → host `{ nx: 2, id, cmd, args }`, host → page `{ nx: 2, id, ok, data | error }`,
 * host events `{ nx: 2, event, data }`. Declare `embed.bridge: 2` in nextx.app.json so the session token is
 * never put on the URL, and list commands that need it in `embed.capabilities`.
 */

export type Capability = 'navigate' | 'pick' | 'composer' | 'print' | 'record.read'
export type ToastTone = 'success' | 'error' | 'info' | 'warning'
export type HostEvent = 'theme.changed' | 'locale.changed' | 'record.updated' | 'saveBar.save' | 'saveBar.discard'

export interface AppContext {
  bridge: 2
  host: 'web' | 'mobile'
  locale: string
  theme: 'light' | 'dark'
  surface: string
  record: { id: string } | null
  records: string[]
  appVersion: string | null
  capabilities: Capability[]
  user: { id: string; name: string; role?: string | null } | null
}

export interface PickedRecord { id: string; name: string }

export type BridgeErrorCode =
  | 'unknown_command' | 'capability_not_declared' | 'surface_not_allowed' | 'invalid_args'
  | 'not_supported' | 'no_session' | 'cancelled' | 'failed' | 'timeout' | 'not_embedded'

export class BridgeError extends Error {
  constructor(public readonly code: BridgeErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'BridgeError'
  }
}

export interface CreateAppOptions {
  /** Extra host origins to trust (e.g. a self-hosted NextX). NextX and Gym Master domains are trusted by default. */
  allowedOrigins?: string[]
  /** Trust http://localhost:* hosts — only for local development. */
  dev?: boolean
  /** Resize the frame to the page height automatically (default true). */
  autoResize?: boolean
  /** Per-command timeout in ms (default 15000; confirm/pickRecords wait for the user and have no timeout). */
  timeoutMs?: number
}

const DEFAULT_HOST = /^https:\/\/([a-z0-9-]+\.)*(nextx\.vn|gymmaster\.vn)$/
const LOCALHOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/
const WAITS_FOR_USER = new Set(['confirm', 'pickRecords'])

/** Resolve the host origin from `nx_origin` (added by NextX) and refuse anything not trusted. */
export function resolveHostOrigin(search: string, opts: Pick<CreateAppOptions, 'allowedOrigins' | 'dev'> = {}): string | null {
  const origin = new URLSearchParams(search).get('nx_origin')
  if (!origin) return null
  if (DEFAULT_HOST.test(origin)) return origin
  if (opts.dev && LOCALHOST.test(origin)) return origin
  if (opts.allowedOrigins?.includes(origin)) return origin
  return null
}

let seq = 0
const nextId = () => `nx${Date.now().toString(36)}${(seq++).toString(36)}`

export interface NextXApp {
  readonly hostOrigin: string
  context(): Promise<AppContext>
  getSessionToken(): Promise<string>
  /** fetch() to YOUR backend with `Authorization: Bearer <session token>` (refreshed automatically). */
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
  toast: { show(text: string, opts?: { tone?: ToastTone }): Promise<void> }
  loading(on: boolean): Promise<void>
  confirm(opts: { title: string; body?: string; danger?: boolean }): Promise<boolean>
  resize(height: number): Promise<void>
  close(result?: unknown): Promise<void>
  saveBar: { show(): Promise<void>; hide(): Promise<void> }
  navigate(path: string): Promise<void>
  openRecord(type: string, id: string): Promise<void>
  pickRecords(opts: { type: string; multiple?: boolean }): Promise<PickedRecord[] | null>
  insertText(text: string): Promise<void>
  insertAttachment(file: { url: string; name: string }): Promise<void>
  record: { get(fields?: string[]): Promise<Record<string, unknown>>; refresh(): Promise<void> }
  clipboard: { write(text: string): Promise<void> }
  print(url: string): Promise<void>
  on(event: HostEvent, handler: (data: unknown) => void): () => void
  destroy(): void
}

/**
 * Connect to the NextX host. Rejects with `not_embedded` when the page is not opened inside NextX
 * (no trusted `nx_origin`) — render a normal sign-in page in that case.
 */
export async function createApp(options: CreateAppOptions = {}): Promise<NextXApp> {
  if (typeof window === 'undefined' || window.parent === window) throw new BridgeError('not_embedded')
  const resolved = resolveHostOrigin(window.location.search, options)
  if (!resolved) throw new BridgeError('not_embedded', 'nx_origin missing or not trusted')
  const hostOrigin: string = resolved

  const timeoutMs = options.timeoutMs ?? 15_000
  const pending = new Map<string, { resolve: (v: unknown) => void; reject: (e: unknown) => void; timer?: ReturnType<typeof setTimeout> }>()
  const listeners = new Map<string, Set<(d: unknown) => void>>()

  const onMessage = (e: MessageEvent) => {
    if (e.origin !== hostOrigin || e.source !== window.parent) return
    const d = e.data as { nx?: unknown; id?: unknown; ok?: unknown; data?: unknown; error?: { code?: string; message?: string }; event?: unknown } | null
    if (!d || d.nx !== 2) return
    if (typeof d.event === 'string') {
      listeners.get(d.event)?.forEach((h) => { try { h(d.data) } catch { /* listener errors stay in the app */ } })
      return
    }
    if (typeof d.id !== 'string') return
    const p = pending.get(d.id)
    if (!p) return
    pending.delete(d.id)
    if (p.timer) clearTimeout(p.timer)
    if (d.ok) p.resolve(d.data)
    else p.reject(new BridgeError((d.error?.code ?? 'failed') as BridgeErrorCode, d.error?.message))
  }
  window.addEventListener('message', onMessage)

  function send<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
    const id = nextId()
    return new Promise<T>((resolve, reject) => {
      const entry: { resolve: (v: unknown) => void; reject: (e: unknown) => void; timer?: ReturnType<typeof setTimeout> } = {
        resolve: resolve as (v: unknown) => void, reject,
      }
      if (!WAITS_FOR_USER.has(cmd)) {
        entry.timer = setTimeout(() => { pending.delete(id); reject(new BridgeError('timeout', cmd)) }, timeoutMs)
      }
      pending.set(id, entry)
      window.parent.postMessage({ nx: 2, id, cmd, args }, hostOrigin)
    })
  }

  let token: { value: string; exp: number } | null = null
  async function getSessionToken(): Promise<string> {
    if (token && token.exp - Date.now() > 10_000) return token.value
    const r = await send<{ token: string; expiresAt: string }>('getSessionToken')
    token = { value: r.token, exp: Date.parse(r.expiresAt) }
    return r.token
  }

  let observer: ResizeObserver | null = null
  if (options.autoResize !== false && typeof ResizeObserver !== 'undefined') {
    let last = 0
    observer = new ResizeObserver(() => {
      const h = Math.ceil(document.documentElement.scrollHeight)
      if (Math.abs(h - last) > 4) { last = h; void send('resize', { height: h }).catch(() => undefined) }
    })
    observer.observe(document.documentElement)
  }

  const app: NextXApp = {
    hostOrigin,
    context: () => send<AppContext>('context'),
    getSessionToken,
    async fetch(input, init = {}) {
      const headers = new Headers(init.headers)
      headers.set('Authorization', `Bearer ${await getSessionToken()}`)
      return fetch(input, { ...init, headers })
    },
    toast: { show: (text, opts) => send('toast.show', { text, tone: opts?.tone ?? 'info' }) },
    loading: (on) => send('loading', { on }),
    confirm: async (o) => (await send<{ confirmed: boolean }>('confirm', o)).confirmed,
    resize: (height) => send('resize', { height }),
    close: (result) => send('close', { result }),
    saveBar: { show: () => send('saveBar.show'), hide: () => send('saveBar.hide') },
    navigate: (path) => send('navigate', { path }),
    openRecord: (type, id) => send('openRecord', { type, id }),
    async pickRecords(o) {
      try {
        return (await send<{ records: PickedRecord[] }>('pickRecords', { type: o.type, multiple: o.multiple === true })).records
      } catch (e) {
        if (e instanceof BridgeError && e.code === 'cancelled') return null
        throw e
      }
    },
    insertText: (text) => send('insertText', { text }),
    insertAttachment: (file) => send('insertAttachment', file),
    record: {
      get: (fields = []) => send<Record<string, unknown>>('record.get', { fields }),
      refresh: () => send('record.refresh'),
    },
    clipboard: { write: (text) => send('clipboard.write', { text }) },
    print: (url) => send('print', { url }),
    on(event, handler) {
      const set = listeners.get(event) ?? new Set()
      set.add(handler)
      listeners.set(event, set)
      return () => set.delete(handler)
    },
    destroy() {
      window.removeEventListener('message', onMessage)
      observer?.disconnect()
      pending.forEach((p) => { if (p.timer) clearTimeout(p.timer); p.reject(new BridgeError('failed', 'destroyed')) })
      pending.clear()
      listeners.clear()
    },
  }
  await app.context() // handshake — fails fast when the host does not answer
  return app
}
