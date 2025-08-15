import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd(), '')
  
  // 从环境变量读取配置
  const frontendPort = parseInt(env.FRONTEND_PORT || '5175')
  const backendHost = env.BACKEND_HOST || 'localhost'
  const backendPort = parseInt(env.SERVER_PORT || env.PORT || '3002')
  
  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    server: {
      port: frontendPort,
      host: env.FRONTEND_HOST || 'localhost',
      open: true,
      proxy: {
        '/api': {
          target: `http://${backendHost}:${backendPort}`,
          changeOrigin: true,
          secure: false,
          configure: (proxy, options) => {
            proxy.on('error', (err, req, res) => {
              console.log('🚨 代理错误:', err.message);
            });
            proxy.on('proxyReq', (proxyReq, req, res) => {
              console.log(`📤 转发请求: ${req.method} ${req.url} -> http://${backendHost}:${backendPort}${req.url}`);
            });
            proxy.on('proxyRes', (proxyRes, req, res) => {
              console.log(`📥 收到响应: ${proxyRes.statusCode} ${req.url}`);
            });
          },
        },
        '/health': {
          target: `http://${backendHost}:${backendPort}`,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      minify: 'terser',
      rollupOptions: {
        external: ['mysql2', 'mysql2/promise'],
        output: {
          chunkFileNames: 'assets/js/[name]-[hash].js',
          entryFileNames: 'assets/js/[name]-[hash].js',
          assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
        },
      },
    },
    optimizeDeps: {
      include: ['vue', 'vue-router', 'pinia'],
      exclude: ['mysql2']
    },
    define: {
      global: 'globalThis',
    },
  }
})