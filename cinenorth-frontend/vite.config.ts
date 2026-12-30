import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig as defineViteConfig } from 'vite'

const viteConfig = defineViteConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': 'http://localhost:4001',
      // Proxy dynamic sitemap to backend in dev
      '^/sitemap\.xml$': {
        target: 'http://localhost:4001',
        rewrite: () => '/api/v1/sitemap.xml',
      },
    },
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    sourcemap: false,
  },
})

export default defineConfig({
  ...viteConfig,
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: './src/test/setup.ts',
    css: false,
    env: { VITE_API_URL: '' },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: ['node_modules/**', 'src/test/**', '**/*.d.ts'],
    },
  },
})
