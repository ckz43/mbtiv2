// 环境配置管理 - 统一管理各环境的配置
export interface AppConfig {
  app: {
    title: string
    version: string
    env: 'development' | 'production' | 'staging'
  }
  api: {
    baseUrl: string
    timeout: number
    retryCount: number
  }
  features: {
    enableMock: boolean
    enableDebug: boolean
    enableConsoleLog: boolean
    enablePWA: boolean
  }
  payment: {
    enabled: boolean
    wechatPayEnabled: boolean
    alipayEnabled: boolean
    testMode: boolean
    skipPayment: boolean
  }
  wechat: {
    appId: string
    redirectUri: string
  }
  monitoring: {
    enableAnalytics: boolean
    enableErrorTracking: boolean
  }
}

// 默认配置
const defaultConfig: AppConfig = {
  app: {
    title: 'MBTI性格测试系统',
    version: '2.0.0',
    env: 'development'
  },
  api: {
    baseUrl: '/api/v1',
    timeout: 30000,
    retryCount: 3
  },
  features: {
    enableMock: false,
    enableDebug: true,
    enableConsoleLog: true,
    enablePWA: false
  },
  payment: {
    enabled: true,
    wechatPayEnabled: true,
    alipayEnabled: true,
    testMode: false,
    skipPayment: false
  },
  wechat: {
    appId: import.meta.env.VITE_WECHAT_APPID || '',
    redirectUri: import.meta.env.VITE_WECHAT_REDIRECT_URI || window.location.origin
  },
  monitoring: {
    enableAnalytics: false,
    enableErrorTracking: true
  }
}

// 开发环境配置
const developmentConfig: Partial<AppConfig> = {
  app: {
    ...defaultConfig.app,
    env: 'development'
  },
  api: {
    ...defaultConfig.api,
    baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002/api/v1'
  },
  features: {
    ...defaultConfig.features,
    enableDebug: true,
    enableConsoleLog: true
  },
  payment: {
    ...defaultConfig.payment,
    testMode: import.meta.env.VITE_TEST_MODE === 'true',
    skipPayment: import.meta.env.VITE_SKIP_PAYMENT === 'true'
  }
}

// 生产环境配置
const productionConfig: Partial<AppConfig> = {
  app: {
    ...defaultConfig.app,
    env: 'production'
  },
  api: {
    ...defaultConfig.api,
    baseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1'
  },
  features: {
    ...defaultConfig.features,
    enableDebug: false,
    enableConsoleLog: false,
    enablePWA: true
  },
  payment: {
    ...defaultConfig.payment,
    testMode: false,
    skipPayment: false
  },
  monitoring: {
    ...defaultConfig.monitoring,
    enableAnalytics: true
  }
}

// 测试环境配置
const stagingConfig: Partial<AppConfig> = {
  app: {
    ...defaultConfig.app,
    env: 'staging'
  },
  api: {
    ...defaultConfig.api,
    baseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1'
  },
  features: {
    ...defaultConfig.features,
    enableDebug: true,
    enableConsoleLog: true
  },
  payment: {
    ...defaultConfig.payment,
    testMode: true,
    skipPayment: false
  }
}

// 根据环境获取配置
function getEnvironmentConfig(): Partial<AppConfig> {
  const env = import.meta.env.MODE || 'development'
  
  switch (env) {
    case 'production':
      return productionConfig
    case 'staging':
      return stagingConfig
    case 'development':
    default:
      return developmentConfig
  }
}

// 合并配置
function mergeConfig(base: AppConfig, override: Partial<AppConfig>): AppConfig {
  return {
    app: { ...base.app, ...override.app },
    api: { ...base.api, ...override.api },
    features: { ...base.features, ...override.features },
    payment: { ...base.payment, ...override.payment },
    wechat: { ...base.wechat, ...override.wechat },
    monitoring: { ...base.monitoring, ...override.monitoring }
  }
}

// 导出最终配置
export const appConfig: AppConfig = mergeConfig(defaultConfig, getEnvironmentConfig())

// 配置验证
export function validateConfig(config: AppConfig): boolean {
  const errors: string[] = []
  
  // 验证API配置
  if (!config.api.baseUrl) {
    errors.push('API base URL is required')
  }
  
  // 验证微信配置（如果启用支付）
  if (config.payment.enabled && config.payment.wechatPayEnabled) {
    if (!config.wechat.appId) {
      console.warn('WeChat AppID is not configured')
    }
  }
  
  // 验证超时配置
  if (config.api.timeout <= 0) {
    errors.push('API timeout must be greater than 0')
  }
  
  if (errors.length > 0) {
    console.error('Configuration validation errors:', errors)
    return false
  }
  
  return true
}

// 打印配置信息（仅开发环境）
if (appConfig.features.enableDebug) {
  console.group('🔧 Application Configuration')
  console.log('Environment:', appConfig.app.env)
  console.log('API Base URL:', appConfig.api.baseUrl)
  console.log('Payment Enabled:', appConfig.payment.enabled)
  console.log('Test Mode:', appConfig.payment.testMode)
  console.log('Debug Mode:', appConfig.features.enableDebug)
  console.groupEnd()
}

// 验证配置
if (!validateConfig(appConfig)) {
  console.error('❌ Configuration validation failed')
}

// 工具函数
export const isDevelopment = () => appConfig.app.env === 'development'
export const isProduction = () => appConfig.app.env === 'production'
export const isStaging = () => appConfig.app.env === 'staging'

// 功能开关
export const features = {
  isDebugEnabled: () => appConfig.features.enableDebug,
  isMockEnabled: () => appConfig.features.enableMock,
  isAnalyticsEnabled: () => appConfig.monitoring.enableAnalytics,
  isPaymentEnabled: () => appConfig.payment.enabled,
  isTestModeEnabled: () => appConfig.payment.testMode
}

export default appConfig
