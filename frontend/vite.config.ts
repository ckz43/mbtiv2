import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [
      vue(),
      vueDevTools(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      },
    },
    server: {
      host: '0.0.0.0',  // 移动端调试
      port: 5175,
      strictPort: true,  // 如果端口被占用则失败，而不是尝试其他端口
      proxy: {
        '/api': {
          target: `http://localhost:${env.VITE_BACKEND_PORT || '3002'}`,
          changeOrigin: true,
          configure: (proxy, options) => {
            proxy.on('proxyReq', (proxyReq, req, res) => {
              console.log(`📤 转发请求: ${req.method} ${req.url} -> ${options.target}${req.url}`)
            })
            proxy.on('proxyRes', (proxyRes, req, res) => {
              console.log(`📥 收到响应: ${proxyRes.statusCode} ${req.url}`)
            })
          }
        },
      },
    },
    build: {
      rollupOptions: {
        output: {
          // 移动端优化：减少chunk数量
          manualChunks: {
            vendor: ['vue', 'vue-router', 'pinia'],
            utils: ['axios', '@vueuse/core', 'uuid'],
          },
        },
      },
    },
    // 移动端调试配置
    define: {
      __VUE_PROD_DEVTOOLS__: mode !== 'production',
    },
  }
})
