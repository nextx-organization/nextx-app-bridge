// ESM + CJS cho npm, IIFE (window.NextX) cho CDN <script src=".../app-bridge/v2.js">.
import { build } from 'esbuild'
const common = { entryPoints: ['src/index.ts'], bundle: true, target: 'es2020', sourcemap: true }
await build({ ...common, format: 'esm', outfile: 'dist/index.js' })
await build({ ...common, format: 'cjs', outfile: 'dist/index.cjs' })
await build({ ...common, format: 'iife', globalName: 'NextX', minify: true, outfile: 'dist/app-bridge.min.js' })
// UI kit (/ui): ESM + CJS + IIFE window.NextXUI cho CDN <script src=".../dist/app-ui.min.js">.
const ui = { entryPoints: ['src/ui/index.ts'], bundle: true, target: 'es2020', sourcemap: true }
await build({ ...ui, format: 'esm', outfile: 'dist/ui.js' })
await build({ ...ui, format: 'cjs', outfile: 'dist/ui.cjs' })
await build({ ...ui, format: 'iife', globalName: 'NextXUI', minify: true, outfile: 'dist/app-ui.min.js' })
