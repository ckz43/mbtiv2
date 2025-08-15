# MBTI测试系统 - 支付测试模式使用说明

## 概述

本系统支持两种支付模式：
- **测试模式**：模拟支付流程，不会产生真实扣款，适合开发和测试环境
- **正式模式**：真实的微信支付流程，会产生实际扣款

## 测试模式特性

### 🧪 核心功能
- 模拟支付延迟（可配置）
- 可调节支付成功率（0-100%）
- 自定义测试订单前缀
- 模拟交易ID和银行类型
- 完整的支付流程模拟

### ⚙️ 配置参数

#### 后端配置 (server.js)
```javascript
payment: {
  enabled: true,
  testMode: true,
  testConfig: {
    mockDelay: 2000,        // 模拟延迟（毫秒）
    successRate: 100,        // 成功率（百分比）
    mockCallbackData: {
      transaction_id: 'test_transaction',
      bank_type: 'CMC'
    }
  }
}
```

#### 前端配置 (src/config/payment.ts)
```typescript
testConfig: {
  delay: 2000,              // 延迟时间
  successRate: 100,         // 成功率
  orderPrefix: 'TEST_',     // 订单前缀
  transactionId: 'test_transaction', // 交易ID
  bankType: 'CMC'           // 银行类型
}
```

#### 环境变量配置
```bash
# 支付功能开关
PAYMENT_ENABLED=true
PAYMENT_TEST_MODE=true

# 测试模式配置
PAYMENT_TEST_DELAY=2000
PAYMENT_TEST_SUCCESS_RATE=100
PAYMENT_TEST_ORDER_PREFIX=TEST_
PAYMENT_TEST_TRANSACTION_ID=test_transaction
PAYMENT_TEST_BANK_TYPE=CMC

# 前端环境变量
VITE_PAYMENT_ENABLED=true
VITE_PAYMENT_TEST_MODE=true
VITE_PAYMENT_TEST_DELAY=2000
VITE_PAYMENT_TEST_SUCCESS_RATE=100
VITE_PAYMENT_TEST_ORDER_PREFIX=TEST_
VITE_PAYMENT_TEST_TRANSACTION_ID=test_transaction
VITE_PAYMENT_TEST_BANK_TYPE=CMC
```

## 使用方法

### 1. 启用测试模式

#### 方法一：环境变量（推荐）
```bash
# 复制环境变量模板
cp env.example .env

# 编辑 .env 文件，设置测试模式
PAYMENT_TEST_MODE=true
PAYMENT_TEST_DELAY=2000
PAYMENT_TEST_SUCCESS_RATE=100
```

#### 方法二：代码配置
```javascript
// 在 server.js 中修改配置
const config = {
  payment: {
    enabled: true,
    testMode: true,
    testConfig: {
      mockDelay: 2000,
      successRate: 100
    }
  }
};
```

### 2. 测试支付流程

#### 前端调用
```typescript
import { createPaymentOrder, invokeWechatPay } from '@/utils/payment';

// 创建测试订单
const paymentConfig = await createPaymentOrder(19.9, '高级版');

// 执行测试支付
const result = await invokeWechatPay(paymentConfig);

if (result.success) {
  console.log('测试支付成功:', result.testInfo);
} else {
  console.log('测试支付失败:', result.message);
}
```

#### 后端API
```bash
# 创建测试订单
POST /api/payment-orders

# 执行测试支付
POST /api/payment-orders/:orderId/test-payment
```

### 3. 测试模式检测

```typescript
import { isTestMode, getTestModeMessage } from '@/config/payment';

// 检查是否为测试模式
if (isTestMode()) {
  console.log('当前为测试模式');
  
  // 获取测试模式信息
  const testInfo = getTestModeMessage();
  console.log(testInfo);
}
```

## 测试场景

### 1. 基础测试
- 创建测试订单
- 执行模拟支付
- 验证支付结果

### 2. 延迟测试
- 设置不同的延迟时间
- 测试用户体验
- 验证超时处理

### 3. 成功率测试
- 设置不同的成功率
- 测试失败处理
- 验证错误提示

### 4. 边界测试
- 测试极端金额
- 测试特殊字符
- 测试网络异常

## 组件使用

### TestModeAlert 组件
```tsx
import TestModeAlert from '@/components/payment/TestModeAlert';

// 在支付页面中显示测试模式提示
<TestModeAlert 
  show={isTestMode()} 
  variant="info"
/>
```

### PaymentPage 组件
```tsx
import PaymentPage from '@/pages/payment/PaymentPage';

// 完整的支付页面，包含测试模式支持
<PaymentPage />
```

## 调试和监控

### 1. 控制台日志
```javascript
// 后端日志
console.log('🧪 测试模式：模拟支付订单', orderId);
console.log('✅ 测试支付成功，订单号:', orderId);
console.log('❌ 测试支付失败，订单号:', orderId);

// 前端日志
console.log('测试模式支付信息:', result.testInfo);
```

### 2. 数据库记录
- 测试订单会正常记录到数据库
- 支付状态会更新为已支付
- 交易号会包含测试标识

### 3. 网络请求
- 测试模式下不会发送真实支付请求
- 可以监控网络面板验证

## 切换到正式模式

### 1. 修改环境变量
```bash
PAYMENT_TEST_MODE=false
PAYMENT_ENABLED=true
WECHAT_ENABLED=true
```

### 2. 配置微信支付参数
```bash
WECHAT_APP_ID=your_real_app_id
WECHAT_MCH_ID=your_real_mch_id
WECHAT_API_KEY=your_real_api_key
WECHAT_CERT_PATH=path/to/real/cert.pem
WECHAT_KEY_PATH=path/to/real/key.pem
```

### 3. 重启服务
```bash
npm run dev
# 或
npm start
```

## 注意事项

### ⚠️ 安全提醒
- 测试模式仅用于开发和测试环境
- 生产环境必须禁用测试模式
- 测试数据不应包含敏感信息

### 🔧 配置建议
- 开发环境：启用测试模式，设置较短延迟
- 测试环境：启用测试模式，设置较长延迟
- 生产环境：禁用测试模式，启用真实支付

### 📱 兼容性
- 测试模式支持所有浏览器环境
- 正式模式需要微信环境
- 移动端和桌面端都支持

## 故障排除

### 常见问题

#### 1. 测试模式不生效
- 检查环境变量配置
- 确认服务已重启
- 验证前端配置是否正确

#### 2. 支付延迟异常
- 检查 `PAYMENT_TEST_DELAY` 配置
- 确认单位为毫秒
- 验证网络连接状态

#### 3. 成功率设置无效
- 检查 `PAYMENT_TEST_SUCCESS_RATE` 配置
- 确认值在 0-100 范围内
- 验证随机数生成逻辑

### 调试步骤
1. 检查环境变量配置
2. 查看控制台日志
3. 验证数据库记录
4. 检查网络请求
5. 确认组件渲染状态

## 更新日志

### v1.0.0 (2024-01-XX)
- 初始版本发布
- 支持基础测试模式
- 可配置延迟和成功率
- 完整的测试流程模拟

## 技术支持

如有问题或建议，请联系开发团队或提交 Issue。

---

**注意：本系统仅供学习和测试使用，请勿用于生产环境的真实支付场景。**
