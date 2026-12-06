# Changelog

## 2.1.0

- UI kit `@nextxai/app-bridge/ui` (+ CDN `dist/app-ui.min.js`, `window.NextXUI`): NextX tokens, light/dark from the host theme, styled native controls and `nx-*` components.

## 2.0.2

- Releases are now published from GitHub Actions with npm trusted publishing and provenance.

## 2.0.1

- First release on npm. Browser build also served from jsDelivr (`dist/app-bridge.min.js`).

## 2.0.0

- First public release of App Bridge v2: handshake, session token (`getSessionToken`, `fetch`), toast, loading,
  confirm, resize (automatic), close, save bar, navigate, openRecord, pickRecords, insertText, insertAttachment,
  record.get / record.refresh, clipboard, print, host events.
- ESM, CommonJS and a 4 KB browser build (`window.NextX`).
