import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.js'],
    coverage: {
      reporter: ['text', 'json-summary'],
      // Kernlogik: reine Modell-/Auswertungs-/Export-Module. Composables sind
      // IO-Orchestrierung und laufen indirekt über den App-Boot-Test.
      include: ['src/utils/**', 'src/services/**', 'src/stores/**'],
      thresholds: {
        lines: 70,
        functions: 70,
        statements: 70,
        branches: 50
      }
    }
  }
})
