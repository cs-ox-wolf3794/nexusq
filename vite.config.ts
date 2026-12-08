/// <reference types="vitest/config" />
<<<<<<< HEAD
import { defineConfig, type Plugin } from 'vite'
=======
import { defineConfig } from 'vite'
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

<<<<<<< HEAD
/** Emits sw.js at build time with the shell precache list (index.html, the entry
 *  chunk + CSS, fonts, icons). Lazy chunks are cached on first use. The worker is
 *  only registered in production builds (see main.tsx). */
function serviceWorker(): Plugin {
  return {
    name: 'nexusq-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const entry = Object.values(bundle).filter((f) => f.type === 'chunk' && f.isEntry).map((f) => f.fileName)
      const css = Object.values(bundle).filter((f) => f.type === 'asset' && f.fileName.endsWith('.css')).map((f) => f.fileName)
      const statics = ['icons/icon-192.png', 'icons/icon-512.png', 'nexusq.svg', 'manifest.webmanifest',
        'fonts/IBMPlexSans-Regular.woff2', 'fonts/IBMPlexSans-SemiBold.woff2', 'fonts/IBMPlexMono-Regular.woff2']
      const precache = ['index.html', ...entry, ...css, ...statics]
      const version = createHash('sha256').update(precache.join('|')).digest('hex').slice(0, 12)
      const source = readFileSync(new URL('./src/sw/sw.template.js', import.meta.url), 'utf8')
        .replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(precache))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

=======
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
// Base path is "/" for the custom domain (nexus.gygante.com) and local dev.
// A sub-path host (e.g. a GitHub Pages project site) would set NEXUSQ_BASE="/<repo>/";
// the current deploy workflow does not need to.
export default defineConfig({
  base: process.env.NEXUSQ_BASE ?? '/',
<<<<<<< HEAD
  plugins: [react(), serviceWorker()],
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
=======
  plugins: [react()],
  test: {
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
    coverage: {
      provider: 'v8',
      include: ['src/lib/**'],
      exclude: ['src/lib/__tests__/**', 'src/lib/locales/**', 'src/lib/**/*.test.ts'],
      reporter: ['text-summary'],
      // Floor set just below the 2026-12-08 baseline (88.4 / 77.6 / 90.1 / 94.9).
      // Ratchet upward as coverage grows; never lower without a reason in the PR.
      thresholds: { statements: 86, branches: 75, functions: 88, lines: 93 },
    },
  },
})
