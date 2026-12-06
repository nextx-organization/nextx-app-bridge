/**
 * @nextxai/app-bridge/ui — giao diện cho trang app nhúng trong NextX, khớp token NextX, sáng/tối theo NextX.
 *
 *   import { mountUi } from '@nextxai/app-bridge/ui'
 *   const nx = await createApp(); mountUi({ app: nx })   // chèn CSS, đặt class nx-ui, theo dõi theme.changed
 *
 * Viết HTML thường (button, input, select, table) — kiểu đã chuẩn. Thêm: <nx-card>, <nx-badge tone>, <nx-banner tone>,
 * <nx-stat label value delta>, <nx-empty>, <nx-spinner>, <nx-tabs>. Nút đang chạy: `aria-busy="true"`.
 * Biến thể nút: class `secondary` · `ghost` · `danger`.
 */
import { CSS } from './styles'

export type Theme = 'light' | 'dark'

interface ThemeSource {
  context(): Promise<{ theme: Theme }>
  on(event: 'theme.changed', handler: (data: unknown) => void): () => void
}

export interface MountUiOptions {
  /** Phiên App Bridge — có thì lấy theme hiện tại và đổi theo khi người dùng đổi trong NextX. */
  app?: ThemeSource | null
  /** Theme khi chạy ngoài NextX (mặc định theo prefers-color-scheme). */
  theme?: Theme
  /** Phần tử gốc nhận class nx-ui (mặc định document.body). */
  root?: HTMLElement
}

const STYLE_ID = 'nx-ui-style'

export function setTheme(theme: Theme): void {
  document.documentElement.dataset.nxTheme = theme
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = CSS
  document.head.appendChild(el)
}

/** Chèn CSS + đăng ký component + đặt theme. Gọi nhiều lần vẫn an toàn. Trả hàm huỷ theo dõi theme. */
export function mountUi(options: MountUiOptions = {}): () => void {
  injectStyles()
  defineElements()
  ;(options.root ?? document.body).classList.add('nx-ui')
  const fallback: Theme = options.theme
    ?? (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  setTheme(fallback)
  const app = options.app
  if (!app) return () => {}
  void app.context().then((c) => setTheme(c.theme === 'dark' ? 'dark' : 'light')).catch(() => {})
  return app.on('theme.changed', (data) => {
    const t = (data as { theme?: string } | null)?.theme
    setTheme(t === 'dark' ? 'dark' : 'light')
  })
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

class NxStat extends HTMLElement {
  static observedAttributes = ['label', 'value', 'delta']
  connectedCallback() { this.render() }
  attributeChangedCallback() { this.render() }
  private render() {
    const label = this.getAttribute('label') ?? ''
    const value = this.getAttribute('value') ?? ''
    const delta = this.getAttribute('delta')
    const down = delta?.trim().startsWith('-')
    this.innerHTML = `<span class="nx-stat-label">${escapeHtml(label)}</span><span class="nx-stat-value">${escapeHtml(value)}</span>`
      + (delta ? `<span class="nx-stat-delta${down ? ' down' : ''}">${escapeHtml(delta)}</span>` : '')
  }
}

class NxEmpty extends HTMLElement {
  connectedCallback() {
    if (!this.textContent?.trim()) this.textContent = this.getAttribute('text') ?? ''
    this.setAttribute('role', 'status')
  }
}

class NxSpinner extends HTMLElement {
  connectedCallback() {
    this.setAttribute('role', 'progressbar')
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', this.getAttribute('label') ?? 'Loading')
  }
}

class NxBanner extends HTMLElement {
  connectedCallback() {
    const tone = this.getAttribute('tone')
    this.setAttribute('role', tone === 'danger' || tone === 'warning' ? 'alert' : 'status')
  }
}

/**
 * <nx-tabs><section data-tab="Tổng quan">…</section><section data-tab="Lịch sử">…</section></nx-tabs>
 * Mỗi con trực tiếp có data-tab là một tab; phát sự kiện `nx-change` (detail.index).
 */
class NxTabs extends HTMLElement {
  private built = false
  connectedCallback() {
    if (this.built) return
    this.built = true
    const panels = Array.from(this.children).filter((c): c is HTMLElement => c instanceof HTMLElement && c.dataset.tab != null)
    const list = document.createElement('div')
    list.setAttribute('role', 'tablist')
    const uid = Math.random().toString(36).slice(2, 8)
    const tabs = panels.map((p, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('role', 'tab')
      b.id = `nx-tab-${uid}-${i}`
      b.textContent = p.dataset.tab ?? ''
      p.setAttribute('role', 'tabpanel')
      p.setAttribute('aria-labelledby', b.id)
      b.addEventListener('click', () => select(i))
      b.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          const n = (i + (e.key === 'ArrowRight' ? 1 : panels.length - 1)) % panels.length
          select(n); tabs[n]?.focus()
        }
      })
      list.appendChild(b)
      return b
    })
    const select = (idx: number) => {
      tabs.forEach((t, i) => { t.setAttribute('aria-selected', String(i === idx)); t.tabIndex = i === idx ? 0 : -1 })
      panels.forEach((p, i) => { p.hidden = i !== idx })
      this.dispatchEvent(new CustomEvent('nx-change', { detail: { index: idx } }))
    }
    this.prepend(list)
    select(Math.max(0, Number(this.getAttribute('selected') ?? 0) || 0))
  }
}

const ELEMENTS: [string, CustomElementConstructor][] = [
  ['nx-stat', NxStat], ['nx-empty', NxEmpty], ['nx-spinner', NxSpinner], ['nx-banner', NxBanner], ['nx-tabs', NxTabs],
  // nx-card, nx-badge chỉ cần CSS — vẫn đăng ký để :defined chạy và không bị coi là phần tử lạ.
  ['nx-card', class extends HTMLElement {}], ['nx-badge', class extends HTMLElement {}],
]

export function defineElements(): void {
  if (typeof customElements === 'undefined') return
  for (const [name, ctor] of ELEMENTS) if (!customElements.get(name)) customElements.define(name, ctor)
}

export { CSS }
