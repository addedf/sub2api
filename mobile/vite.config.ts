import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { VantResolver } from '@vant/auto-import-resolver'

const apiTarget = process.env.VITE_API_TARGET || 'http://127.0.0.1:18080'

export default defineConfig({
  plugins: [
    vue(),
    Components({
      dts: 'src/components.d.ts',
      resolvers: [VantResolver()],
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5174,
    host: true,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        configure(proxy) {
          // Local Web and H5 share a single Google redirect URI. Route only
          // the server's mobile flow back to this origin, before loading a SPA.
          proxy.on('proxyRes', (res, req) => {
            if (req.url?.split('?')[0] !== '/api/v1/auth/oauth/google/callback') return
            if (!/^localhost:\d+$/.test(req.headers.host || '')) return
            const target = new URL(apiTarget)
            if (!['localhost', '127.0.0.1'].includes(target.hostname)) return
            const callback = '/auth/oauth/callback'
            const webOrigin = 'http://localhost:' + target.port
            const location = res.headers.location
            if (!location || location.split('#')[0] !== webOrigin + callback) return
            const cookie = req.headers.cookie?.match(/(?:^|;\s*)email_oauth_redirect=([\w-]+)(?:;|$)/)
            if (!cookie) return
            const redirect = Buffer.from(cookie[1], 'base64url').toString()
            if (redirect.startsWith(callback + '?flow=')) {
              res.headers.location = location.slice(webOrigin.length)
            }
          })
        },
      },
      '/v1': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'vant-vendor': ['vant'],
          'http-vendor': ['axios'],
        },
      },
    },
  },
})
