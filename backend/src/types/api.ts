// 标准化API响应类型定义

// 标准API响应接口
export interface APIResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  errorCode?: string
  timestamp: string
  path?: string
  method?: string
}

// 分页响应接口
export interface PaginatedResponse<T> extends APIResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// 错误响应详情
export interface ErrorResponse extends APIResponse<never> {
  success: false
  error: string
  errorCode: string
  timestamp: string
  path: string
  method: string
  stack?: string // 仅开发环境
  details?: {
    name: string
    originalMessage: string
    statusCode?: number
    code?: string
    errno?: number
  }
}

// 标准化错误代码枚举
export enum ErrorCode {
  // 通用错误
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  FORBIDDEN = 'FORBIDDEN',
  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_FORMAT = 'INVALID_FORMAT',
  INVALID_JSON = 'INVALID_JSON',
  
  // 网络和连接错误
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  
  // 认证和授权错误
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  
  // 数据库错误
  DATABASE_ERROR = 'DATABASE_ERROR',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  FOREIGN_KEY_CONSTRAINT = 'FOREIGN_KEY_CONSTRAINT',
  DATA_TOO_LONG = 'DATA_TOO_LONG',
  
  // 业务逻辑错误
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  SESSION_NOT_FOUND = 'SESSION_NOT_FOUND',
  TEST_NOT_COMPLETED = 'TEST_NOT_COMPLETED',
  PAYMENT_REQUIRED = 'PAYMENT_REQUIRED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  PAYMENT_ALREADY_PROCESSED = 'PAYMENT_ALREADY_PROCESSED',
  
  // 微信支付错误
  WECHAT_PAY_ERROR = 'WECHAT_PAY_ERROR',
  WECHAT_PAY_SIGN_ERROR = 'WECHAT_PAY_SIGN_ERROR',
  WECHAT_PAY_NOTIFY_ERROR = 'WECHAT_PAY_NOTIFY_ERROR',
  
  // 限流和频控错误
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',
  
  // 系统维护
  SYSTEM_MAINTENANCE = 'SYSTEM_MAINTENANCE',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE'
}

// HTTP状态码映射
export const ErrorCodeStatusMap: Record<ErrorCode, number> = {
  [ErrorCode.INTERNAL_ERROR]: 500,
  [ErrorCode.VALIDATION_ERROR]: 400,
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.UNAUTHORIZED]: 401,
  [ErrorCode.INVALID_FORMAT]: 400,
  [ErrorCode.INVALID_JSON]: 400,
  
  [ErrorCode.NETWORK_ERROR]: 503,
  [ErrorCode.TIMEOUT_ERROR]: 408,
  [ErrorCode.CONNECTION_ERROR]: 503,
  
  [ErrorCode.INVALID_TOKEN]: 401,
  [ErrorCode.TOKEN_EXPIRED]: 401,
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: 403,
  
  [ErrorCode.DATABASE_ERROR]: 500,
  [ErrorCode.DUPLICATE_ENTRY]: 409,
  [ErrorCode.FOREIGN_KEY_CONSTRAINT]: 400,
  [ErrorCode.DATA_TOO_LONG]: 400,
  
  [ErrorCode.USER_NOT_FOUND]: 404,
  [ErrorCode.SESSION_NOT_FOUND]: 404,
  [ErrorCode.TEST_NOT_COMPLETED]: 400,
  [ErrorCode.PAYMENT_REQUIRED]: 402,
  [ErrorCode.PAYMENT_FAILED]: 402,
  [ErrorCode.PAYMENT_ALREADY_PROCESSED]: 409,
  
  [ErrorCode.WECHAT_PAY_ERROR]: 502,
  [ErrorCode.WECHAT_PAY_SIGN_ERROR]: 500,
  [ErrorCode.WECHAT_PAY_NOTIFY_ERROR]: 400,
  
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 429,
  [ErrorCode.TOO_MANY_REQUESTS]: 429,
  
  [ErrorCode.SYSTEM_MAINTENANCE]: 503,
  [ErrorCode.SERVICE_UNAVAILABLE]: 503
}

