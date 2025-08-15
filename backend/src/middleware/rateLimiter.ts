import { Request, Response, NextFunction } from 'express'
import { ResponseHelper } from '../utils/responseHelpers'
import { ErrorCode } from '../types/api'

interface RateLimitStore {
  [key: string]: {
    count: number
    resetTime: number
    blocked: boolean
  }
}

/**
 * 简单的内存率限器
 * 防止API滥用和恶意攻击
 */
export class RateLimiter {
  private store: RateLimitStore = {}
  private cleanupTimer: NodeJS.Timeout

  constructor() {
    // 每分钟清理一次过期数据
    this.cleanupTimer = setInterval(() => {
      this.cleanup()
    }, 60 * 1000)
  }

  /**
   * 创建率限中间件
   */
  create(options: {
    windowMs: number    // 时间窗口（毫秒）
    maxRequests: number // 最大请求数
    keyGenerator?: (req: Request) => string // 键生成器
    skipSuccessful?: boolean // 是否跳过成功请求
    blockDuration?: number // 阻塞时长（毫秒）
  }) {
    const {
      windowMs,
      maxRequests,
      keyGenerator = (req: Request) => req.ip || req.socket.remoteAddress || 'unknown',
      skipSuccessful = false,
      blockDuration = windowMs * 2
    } = options

    return (req: Request, res: Response, next: NextFunction) => {
      const key: string = keyGenerator(req)
      const now = Date.now()
      
      // 获取或创建记录
      if (!this.store[key]) {
        this.store[key] = {
          count: 0,
          resetTime: now + windowMs,
          blocked: false
        }
      }

      const record = this.store[key]!

      // 检查是否被阻塞
      if (record.blocked && now < record.resetTime) {
        ResponseHelper.error(res, ErrorCode.TOO_MANY_REQUESTS, '请求过于频繁，请稍后重试')
        return
      }

      // 重置计数器
      if (now > record.resetTime) {
        record.count = 0
        record.resetTime = now + windowMs
        record.blocked = false
      }

      // 检查是否超过限制
      if (record.count >= maxRequests) {
        record.blocked = true
        record.resetTime = now + blockDuration
        ResponseHelper.error(res, ErrorCode.RATE_LIMIT_EXCEEDED, `请求频率限制：${maxRequests}次/${windowMs/1000}秒`)
        return
      }

      // 增加计数
      record.count++

      // 设置响应头
      res.set({
        'X-RateLimit-Limit': maxRequests.toString(),
        'X-RateLimit-Remaining': Math.max(0, maxRequests - record.count).toString(),
        'X-RateLimit-Reset': new Date(record.resetTime).toISOString()
      })

      // 如果设置跳过成功请求，监听响应
      if (skipSuccessful) {
        const originalSend = res.send
        res.send = function(data) {
          // 如果响应成功，减少计数
          if (res.statusCode < 400) {
            record.count = Math.max(0, record.count - 1)
          }
          return originalSend.call(this, data)
        }
      }

      next()
    }
  }

  /**
   * 清理过期记录
   */
  private cleanup(): void {
    const now = Date.now()
    let cleanedCount = 0

    for (const [key, record] of Object.entries(this.store)) {
      if (now > record.resetTime && !record.blocked) {
        delete this.store[key]
        cleanedCount++
      }
    }

    if (cleanedCount > 0) {
      console.log(`🧹 清理了 ${cleanedCount} 个过期的率限记录`)
    }
  }

  /**
   * 手动清理
   */
  clear(): void {
    this.store = {}
  }

  /**
   * 获取统计信息
   */
  getStats(): { totalKeys: number; activeBlocks: number } {
    const now = Date.now()
    const activeBlocks = Object.values(this.store).filter(
      record => record.blocked && now < record.resetTime
    ).length

    return {
      totalKeys: Object.keys(this.store).length,
      activeBlocks
    }
  }

  /**
   * 销毁率限器
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
    }
    this.clear()
  }
}

// 创建全局实例
const rateLimiter = new RateLimiter()

// 预定义的率限配置
export const rateLimitConfigs = {
  // 通用API限制
  general: rateLimiter.create({
    windowMs: 15 * 60 * 1000, // 15分钟
    maxRequests: 100,
    skipSuccessful: true
  }),

  // 严格限制（登录、支付等）
  strict: rateLimiter.create({
    windowMs: 15 * 60 * 1000, // 15分钟
    maxRequests: 10,
    blockDuration: 30 * 60 * 1000 // 阻塞30分钟
  }),

  // 创建操作限制
  create: rateLimiter.create({
    windowMs: 60 * 1000, // 1分钟
    maxRequests: 5,
    skipSuccessful: true
  }),

  // 查询操作限制
  query: rateLimiter.create({
    windowMs: 60 * 1000, // 1分钟
    maxRequests: 30,
    skipSuccessful: true
  })
}

export default rateLimiter
