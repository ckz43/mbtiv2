# MBTI测试系统 - 前后端分离架构设计方案

## 📋 基于确认的技术决策

### **用户确认的关键决策**
1. ✅ **管理后台保留** - 完整保留管理功能
2. ✅ **支付配置化** - 测试模式开关，支持微信支付正式接入
3. ✅ **数据库实时存储** - 禁用localStorage，实时异步写入MySQL
4. ✅ **移动端优先** - 主要投放微信端，兼容其他移动平台
5. ✅ **传统部署** - PM2 + Nginx，支持多环境配置
6. ✅ **功能保留** - 权威展示、数据分析功能保留

---

## 🏗️ 新架构总体设计

### **项目结构规划**
```
MBTI-System-V2/
├── frontend/                    # 前端项目 (移动端优先)
│   ├── src/
│   │   ├── views/              # 页面组件
│   │   │   ├── Home.vue        # 首页
│   │   │   ├── Test.vue        # 测试页面
│   │   │   ├── Result.vue      # 结果页面
│   │   │   ├── Report.vue      # 详细报告
│   │   │   ├── Authority.vue   # 权威展示
│   │   │   └── Admin/          # 管理后台页面
│   │   ├── components/         # 组件库
│   │   │   ├── mobile/         # 移动端专用组件
│   │   │   ├── admin/          # 管理后台组件
│   │   │   └── payment/        # 支付组件
│   │   ├── stores/             # 状态管理
│   │   ├── services/           # API服务层
│   │   ├── utils/              # 工具函数
│   │   └── config/             # 前端配置
│   ├── config/                 # 环境配置
│   └── public/                 # 静态资源
│
├── backend/                     # 后端项目
│   ├── src/
│   │   ├── routes/             # 路由控制器
│   │   │   ├── users.ts        # 用户管理
│   │   │   ├── tests.ts        # 测试管理
│   │   │   ├── payments.ts     # 支付管理
│   │   │   ├── admin.ts        # 管理后台
│   │   │   └── analytics.ts    # 数据分析
│   │   ├── services/           # 业务服务层
│   │   ├── models/             # 数据模型
│   │   ├── middleware/         # 中间件
│   │   ├── utils/              # 工具函数
│   │   └── config/             # 后端配置
│   ├── config/                 # 环境配置
│   └── migrations/             # 数据库迁移
│
├── legacy/                      # 旧代码存档
│   └── (当前所有代码)
│
├── shared/                      # 共享类型定义
│   ├── types/                  # TypeScript类型
│   └── constants/              # 常量定义
│
├── deployment/                  # 部署配置
│   ├── nginx/                  # Nginx配置
│   ├── pm2/                    # PM2配置
│   └── scripts/                # 部署脚本
│
└── docs/                        # 项目文档
    ├── api/                    # API文档
    ├── deployment/             # 部署文档
    └── development/            # 开发文档
```

---

## 📱 移动端优先设计

### **响应式设计策略**
```typescript
// 移动端优先的断点设计
const breakpoints = {
  mobile: '320px',      // 小屏手机
  mobileLg: '375px',    // 大屏手机
  tablet: '768px',      // 平板
  desktop: '1024px',    // 桌面
  desktopLg: '1440px'   # 大屏桌面
}

// CSS变量定义
:root {
  /* 移动端优先的间距 */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
  
  /* 移动端优先的字体大小 */
  --font-xs: 12px;
  --font-sm: 14px;
  --font-md: 16px;
  --font-lg: 18px;
  --font-xl: 24px;
  
  /* 触摸友好的最小点击区域 */
  --touch-target-min: 44px;
}
```

### **微信端适配**
```typescript
// 微信环境检测
class WeChatAdapter {
  static isWeChatBrowser(): boolean {
    return /MicroMessenger/i.test(navigator.userAgent)
  }
  
  static isWeChatMiniProgram(): boolean {
    return window.__wxjs_environment === 'miniprogram'
  }
  
  // 微信分享配置
  static configWeChatShare(config: WeChatShareConfig): void {
    if (this.isWeChatBrowser()) {
      wx.config({
        debug: false,
        appId: config.appId,
        timestamp: config.timestamp,
        nonceStr: config.nonceStr,
        signature: config.signature,
        jsApiList: ['onMenuShareTimeline', 'onMenuShareAppMessage']
      })
    }
  }
  
  // 微信支付调用
  static async invokePay(paymentConfig: WeChatPayConfig): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.chooseWXPay({
        ...paymentConfig,
        success: resolve,
        fail: reject
      })
    })
  }
}
```

