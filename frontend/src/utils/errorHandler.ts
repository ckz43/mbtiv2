import { ElMessage, ElNotification } from 'element-plus'

// 错误类型定义
export interface APIError {
  success: false
  error: string
  errorCode: string
  timestamp: string
  path?: string
  method?: string
  stack?: string
  details?: any
}

export interface NetworkError extends Error {
  code?: string
  response?: {
    status: number
    data: APIError
  }
  request?: any
}

// 错误级别
export enum ErrorLevel {
  INFO = 'info',
  WARNING = 'warning', 
  ERROR = 'error',
  CRITICAL = 'critical'
}

// 错误处理配置
interface ErrorHandlerConfig {
  showNotification: boolean
  showMessage: boolean
  logToConsole: boolean
  reportToServer: boolean
  retryable: boolean
  maxRetries: number
}

// 默认错误处理配置
const defaultConfig: ErrorHandlerConfig = {
  showNotification: true,
  showMessage: false,
  logToConsole: true,
  reportToServer: false,
  retryable: false,
  maxRetries: 3
}

// 错误类型映射配置
const errorTypeConfigs: Record<string, Partial<ErrorHandlerConfig>> = {
  // 网络错误
  'NETWORK_ERROR': {
    showNotification: true,
    showMessage: false,
    retryable: true,
    maxRetries: 3
  },
  // 认证错误
  'INVALID_TOKEN': {
    showNotification: true,
    reportToServer: false,
    retryable: false
  },
  'TOKEN_EXPIRED': {
    showNotification: true,
    reportToServer: false,
    retryable: false
  },
  // 验证错误
  'VALIDATION_ERROR': {
    showMessage: true,
    showNotification: false,
    reportToServer: false
  },
  // 支付错误
  'PAYMENT_ERROR': {
    showNotification: true,
    reportToServer: true,
    retryable: true,
    maxRetries: 2
  },
  // 数据库错误
  'DATABASE_ERROR': {
    showNotification: true,
    reportToServer: true,
    retryable: true,
    maxRetries: 2
  },
  // 服务器错误
  'INTERNAL_ERROR': {
    showNotification: true,
    reportToServer: true,
    retryable: true,
    maxRetries: 1
  }
}

// 错误消息映射
const errorMessages: Record<string, string> = {
  // 网络错误
  'ERR_NETWORK': '网络连接失败，请检查网络设置',
  'ERR_TIMEOUT': '请求超时，请稍后重试',
  'ERR_CANCELED': '请求已取消',
  
  // HTTP状态码错误
  '400': '请求参数错误',
  '401': '未授权，请重新登录',
  '403': '权限不足',
  '404': '请求的资源不存在',
  '408': '请求超时',
  '409': '数据冲突',
  '422': '请求数据格式错误',
  '429': '请求过于频繁，请稍后重试',
  '500': '服务器内部错误',
  '502': '服务器网关错误',
  '503': '服务不可用',
  '504': '网关超时',
  
  // 业务错误
  'INVALID_TOKEN': '登录状态已过期，请重新登录',
  'TOKEN_EXPIRED': '登录已过期，请重新登录',
  'VALIDATION_ERROR': '输入数据有误，请检查后重试',
  'PAYMENT_ERROR': '支付处理失败，请稍后重试',
  'DATABASE_ERROR': '数据处理失败，请稍后重试',
  'INTERNAL_ERROR': '系统错误，请稍后重试',
  'NOT_FOUND': '请求的数据不存在'
}

// 用户友好的错误消息
const getUserFriendlyMessage = (error: NetworkError | APIError): string => {
  // 如果是API错误响应
  if ('errorCode' in error && error.errorCode) {
    return errorMessages[error.errorCode] || error.error || '未知错误'
  }

  // 如果是网络错误
  if ('code' in error && error.code) {
    return errorMessages[error.code] || error.message || '网络请求失败'
  }

  // HTTP状态码错误
  if ('response' in error && error.response?.status) {
    const status = error.response.status.toString()
    return errorMessages[status] || `请求失败 (${status})`
  }

  // 默认消息
  return error.message || '发生了未知错误'
}

// 错误级别判断
const getErrorLevel = (error: NetworkError | APIError): ErrorLevel => {
  // API错误
  if ('errorCode' in error) {
    switch (error.errorCode) {
      case 'VALIDATION_ERROR':
        return ErrorLevel.WARNING
      case 'NOT_FOUND':
        return ErrorLevel.INFO
      case 'INVALID_TOKEN':
      case 'TOKEN_EXPIRED':
        return ErrorLevel.WARNING
      case 'PAYMENT_ERROR':
      case 'DATABASE_ERROR':
      case 'INTERNAL_ERROR':
        return ErrorLevel.ERROR
      default:
        return ErrorLevel.ERROR
    }
  }

  // 网络错误
  if ('response' in error && error.response?.status) {
    const status = error.response.status
    if (status >= 500) return ErrorLevel.CRITICAL
    if (status >= 400) return ErrorLevel.ERROR
    return ErrorLevel.WARNING
  }

  return ErrorLevel.ERROR
}

// 获取错误处理配置
const getErrorConfig = (error: NetworkError | APIError): ErrorHandlerConfig => {
  let errorCode = ''
  
  if ('errorCode' in error) {
    errorCode = error.errorCode
  } else if ('code' in error) {
    errorCode = error.code || 'NETWORK_ERROR'
  }

  const config = errorTypeConfigs[errorCode] || {}
  return { ...defaultConfig, ...config }
}

