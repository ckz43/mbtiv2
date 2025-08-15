
# MBTI系统前后端分离API接入完整指南

## 📋 目录
- [1. 项目架构概览](#1-项目架构概览)
- [2. API设计原则](#2-api设计原则)
- [3. 数据流程设计](#3-数据流程设计)
- [4. 前端API集成](#4-前端api集成)
- [5. 状态管理策略](#5-状态管理策略)
- [6. 错误处理机制](#6-错误处理机制)
- [7. 性能优化方案](#7-性能优化方案)
- [8. 部署配置](#8-部署配置)
- [9. 监控与调试](#9-监控与调试)
- [10. 最佳实践](#10-最佳实践)

## 1. 项目架构概览

### 1.1 技术栈
- **前端**: Vue 3 + TypeScript + Pinia + Vite
- **后端**: Node.js + Express + TypeScript + MySQL
- **部署**: Docker + Nginx

### 1.2 架构设计

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   前端 Vue App   │────│   API Gateway   │────│   后端 API      │
│                 │    │   (Nginx)       │    │   (Express)     │
│ - 用户界面       │    │ - 路由转发       │    │ - 业务逻辑       │
│ - 状态管理       │    │ - 负载均衡       │    │ - 数据验证       │
│ - API调用       │    │ - 静态文件服务    │    │ - 数据库操作     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                       │
                                              ┌─────────────────┐
                                              │   MySQL 数据库   │
                                              │                 │
                                              │ - 用户数据       │
                                              │ - 测试会话       │
                                              │ - 支付订单       │
                                              └─────────────────┘
```

## 2. API设计原则

### 2.1 RESTful API规范
- 使用标准HTTP方法（GET, POST, PUT, DELETE）
- 统一的URL结构：`/api/v1/{resource}/{id}`
- 统一的响应格式

### 2.2 统一响应格式
```typescript
interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  code?: number
  timestamp?: string
}
```

### 2.3 API端点设计

#### 用户管理
```
POST   /api/v1/users                    # 创建/获取用户
GET    /api/v1/users/{id}               # 获取用户信息
PUT    /api/v1/users/{id}/activity      # 更新用户活跃状态
GET    /api/v1/users/{id}/events        # 获取用户行为历史
POST   /api/v1/users/{id}/events        # 记录用户行为
```

#### 测试管理
```
GET    /api/v1/tests/questions          # 获取测试题目
POST   /api/v1/tests/start              # 开始测试
PUT    /api/v1/tests/sessions/{id}/answers    # 保存答案
POST   /api/v1/tests/sessions/{id}/complete   # 完成测试
GET    /api/v1/tests/sessions/{id}      # 获取测试会话
GET    /api/v1/tests/results/{id}       # 获取测试结果
```

#### 支付管理
```
POST   /api/v1/payments/create          # 创建支付订单
GET    /api/v1/payments/status/{id}     # 查询支付状态
POST   /api/v1/payments/notify          # 支付回调
GET    /api/v1/tests/sessions/{id}/payment-status  # 检查会话支付状态
```

## 3. 数据流程设计

### 3.1 用户测试完整流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant A as API
    participant D as 数据库
    
    U->>F: 访问测试页面
    F->>A: POST /users (创建/获取用户)
    A->>D: INSERT/SELECT users
    D-->>A: 用户信息
    A-->>F: 用户数据
    
    F->>A: GET /tests/questions
    A-->>F: 测试题目
    
    U->>F: 开始测试
    F->>A: POST /tests/start
    A->>D: INSERT test_sessions
    D-->>A: 会话ID
    A-->>F: 测试会话
    
    loop 答题过程
        U->>F: 选择答案
        F->>A: PUT /tests/sessions/{id}/answers
        A->>D: UPDATE test_sessions
        D-->>A: 更新成功
        A-->>F: 进度更新
    end
    
    U->>F: 完成测试
    F->>A: POST /tests/sessions/{id}/complete
    A->>D: UPDATE test_sessions (计算结果)
    D-->>A: 测试结果
    A-->>F: MBTI结果
    
    F->>F: 显示基础结果
    
    opt 购买完整报告
        U->>F: 点击购买
        F->>A: POST /payments/create
        A->>D: INSERT payment_orders
        D-->>A: 支付订单
        A-->>F: 支付信息
        
        U->>F: 完成支付
        F->>A: GET /payments/status/{id}
        A-->>F: 支付成功
        
        F->>A: GET /tests/sessions/{id}/report
        A-->>F: 完整报告
    end
```

### 3.2 数据库表结构

#### 用户表 (users)
```sql
CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  status ENUM('active', 'inactive') DEFAULT 'active',
  device_info JSON,
  preferences JSON,
  open_id VARCHAR(100),
  INDEX idx_created_at (created_at),
  INDEX idx_last_active (last_active_at)
);
```

#### 测试会话表 (test_sessions)
```sql
CREATE TABLE test_sessions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  answers JSON,
  result JSON,
  status ENUM('started', 'in_progress', 'completed', 'abandoned') DEFAULT 'started',
  progress_data JSON,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);
```

#### 支付订单表 (payment_orders)
```sql
CREATE TABLE payment_orders (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  session_id VARCHAR(36) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'CNY',
  status ENUM('pending', 'paid', 'failed', 'cancelled') DEFAULT 'pending',
  payment_method VARCHAR(50),
  out_trade_no VARCHAR(100),
  transaction_id VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  paid_at DATETIME NULL,
  payment_response JSON,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES test_sessions(id) ON DELETE CASCADE
);
```

## 4. 前端API集成

### 4.1 API服务层设计

创建统一的API服务类：

```typescript
// src/services/enhancedApiService.ts
import axios, { AxiosInstance } from 'axios'

class EnhancedApiService {
  private api: AxiosInstance

  constructor(baseURL: string = '/api/v1') {
    this.api = axios.create({
      baseURL,
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' }
    })

    // 请求拦截器
    this.api.interceptors.request.use(config => {
      console.log(`🚀 API请求: ${config.method?.toUpperCase()} ${config.url}`)
      return config
    })

    // 响应拦截器
    this.api.interceptors.response.use(
      response => {
        if (!response.data.success) {
          throw new Error(response.data.error || '请求失败')
        }
        return response
      },
      error => {
        const errorMsg = this.getErrorMessage(error)
        console.error('❌ API错误:', errorMsg)
        throw error
      }
    )
  }

  // 用户相关API
  async createUser(deviceInfo: any, openId?: string, existingUserId?: string) {
    const response = await this.api.post('/users', {
      deviceInfo, openId, existingUserId
    })
    return response.data.data
  }

  async getUserById(userId: string, includeStats: boolean = false) {
    const response = await this.api.get(`/users/${userId}`, {
      params: { includeStats: includeStats.toString() }
    })
    return response.data.data
  }

  // 测试相关API
  async getTestQuestions(shuffle: boolean = false) {
    const response = await this.api.get('/tests/questions', {
      params: { shuffle: shuffle.toString() }
    })
    return response.data.data
  }

  async startTest(userId: string, testType: string = 'mbti-93', resumeSession: boolean = false) {
    const response = await this.api.post('/tests/start', {
      userId, testType, resumeSession
    })
    return response.data.data
  }

  async saveAnswers(sessionId: string, answers: Array<{questionId: number, value: number}>) {
    const response = await this.api.put(`/tests/sessions/${sessionId}/answers`, {
      answers
    })
    return response.data.data
  }

  async completeTest(sessionId: string, finalAnswers?: any[]) {
    const response = await this.api.post(`/tests/sessions/${sessionId}/complete`, {
      finalAnswers
    })
    return response.data.data
  }

  // 支付相关API
  async createPaymentOrder(orderData: any) {
    const response = await this.api.post('/payments/create', orderData)
    return response.data.data
  }

  async checkPaymentStatus(orderId: string) {
    const response = await this.api.get(`/payments/status/${orderId}`)
    return response.data.data
  }

  private getErrorMessage(error: any): string {
    if (error.response) {
      const status = error.response.status
      const data = error.response.data
      
      switch (status) {
        case 400: return data?.error || '请求参数错误'
        case 401: return '未授权访问'
        case 403: return '访问被拒绝'
        case 404: return '资源不存在'
        case 500: return '服务器内部错误'
        default: return data?.error || `请求失败 (${status})`
      }
    }
    return error.message || '未知错误'
  }
}

export const enhancedApiService = new EnhancedApiService()
```

### 4.2 Pinia状态管理

创建API状态管理store：

```typescript
// src/stores/apiStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { enhancedApiService } from '../services/enhancedApiService'

export const useApiStore = defineStore('api', () => {
  // 状态定义
  const currentUser = ref(null)
  const currentTestSession = ref(null)
  const testResult = ref(null)
  const isLoading = ref(false)

  // 计算属性
  const isLoggedIn = computed(() => !!currentUser.value)
  const hasCompletedTest = computed(() => currentTestSession.value?.status === 'completed')

  // 用户管理
  async function initializeUser(existingUserId?: string) {
    isLoading.value = true
    try {
      const deviceInfo = getDeviceInfo()
      const user = await enhancedApiService.createUser(deviceInfo, undefined, existingUserId)
      currentUser.value = user
      return user
    } finally {
      isLoading.value = false
    }
  }

  // 测试管理
  async function startTest(resumeSession: boolean = false) {
    if (!currentUser.value) throw new Error('用户未初始化')
    
    const session = await enhancedApiService.startTest(
      currentUser.value.id, 'mbti-93', resumeSession
    )
    currentTestSession.value = session
    return session
  }

  async function saveAnswers(answers: Array<{questionId: number, value: number}>) {
    if (!currentTestSession.value) throw new Error('测试会话不存在')
    
    return await enhancedApiService.saveAnswers(currentTestSession.value.id, answers)
  }

  async function completeTest(finalAnswers?: any[]) {
    if (!currentTestSession.value) throw new Error('测试会话不存在')
    
    const result = await enhancedApiService.completeTest(
      currentTestSession.value.id, finalAnswers
    )
    testResult.value = result.result
    return result
  }

  return {
    // 状态
    currentUser, currentTestSession, testResult, isLoading,
    // 计算属性
    isLoggedIn, hasCompletedTest,
    // 方法
    initializeUser, startTest, saveAnswers, completeTest
  }
})
```

### 4.3 Vue组件集成示例

在Vue组件中使用API：

```vue
<template>
  <div class="test-container">
    <div v-if="apiStore.isLoading" class="loading">
      加载中...
    </div>
    <div v-else-if="error" class="error">
      {{ error }}
      <button @click="retryOperation">重试</button>
    </div>
    <div v-else>
      <!-- 测试内容 -->
      <div v-if="currentStep === 'testing'" class="test-content">
        <div class="progress">
          {{ progress }}% 完成
        </div>
        <div class="question">
          {{ currentQuestion?.text }}
        </div>
        <div class="options">
          <label v-for="option in currentQuestion?.options" :key="option.value">
            <input type="radio" :value="option.value" v-model="currentAnswer">
            {{ option.text }}
          </label>
        </div>
        <button @click="nextQuestion" :disabled="currentAnswer === null">
          下一题
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useApiStore } from '../stores/apiStore'

const apiStore = useApiStore()
const currentStep = ref('init')
const error = ref<string | null>(null)
const currentQuestionIndex = ref(0)
const currentAnswer = ref<number | null>(null)
const answers = ref<Array<{questionId: number, value: number}>>([])

// 初始化
onMounted(async () => {
  try {
    await apiStore.initializeUser()
    await startTest()
  } catch (err: any) {
    error.value = err.message
  }
})

async function startTest() {
  try {
    await apiStore.startTest()
    currentStep.value = 'testing'
  } catch (err: any) {
    error.value = err.message
  }
}

async function nextQuestion() {
  if (currentAnswer.value === null) return

  // 保存答案
  answers.value.push({
    questionId: currentQuestionIndex.value + 1,
    value: currentAnswer.value
  })

  // 定期保存到后端
  if (answers.value.length % 5 === 0) {
    try {
      await apiStore.saveAnswers(answers.value.slice(-5))
    } catch (err) {
      console.warn('保存答案失败:', err)
    }
  }

  // 检查是否完成
  if (currentQuestionIndex.value >= 92) {
    await completeTest()
  } else {
    currentQuestionIndex.value++
    currentAnswer.value = null
  }
}

async function completeTest() {
  try {
    await apiStore.completeTest(answers.value)
    currentStep.value = 'result'
  } catch (err: any) {
    error.value = err.message
  }
}
</script>
```

## 5. 状态管理策略

### 5.1 数据同步策略

```typescript
// 数据同步服务
class DataSyncService {
  private syncQueue: Array<SyncTask> = []
  private isOnline = navigator.onLine
  
  constructor() {
    // 监听网络状态
    window.addEventListener('online', () => {
      this.isOnline = true
      this.processSyncQueue()
    })
    
    window.addEventListener('offline', () => {
      this.isOnline = false
    })
  }

  async syncData(task: SyncTask) {
    if (this.isOnline) {
      try {
        await this.executeTask(task)
      } catch (error) {
        this.addToQueue(task)
        throw error
      }
    } else {
      this.addToQueue(task)
    }
  }

  private async processSyncQueue() {
    while (this.syncQueue.length > 0 && this.isOnline) {
      const task = this.syncQueue.shift()!
      try {
        await this.executeTask(task)
      } catch (error) {
        // 重新加入队列
        this.syncQueue.unshift(task)
        break
      }
    }
  }
}
```

### 5.2 缓存策略

```typescript
// 缓存管理
class CacheManager {
  private cache = new Map<string, CacheItem>()
  
  set(key: string, data: any, ttl: number = 300000) { // 默认5分钟
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }
  
  get(key: string): any {
    const item = this.cache.get(key)
    if (!item) return null
    
    if (Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key)
      return null
    }
    
    return item.data
  }
  
  clear() {
    this.cache.clear()
  }
}
```

## 6. 错误处理机制

### 6.1 全局错误处理

```typescript
// 全局错误处理器
class GlobalErrorHandler {
  static install(app: App) {
    // Vue错误处理
    app.config.errorHandler = (err, vm, info) => {
      console.error('Vue Error:', err, info)
      this.reportError(err, { context: 'vue', info })
    }

    // Promise错误处理
    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled Promise Rejection:', event.reason)
      this.reportError(event.reason, { context: 'promise' })
    })

    // JavaScript错误处理
    window.addEventListener('error', (event) => {
      console.error('JavaScript Error:', event.error)
      this.reportError(event.error, { context: 'javascript' })
    })
  }

  static async reportError(error: any, context: any) {
    try {
      await enhancedApiService.reportError({
        message: error.message,
        stack: error.stack,
        context,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href
      })
    } catch (reportError) {
      console.error('Failed to report error:', reportError)
    }
  }
}
```

### 6.2 API错误重试机制

```typescript
// API重试装饰器
function withRetry(maxRetries: number = 3, delay: number = 1000) {
  return function(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = async function(...args: any[]) {
      let lastError: any
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          return await originalMethod.apply(this, args)
        } catch (error) {
          lastError = error
          
          // 不重试的错误类型
          if (error.response?.status === 400 || error.response?.status === 401) {
            throw error
          }
          
          if (attempt < maxRetries) {
            console.warn(`API调用失败，第${attempt}次重试...`, error)
            await new Promise(resolve => setTimeout(resolve, delay * attempt))
          }
        }
      }
      
      throw lastError
    }
  }
}

// 使用示例
class ApiService {
  @withRetry(3, 1000)
  async saveAnswers(sessionId: string, answers: any[]) {
    // API调用逻辑
  }
}
```

## 7. 性能优化方案

### 7.1 前端性能优化

```typescript
// 懒加载路由
const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue')
  },
  {
    path: '/test',
    name: 'Test',
    component: () => import('../views/Test.vue')
  }
]

// 组件懒加载
const LazyComponent = defineAsyncComponent({
  loader: () => import('./HeavyComponent.vue'),
  loadingComponent: LoadingSpinner,
  errorComponent: ErrorComponent,
  delay: 200,
  timeout: 3000
})

// 防抖处理
import { debounce } from 'lodash-es'

const debouncedSave = debounce(async (data) => {
  await apiService.saveData(data)
}, 1000)
```

### 7.2 后端性能优化

```typescript
// 连接池配置
const pool = mysql.createPool({
  host: 'localhost',
  user: 'mbti_user',
  password: 'password',
  database: 'mbti_system',
  connectionLimit: 20,
  queueLimit: 0,
  acquireTimeout: 60000,
  timeout: 60000
})

// 批量操作
class BatchProcessor {
  private batchQueue: any[] = []
  private batchSize = 100
  private flushInterval = 5000

  constructor() {
    setInterval(() => this.flush(), this.flushInterval)
  }

  add(item: any) {
    this.batchQueue.push(item)
    if (this.batchQueue.length >= this.batchSize) {
      this.flush()
    }
  }

  private async flush() {
    if (this.batchQueue.length === 0) return

    const batch = this.batchQueue.splice(0, this.batchSize)
    try {
      await this.processBatch(batch)
    } catch (error) {
      console.error('Batch processing failed:', error)
      // 重新加入队列或记录失败
    }
  }
}
```

## 8. 部署配置

### 8.1 Docker配置

```yaml
# docker-compose.yml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: mbti123456
      MYSQL_DATABASE: mbti_system
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

  backend:
    build: ./backend
    environment:
      NODE_ENV: production
      DB_HOST: mysql
      DB_USER: root
      DB_PASSWORD: mbti123456
    ports:
      - "3002:3002"
    depends_on:
      - mysql

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  mysql_data:
```

### 8.2 Nginx配置

```nginx
# nginx.conf
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    
    # API代理
    location /api/ {
        proxy_pass http://backend:3002;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    
    # 静态文件
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # 缓存配置
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

## 9. 监控与调试

### 9.1 API监控

```typescript
// API监控中间件
class ApiMonitor {
  static middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const startTime = Date.now()
      
      res.on('finish', () => {
        const duration = Date.now() - startTime
        const logData = {
          method: req.method,
          url: req.url,
          status: res.statusCode,
          duration,
          timestamp: new Date().toISOString(),
          userAgent: req.get('User-Agent'),
          ip: req.ip
        }
        
        console.log('API Monitor:', logData)
        
        // 记录到数据库或发送到监控系统
        if (duration > 5000) { // 慢查询警告
          console.warn('Slow API detected:', logData)
        }
      })
      
      next()
    }
  }
}
```

### 9.2 前端性能监控

```typescript
// 性能监控
class PerformanceMonitor {
  static init() {
    // 页面加载性能
    window.addEventListener('load', () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      const metrics = {
        dns: navigation.domainLookupEnd - navigation.domainLookupStart,
        tcp: navigation.connectEnd - navigation.connectStart,
        request: navigation.responseStart - navigation.requestStart,
        response: navigation.responseEnd - navigation.responseStart,
        dom: navigation.domContentLoadedEventEnd - navigation.navigationStart,
        load: navigation.loadEventEnd - navigation.navigationStart
      }
      
      console.log('Performance Metrics:', metrics)
      this.reportMetrics(metrics)
    })

    // API请求性能
    this.monitorApiCalls()
  }

  static monitorApiCalls() {
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.name.includes('/api/')) {
          console.log('API Performance:', {
            url: entry.name,
            duration: entry.duration,
            startTime: entry.startTime
          })
        }
      })
    })
    
    observer.observe({ entryTypes: ['resource'] })
  }
}
```

## 10. 最佳实践

### 10.1 代码规范

```typescript
// API调用规范
class ApiStandards {
  // ✅ 好的实践
  async goodApiCall() {
    try {
      const response = await apiService.getData()
      return response.data
    } catch (error) {
      console.error('API调用失败:', error)
      throw new Error('数据获取失败，请重试')
    }
  }

  // ❌ 不好的实践
  async badApiCall() {
    const response = await apiService.getData() // 没有错误处理
    return response.data.someProperty.nested // 没有空值检查
  }

  // ✅ 参数验证
  async createUser(userData: CreateUserRequest) {
    // 输入验证
    if (!userData.deviceInfo) {
      throw new Error('设备信息不能为空')
    }
    
    return await apiService.createUser(userData)
  }
}
```

### 10.2 安全最佳实践

```typescript
// 输入验证
function validateInput(data: any, schema: any) {
  // 使用joi或类似库进行验证
  const { error, value } = schema.validate(data)
  if (error) {
    throw new Error(`输入验证失败: ${error.message}`)
  }
  return value
}

// XSS防护
function sanitizeHtml(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

// CSRF防护
axios.defaults.xsrfCookieName = 'XSRF-TOKEN'
axios.defaults.xsrfHeaderName = 'X-XSRF-TOKEN'
```

### 10.3 测试策略

```typescript
// API测试
describe('API Service', () => {
  beforeEach(() => {
    // 设置mock
    jest.clearAllMocks()
  })

  test('应该成功创建用户', async () => {
    const mockUser = { id: '123', name: 'Test User' }
    jest.spyOn(apiService, 'createUser').mockResolvedValue(mockUser)

    const result = await apiService.createUser({ deviceInfo: {} })
    
    expect(result).toEqual(mockUser)
    expect(apiService.createUser).toHaveBeenCalledWith({ deviceInfo: {} })
  })

  test('应该处理API错误', async () => {
    jest.spyOn(apiService, 'createUser').mockRejectedValue(new Error('网络错误'))

    await expect(apiService.createUser({})).rejects.toThrow('网络错误')
  })
})

// 集成测试
describe('用户测试流程', () => {
  test('完整测试流程', async () => {
    // 1. 创建用户
    const user = await apiService.createUser({ deviceInfo: {} })
    expect(user.id).toBeDefined()

    // 2. 开始测试
    const session = await apiService.startTest(user.id)
    expect(session.sessionId).toBeDefined()

    // 3. 保存答案
    const answers = [{ questionId: 1, value: 3 }]
    const result = await apiService.saveAnswers(session.sessionId, answers)
    expect(result.progress).toBe(1)

    // 4. 完成测试
    const testResult = await apiService.completeTest(session.sessionId)
    expect(testResult.result.type).toMatch(/^[EINS][EINS][TF][JP]$/)
  })
})
```

## 🚀 快速开始

### 1. 环境准备
```bash
# 克隆项目
git clone <repository-url>
cd MBTI-System-V2

# 安装依赖
cd frontend && npm install
cd ../backend && npm install
```

### 2. 配置环境变量
```bash
# 后端配置
cp backend/config/base.env backend/.env
# 编辑数据库连接信息

# 前端配置 - 修改 frontend/src/config/environment.ts
```

### 3. 启动开发环境
```bash
# 启动数据库
docker run -d --name mbti-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=mbti123456 mysql:8.0

# 启动后端
cd backend && npm run dev

# 启动前端
cd frontend && npm run dev
```

### 4. 生产部署
```bash
# Docker部署
docker-compose up -d

# 手动部署
npm run build # 前后端分别构建
# 配置nginx
# 启动服务
```

## 📞 技术支持

如果在实施过程中遇到问题，可以：

1. 查看项目日志文件
2. 使用浏览器开发者工具调试
3. 检查API响应状态
4. 验证数据库连接
5. 确认环境配置

这套方案提供了完整的前后端分离架构，确保数据安全、性能优化和良好的用户体验。
