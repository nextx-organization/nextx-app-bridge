// ESM + CJS cho npm, IIFE (window.NextX) cho CDN <script src=".../app-bridge/v2.js">.
import { build } from 'esbuild'
const common = { entryPoints: ['src/index.ts'], bundle: true, target: 'es2020', sourcemap: true }
await build({ ...common, format: 'esm', outfile: 'dist/index.js' })
await build({ ...common, format: 'cjs', outfile: 'dist/index.cjs' })
await build({ ...common, format: 'iife', globalName: 'NextX', minify: true, outfile: 'dist/app-bridge.min.js' })
