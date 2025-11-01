import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: process.env.FRONTEND_PORT || 3000,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: `http://localhost:${process.env.BACKEND_PORT || 3003}`,
        changeOrigin: true,
        secure: false,
      }
    },
    // 添加允许的主机
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'nwzngyrlttbw.sealoshzh.site'
    ]
  }
})