---

## 🗄️ 实时数据库存储策略

### **数据存储架构**
```typescript
// 禁用localStorage，全部使用数据库存储
class DataManager {
  private static instance: DataManager
  private dbPool: mysql.Pool
  private cache: Map<string, any> = new Map()
  
  // 单例模式，控制数据库连接
  static getInstance(): DataManager {
    if (!this.instance) {
      this.instance = new DataManager()
    }
    return this.instance
  }
  
  // 批量保存策略 - 减少数据库压力
  private batchQueue: Map<string, any> = new Map()
  private batchTimer: NodeJS.Timeout | null = null
  
  // 答题过程中的批量保存
  async saveAnswerBatch(sessionId: string, answers: number[]): Promise<void> {
    // 添加到批量队列
    this.batchQueue.set(sessionId, {
      sessionId,
      answers,
      timestamp: Date.now()
    })
    
    // 延迟批量写入，避免频繁数据库操作
    if (this.batchTimer) {
      clearTimeout(this.batchTimer)
    }
    
    this.batchTimer = setTimeout(async () => {
      await this.flushBatchQueue()
    }, 2000) // 2秒后批量写入
  }
  
  // 刷新批量队列
  private async flushBatchQueue(): Promise<void> {
    const batches = Array.from(this.batchQueue.values())
    if (batches.length === 0) return
    
    try {
      // 批量更新数据库
      const query = `
        INSERT INTO test_sessions (id, answers, updated_at)
        VALUES ?
        ON DUPLICATE KEY UPDATE 
        answers = VALUES(answers),
        updated_at = VALUES(updated_at)
      `
      
      const values = batches.map(batch => [
        batch.sessionId,
        JSON.stringify(batch.answers),
        new Date(batch.timestamp)
      ])
      
      await this.dbPool.execute(query, [values])
      this.batchQueue.clear()
      
      console.log(`批量保存 ${batches.length} 个测试会话`)
    } catch (error) {
      console.error('批量保存失败:', error)
      // 重试机制
      setTimeout(() => this.flushBatchQueue(), 5000)
    }
  }
  
  // 实时保存关键数据
  async saveImmediate(table: string, data: any): Promise<void> {
    const query = `
      INSERT INTO ${table} SET ?
      ON DUPLICATE KEY UPDATE ?
    `
    await this.dbPool.execute(query, [data, data])
  }
}
```

### **数据库表结构优化**
```sql
-- 用户表 (实时存储)
CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  status ENUM('active', 'inactive') DEFAULT 'active',
  device_info JSON,
  preferences JSON,
  INDEX idx_created_at (created_at),
  INDEX idx_last_active (last_active_at),
  INDEX idx_status (status)
);

-- 测试会话表 (批量存储答案)
CREATE TABLE test_sessions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  answers JSON,  -- 批量存储答案数组
  result JSON,   -- 测试结果
  status ENUM('started', 'in_progress', 'completed', 'abandoned') DEFAULT 'started',
  
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_started_at (started_at)
);

-- 支付订单表
CREATE TABLE payment_orders (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  session_id VARCHAR(36) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('pending', 'paid', 'failed', 'cancelled') DEFAULT 'pending',
  payment_method VARCHAR(20),
  transaction_id VARCHAR(100),
  is_test_mode BOOLEAN DEFAULT FALSE,  -- 测试模式标识
  test_data JSON,                      -- 测试模式数据
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  paid_at DATETIME NULL,
  
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (session_id) REFERENCES test_sessions(id),
  INDEX idx_user_id (user_id),
  INDEX idx_session_id (session_id),
  INDEX idx_status (status),
  INDEX idx_payment_method (payment_method)
);

-- 用户行为分析表 (数据分析功能)
CREATE TABLE user_analytics (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(36),
  session_id VARCHAR(36),
  event_type VARCHAR(50) NOT NULL,  -- 'page_view', 'button_click', 'test_start', etc.
  event_data JSON,
  page_url VARCHAR(500),
  user_agent TEXT,
  ip_address VARCHAR(45),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_session_id (session_id),
  INDEX idx_event_type (event_type),
  INDEX idx_created_at (created_at)
);
```

