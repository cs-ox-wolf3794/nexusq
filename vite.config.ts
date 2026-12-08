/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Base path is "/" for the custom domain (nexus.gygante.com) and local dev.
// A sub-path host (e.g. a GitHub Pages project site) would set NEXUSQ_BASE="/<repo>/";
// the current deploy workflow does not need to.
export default defineConfig({
  base: process.env.NEXUSQ_BASE ?? '/',
  plugins: [react()],
  test: {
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
