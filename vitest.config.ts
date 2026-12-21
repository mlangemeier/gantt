import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Chemin de base pour GitHub Pages
  base: '/gantt/',

  // Configuration React
  plugins: [react()],

  // Configuration Vitest
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'vitest.setup.ts',
        'dist/',
        '**/*.d.ts',
      ],
    },
  },
})