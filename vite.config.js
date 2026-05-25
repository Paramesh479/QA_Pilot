import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
    reporters: ['verbose', 'html'],
    outputFile: {
      html: './test-report/index.html',
    },
  },
})
