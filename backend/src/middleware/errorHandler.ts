import { Request, Response, NextFunction } from 'express'
import { DatabaseManager } from '../services/DatabaseManager'

export interface AppError extends Error {
  statusCode?: number
  status?: string
  isOperational?: boolean
  code?: string
  errno?: number
  sqlState?: string
  sql?: string
}

// 自定义错误类
export class CustomError extends Error implements AppError {
  public statusCode: number
  public status: string
  public isOperational: boolean

  constructor(message: string, statusCode: number = 500) {
    super(message)
    this.statusCode = statusCode
    this.status = statusCode < 500 ? 'fail' : 'error'
    this.isOperational = true

    Error.captureStackTrace(this, this.constructor)
  }
}

// 创建错误的工厂函数
export const createError = (message: string, statusCode: number = 500): CustomError => {
  return new CustomError(message, statusCode)
}

// 验证错误
export const createValidationError = (message: string): CustomError => {
  return new CustomError(message, 400)
}

// 未找到错误
export const createNotFoundError = (resource: string = '资源'): CustomError => {
  return new CustomError(`${resource}不存在`, 404)
}

// 权限错误
export const createForbiddenError = (message: string = '权限不足'): CustomError => {
  return new CustomError(message, 403)
}

// 未授权错误
export const createUnauthorizedError = (message: string = '未授权访问'): CustomError => {
  return new CustomError(message, 401)
}

// 解析MySQL错误
const handleMySQLError = (err: AppError): { statusCode: number; message: string } => {
  const { code, errno, message } = err

  switch (code) {
    case 'ER_DUP_ENTRY':
      return { statusCode: 409, message: '数据重复，请检查输入内容' }
    case 'ER_NO_SUCH_TABLE':
      return { statusCode: 500, message: '数据库表不存在，请联系管理员' }
    case 'ER_BAD_FIELD_ERROR':
      return { statusCode: 500, message: '数据库字段错误' }
    case 'ER_NO_REFERENCED_ROW_2':
      return { statusCode: 400, message: '关联数据不存在' }
    case 'ER_ROW_IS_REFERENCED_2':
      return { statusCode: 400, message: '数据正在被引用，无法删除' }
    case 'ER_DATA_TOO_LONG':
      return { statusCode: 400, message: '输入数据过长' }
    case 'ER_ACCESS_DENIED_ERROR':
      return { statusCode: 500, message: '数据库访问权限不足' }
    case 'ECONNREFUSED':
      return { statusCode: 500, message: '数据库连接失败' }
    case 'ER_LOCK_WAIT_TIMEOUT':
      return { statusCode: 503, message: '数据库操作超时，请稍后重试' }
    default:
      if (errno === 1062) return { statusCode: 409, message: '数据重复' }
      if (errno === 1146) return { statusCode: 500, message: '数据表不存在' }
      return { statusCode: 500, message: '数据库操作失败' }
  }
}

// 解析Joi验证错误
const handleValidationError = (err: any): { statusCode: number; message: string } => {
  if (err.details && Array.isArray(err.details)) {
    const message = err.details.map((detail: any) => detail.message).join('; ')
    return { statusCode: 400, message: `验证失败: ${message}` }
  }
  return { statusCode: 400, message: '输入数据验证失败' }
}

// 记录错误到数据库
const logErrorToDatabase = async (error: AppError, req: Request): Promise<void> => {
  try {
    const errorLog = {
      error_type: error.name || 'UnknownError',
      error_message: error.message,
      error_stack: error.stack,
      request_url: req.url,
      request_method: req.method,
      request_ip: req.ip,
      request_headers: JSON.stringify(req.headers),
      user_agent: req.get('User-Agent'),
      status_code: error.statusCode || 500,
      user_id: (req as any).user?.id || null,
      admin_id: (req as any).admin?.id || null
    }

    await DatabaseManager.getInstance().saveImmediate('error_logs', errorLog)
  } catch (logError) {
    console.error('记录错误日志失败:', logError)
  }
}

export const errorHandler = async (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let statusCode = err.statusCode || 500
  let message = err.message || '服务器内部错误'
  let errorCode = 'INTERNAL_ERROR'

  // 处理不同类型的错误
  if (err.code && err.code.startsWith('ER_')) {
    const mysql = handleMySQLError(err)
    statusCode = mysql.statusCode
    message = mysql.message
    errorCode = 'DATABASE_ERROR'
  } else if (err.name === 'ValidationError' || err.name === 'ValidatorError') {
    const validation = handleValidationError(err)
    statusCode = validation.statusCode
    message = validation.message
    errorCode = 'VALIDATION_ERROR'
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401
    message = '无效的认证令牌'
    errorCode = 'INVALID_TOKEN'
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = '认证令牌已过期'
    errorCode = 'TOKEN_EXPIRED'
  } else if (err.name === 'SyntaxError' && 'body' in err) {
    statusCode = 400
    message = '请求体格式错误'
    errorCode = 'INVALID_JSON'
  } else if (err.name === 'CastError') {
    statusCode = 400
    message = '无效的数据格式'
    errorCode = 'INVALID_FORMAT'
  }

  // 区分生产环境和开发环境的错误信息
  const isDevelopment = process.env.NODE_ENV === 'development'
  const isProduction = process.env.NODE_ENV === 'production'

  // 在生产环境中隐藏敏感错误信息
  if (isProduction && statusCode >= 500) {
    message = '服务器内部错误，请稍后重试'
  }

  // 构建错误响应
  const errorResponse: any = {
    success: false,
    error: message,
    errorCode,
    timestamp: new Date().toISOString(),
    path: req.url,
    method: req.method
  }

  // 开发环境显示详细错误信息
  if (isDevelopment) {
    errorResponse.stack = err.stack
    errorResponse.details = {
      name: err.name,
      originalMessage: err.message,
      statusCode: err.statusCode,
      code: err.code,
      errno: err.errno
    }
  }

  // 记录错误
  const errorLevel = statusCode >= 500 ? 'ERROR' : 'WARN'
  console.error(`[${errorLevel}] ${new Date().toISOString()}:`, {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    statusCode,
    errorCode,
    userId: (req as any).user?.id,
    adminId: (req as any).admin?.id
  })

  // 异步记录错误到数据库（不阻塞响应）
  logErrorToDatabase(err, req).catch(console.error)

  // 发送错误响应
  res.status(statusCode).json(errorResponse)
}

// 处理未捕获的Promise拒绝
export const handleUnhandledRejection = (): void => {
  process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
    console.error('未处理的Promise拒绝:', reason)
    console.error('Promise:', promise)
    
    // 在生产环境中可能需要重启服务
    if (process.env.NODE_ENV === 'production') {
      console.error('由于未处理的Promise拒绝，服务将重启')
      process.exit(1)
    }
  })
}

// 处理未捕获的异常
export const handleUncaughtException = (): void => {
  process.on('uncaughtException', (error: Error) => {
    console.error('未捕获的异常:', error)
    
    // 优雅关闭
    process.exit(1)
  })
}

// 404处理中间件
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: '请求的资源不存在',
    errorCode: 'NOT_FOUND',
    path: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  })
}
