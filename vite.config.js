import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api/trackingmore': {
        target: 'https://api.trackingmore.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/trackingmore/, ''),
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            // The API key will be passed from the frontend
          });
        }
      }
    }
  }
})
