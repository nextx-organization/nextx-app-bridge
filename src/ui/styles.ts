/**
 * Token + kiểu cho trang app nhúng trong NextX (đồng bộ token NextX: nền phẳng, viền mảnh, bo 8px, nhấn emerald).
 * Kiểu áp lên PHẦN TỬ GỐC (button/input/select/textarea/table) dưới `.nx-ui` để app viết HTML thường vẫn giống NextX;
 * web component (<nx-badge>…) dùng chung token. Sáng/tối theo `data-nx-theme` trên <html> (ui.ts tự đặt theo NextX).
 */
export const CSS = `
:root{--nx-accent:#10b981;--nx-accent-fg:#fff;--nx-accent-soft:#d1fae5;--nx-accent-soft-fg:#047857;
--nx-bg:#fff;--nx-card:#fff;--nx-elevated:#f1f5f9;--nx-hover:#f1f5f9;--nx-fg:#0f172a;--nx-muted:#475569;
--nx-border:rgba(15,23,42,.12);--nx-border-strong:rgba(15,23,42,.22);
--nx-success:#10b981;--nx-warning:#f59e0b;--nx-danger:#ef4444;--nx-info:#3b82f6;
--nx-radius:8px;--nx-font:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--nx-h:36px;color-scheme:light}
:root[data-nx-theme=dark]{--nx-accent:#22c55e;--nx-accent-fg:#052e16;--nx-accent-soft:rgba(16,185,129,.16);--nx-accent-soft-fg:#6ee7b7;
--nx-bg:#0f1320;--nx-card:#151a2b;--nx-elevated:#1c2236;--nx-hover:#1f2742;--nx-fg:#f1f5f9;--nx-muted:#94a3b8;
--nx-border:rgba(148,163,184,.16);--nx-border-strong:rgba(148,163,184,.3);
--nx-success:#22c55e;--nx-warning:#fbbf24;--nx-danger:#f87171;--nx-info:#60a5fa;color-scheme:dark}
.nx-ui{margin:0;padding:16px;background:var(--nx-bg);color:var(--nx-fg);font:14px/1.5 var(--nx-font)}
.nx-ui h1,.nx-ui h2,.nx-ui h3{margin:0 0 8px;font-weight:600;line-height:1.3}.nx-ui h1{font-size:20px}.nx-ui h2{font-size:17px}.nx-ui h3{font-size:15px}
.nx-ui p{margin:0 0 8px}.nx-ui a{color:var(--nx-accent)}.nx-ui .nx-muted{color:var(--nx-muted)}
.nx-ui label{display:block;margin:12px 0 4px;font-weight:500}
.nx-ui input:not([type=checkbox]):not([type=radio]),.nx-ui select,.nx-ui textarea{width:100%;box-sizing:border-box;min-height:var(--nx-h);padding:6px 10px;
border:1px solid var(--nx-border-strong);border-radius:var(--nx-radius);background:var(--nx-card);color:var(--nx-fg);font:inherit}
.nx-ui textarea{min-height:80px;resize:vertical}
.nx-ui input:focus-visible,.nx-ui select:focus-visible,.nx-ui textarea:focus-visible,.nx-ui button:focus-visible{outline:2px solid var(--nx-accent);outline-offset:1px}
.nx-ui input[type=checkbox],.nx-ui input[type=radio]{accent-color:var(--nx-accent)}
.nx-ui button{display:inline-flex;align-items:center;gap:6px;height:var(--nx-h);padding:0 14px;border-radius:var(--nx-radius);border:1px solid var(--nx-accent);
background:var(--nx-accent);color:var(--nx-accent-fg);font:inherit;font-weight:500;cursor:pointer}
.nx-ui button[disabled]{opacity:.55;cursor:not-allowed}
.nx-ui button.secondary{background:var(--nx-card);color:var(--nx-fg);border-color:var(--nx-border-strong)}
.nx-ui button.ghost{background:transparent;color:var(--nx-fg);border-color:transparent}.nx-ui button.ghost:hover,.nx-ui button.secondary:hover{background:var(--nx-hover)}
.nx-ui button.danger{background:var(--nx-danger);border-color:var(--nx-danger);color:#fff}
.nx-ui button[aria-busy=true]::before{content:"";width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:nx-spin .7s linear infinite}
.nx-ui table{width:100%;border-collapse:collapse;font-size:14px}.nx-ui th{text-align:left;font-weight:600;color:var(--nx-muted);font-size:12px}
.nx-ui th,.nx-ui td{padding:8px 10px;border-bottom:1px solid var(--nx-border)}.nx-ui tbody tr:hover{background:var(--nx-hover)}
.nx-ui .nx-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.nx-ui .nx-stack>*+*{margin-top:12px}
.nx-ui .nx-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
nx-card{display:block;border:1px solid var(--nx-border);border-radius:var(--nx-radius);background:var(--nx-card);padding:14px}
nx-card>[slot=title],nx-card .nx-card-title{display:block;font-weight:600;margin-bottom:8px}
nx-badge{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;font-size:12px;font-weight:500;
background:var(--nx-accent-soft);color:var(--nx-accent-soft-fg);white-space:nowrap}
nx-badge[tone=warning]{background:color-mix(in srgb,var(--nx-warning) 18%,transparent);color:var(--nx-warning)}
nx-badge[tone=danger]{background:color-mix(in srgb,var(--nx-danger) 16%,transparent);color:var(--nx-danger)}
nx-badge[tone=info]{background:color-mix(in srgb,var(--nx-info) 16%,transparent);color:var(--nx-info)}
nx-badge[tone=neutral]{background:var(--nx-elevated);color:var(--nx-muted)}
nx-banner{display:block;padding:10px 12px;border-radius:var(--nx-radius);border:1px solid color-mix(in srgb,var(--nx-info) 35%,transparent);
background:color-mix(in srgb,var(--nx-info) 10%,transparent)}
nx-banner[tone=success]{border-color:color-mix(in srgb,var(--nx-success) 35%,transparent);background:color-mix(in srgb,var(--nx-success) 10%,transparent)}
nx-banner[tone=warning]{border-color:color-mix(in srgb,var(--nx-warning) 40%,transparent);background:color-mix(in srgb,var(--nx-warning) 12%,transparent)}
nx-banner[tone=danger]{border-color:color-mix(in srgb,var(--nx-danger) 35%,transparent);background:color-mix(in srgb,var(--nx-danger) 10%,transparent)}
nx-stat{display:block;border:1px solid var(--nx-border);border-radius:var(--nx-radius);background:var(--nx-card);padding:12px}
nx-stat .nx-stat-label{display:block;color:var(--nx-muted);font-size:12px}nx-stat .nx-stat-value{display:block;font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}
nx-stat .nx-stat-delta{font-size:12px;color:var(--nx-success)}nx-stat .nx-stat-delta.down{color:var(--nx-danger)}
nx-empty{display:block;text-align:center;padding:28px 12px;color:var(--nx-muted)}
nx-spinner{display:inline-block;width:18px;height:18px;border:2px solid var(--nx-accent);border-right-color:transparent;border-radius:50%;animation:nx-spin .7s linear infinite}
nx-tabs{display:block}nx-tabs [role=tablist]{display:flex;gap:4px;border-bottom:1px solid var(--nx-border);margin-bottom:12px}
nx-tabs [role=tab]{all:unset;cursor:pointer;padding:8px 12px;color:var(--nx-muted);border-bottom:2px solid transparent;font-weight:500}
nx-tabs [role=tab][aria-selected=true]{color:var(--nx-fg);border-bottom-color:var(--nx-accent)}nx-tabs [role=tabpanel][hidden]{display:none}
@keyframes nx-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){nx-spinner,.nx-ui button[aria-busy=true]::before{animation-duration:2s}}
`
