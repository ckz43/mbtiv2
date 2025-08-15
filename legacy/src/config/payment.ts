/**
 * 支付配置
 * 包含测试模式开关和微信支付配置
 */

export interface PaymentConfig {
  // 支付功能开关
  enabled: boolean;
  
  // 测试模式开关
  testMode: boolean;
  
  // 微信支付配置
  wechat: {
    appId: string;
    enabled: boolean;
  };
  
  // 支付宝配置
  alipay: {
    enabled: boolean;
  };
  
  // 测试模式配置
  testConfig: {
    delay: number;
    successRate: number;
    orderPrefix: string;
    transactionId: string;
    bankType: string;
  };
}

// 从环境变量获取配置
export const paymentConfig: PaymentConfig = {
  enabled: import.meta.env.VITE_PAYMENT_ENABLED === 'true',
  testMode: import.meta.env.VITE_PAYMENT_TEST_MODE === 'true' || true, // 默认启用测试模式
  
  wechat: {
    appId: import.meta.env.VITE_WECHAT_APP_ID || '',
    enabled: import.meta.env.VITE_WECHAT_ENABLED === 'true',
  },
  
  alipay: {
    enabled: import.meta.env.VITE_ALIPAY_ENABLED === 'true',
  },
  
  testConfig: {
    delay: parseInt(import.meta.env.VITE_PAYMENT_TEST_DELAY || '2000'),
    successRate: parseInt(import.meta.env.VITE_PAYMENT_TEST_SUCCESS_RATE || '100'),
    orderPrefix: import.meta.env.VITE_PAYMENT_TEST_ORDER_PREFIX || 'TEST_',
    transactionId: import.meta.env.VITE_PAYMENT_TEST_TRANSACTION_ID || 'test_transaction',
    bankType: import.meta.env.VITE_PAYMENT_TEST_BANK_TYPE || 'CMC',
  }
};

// 环境检测
export const isDevelopment = import.meta.env.DEV;
export const isProduction = import.meta.env.PROD;

// 测试模式检测
export const isTestMode = () => {
  // 开发环境默认启用测试模式
  if (isDevelopment) {
    return paymentConfig.testMode;
  }
  
  // 生产环境根据配置决定
  return paymentConfig.testMode;
};

// 支付功能是否可用
export const isPaymentEnabled = () => {
  return paymentConfig.enabled && (isTestMode() || paymentConfig.wechat.enabled);
};

// 获取支付配置信息
export const getPaymentInfo = () => {
  return {
    enabled: isPaymentEnabled(),
    testMode: isTestMode(),
    wechat: paymentConfig.wechat,
    alipay: paymentConfig.alipay,
    testConfig: paymentConfig.testConfig
  };
};

// 测试模式提示信息
export const getTestModeMessage = () => {
  if (!isTestMode()) return '';
  
  return {
    title: '🧪 测试模式',
    message: '当前为支付测试模式，支付将模拟成功，不会产生真实扣款',
    details: [
      `延迟时间: ${paymentConfig.testConfig.delay}ms`,
      `成功率: ${paymentConfig.testConfig.successRate}%`,
      `订单前缀: ${paymentConfig.testConfig.orderPrefix}`,
      `银行类型: ${paymentConfig.testConfig.bankType}`
    ]
  };
};

export default paymentConfig;
