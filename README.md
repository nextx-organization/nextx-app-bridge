# @nextxai/app-bridge

Talk to NextX (and Gym Master) from a page your app shows **inside** the product — app pages, modals,
record tabs and home widgets declared in `nextx.app.json`.

```bash
npm install @nextxai/app-bridge
```

```html
<!-- or without a bundler -->
<script src="https://cdn.jsdelivr.net/npm/@nextxai/app-bridge@2/dist/app-bridge.min.js"></script>
<script>NextX.createApp().then(nx => nx.toast.show('Hello'))</script>
```

## Manifest

```json
{
  "embed": {
    "origins": ["https://your-app.example.com"],
    "bridge": 2,
    "capabilities": ["navigate", "pick"]
  }
}
```

`bridge: 2` keeps the session token off the URL — your page asks for it with `getSessionToken()`.
No third-party cookies are needed, so the page works in Safari and iOS.

## Usage

```ts
import { createApp, BridgeError } from '@nextxai/app-bridge'

try {
  const nx = await createApp()
  const ctx = await nx.context()            // { surface, record, user, locale, theme, ... }

  // Call your own backend; the token is a 60-second ES256 JWT (aud = your client_id).
  const res = await nx.fetch('/api/warranty', { method: 'POST', body: JSON.stringify({ contactId: ctx.record?.id }) })

  nx.saveBar.show()                          // "Unsaved changes" bar; NextX asks before closing
  nx.on('saveBar.save', async () => { await save(); nx.saveBar.hide(); nx.toast.show('Saved', { tone: 'success' }) })

  const products = await nx.pickRecords({ type: 'sales.product', multiple: true })   // needs "pick"
  if (await nx.confirm({ title: 'Delete link?', danger: true })) { /* ... */ }
  await nx.record.refresh()                  // reload the record and app cards after you wrote via API
} catch (e) {
  if (e instanceof BridgeError && e.code === 'not_embedded') showStandaloneLogin()
}
```

| Method | Needs capability | Where |
|---|---|---|
| `context()`, `getSessionToken()`, `fetch()` | — | everywhere |
| `toast.show`, `loading`, `confirm`, `resize`, `close`, `saveBar.*`, `clipboard.write` | — | everywhere |
| `navigate(path)`, `openRecord(type, id)` | `navigate` | everywhere |
| `pickRecords({ type, multiple })` | `pick` | everywhere |
| `insertText(text)` | — | `chat.composer` |
| `insertAttachment({ url, name })` | `composer` | `chat.composer` |
| `record.get(fields)` | `record.read` | record surfaces |
| `record.refresh()` | — | record surfaces |
| `print(url)` | `print` | everywhere (URL on your origin) |

Events: `theme.changed`, `locale.changed`, `record.updated`, `saveBar.save`, `saveBar.discard`.

Errors are `BridgeError` with `code`: `capability_not_declared`, `surface_not_allowed`, `invalid_args`,
`not_supported`, `no_session`, `timeout`, `not_embedded`, `failed`.

## UI kit (`/ui`)

Make embedded pages look like the rest of NextX — same tokens, light/dark follows the user's NextX theme.

```html
<script src="https://cdn.jsdelivr.net/npm/@nextxai/app-bridge@2/dist/app-bridge.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@nextxai/app-bridge@2/dist/app-ui.min.js"></script>
<script>NextX.createApp().then(nx => NextXUI.mountUi({ app: nx }))</script>
```

```ts
import { createApp } from '@nextxai/app-bridge'
import { mountUi } from '@nextxai/app-bridge/ui'
mountUi({ app: await createApp() })
```

Plain `button`, `input`, `select`, `textarea` and `table` are styled for you (button variants: `secondary`, `ghost`,
`danger`; `aria-busy="true"` shows a spinner). Components: `<nx-card>`, `<nx-badge tone="success|warning|danger|info|neutral">`,
`<nx-banner tone>`, `<nx-stat label value delta>`, `<nx-empty>`, `<nx-spinner>`, `<nx-tabs>` (children with `data-tab`).
Layout helpers: `.nx-row`, `.nx-stack`, `.nx-grid`, `.nx-muted`.

## Verify the token on your server

Verify with the JWKS published at `https://developers.nextx.vn/docs/apps` (same keys as card tickets):
algorithm ES256, `aud` equals your `client_id`, reject when expired.

## Security

- Messages are only accepted from the NextX host origin and only sent to it.
- The host only accepts messages from your app's frame and the origin you declared in `embed.origins`.
- `navigate` only accepts in-product paths; `print` only accepts URLs on your own origin.

Docs: https://developers.nextx.vn/docs/apps/bridge