// 显示错误通知
const showErrorNotification = (message: string, level: ErrorLevel) => {
  ElNotification({
    title: '错误提示',
    message,
    type: level === ErrorLevel.CRITICAL ? 'error' : 
          level === ErrorLevel.ERROR ? 'error' :
          level === ErrorLevel.WARNING ? 'warning' : 'info',
    duration: level === ErrorLevel.CRITICAL ? 0 : 4500,
    showClose: true
  })
}

// 显示错误消息
const showErrorMessage = (message: string, level: ErrorLevel) => {
  ElMessage({
    message,
    type: level === ErrorLevel.ERROR || level === ErrorLevel.CRITICAL ? 'error' : 
          level === ErrorLevel.WARNING ? 'warning' : 'info',
    duration: 3000,
    showClose: true
  })
}

// 记录错误到控制台
const logErrorToConsole = (error: NetworkError | APIError, context?: string) => {
  const level = getErrorLevel(error)
  const prefix = `[${level.toUpperCase()}] ${new Date().toISOString()}`
  
  if (context) {
    console.group(`${prefix} ${context}`)
  }

  if (level === ErrorLevel.CRITICAL || level === ErrorLevel.ERROR) {
    console.error('Error Details:', error)
  } else if (level === ErrorLevel.WARNING) {
    console.warn('Warning Details:', error)
  } else {
    console.info('Info Details:', error)
  }

  if ('response' in error && error.response) {
    console.log('Response:', error.response)
  }

  if (context) {
    console.groupEnd()
  }
}

// 上报错误到服务器
const reportErrorToServer = async (error: NetworkError | APIError, context?: string) => {
  try {
    const errorReport = {
      error_type: 'frontend_error',
      error_message: getUserFriendlyMessage(error),
      error_stack: 'stack' in error ? error.stack : undefined,
      error_code: 'errorCode' in error ? error.errorCode : ('code' in error ? error.code : undefined),
      context,
      user_agent: navigator.userAgent,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      level: getErrorLevel(error)
    }

    // 使用fetch避免axios的拦截器
    await fetch('/api/v1/errors/report', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(errorReport)
    })
  } catch (reportError) {
    console.warn('无法上报错误到服务器:', reportError)
  }
}

// 重试机制
class RetryManager {
  private retryCount = new Map<string, number>()

  canRetry(key: string, maxRetries: number): boolean {
    const count = this.retryCount.get(key) || 0
    return count < maxRetries
  }

  recordRetry(key: string): void {
    const count = this.retryCount.get(key) || 0
    this.retryCount.set(key, count + 1)
  }

  reset(key: string): void {
    this.retryCount.delete(key)
  }
}

const retryManager = new RetryManager()

// 主要的错误处理函数
export const handleError = async (
  error: NetworkError | APIError, 
  context?: string,
  customConfig?: Partial<ErrorHandlerConfig>
): Promise<void> => {
  const config = customConfig ? { ...getErrorConfig(error), ...customConfig } : getErrorConfig(error)
  const message = getUserFriendlyMessage(error)
  const level = getErrorLevel(error)

  // 显示用户界面错误提示
  if (config.showNotification) {
    showErrorNotification(message, level)
  } else if (config.showMessage) {
    showErrorMessage(message, level)
  }

  // 记录到控制台
  if (config.logToConsole) {
    logErrorToConsole(error, context)
  }

  // 上报到服务器
  if (config.reportToServer) {
    await reportErrorToServer(error, context)
  }
}

// 创建重试包装器
export const withRetry = <T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  key: string,
  maxRetries = 3,
  retryDelay = 1000
) => {
  return async (...args: T): Promise<R> => {
    try {
      const result = await fn(...args)
      retryManager.reset(key) // 成功后重置计数
      return result
    } catch (error) {
      const networkError = error as NetworkError
      const config = getErrorConfig(networkError)
      
      if (config.retryable && retryManager.canRetry(key, maxRetries)) {
        retryManager.recordRetry(key)
        console.warn(`重试 ${key} (${retryManager.retryCount.get(key)}/${maxRetries})`)
        
        // 延迟后重试
        await new Promise(resolve => setTimeout(resolve, retryDelay))
        return withRetry(fn, key, maxRetries, retryDelay)(...args)
      }
      
      // 重试次数用完或不可重试，抛出错误
      throw error
    }
  }
}

// 统一的API错误处理包装器
export const wrapAPICall = <T extends any[], R>(
  apiCall: (...args: T) => Promise<R>,
  context: string,
  config?: Partial<ErrorHandlerConfig>
) => {
  return async (...args: T): Promise<R> => {
    try {
      return await apiCall(...args)
    } catch (error) {
      await handleError(error as NetworkError, context, config)
      throw error
    }
  }
}

// 错误边界组件使用的错误处理
export const handleComponentError = (error: Error, context: string) => {
  const networkError: NetworkError = {
    name: error.name,
    message: error.message,
    stack: error.stack,
    code: 'COMPONENT_ERROR'
  }
  
  handleError(networkError, context, {
    showNotification: true,
    reportToServer: true,
    retryable: false
  })
}

// 特定场景的错误处理函数
export const handlePaymentError = (error: NetworkError | APIError) => {
  return handleError(error, '支付处理', {
    showNotification: true,
    reportToServer: true,
    retryable: true,
    maxRetries: 2
  })
}

export const handleTestError = (error: NetworkError | APIError) => {
  return handleError(error, '测试功能', {
    showNotification: true,
    reportToServer: true,
    retryable: true,
    maxRetries: 3
  })
}

export const handleNetworkError = (error: NetworkError) => {
  return handleError(error, '网络请求', {
    showNotification: true,
    reportToServer: false,
    retryable: true,
    maxRetries: 3
  })
}

// 导出类型和工具
export type { ErrorHandlerConfig, NetworkError }
export { retryManager }
