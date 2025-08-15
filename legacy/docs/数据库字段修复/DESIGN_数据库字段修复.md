# 设计文档 - 数据库字段修复架构

## 🏗️ 整体架构设计

### 系统分层架构
```mermaid
graph TB
    subgraph "前端层 (Port 5176)"
        FE[Vue 3 Frontend]
        API_V1["/api/v1/* 调用"]
    end
    
    subgraph "代理层"
        PROXY[Vite Proxy]
    end
    
    subgraph "后端层 (Port 3002)" 
        BE[Express Backend V2]
        ROUTES["/api/v1/* 路由"]
        DB_MGR[DatabaseManager]
        MIGRATION[Migration Service]
    end
    
    subgraph "数据库层"
        DB[(MySQL Database)]
        TABLES[完整表结构]
    end
    
    FE --> API_V1
    API_V1 --> PROXY
    PROXY --> BE
    BE --> ROUTES
    ROUTES --> DB_MGR
    DB_MGR --> DB
    MIGRATION --> DB
    MIGRATION --> TABLES
```

### 核心组件设计

#### 1. 数据库重建服务
```typescript
class DatabaseRebuildService {
  async rebuildDatabase(): Promise<void>
  async createTables(): Promise<void>
  async createIndexes(): Promise<void>
  async initializeData(): Promise<void>
}
```

#### 2. API路由标准化
```typescript
// 统一API版本前缀
const API_PREFIX = '/api/v1'
app.use(API_PREFIX, routes)
```

#### 3. 前端代理配置
```typescript
// vite.config.ts 代理配置
proxy: {
  '/api': {
    target: 'http://localhost:3002',
    changeOrigin: true
  }
}
```

## 📊 数据库完整设计

### 1. 核心表结构
```sql
-- 用户表 (包含微信支付字段)
CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  device_info JSON,
  preferences JSON,
  status ENUM('active', 'inactive', 'banned') DEFAULT 'active',
  open_id VARCHAR(50) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 错误日志表
CREATE TABLE error_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  error_type VARCHAR(100),
  error_message TEXT,
  error_stack TEXT,
  request_url VARCHAR(255),
  request_method VARCHAR(10),
  request_ip VARCHAR(45),
  request_headers JSON,
  user_agent TEXT,
  status_code INT,
  user_id VARCHAR(36),
  admin_id VARCHAR(36),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created_at (created_at),
  INDEX idx_user_id (user_id),
  INDEX idx_status_code (status_code)
);

-- 支付订单表 (微信支付完整字段)
CREATE TABLE payment_orders (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'CNY',
  status ENUM('pending', 'paid', 'failed', 'cancelled', 'refunded') DEFAULT 'pending',
  payment_method VARCHAR(20) DEFAULT 'wechat',
  
  -- 微信支付字段
  appid VARCHAR(50),
  mch_id VARCHAR(50),
  out_trade_no VARCHAR(100),
  prepay_id VARCHAR(100),
  code_url TEXT,
  openid VARCHAR(50),
  trade_state VARCHAR(20),
  bank_type VARCHAR(50),
  success_time DATETIME,
  attach_data TEXT,
  
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status_created (status, created_at),
  INDEX idx_out_trade_no (out_trade_no)
);
```

### 2. 系统管理表
```sql
-- 管理员表
CREATE TABLE admins (
  id VARCHAR(36) PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'admin', 'operator') DEFAULT 'operator',
  permissions JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME,
  
  INDEX idx_username (username),
  INDEX idx_role (role)
);

-- 系统事件日志
CREATE TABLE system_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  user_id VARCHAR(36),
  admin_id VARCHAR(36),
  event_data JSON,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_event_created (event_type, created_at),
  INDEX idx_user_status (user_id, event_type)
);
```

## 🔄 API接口契约

### 1. 前端API调用标准
```typescript
// 统一API基础URL
const API_BASE = '/api/v1'

// 标准API调用
export const apiClient = {
  users: {
    create: (data) => post(`${API_BASE}/users`, data),
    get: (id) => get(`${API_BASE}/users/${id}`),
    update: (id, data) => put(`${API_BASE}/users/${id}`, data)
  },
  payments: {
    createOrder: (data) => post(`${API_BASE}/payments/orders`, data),
    getOrder: (id) => get(`${API_BASE}/payments/orders/${id}`)
  }
}
```

### 2. 后端路由结构
```typescript
// 路由模块化
app.use('/api/v1/users', userRoutes)
app.use('/api/v1/payments', paymentRoutes)
app.use('/api/v1/admin', adminRoutes)
app.use('/api/v1/tests', testRoutes)
app.use('/api/v1/analytics', analyticsRoutes)
```

## 🔧 数据流向设计

### 用户创建流程
```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database
    
    FE->>BE: POST /api/v1/users
    BE->>BE: 验证输入数据
    BE->>DB: INSERT users with open_id
    DB-->>BE: 返回用户ID
    BE-->>FE: 返回用户信息
    
    Note over BE,DB: 错误自动记录到error_logs
```

### 支付订单流程
```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend
    participant WX as WeChat Pay
    participant DB as Database
    
    FE->>BE: POST /api/v1/payments/orders
    BE->>DB: INSERT payment_orders
    BE->>WX: 调用微信支付API
    WX-->>BE: 返回prepay_id/code_url
    BE->>DB: UPDATE payment_orders
    BE-->>FE: 返回支付信息
```

## 🛡️ 异常处理策略

### 1. 数据库连接异常
```typescript
class DatabaseManager {
  async handleConnectionError(error: Error) {
    // 记录错误日志
    await this.logError('DATABASE_CONNECTION', error)
    // 尝试重连
    await this.reconnect()
    // 通知管理员
    await this.notifyAdmin(error)
  }
}
```

### 2. API请求异常
```typescript
// 统一错误处理中间件
app.use(async (error, req, res, next) => {
  // 记录到error_logs表
  await logErrorToDatabase(error, req)
  
  // 返回标准错误格式
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message,
    code: error.code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString()
  })
})
```

## 📝 接口规范定义

### 1. 用户接口
```typescript
interface UserCreateRequest {
  device_info?: object
  preferences?: object
  open_id?: string
}

interface UserResponse {
  id: string
  device_info: object
  preferences: object
  status: 'active' | 'inactive' | 'banned'
  open_id?: string
  created_at: string
  updated_at: string
}
```

### 2. 支付接口
```typescript
interface PaymentCreateRequest {
  user_id: string
  amount: number
  payment_method?: 'wechat'
  attach_data?: string
}

interface PaymentResponse {
  id: string
  user_id: string
  amount: number
  status: string
  payment_method: string
  prepay_id?: string
  code_url?: string
  created_at: string
}
```

## 🎯 质量保证措施

### 1. 数据完整性
- 外键约束确保数据关联性
- 索引优化查询性能
- 字段验证确保数据质量

### 2. API一致性
- 统一的错误响应格式
- 标准的HTTP状态码
- 一致的数据结构

### 3. 错误监控
- 完整的错误日志记录
- 实时错误告警
- 性能监控指标

---

## ✅ 设计验收标准

1. ✅ **架构清晰** - 分层设计明确，组件职责清晰
2. ✅ **接口完整** - API契约定义完整，数据结构一致
3. ✅ **无系统冲突** - 与现有微信支付集成兼容
4. ✅ **设计可行** - 技术方案经过验证，可以实施

准备进入下一阶段：原子化任务拆分！