// 错误消息映射（中文）
export const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCode.INTERNAL_ERROR]: '服务器内部错误',
  [ErrorCode.VALIDATION_ERROR]: '输入数据验证失败',
  [ErrorCode.NOT_FOUND]: '请求的资源不存在',
  [ErrorCode.FORBIDDEN]: '权限不足，无法访问该资源',
  [ErrorCode.UNAUTHORIZED]: '未授权访问，请先登录',
  [ErrorCode.INVALID_FORMAT]: '数据格式不正确',
  [ErrorCode.INVALID_JSON]: '请求体JSON格式错误',
  
  [ErrorCode.NETWORK_ERROR]: '网络连接失败',
  [ErrorCode.TIMEOUT_ERROR]: '请求超时',
  [ErrorCode.CONNECTION_ERROR]: '连接错误',
  
  [ErrorCode.INVALID_TOKEN]: '无效的认证令牌',
  [ErrorCode.TOKEN_EXPIRED]: '认证令牌已过期',
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: '权限不足',
  
  [ErrorCode.DATABASE_ERROR]: '数据库操作失败',
  [ErrorCode.DUPLICATE_ENTRY]: '数据重复，记录已存在',
  [ErrorCode.FOREIGN_KEY_CONSTRAINT]: '关联数据不存在',
  [ErrorCode.DATA_TOO_LONG]: '输入数据过长',
  
  [ErrorCode.USER_NOT_FOUND]: '用户不存在',
  [ErrorCode.SESSION_NOT_FOUND]: '测试会话不存在',
  [ErrorCode.TEST_NOT_COMPLETED]: '测试尚未完成',
  [ErrorCode.PAYMENT_REQUIRED]: '需要支付后才能访问',
  [ErrorCode.PAYMENT_FAILED]: '支付处理失败',
  [ErrorCode.PAYMENT_ALREADY_PROCESSED]: '订单已处理，请勿重复操作',
  
  [ErrorCode.WECHAT_PAY_ERROR]: '微信支付服务错误',
  [ErrorCode.WECHAT_PAY_SIGN_ERROR]: '微信支付签名错误',
  [ErrorCode.WECHAT_PAY_NOTIFY_ERROR]: '微信支付回调验证失败',
  
  [ErrorCode.RATE_LIMIT_EXCEEDED]: '请求过于频繁，请稍后重试',
  [ErrorCode.TOO_MANY_REQUESTS]: '请求次数过多，请稍后重试',
  
  [ErrorCode.SYSTEM_MAINTENANCE]: '系统维护中，请稍后访问',
  [ErrorCode.SERVICE_UNAVAILABLE]: '服务暂不可用'
}

// 成功响应构造器
export const createSuccessResponse = <T>(
  data: T, 
  path?: string, 
  method?: string
): APIResponse<T> => ({
  success: true,
  data,
  timestamp: new Date().toISOString(),
  path,
  method
})

// 错误响应构造器
export const createErrorResponse = (
  errorCode: ErrorCode,
  customMessage?: string,
  path?: string,
  method?: string,
  details?: any
): ErrorResponse => ({
  success: false,
  error: customMessage || ErrorMessages[errorCode],
  errorCode,
  timestamp: new Date().toISOString(),
  path: path || '',
  method: method || '',
  ...(details && { details })
})

// 分页响应构造器
export const createPaginatedResponse = <T>(
  data: T[],
  pagination: {
    page: number
    limit: number
    total: number
  },
  path?: string,
  method?: string
): PaginatedResponse<T> => ({
  success: true,
  data,
  pagination: {
    ...pagination,
    totalPages: Math.ceil(pagination.total / pagination.limit)
  },
  timestamp: new Date().toISOString(),
  path,
  method
})

// 业务特定的响应类型
export interface UserResponse extends APIResponse<{
  id: string
  createdAt: string
  lastActiveAt: string
  status: string
}> {}

export interface TestSessionResponse extends APIResponse<{
  id: string
  userId: string
  status: string
  startedAt: string
  completedAt?: string
  progress: {
    answeredQuestions: number
    totalQuestions: number
    percentage: number
  }
}> {}

export interface PaymentOrderResponse extends APIResponse<{
  id: string
  userId: string
  sessionId: string
  amount: number
  status: string
  paymentMethod: string
  codeUrl?: string
  createdAt: string
}> {}

export interface TestResultResponse extends APIResponse<{
  sessionId: string
  type: string
  scores: Record<string, number>
  percentages: Record<string, number>
  completedAt: string
}> {}

export interface FullReportResponse extends APIResponse<{
  sessionId: string
  result: {
    type: string
    scores: Record<string, number>
    percentages: Record<string, number>
    fullReport: {
      careerSuggestions: any
      relationships: any
      growthPlan: any
      detailedAnalysis: any
    }
  }
  paymentInfo: {
    paidAt: string
    orderId: string
  }
}> {}

// 响应中间件助手
export const sendSuccessResponse = <T>(
  res: any, 
  data: T, 
  statusCode = 200
): void => {
  const response = createSuccessResponse(
    data, 
    res.req?.originalUrl, 
    res.req?.method
  )
  res.status(statusCode).json(response)
}

export const sendErrorResponse = (
  res: any, 
  errorCode: ErrorCode, 
  customMessage?: string, 
  statusCode?: number,
  details?: any
): void => {
  const response = createErrorResponse(
    errorCode,
    customMessage,
    res.req?.originalUrl,
    res.req?.method,
    details
  )
  const status = statusCode || ErrorCodeStatusMap[errorCode] || 500
  res.status(status).json(response)
}

export const sendPaginatedResponse = <T>(
  res: any,
  data: T[],
  pagination: { page: number; limit: number; total: number },
  statusCode = 200
): void => {
  const response = createPaginatedResponse(
    data,
    pagination,
    res.req?.originalUrl,
    res.req?.method
  )
  res.status(statusCode).json(response)
}
