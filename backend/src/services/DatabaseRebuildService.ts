import mysql from 'mysql2/promise'
import { ConfigLoader } from '../config/ConfigLoader'

export class DatabaseRebuildService {
  private pool: mysql.Pool

  constructor() {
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

  async rebuildDatabase(): Promise<void> {
    try {
      console.log('🔄 开始数据库重建...')
      
      // 1. 删除所有表 (DROP TABLE)
      await this.dropAllTables()
      
      // 2. 创建完整表结构
      await this.createAllTables()
      
      // 3. 创建优化索引
      await this.createOptimizedIndexes()
      
      // 4. 初始化基础数据
      await this.initializeData()
      
      console.log('✅ 数据库重建完成')
    } catch (error) {
      console.error('❌ 数据库重建失败:', error)
      throw error
    }
  }

  private async dropAllTables(): Promise<void> {
    console.log('🗑️ 清理现有表结构...')
    
    const connection = await this.pool.getConnection()
    
    try {
      // 禁用外键检查
      await connection.execute('SET FOREIGN_KEY_CHECKS = 0')
      
      // 获取所有表名
      const [tables] = await connection.execute(`
        SELECT TABLE_NAME 
        FROM information_schema.TABLES 
        WHERE TABLE_SCHEMA = DATABASE()
      `) as [any[], any]
      
      // 删除所有表
      for (const table of tables) {
        await connection.execute(`DROP TABLE IF EXISTS ${table.TABLE_NAME}`)
        console.log(`🗑️ 删除表: ${table.TABLE_NAME}`)
      }
      
      // 重新启用外键检查
      await connection.execute('SET FOREIGN_KEY_CHECKS = 1')
      
    } finally {
      connection.release()
    }
  }

  private async createAllTables(): Promise<void> {
    console.log('🏗️ 创建完整表结构...')
    
    const tables = [
      // 用户表 - 包含微信支付open_id字段
      {
        name: 'users',
        sql: `CREATE TABLE users (
          id VARCHAR(36) PRIMARY KEY,
          device_info JSON,
          preferences JSON,
          status ENUM('active', 'inactive', 'banned') DEFAULT 'active',
          open_id VARCHAR(50) NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      },

      // 错误日志表 - 新增
      {
        name: 'error_logs',
        sql: `CREATE TABLE error_logs (
          id BIGINT AUTO_INCREMENT PRIMARY KEY,
          error_type VARCHAR(100),
          error_message TEXT,
          error_stack TEXT,
          request_url VARCHAR(255),
          request_method VARCHAR(10),
          request_ip VARCHAR(45),
          request_headers JSON,
          user_agent TEXT,
          status_code INT,
          user_id VARCHAR(36),
          admin_id VARCHAR(36),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      },

      // 管理员表
      {
        name: 'admin_users',
        sql: `CREATE TABLE admin_users (
          id VARCHAR(36) PRIMARY KEY,
          username VARCHAR(50) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          email VARCHAR(100),
          last_login_at DATETIME,
          login_attempts INT DEFAULT 0,
          locked_until DATETIME NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          status ENUM('active', 'inactive') DEFAULT 'active'
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      },

      // 测试会话表
      {
        name: 'test_sessions',
        sql: `CREATE TABLE test_sessions (
          id VARCHAR(36) PRIMARY KEY,
          user_id VARCHAR(36) NOT NULL,
          started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          completed_at DATETIME NULL,
          answers JSON,
          result JSON,
          progress_data JSON COMMENT '进度数据：当前题目、用时、题目用时等',
          status ENUM('started', 'in_progress', 'completed', 'abandoned') DEFAULT 'started',
          
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      },

      // 支付订单表 - 完整微信支付字段
      {
        name: 'payment_orders',
        sql: `CREATE TABLE payment_orders (
          id VARCHAR(36) PRIMARY KEY,
          user_id VARCHAR(36) NOT NULL,
          session_id VARCHAR(36) NOT NULL,
          
          -- 基本订单信息
          amount DECIMAL(10,2) NOT NULL,
          currency VARCHAR(10) DEFAULT 'CNY',
          status ENUM('pending', 'paid', 'failed', 'cancelled', 'refunded') DEFAULT 'pending',
          payment_method VARCHAR(50),
          
          -- 微信支付相关字段
          appid VARCHAR(50),
          mch_id VARCHAR(50),
          out_trade_no VARCHAR(100),
          transaction_id VARCHAR(100),
          prepay_id VARCHAR(100),
          code_url TEXT,
          openid VARCHAR(50),
          trade_state VARCHAR(20),
          bank_type VARCHAR(50),
          success_time DATETIME,
          attach_data TEXT,
          
          -- 时间字段
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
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
          fee_type VARCHAR(10) DEFAULT 'CNY',
          time_start DATETIME,
          time_expire DATETIME,
          
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (session_id) REFERENCES test_sessions(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      },

      // 用户行为分析表
      {
        name: 'user_analytics',
        sql: `CREATE TABLE user_analytics (
          id BIGINT AUTO_INCREMENT PRIMARY KEY,
          user_id VARCHAR(36),
          session_id VARCHAR(36),
          event_type VARCHAR(50) NOT NULL,
          event_data JSON,
          page_url VARCHAR(500),
          user_agent TEXT,
          ip_address VARCHAR(45),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      },

      // 系统事件日志表
      {
        name: 'system_events',
        sql: `CREATE TABLE system_events (
          id BIGINT AUTO_INCREMENT PRIMARY KEY,
          event_type VARCHAR(50) NOT NULL,
          user_id VARCHAR(36),
          admin_id VARCHAR(36),
          event_data JSON,
          ip_address VARCHAR(45),
          user_agent TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      }
    ]

    for (const table of tables) {
      try {
        await this.pool.execute(table.sql)
        console.log(`✅ 创建表: ${table.name}`)
      } catch (error: any) {
        console.error(`❌ 创建表失败 ${table.name}:`, error.message)
        throw error
      }
    }
  }

  private async createOptimizedIndexes(): Promise<void> {
    console.log('🚀 创建优化索引...')
    
    const indexes = [
      // users表索引
      'CREATE INDEX idx_users_created_at ON users (created_at)',
      'CREATE INDEX idx_users_last_active ON users (last_active_at)',
      'CREATE INDEX idx_users_status ON users (status)',
      'CREATE INDEX idx_users_open_id ON users (open_id)',

      // error_logs表索引
      'CREATE INDEX idx_error_logs_created_at ON error_logs (created_at)',
      'CREATE INDEX idx_error_logs_user_id ON error_logs (user_id)',
      'CREATE INDEX idx_error_logs_status_code ON error_logs (status_code)',
      'CREATE INDEX idx_error_logs_error_type ON error_logs (error_type)',

      // admin_users表索引
      'CREATE INDEX idx_admin_users_username ON admin_users (username)',
      'CREATE INDEX idx_admin_users_status ON admin_users (status)',
      'CREATE INDEX idx_admin_users_email ON admin_users (email)',

      // test_sessions表索引
      'CREATE INDEX idx_test_sessions_user_id ON test_sessions (user_id)',
      'CREATE INDEX idx_test_sessions_status ON test_sessions (status)',
      'CREATE INDEX idx_test_sessions_started_at ON test_sessions (started_at)',
      'CREATE INDEX idx_test_sessions_user_status ON test_sessions (user_id, status)',

      // payment_orders表索引
      'CREATE INDEX idx_payment_orders_user_id ON payment_orders (user_id)',
      'CREATE INDEX idx_payment_orders_session_id ON payment_orders (session_id)',
      'CREATE INDEX idx_payment_orders_status ON payment_orders (status)',
      'CREATE INDEX idx_payment_orders_payment_method ON payment_orders (payment_method)',
      'CREATE INDEX idx_payment_orders_out_trade_no ON payment_orders (out_trade_no)',
      'CREATE INDEX idx_payment_orders_transaction_id ON payment_orders (transaction_id)',
      'CREATE INDEX idx_payment_orders_created_at ON payment_orders (created_at)',
      'CREATE INDEX idx_payment_orders_status_created ON payment_orders (status, created_at)',

      // user_analytics表索引
      'CREATE INDEX idx_user_analytics_user_id ON user_analytics (user_id)',
      'CREATE INDEX idx_user_analytics_session_id ON user_analytics (session_id)',
      'CREATE INDEX idx_user_analytics_event_type ON user_analytics (event_type)',
      'CREATE INDEX idx_user_analytics_created_at ON user_analytics (created_at)',
      'CREATE INDEX idx_user_analytics_event_created ON user_analytics (event_type, created_at)',

      // system_events表索引
      'CREATE INDEX idx_system_events_event_type ON system_events (event_type)',
      'CREATE INDEX idx_system_events_user_id ON system_events (user_id)',
      'CREATE INDEX idx_system_events_admin_id ON system_events (admin_id)',
      'CREATE INDEX idx_system_events_created_at ON system_events (created_at)',
      'CREATE INDEX idx_system_events_event_created ON system_events (event_type, created_at)'
    ]

    for (const indexSQL of indexes) {
      try {
        await this.pool.execute(indexSQL)
        const indexName = indexSQL.match(/CREATE INDEX (\w+)/)?.[1] || 'unknown'
        console.log(`✅ 创建索引: ${indexName}`)
      } catch (error: any) {
        // 忽略已存在的索引错误
        if (!error.message.includes('Duplicate key name')) {
          console.warn(`⚠️ 索引创建警告: ${error.message}`)
        }
      }
    }
  }

  private async initializeData(): Promise<void> {
    console.log('📊 初始化基础数据...')
    
    try {
      // 动态导入AdminService避免循环依赖
      const { AdminService } = await import('./AdminService')
      const adminService = AdminService.getInstance()
      
      await adminService.initializeDefaultAdmin()
      console.log('✅ 管理员账户初始化完成')
      
    } catch (error) {
      console.error('❌ 基础数据初始化失败:', error)
      // 不抛出错误，允许系统继续启动
    }
  }

  async healthCheck(): Promise<{
    connected: boolean
    tables: string[]
    indexes: string[]
    errors: string[]
  }> {
    const result = {
      connected: false,
      tables: [] as string[],
      indexes: [] as string[],
      errors: [] as string[]
    }

    try {
      const connection = await this.pool.getConnection()
      
      try {
        await connection.ping()
        result.connected = true
        
        // 检查表
        const [tables] = await connection.execute(`
          SELECT TABLE_NAME 
          FROM information_schema.TABLES 
          WHERE TABLE_SCHEMA = DATABASE()
        `) as [any[], any]
        
        result.tables = tables.map((row: any) => row.TABLE_NAME)

        // 检查索引
        const [indexes] = await connection.execute(`
          SELECT DISTINCT INDEX_NAME 
          FROM information_schema.STATISTICS 
          WHERE TABLE_SCHEMA = DATABASE()
          AND INDEX_NAME != 'PRIMARY'
        `) as [any[], any]
        
        result.indexes = indexes.map((row: any) => row.INDEX_NAME)
        
      } finally {
        connection.release()
      }
    } catch (error: any) {
      result.errors.push(error.message)
    }

    return result
  }

  async close(): Promise<void> {
    await this.pool.end()
  }
}
