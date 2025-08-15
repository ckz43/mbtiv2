import { Request, Response, NextFunction } from 'express'
import { ResponseHelper } from './responseHelpers'

/**
 * 通用验证器工具
 */
export class Validators {
  /**
   * 验证用户ID格式
   */
  static validateUserId(req: Request, res: Response, next: NextFunction): void {
    const { userId } = req.params
    
    if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
      ResponseHelper.validationError(res, '用户ID不能为空')
      return
    }
    
    // 可以添加更严格的ID格式验证
    if (userId.length > 100) {
      ResponseHelper.validationError(res, '用户ID格式不正确')
      return
    }
    
    next()
  }

  /**
   * 验证会话ID格式
   */
  static validateSessionId(req: Request, res: Response, next: NextFunction): void {
    const { sessionId } = req.params
    
    if (!sessionId || typeof sessionId !== 'string' || sessionId.trim().length === 0) {
      ResponseHelper.validationError(res, '会话ID不能为空')
      return
    }
    
    next()
  }

  /**
   * 验证订单ID格式
   */
  static validateOrderId(req: Request, res: Response, next: NextFunction): void {
    const { orderId } = req.params
    
    if (!orderId || typeof orderId !== 'string' || orderId.trim().length === 0) {
      ResponseHelper.validationError(res, '订单ID不能为空')
      return
    }
    
    next()
  }

  /**
   * 验证分页参数
   */
  static validatePagination(req: Request, res: Response, next: NextFunction): void {
    const { page, limit } = req.query
    
    // 设置默认值
    req.query.page = page ? String(page) : '1'
    req.query.limit = limit ? String(limit) : '20'
    
    const pageNum = parseInt(req.query.page as string)
    const limitNum = parseInt(req.query.limit as string)
    
    if (isNaN(pageNum) || pageNum < 1) {
      ResponseHelper.validationError(res, '页码必须为正整数')
      return
    }
    
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      ResponseHelper.validationError(res, '每页数量必须为1-100之间的整数')
      return
    }
    
    next()
  }

  /**
   * 验证支付金额
   */
  static validateAmount(amount: any): boolean {
    if (typeof amount !== 'number') {
      return false
    }
    
    // 检查是否为正数且最多两位小数
    if (amount <= 0 || !Number.isFinite(amount)) {
      return false
    }
    
    // 检查小数位数
    const decimalPlaces = (amount.toString().split('.')[1] || '').length
    if (decimalPlaces > 2) {
      return false
    }
    
    return true
  }

  /**
   * 验证邮箱格式
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  /**
   * 验证手机号格式（中国大陆）
   */
  static validatePhoneNumber(phone: string): boolean {
    const phoneRegex = /^1[3-9]\d{9}$/
    return phoneRegex.test(phone)
  }

  /**
   * 安全的字符串长度验证
   */
  static validateStringLength(
    str: string, 
    minLength: number = 0, 
    maxLength: number = 1000
  ): boolean {
    if (typeof str !== 'string') {
      return false
    }
    
    const length = str.trim().length
    return length >= minLength && length <= maxLength
  }

  /**
   * SQL注入防护 - 基础检查
   */
  static sanitizeInput(input: any): any {
    if (typeof input !== 'string') {
      return input
    }
    
    // 移除潜在的SQL注入字符
    const dangerous = ['<script', '</script', 'javascript:', 'vbscript:', 'onload=', 'onerror=']
    let cleaned = input
    
    dangerous.forEach(pattern => {
      const regex = new RegExp(pattern, 'gi')
      cleaned = cleaned.replace(regex, '')
    })
    
    return cleaned.trim()
  }

  /**
   * 批量验证对象属性
   */
  static validateObject(
    obj: any, 
    rules: { [key: string]: (value: any) => boolean }
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = []
    
    for (const [field, validator] of Object.entries(rules)) {
      if (!validator(obj[field])) {
        errors.push(`字段 ${field} 验证失败`)
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
}