---

## 💳 支付功能配置化设计

### **支付配置结构**
```typescript
// 支付配置接口
interface PaymentConfig {
  enabled: boolean                    // 支付功能总开关
  testMode: boolean                   // 测试模式开关
  defaultAmount: number               // 默认支付金额
  
  // 测试模式配置
  testConfig: {
    simulateDelay: number             // 模拟支付延迟(ms)
    successRate: number               // 成功率(0-100)
    mockOrderPrefix: string           // 测试订单前缀
    mockTransactionId: string         // 模拟交易ID
    autoComplete: boolean             // 自动完成支付
  }
  
  // 微信支付配置
  wechat: {
    appId: string                     // 微信AppID
    mchId: string                     // 商户号
    apiKey: string                    // API密钥
    notifyUrl: string                 // 回调地址
    apiV3Key?: string                 // APIv3密钥
    privateKeyPath?: string           // 私钥文件路径
  }
  
  // 其他支付方式配置
  alipay?: {
    appId: string
    privateKey: string
    publicKey: string
    notifyUrl: string
  }
}
```

### **支付服务实现**
```typescript
// 支付服务类
class PaymentService {
  private config: PaymentConfig
  
  constructor(config: PaymentConfig) {
    this.config = config
  }
  
  // 创建支付订单
  async createOrder(userId: string, sessionId: string, amount?: number): Promise<PaymentOrder> {
    const orderAmount = amount || this.config.defaultAmount
    const orderId = this.generateOrderId()
    
    const order: PaymentOrder = {
      id: orderId,
      userId,
      sessionId,
      amount: orderAmount,
      status: 'pending',
      isTestMode: this.config.testMode,
      createdAt: new Date()
    }
    
    // 保存订单到数据库
    await this.saveOrder(order)
    
    if (this.config.testMode) {
      return this.handleTestModeOrder(order)
    } else {
      return this.handleRealPayment(order)
    }
  }
  
  // 测试模式处理
  private async handleTestModeOrder(order: PaymentOrder): Promise<PaymentOrder> {
    const { simulateDelay, successRate, autoComplete } = this.config.testConfig
    
    // 模拟支付延迟
    setTimeout(async () => {
      if (autoComplete) {
        const success = Math.random() * 100 < successRate
        
        if (success) {
          await this.completeTestPayment(order.id)
        } else {
          await this.failTestPayment(order.id, '模拟支付失败')
        }
      }
    }, simulateDelay)
    
    // 生成测试模式的支付数据
    order.testData = {
      mockTransactionId: this.config.testConfig.mockTransactionId,
      mockBankType: 'TEST_BANK',
      simulatedAt: new Date()
    }
    
    return order
  }
  
  // 真实微信支付处理
  private async handleRealPayment(order: PaymentOrder): Promise<PaymentOrder> {
    try {
      const wechatPayData = await this.createWeChatPayOrder(order)
      order.paymentData = wechatPayData
      await this.updateOrder(order)
      return order
    } catch (error) {
      order.status = 'failed'
      order.errorMessage = error.message
      await this.updateOrder(order)
      throw error
    }
  }
  
  // 微信支付订单创建
  private async createWeChatPayOrder(order: PaymentOrder): Promise<any> {
    const { appId, mchId, apiKey, notifyUrl } = this.config.wechat
    
    const paymentParams = {
      appid: appId,
      mch_id: mchId,
      nonce_str: this.generateNonceStr(),
      body: 'MBTI性格测试报告',
      out_trade_no: order.id,
      total_fee: Math.round(order.amount * 100), // 转换为分
      spbill_create_ip: '127.0.0.1', // 实际应用中获取真实IP
      notify_url: notifyUrl,
      trade_type: 'JSAPI'
    }
    
    // 生成签名
    paymentParams.sign = this.generateWeChatSign(paymentParams, apiKey)
    
    // 调用微信支付API
    const response = await this.callWeChatAPI(paymentParams)
    return this.parseWeChatResponse(response)
  }
  
  // 支付回调处理
  async handlePaymentCallback(callbackData: any): Promise<void> {
    if (this.config.testMode) {
      // 测试模式回调处理
      await this.handleTestCallback(callbackData)
    } else {
      // 真实支付回调处理
      await this.handleRealCallback(callbackData)
    }
  }
}
```

