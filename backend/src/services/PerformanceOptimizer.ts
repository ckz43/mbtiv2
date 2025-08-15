import { DatabaseManager } from './DatabaseManager'
import { CacheManager } from './CacheManager'
import { Request, Response, NextFunction } from 'express'

/**
 * 性能优化服务
 * 提供数据库查询优化、响应压缩、请求合并等功能
 */
export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer
  private cacheManager: CacheManager
  
  private constructor() {
    this.cacheManager = CacheManager.getInstance()
  }

  static getInstance(): PerformanceOptimizer {
    if (!this.instance) {
      this.instance = new PerformanceOptimizer()
    }
    return this.instance
  }

  /**
   * 缓存MBTI题目数据（不常变更）
   */
  async getCachedQuestions(): Promise<any[]> {
    const cacheKey = 'mbti:questions:all'
    
    return this.cacheManager.withCache(
      cacheKey,
      async () => {
        const query = `
          SELECT id, category, question_text, dimension, weight 
          FROM mbti_questions 
          ORDER BY id ASC
        `
        return DatabaseManager.getInstance().query(query)
      },
      15 * 60 * 1000 // 15分钟缓存
    )
  }

  /**
   * 优化用户统计查询 - 使用单次查询替代多次查询
   */
  async getOptimizedUserStats(userId: string): Promise<any> {
    const cacheKey = CacheManager.generateKey('user:stats', userId)
    
    return this.cacheManager.withCache(
      cacheKey,
      async () => {
        // 使用单个复杂查询替代多个简单查询
        const query = `
          SELECT 
            u.id,
            u.created_at,
            u.last_active_at,
            COUNT(DISTINCT ts.id) as tests_count,
            COUNT(DISTINCT CASE WHEN ts.status = 'completed' THEN ts.id END) as completed_tests,
            COUNT(DISTINCT po.id) as payment_orders_count,
            COUNT(DISTINCT CASE WHEN po.status = 'paid' THEN po.id END) as paid_orders,
            MAX(ts.started_at) as last_test_date,
            MAX(po.created_at) as last_payment_date
          FROM users u
          LEFT JOIN test_sessions ts ON u.id = ts.user_id
          LEFT JOIN payment_orders po ON u.id = po.user_id
          WHERE u.id = ?
          GROUP BY u.id
        `
        
        const results = await DatabaseManager.getInstance().query(query, [userId])
        return results[0] || null
      },
      2 * 60 * 1000 // 2分钟缓存
    )
  }

  /**
   * 批量获取用户支付订单（分页优化）
   */
  async getUserPaymentsPaginated(userId: string, page: number = 1, limit: number = 20): Promise<any> {
    const cacheKey = CacheManager.generateKey('user:payments', userId, page, limit)
    
    return this.cacheManager.withCache(
      cacheKey,
      async () => {
        const offset = (page - 1) * limit
        
        // 使用覆盖索引查询
        const query = `
          SELECT 
            id, amount, status, payment_method, 
            created_at, paid_at, transaction_id
          FROM payment_orders 
          WHERE user_id = ?
          ORDER BY created_at DESC
          LIMIT ? OFFSET ?
        `
        
        const [orders, countResult] = await Promise.all([
          DatabaseManager.getInstance().query(query, [userId, limit, offset]),
          DatabaseManager.getInstance().query(
            'SELECT COUNT(*) as total FROM payment_orders WHERE user_id = ?',
            [userId]
          )
        ])
        
        return {
          orders,
          pagination: {
            page,
            limit,
            total: countResult[0]?.total || 0,
            totalPages: Math.ceil((countResult[0]?.total || 0) / limit)
          }
        }
      },
      1 * 60 * 1000 // 1分钟缓存
    )
  }

  /**
   * 响应时间监控中间件
   */
  responseTimeMiddleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const startTime = Date.now()
      
      // 监听响应完成
      res.on('finish', () => {
        const duration = Date.now() - startTime
        
        // 记录慢查询（超过1秒）
        if (duration > 1000) {
          console.log(`🐌 慢请求检测: ${req.method} ${req.url} - ${duration}ms`)
          
          // 可以发送到监控系统
          this.logSlowRequest(req, duration)
        }
      })
      
      next()
    }
  }

  /**
   * 内存使用优化 - 大查询结果流式处理
   */
  async streamLargeDataset(query: string, params: any[], batchSize: number = 1000): Promise<any[]> {
    const results: any[] = []
    let offset = 0
    
    while (true) {
      const batchQuery = query + ` LIMIT ${batchSize} OFFSET ${offset}`
      const batch = await DatabaseManager.getInstance().query(batchQuery, params)
      
      if (batch.length === 0) break
      
      results.push(...batch)
      offset += batchSize
      
      // 避免内存溢出，如果结果过大则警告
      if (results.length > 10000) {
        console.warn(`⚠️ 大数据集警告: 查询返回 ${results.length} 条记录`)
        break
      }
    }
    
    return results
  }

  /**
   * 数据库连接池状态监控
   */
  async getConnectionPoolStats(): Promise<any> {
    // 注意：这需要根据mysql2的实际API调整
    const db = DatabaseManager.getInstance()
    
    return {
      timestamp: new Date().toISOString(),
      // activeConnections: db.pool._freeConnections?.length || 0,
      // waitingConnections: db.pool._connectionQueue?.length || 0,
      cacheStats: this.cacheManager.getStats(),
      memoryUsage: process.memoryUsage()
    }
  }

  /**
   * 记录慢请求
   */
  private async logSlowRequest(req: Request, duration: number): Promise<void> {
    try {
      await DatabaseManager.getInstance().saveImmediate('error_logs', {
        error_type: 'SLOW_REQUEST',
        error_message: `慢请求: ${req.method} ${req.url}`,
        request_url: req.url,
        request_method: req.method,
        request_ip: req.ip,
        status_code: 200,
        error_context: JSON.stringify({
          duration,
          userAgent: req.get('User-Agent'),
          query: req.query,
          body: req.body
        })
      })
    } catch (error) {
      console.error('记录慢请求失败:', error)
    }
  }

  /**
   * 预热缓存
   */
  async warmupCache(): Promise<void> {
    console.log('🔥 开始预热缓存...')
    
    try {
      // 预热MBTI题目
      await this.getCachedQuestions()
      console.log('✅ MBTI题目缓存预热完成')
      
      // 可以添加更多预热逻辑
      
      console.log('🎯 缓存预热完成')
    } catch (error) {
      console.error('❌ 缓存预热失败:', error)
    }
  }
}
