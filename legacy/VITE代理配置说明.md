# Vite代理配置说明

## 概述

本项目使用Vite代理来解决前端调用后端API的端口不一致问题。前端运行在5175端口，后端运行在3002端口，通过Vite代理自动转发API请求。

## 配置详情

### 1. Vite代理配置 (vite.config.ts)

```typescript
proxy: {
  '/api': {
    target: `http://${backendHost}:${backendPort}`, // 后端地址
    changeOrigin: true,
    secure: false,
    configure: (proxy, options) => {
      // 代理错误处理
      proxy.on('error', (err, req, res) => {
        console.log('🚨 代理错误:', err.message);
      });
      // 请求转发日志
      proxy.on('proxyReq', (proxyReq, req, res) => {
        console.log(`📤 转发请求: ${req.method} ${req.url} -> http://${backendHost}:${backendPort}${req.url}`);
      });
      // 响应接收日志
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
}
```

### 2. 环境变量配置

```bash
# 前端配置
FRONTEND_PORT=5175
FRONTEND_HOST=localhost

# 后端配置
SERVER_PORT=3002
BACKEND_HOST=localhost

# Vite API配置
VITE_API_BASE_URL=/api
```

## 启动步骤

### 1. 启动后端服务

```bash
# 在项目根目录执行
npm run server
# 或者
node server.js
```

后端将在 http://localhost:3002 启动

### 2. 启动前端开发服务器

```bash
# 在项目根目录执行
npm run dev
```

前端将在 http://localhost:5175 启动（如果端口被占用，会自动选择下一个可用端口）

### 3. 验证代理是否工作

启动后，在浏览器控制台和终端中应该看到：

```
📤 转发请求: GET /api/users -> http://localhost:3002/api/users
📥 收到响应: 200 /api/users
```

## API调用方式

### 1. 使用相对路径（推荐）

```typescript
// ✅ 正确 - 使用相对路径
const response = await fetch('/api/users')

// ❌ 错误 - 硬编码端口
const response = await fetch('http://localhost:3002/api/users')
```

### 2. 使用API工具函数（推荐）

```typescript
import { apiGet, apiPost } from '@/utils/api'

// GET请求
const users = await apiGet('/users')

// POST请求
const result = await apiPost('/users', { name: 'test' })
```

### 3. 使用配置变量

```typescript
import { config } from '@/config/index'

const response = await fetch(`${config.api.baseUrl}/users`)
```

## 常见问题

### 1. 端口冲突

如果5175端口被占用，Vite会自动选择下一个可用端口（5176, 5177等）

### 2. 代理不工作

检查：
- 后端是否在3002端口启动
- 前端是否使用相对路径调用API
- 环境变量是否正确配置

### 3. CORS错误

使用Vite代理后，前端和后端在同一个域名下，不会出现CORS问题。

## 优势

1. **开发体验好**：前端热重载、调试工具正常工作
2. **配置简单**：只需要在Vite中配置一次代理
3. **无端口冲突**：前后端可以独立运行
4. **部署灵活**：生产环境可以轻松分离前后端

## 注意事项

1. 确保所有API调用都使用相对路径（以`/api`开头）
2. 不要在前端代码中硬编码后端端口
3. 代理只在开发环境生效，生产环境需要配置nginx等反向代理