### **环境配置文件**
```bash
# config/development.env
# 开发环境 - 默认测试模式
PAYMENT_ENABLED=true
PAYMENT_TEST_MODE=true
PAYMENT_TEST_DELAY=2000
PAYMENT_TEST_SUCCESS_RATE=100
PAYMENT_DEFAULT_AMOUNT=29.9

# 微信支付配置 (测试环境)
WECHAT_APP_ID=wx_test_app_id
WECHAT_MCH_ID=test_mch_id
WECHAT_API_KEY=test_api_key
WECHAT_NOTIFY_URL=http://test.domain.com/api/payment/notify

# config/production.env
# 生产环境 - 正式支付
PAYMENT_ENABLED=true
PAYMENT_TEST_MODE=false
PAYMENT_DEFAULT_AMOUNT=29.9

# 微信支付配置 (正式环境)
WECHAT_APP_ID=wx_real_app_id
WECHAT_MCH_ID=real_mch_id
WECHAT_API_KEY=real_api_key
WECHAT_NOTIFY_URL=https://your-domain.com/api/payment/notify
```

---

## 🛡️ 管理后台架构设计

### **管理后台功能模块**
```typescript
// 管理后台路由结构
const adminRoutes = [
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, role: 'admin' },
    children: [
      {
        path: 'dashboard',
        component: () => import('@/views/admin/Dashboard.vue'),
        meta: { title: '仪表板' }
      },
      {
        path: 'users',
        component: () => import('@/views/admin/UserManagement.vue'),
        meta: { title: '用户管理' }
      },
      {
        path: 'tests',
        component: () => import('@/views/admin/TestManagement.vue'),
        meta: { title: '测试管理' }
      },
      {
        path: 'payments',
        component: () => import('@/views/admin/PaymentManagement.vue'),
        meta: { title: '支付管理' }
      },
      {
        path: 'analytics',
        component: () => import('@/views/admin/Analytics.vue'),
        meta: { title: '数据分析' }
      },
      {
        path: 'settings',
        component: () => import('@/views/admin/Settings.vue'),
        meta: { title: '系统设置' }
      }
    ]
  }
]
```

### **管理后台API设计**
```typescript
// 管理后台专用API
class AdminAPIService {
  // 用户管理
  async getUsers(params: UserQueryParams): Promise<PaginatedResponse<User>> {
    return this.get('/admin/users', { params })
  }
  
  async getUserDetail(userId: string): Promise<UserDetail> {
    return this.get(`/admin/users/${userId}`)
  }
  
  // 测试管理
  async getTestSessions(params: TestQueryParams): Promise<PaginatedResponse<TestSession>> {
    return this.get('/admin/test-sessions', { params })
  }
  
  async getTestAnalytics(dateRange: DateRange): Promise<TestAnalytics> {
    return this.get('/admin/analytics/tests', { params: dateRange })
  }
  
  // 支付管理
  async getPaymentOrders(params: PaymentQueryParams): Promise<PaginatedResponse<PaymentOrder>> {
    return this.get('/admin/payments', { params })
  }
  
  async refundPayment(orderId: string, reason: string): Promise<void> {
    return this.post(`/admin/payments/${orderId}/refund`, { reason })
  }
  
  // 系统设置
  async getSystemConfig(): Promise<SystemConfig> {
    return this.get('/admin/config')
  }
  
  async updateSystemConfig(config: Partial<SystemConfig>): Promise<void> {
    return this.put('/admin/config', config)
  }
}
```

