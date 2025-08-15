import { Response } from 'express'
import { ErrorCode, ErrorMessages, ErrorCodeStatusMap } from '../types/api'

/**
 * 响应助手工具 - 统一API响应格式
 */
export class ResponseHelper {
  /**
   * 成功响应
   */
  static success<T>(res: Response, data: T, message?: string): void {
    res.json({
      success: true,
      data,
      message,
      timestamp: new Date().toISOString()
    })
  }

  /**
   * 错误响应
   */
  static error(
    res: Response, 
    errorCode: ErrorCode, 
    customMessage?: string,
    statusCode?: number
  ): void {
    const status = statusCode || ErrorCodeStatusMap[errorCode] || 500
    const message = customMessage || ErrorMessages[errorCode] || '未知错误'
    
    res.status(status).json({
      success: false,
      error: message,
      errorCode,
      timestamp: new Date().toISOString()
    })
  }

  /**
   * 分页响应
   */
  static paginated<T>(
    res: Response, 
    data: T[], 
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    },
    message?: string
  ): void {
    res.json({
      success: true,
      data,
      pagination,
      message,
      timestamp: new Date().toISOString()
    })
  }

  /**
   * 404 响应
   */
  static notFound(res: Response, resource: string = '资源'): void {
    this.error(res, ErrorCode.NOT_FOUND, `${resource}不存在`)
  }

  /**
   * 验证错误响应
   */
  static validationError(res: Response, message: string): void {
    this.error(res, ErrorCode.VALIDATION_ERROR, message)
  }

  /**
   * 未授权响应
   */
  static unauthorized(res: Response, message?: string): void {
    this.error(res, ErrorCode.UNAUTHORIZED, message)
  }

  /**
   * 服务器错误响应
   */
  static serverError(res: Response, message?: string): void {
    this.error(res, ErrorCode.INTERNAL_ERROR, message)
  }
}
