import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/scrape': 'http://localhost:3001',
      '/scrape-concern': 'http://localhost:3001',
      '/scrape-bulk': 'http://localhost:3001',
      '/crawl': { target: 'http://localhost:3001', changeOrigin: true },
      '/crawl-state': 'http://localhost:3001',
      '/crawl-clear': 'http://localhost:3001',
    }
  }
})