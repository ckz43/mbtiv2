import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'

export interface AppConfig {
  server: {
    host: string
    port: number
  }
  frontend: {
    url: string
  }
  database: {
    host: string
    port: number
    name: string
    user: string
    password: string
    charset: string
    timezone: string
    connectionLimit: number
  }
  jwt: {
    secret: string
    expiresIn: string
  }
  payment: {
    enabled: boolean
    testMode: boolean
    defaultAmount: number
    testConfig: {
      simulateDelay: number
      successRate: number
      mockOrderPrefix: string
      mockTransactionId: string
      autoComplete: boolean
    }
    wechat: {
      appId: string
      mchId: string
      apiKey: string
      notifyUrl: string
    }
  }
  admin: {
    username: string
    passwordHash: string
  }
}

export class ConfigLoader {
  private static config: AppConfig | null = null

  static load(environment: string = process.env.NODE_ENV || 'development'): AppConfig {
    if (this.config) return this.config

    // 加载基础配置
    const baseConfig = this.loadEnvFile('base')
    const envConfig = this.loadEnvFile(environment)

    // 合并配置，环境配置覆盖基础配置
    const mergedConfig = {
      ...baseConfig,
      ...envConfig,
      ...process.env  // 环境变量优先级最高
    }

    // 转换为结构化配置
    this.config = this.parseConfig(mergedConfig)
    
    console.log(`📋 配置加载完成 - 环境: ${environment}`)
    return this.config
  }

  private static loadEnvFile(env: string): Record<string, any> {
    try {
      const envPath = path.join(__dirname, `../../config/${env}.env`)
      if (fs.existsSync(envPath)) {
        const envConfig = dotenv.parse(fs.readFileSync(envPath))
        console.log(`✅ 加载配置文件: ${env}.env`)
        return envConfig
      }
    } catch (error) {
      console.warn(`⚠️  无法加载配置文件: ${env}.env`)
    }
    return {}
  }

  private static parseConfig(rawConfig: Record<string, any>): AppConfig {
    return {
      server: {
        host: rawConfig.SERVER_HOST || 'localhost',
        port: parseInt(rawConfig.SERVER_PORT || '3002')
      },
      frontend: {
        url: rawConfig.FRONTEND_URL || 'http://localhost:5175'
      },
      database: {
        host: rawConfig.DB_HOST || 'localhost',
        port: parseInt(rawConfig.DB_PORT || '3306'),
        name: rawConfig.DB_NAME || 'mbti_dev',
        user: rawConfig.DB_USER || 'root',
        password: rawConfig.DB_PASSWORD || '',
        charset: rawConfig.DB_CHARSET || 'utf8mb4',
        timezone: rawConfig.DB_TIMEZONE || '+08:00',
        connectionLimit: parseInt(rawConfig.DB_CONNECTION_LIMIT || '10')
      },
      jwt: {
        secret: rawConfig.JWT_SECRET || 'mbti-jwt-secret-key-change-in-production',
        expiresIn: rawConfig.JWT_EXPIRES_IN || '24h'
      },
      payment: {
        enabled: rawConfig.PAYMENT_ENABLED === 'true',
        testMode: rawConfig.PAYMENT_TEST_MODE === 'true',
        defaultAmount: parseFloat(rawConfig.PAYMENT_DEFAULT_AMOUNT || '29.9'),
        testConfig: {
          simulateDelay: parseInt(rawConfig.PAYMENT_TEST_DELAY || '2000'),
          successRate: parseInt(rawConfig.PAYMENT_TEST_SUCCESS_RATE || '100'),
          mockOrderPrefix: rawConfig.PAYMENT_TEST_ORDER_PREFIX || 'TEST',
          mockTransactionId: rawConfig.PAYMENT_TEST_TRANSACTION_ID || 'mock_transaction_123',
          autoComplete: rawConfig.PAYMENT_TEST_AUTO_COMPLETE === 'true'
        },
        wechat: {
          appId: rawConfig.WECHAT_APP_ID || '',
          mchId: rawConfig.WECHAT_MCH_ID || '',
          apiKey: rawConfig.WECHAT_API_KEY || '',
          notifyUrl: rawConfig.WECHAT_NOTIFY_URL || ''
        }
      },
      admin: {
        username: rawConfig.ADMIN_USERNAME || 'admin',
        passwordHash: rawConfig.ADMIN_PASSWORD_HASH || '$2b$10$placeholder'
      }
    }
  }

  static getPaymentConfig() {
    return this.load().payment
  }

  static getDatabaseConfig() {
    return this.load().database
  }

  static getServerConfig() {
    const config = this.load()
    return {
      jwtSecret: config.jwt.secret,
      jwtExpiresIn: config.jwt.expiresIn,
      host: config.server.host,
      port: config.server.port,
      frontendUrl: config.frontend.url
    }
  }

  static getAdminConfig() {
    return this.load().admin
  }
}
