import { beforeEach, describe, expect, it } from 'vitest'
import { mountUi, setTheme } from '../src/ui/index'

type Handler = (d: unknown) => void

function fakeApp(theme: 'light' | 'dark') {
  const handlers: Handler[] = []
  return {
    context: async () => ({ theme }),
    on: (_e: 'theme.changed', h: Handler) => { handlers.push(h); return () => {} },
    emit: (d: unknown) => handlers.forEach((h) => h(d)),
  }
}

describe('app-bridge/ui', () => {
  beforeEach(() => { document.head.innerHTML = ''; document.body.innerHTML = ''; document.documentElement.removeAttribute('data-nx-theme') })

  it('chèn CSS một lần + class nx-ui', () => {
    mountUi({ theme: 'light' }); mountUi({ theme: 'light' })
    expect(document.querySelectorAll('#nx-ui-style')).toHaveLength(1)
    expect(document.body.classList.contains('nx-ui')).toBe(true)
  })

  it('theme theo NextX và đổi khi theme.changed', async () => {
    const app = fakeApp('dark')
    mountUi({ app, theme: 'light' })
    await Promise.resolve(); await Promise.resolve()
    expect(document.documentElement.dataset.nxTheme).toBe('dark')
    app.emit({ theme: 'light' })
    expect(document.documentElement.dataset.nxTheme).toBe('light')
  })

  it('nx-stat thoát HTML + delta âm có class down', () => {
    mountUi()
    document.body.innerHTML = '<nx-stat label="<b>x</b>" value="72" delta="-4"></nx-stat>'
    const el = document.querySelector('nx-stat')!
    expect(el.querySelector('.nx-stat-label')!.textContent).toBe('<b>x</b>')
    expect(el.querySelector('.nx-stat-delta')!.classList.contains('down')).toBe(true)
  })

  it('nx-tabs dựng tablist, chọn tab bằng click', () => {
    mountUi()
    document.body.innerHTML = '<nx-tabs><section data-tab="A">a</section><section data-tab="B">b</section></nx-tabs>'
    const tabs = document.querySelectorAll('[role=tab]')
    expect(tabs).toHaveLength(2)
    ;(tabs[1] as HTMLButtonElement).click()
    const panels = document.querySelectorAll('[role=tabpanel]') as NodeListOf<HTMLElement>
    expect(panels[0]!.hidden).toBe(true)
    expect(panels[1]!.hidden).toBe(false)
  })

  it('setTheme đặt data-nx-theme', () => { setTheme('dark'); expect(document.documentElement.dataset.nxTheme).toBe('dark') })
})