---

## 📊 数据分析功能设计

### **用户行为追踪**
```typescript
// 行为分析服务
class AnalyticsService {
  private static instance: AnalyticsService
  private eventQueue: AnalyticsEvent[] = []
  private flushTimer: NodeJS.Timeout | null = null
  
  // 记录用户行为
  static trackEvent(event: AnalyticsEvent): void {
    const instance = this.getInstance()
    instance.eventQueue.push({
      ...event,
      timestamp: Date.now(),
      sessionId: this.getSessionId(),
      userId: this.getUserId()
    })
    
    // 批量发送，减少请求频次
    instance.scheduleFlush()
  }
  
  // 页面访问追踪
  static trackPageView(page: string, referrer?: string): void {
    this.trackEvent({
      type: 'page_view',
      data: {
        page,
        referrer,
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`
      }
    })
  }
  
  // 测试行为追踪
  static trackTestBehavior(action: string, data?: any): void {
    this.trackEvent({
      type: 'test_behavior',
      data: {
        action,  // 'start', 'answer', 'complete', 'abandon'
        ...data
      }
    })
  }
  
  // 支付行为追踪
  static trackPaymentBehavior(action: string, data?: any): void {
    this.trackEvent({
      type: 'payment_behavior',
      data: {
        action,  // 'initiate', 'success', 'fail', 'cancel'
        ...data
      }
    })
  }
  
  // 批量发送事件
  private async flushEvents(): Promise<void> {
    if (this.eventQueue.length === 0) return
    
    const events = [...this.eventQueue]
    this.eventQueue = []
    
    try {
      await fetch('/api/analytics/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events })
      })
    } catch (error) {
      console.error('发送分析事件失败:', error)
      // 失败的事件重新加入队列
      this.eventQueue.unshift(...events)
    }
  }
}
```

### **数据分析报表**
```typescript
// 分析报表生成
class AnalyticsReportService {
  // 用户增长分析
  async getUserGrowthReport(dateRange: DateRange): Promise<GrowthReport> {
    const query = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as new_users,
        COUNT(DISTINCT user_id) as active_users
      FROM users 
      WHERE created_at BETWEEN ? AND ?
      GROUP BY DATE(created_at)
      ORDER BY date
    `
    
    const data = await db.query(query, [dateRange.start, dateRange.end])
    return this.formatGrowthReport(data)
  }
  
  // 测试完成率分析
  async getTestCompletionReport(dateRange: DateRange): Promise<CompletionReport> {
    const query = `
      SELECT 
        DATE(started_at) as date,
        COUNT(*) as total_tests,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_tests,
        AVG(CASE WHEN completed_at IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, started_at, completed_at) 
            ELSE NULL END) as avg_duration
      FROM test_sessions
      WHERE started_at BETWEEN ? AND ?
      GROUP BY DATE(started_at)
      ORDER BY date
    `
    
    const data = await db.query(query, [dateRange.start, dateRange.end])
    return this.formatCompletionReport(data)
  }
  
  // 支付转化分析
  async getPaymentConversionReport(dateRange: DateRange): Promise<ConversionReport> {
    const query = `
      SELECT 
        DATE(ts.started_at) as date,
        COUNT(DISTINCT ts.id) as total_tests,
        COUNT(DISTINCT po.id) as paid_orders,
        SUM(CASE WHEN po.status = 'paid' THEN po.amount ELSE 0 END) as revenue
      FROM test_sessions ts
      LEFT JOIN payment_orders po ON ts.id = po.session_id
      WHERE ts.started_at BETWEEN ? AND ?
      GROUP BY DATE(ts.started_at)
      ORDER BY date
    `
    
    const data = await db.query(query, [dateRange.start, dateRange.end])
    return this.formatConversionReport(data)
  }
}
```

---

## 🚀 多环境配置设计

### **环境配置结构**
```
config/
├── base.env                    # 基础配置
├── development.env             # 开发环境
├── testing.env                 # 测试环境
├── staging.env                 # 预发布环境
└── production.env              # 生产环境
```

### **配置文件内容**
```bash
# config/base.env - 基础配置
APP_NAME=MBTI专业性格测试
APP_VERSION=2.0.0
APP_DESCRIPTION=基于荣格心理学理论的专业MBTI性格测试

# 数据库配置
DB_TYPE=mysql
DB_CHARSET=utf8mb4
DB_TIMEZONE=+08:00
DB_CONNECTION_LIMIT=10

# 安全配置
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=10
SESSION_TIMEOUT=86400000

# config/development.env - 开发环境
NODE_ENV=development
DEBUG=true

# 服务器配置
SERVER_HOST=localhost
SERVER_PORT=3002
FRONTEND_URL=http://localhost:5175

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mbti_dev
DB_USER=root
DB_PASSWORD=dev_password

# 支付配置 - 测试模式
PAYMENT_ENABLED=true
PAYMENT_TEST_MODE=true
PAYMENT_TEST_DELAY=2000
PAYMENT_TEST_SUCCESS_RATE=100

# 微信配置 - 测试环境
WECHAT_APP_ID=wx_dev_app_id
WECHAT_MCH_ID=dev_mch_id

# config/production.env - 生产环境
NODE_ENV=production
DEBUG=false

# 服务器配置
SERVER_HOST=0.0.0.0
SERVER_PORT=3002
FRONTEND_URL=https://your-domain.com

# 数据库配置
DB_HOST=your-db-host
DB_PORT=3306
DB_NAME=mbti_prod
DB_USER=prod_user
DB_PASSWORD=prod_secure_password

# 支付配置 - 正式模式
PAYMENT_ENABLED=true
PAYMENT_TEST_MODE=false

# 微信配置 - 正式环境
WECHAT_APP_ID=wx_prod_app_id
WECHAT_MCH_ID=prod_mch_id
WECHAT_API_KEY=prod_api_key
```

### **配置加载机制**
```typescript
// 配置加载器
class ConfigLoader {
  private static config: any = null
  
  static load(environment: string = process.env.NODE_ENV || 'development'): any {
    if (this.config) return this.config
    
    const baseConfig = this.loadEnvFile('base')
    const envConfig = this.loadEnvFile(environment)
    
    // 合并配置，环境配置覆盖基础配置
    this.config = {
      ...baseConfig,
      ...envConfig,
      ...process.env  // 环境变量优先级最高
    }
    
    return this.config
  }
  
  private static loadEnvFile(env: string): Record<string, any> {
    try {
      const envPath = path.join(__dirname, `../config/${env}.env`)
      return dotenv.parse(fs.readFileSync(envPath))
    } catch (error) {
      console.warn(`无法加载配置文件: ${env}.env`)
      return {}
    }
  }
}
```

---

## 📦 部署配置设计

### **PM2配置**
```javascript
// deployment/pm2/ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'mbti-backend',
      script: './dist/server.js',
      cwd: './backend',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3002
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: 3002,
        watch: true,
        ignore_watch: ['node_modules', 'logs']
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true
    }
  ],
  
  deploy: {
    production: {
      user: 'deploy',
      host: 'your-server.com',
      ref: 'origin/main',
      repo: 'git@github.com:your-repo/mbti-system.git',
      path: '/var/www/mbti-system',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
}
```

### **Nginx配置**
```nginx
# deployment/nginx/mbti.conf
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /var/www/mbti-system/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # 移动端优化
        add_header Cache-Control "public, max-age=31536000" always;
        
        # 启用gzip压缩
        gzip on;
        gzip_vary on;
        gzip_min_length 1024;
        gzip_types text/plain text/css text/xml text/javascript application/javascript application/json;
    }
    
    # API代理到后端
    location /api/ {
        proxy_pass http://localhost:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # 移动端优化
        proxy_set_header X-Mobile-Detect $http_user_agent;
    }
    
    # 健康检查
    location /health {
        proxy_pass http://localhost:3002/health;
    }
    
    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## 🎯 下一步行动计划

<function_calls>
<invoke name="todo_write">
<parameter name="merge">true
