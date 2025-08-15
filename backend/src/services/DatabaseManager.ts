import mysql from 'mysql2/promise'
import { ConfigLoader } from '../config/ConfigLoader'

interface BatchData {
  sessionId: string
  answers: number[]
  timestamp: number
}

export class DatabaseManager {
  private static instance: DatabaseManager
  private pool: mysql.Pool
  private batchQueue: Map<string, BatchData> = new Map()
  private batchTimer: NodeJS.Timeout | null = null

  private constructor() {
    const config = ConfigLoader.getDatabaseConfig()
    
    this.pool = mysql.createPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.name,
      charset: config.charset,
      timezone: config.timezone,
      connectionLimit: config.connectionLimit
    })
  }

  static getInstance(): DatabaseManager {
    if (!this.instance) {
      this.instance = new DatabaseManager()
    }
    return this.instance
  }

  async initialize(): Promise<void> {
    try {
      // 测试数据库连接
      const connection = await this.pool.getConnection()
      await connection.ping()
      connection.release()
      
      // 创建必要的表
      await this.createTables()
      
      // 数据库性能优化
      await this.optimizeDatabase()
      
      // 初始化管理员账户
      await this.initializeAdmin()
      
      console.log('✅ 数据库初始化完成')
    } catch (error) {
      console.error('❌ 数据库初始化失败:', error)
      throw error
    }
  }

  private async createTables(): Promise<void> {
    const tables = [
      // 用户表
      `CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        status ENUM('active', 'inactive') DEFAULT 'active',
        device_info JSON,
        preferences JSON,
        INDEX idx_created_at (created_at),
        INDEX idx_last_active (last_active_at),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // 管理员表
      `CREATE TABLE IF NOT EXISTS admin_users (
        id VARCHAR(36) PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        email VARCHAR(100),
        last_login_at DATETIME,
        login_attempts INT DEFAULT 0,
        locked_until DATETIME NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        status ENUM('active', 'inactive') DEFAULT 'active',
        
        INDEX idx_username (username),
        INDEX idx_status (status),
        INDEX idx_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // 测试会话表
      `CREATE TABLE IF NOT EXISTS test_sessions (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        completed_at DATETIME NULL,
        answers JSON,
        result JSON,
        status ENUM('started', 'in_progress', 'completed', 'abandoned') DEFAULT 'started',
        
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id),
        INDEX idx_status (status),
        INDEX idx_started_at (started_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // 支付订单表 - 支持完整支付接口数据
      `CREATE TABLE IF NOT EXISTS payment_orders (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        session_id VARCHAR(36) NOT NULL,
        
        -- 基本订单信息
        amount DECIMAL(10,2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'CNY',
        status ENUM('pending', 'paid', 'failed', 'cancelled', 'refunded') DEFAULT 'pending',
        payment_method VARCHAR(50),
        
        -- 微信支付相关字段
        out_trade_no VARCHAR(100),
        transaction_id VARCHAR(100),
        prepay_id VARCHAR(100),
        code_url TEXT,
        
        -- 时间字段
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        paid_at DATETIME NULL,
        
        -- 完整响应数据
        payment_response JSON,
        notify_data JSON,
        
        -- 测试相关
        is_test_mode BOOLEAN DEFAULT FALSE,
        test_scenario VARCHAR(100),
        test_data JSON,
        
        -- 扩展字段
        device_info TEXT,
        client_ip VARCHAR(45),
        user_agent TEXT,
        attach_data TEXT,
        fee_type VARCHAR(10) DEFAULT 'CNY',
        time_start DATETIME,
        time_expire DATETIME,
        
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (session_id) REFERENCES test_sessions(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id),
        INDEX idx_session_id (session_id),
        INDEX idx_status (status),
        INDEX idx_payment_method (payment_method),
        INDEX idx_out_trade_no (out_trade_no),
        INDEX idx_transaction_id (transaction_id),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // 题目表 - 存储MBTI测试题目
      `CREATE TABLE IF NOT EXISTS questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        question_text TEXT NOT NULL,
        question_type VARCHAR(50) DEFAULT 'mbti-93',
        dimension ENUM('E_I', 'S_N', 'T_F', 'J_P') NOT NULL,
        direction ENUM('positive', 'negative') NOT NULL,
        category VARCHAR(50),
        order_index INT NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        INDEX idx_question_type (question_type),
        INDEX idx_dimension (dimension),
        INDEX idx_order_index (order_index),
        INDEX idx_is_active (is_active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // 用户行为分析表
      `CREATE TABLE IF NOT EXISTS user_analytics (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        user_id VARCHAR(36),
        session_id VARCHAR(36),
        event_type VARCHAR(50) NOT NULL,
        event_data JSON,
        page_url VARCHAR(500),
        user_agent TEXT,
        ip_address VARCHAR(45),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        
        INDEX idx_user_id (user_id),
        INDEX idx_session_id (session_id),
        INDEX idx_event_type (event_type),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // 错误日志表
      `CREATE TABLE IF NOT EXISTS error_logs (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        error_type VARCHAR(100) NOT NULL,
        error_message TEXT NOT NULL,
        error_stack TEXT,
        request_url VARCHAR(500),
        request_method VARCHAR(10),
        request_ip VARCHAR(45),
        request_headers JSON,
        user_agent TEXT,
        status_code INT,
        user_id VARCHAR(36),
        admin_id VARCHAR(36),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        
        INDEX idx_error_type (error_type),
        INDEX idx_status_code (status_code),
        INDEX idx_user_id (user_id),
        INDEX idx_admin_id (admin_id),
        INDEX idx_created_at (created_at),
        INDEX idx_request_url (request_url(255))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    ]

    for (const tableSQL of tables) {
      try {
        await this.pool.execute(tableSQL)
      } catch (error) {
        console.error('创建表失败:', error)
        throw error
      }
    }
  }

  // 批量保存答题数据
  async batchSaveAnswers(sessionId: string, answers: number[]): Promise<void> {
    this.batchQueue.set(sessionId, {
      sessionId,
      answers,
      timestamp: Date.now()
    })

    // 重置定时器
    if (this.batchTimer) {
      clearTimeout(this.batchTimer)
    }

    this.batchTimer = setTimeout(async () => {
      await this.flushBatch()
    }, 2000) // 2秒后批量写入
  }

  // 刷新批量队列 - 按分类批量保存
  private async flushBatch(): Promise<void> {
    if (this.batchQueue.size === 0) return

    const batches = Array.from(this.batchQueue.values())
    this.batchQueue.clear()

    try {
      // 按分类处理批量数据
      for (const batch of batches) {
        // 使用UPDATE而不是INSERT，因为测试会话已经存在
        const query = `
          UPDATE test_sessions 
          SET answers = ?, updated_at = ?, status = 'in_progress'
          WHERE id = ?
        `

        const values = [
          JSON.stringify(batch.answers),
          new Date(batch.timestamp),
          batch.sessionId
        ]

        const result = await this.pool.execute(query, values) as any
        
        // 检查是否有记录被更新
        if (result[0].affectedRows === 0) {
          console.warn(`⚠️ 测试会话 ${batch.sessionId} 不存在，跳过更新`)
          continue
        }
      }
      
      console.log(`📝 批量保存 ${batches.length} 个测试会话`)
    } catch (error) {
      console.error('批量保存失败:', error)
      // 重试机制
      setTimeout(() => {
        batches.forEach(batch => {
          this.batchQueue.set(batch.sessionId, batch)
        })
        this.flushBatch()
      }, 5000)
    }
  }

  // 立即保存关键数据
  async saveImmediate(table: string, data: any): Promise<void> {
    const fields = Object.keys(data).join(', ')
    const placeholders = Object.keys(data).map(() => '?').join(', ')
    const values = Object.values(data)

    // 添加调试日志
    if (table === 'test_sessions') {
      console.log(`🔍 保存test_sessions数据:`, {
        fields,
        data: JSON.stringify(data, null, 2)
      })
    }

    const query = `
      INSERT INTO ${table} (${fields})
      VALUES (${placeholders})
      ON DUPLICATE KEY UPDATE ${Object.keys(data).map(key => `${key} = VALUES(${key})`).join(', ')}
    `

    try {
      await this.pool.execute(query, values)
    } catch (error: any) {
      console.error(`❌ 保存${table}失败:`, {
        error: error.message,
        data: JSON.stringify(data, null, 2),
        query
      })
      throw error
    }
  }

  // 查询数据
  async query(sql: string, params: any[] = []): Promise<any> {
    const [rows] = await this.pool.execute(sql, params)
    return rows
  }

  // 获取数据库连接
  async getConnection() {
    return await this.pool.getConnection()
  }

  // 保存用户事件
  async saveEvent(userId: string, eventType: string, eventData: any): Promise<void> {
    try {
      const query = `
        INSERT INTO user_events (user_id, event_type, event_data)
        VALUES (?, ?, ?)
      `
      await this.query(query, [userId, eventType, JSON.stringify(eventData)])
    } catch (error) {
      console.error('保存用户事件失败:', error)
      // 不抛出错误，避免影响主流程
    }
  }

  // 关闭连接池
  async close(): Promise<void> {
    await this.pool.end()
  }

  // 数据库性能优化
  private async optimizeDatabase(): Promise<void> {
    try {
      console.log('🔧 开始数据库性能优化...')
      
      const optimizations = [
        // 优化支付订单表索引
        `CREATE INDEX IF NOT EXISTS idx_status_created ON payment_orders (status, created_at)`,
        
        // 优化用户分析表索引  
        `CREATE INDEX IF NOT EXISTS idx_event_created ON user_analytics (event_type, created_at)`,
        
        // 优化测试会话表复合索引
        `CREATE INDEX IF NOT EXISTS idx_user_status ON test_sessions (user_id, status)`
      ]

      for (const sql of optimizations) {
        try {
          await this.pool.execute(sql)
          console.log(`✅ 执行优化: ${sql.substring(0, 50)}...`)
        } catch (error: any) {
          // 忽略已存在的索引等错误
          if (!error.message.includes('Duplicate key name')) {
            console.warn(`⚠️ 优化警告: ${error.message}`)
          }
        }
      }

      console.log('✅ 数据库性能优化完成')
    } catch (error) {
      console.error('❌ 数据库优化失败:', error)
      // 优化失败不影响系统启动
    }
  }

  // 初始化管理员账户
  private async initializeAdmin(): Promise<void> {
    try {
      console.log('👤 初始化管理员账户...')
      
      // 动态导入AdminService避免循环依赖
      const { AdminService } = await import('./AdminService')
      const adminService = AdminService.getInstance()
      
      await adminService.initializeDefaultAdmin()
      
      console.log('✅ 管理员账户初始化完成')
    } catch (error) {
      console.error('❌ 管理员账户初始化失败:', error)
      // 管理员初始化失败不影响系统启动
    }
  }

  // 数据库健康检查
  async healthCheck(): Promise<{
    connected: boolean
    tables: string[]
    performance: any
    errors: string[]
  }> {
    const result = {
      connected: false,
      tables: [] as string[],
      performance: {},
      errors: [] as string[]
    }

    try {
      // 连接检查
      const connection = await this.pool.getConnection()
      await connection.ping()
      result.connected = true
      
      try {
        // 表检查
        const [tables] = await connection.execute(`
          SELECT TABLE_NAME 
          FROM information_schema.TABLES 
          WHERE TABLE_SCHEMA = DATABASE()
        `) as [any[], any]
        
        result.tables = tables.map((row: any) => row.TABLE_NAME)

        // 性能检查
        const [status] = await connection.execute(`
          SELECT 
            CONNECTION_ID() as connection_id,
            DATABASE() as database_name
        `) as [any[], any]
        
        result.performance = status[0]

        // 检查表行数
        const [counts] = await connection.execute(`
          SELECT 
            (SELECT COUNT(*) FROM users) as users_count,
            (SELECT COUNT(*) FROM admin_users) as admin_users_count,
            (SELECT COUNT(*) FROM test_sessions) as test_sessions_count,
            (SELECT COUNT(*) FROM payment_orders) as payment_orders_count,
            (SELECT COUNT(*) FROM user_analytics) as user_analytics_count
        `) as [any[], any]
        
        result.performance = {
          ...result.performance,
          table_counts: counts[0]
        }

      } finally {
        connection.release()
      }
    } catch (error: any) {
      result.errors.push(error.message)
    }

    return result
  }

  // 清理过期数据
  async cleanupExpiredData(): Promise<void> {
    try {
      console.log('🧹 开始清理过期数据...')
      
      const connection = await this.pool.getConnection()
      
      try {
        // 清理30天前的用户行为数据
        const [analyticsResult] = await connection.execute(`
          DELETE FROM user_analytics 
          WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
        `) as [any, any]
        
        // 清理7天前的未完成测试会话
        const [sessionsResult] = await connection.execute(`
          DELETE FROM test_sessions 
          WHERE status != 'completed' 
            AND started_at < DATE_SUB(NOW(), INTERVAL 7 DAY)
        `) as [any, any]
        
        // 清理30天前的失败支付订单
        const [paymentsResult] = await connection.execute(`
          DELETE FROM payment_orders 
          WHERE status IN ('failed', 'cancelled') 
            AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
        `) as [any, any]

        console.log(`✅ 清理完成: 分析数据${analyticsResult.affectedRows}条, 测试会话${sessionsResult.affectedRows}条, 支付订单${paymentsResult.affectedRows}条`)
        
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('❌ 清理过期数据失败:', error)
    }
  }
}
