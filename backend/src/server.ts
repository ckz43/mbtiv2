import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import dotenv from 'dotenv'
import { ConfigLoader } from './config/ConfigLoader'
import { DatabaseManager } from './services/DatabaseManager'
import { setupRoutes } from './routes'
import { errorHandler, notFoundHandler, handleUnhandledRejection, handleUncaughtException } from './middleware/errorHandler'
import { requestLogger } from './middleware/requestLogger'
import { PerformanceOptimizer } from './services/PerformanceOptimizer'

// 加载环境配置
dotenv.config()

const app = express()
const config = ConfigLoader.load()

// 安全和性能中间件
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      // 允许微信端内嵌
      frameAncestors: ["'self'", "https://*.qq.com", "https://*.wechat.com"],
    },
  },
}))

app.use(compression() as any)

// CORS配置
app.use(cors({
  origin: config.frontend.url || 'http://localhost:5175',
  credentials: true,
}))

// 解析请求体
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// 请求日志
app.use(requestLogger)

// 性能监控中间件
const performanceOptimizer = PerformanceOptimizer.getInstance()
app.use(performanceOptimizer.responseTimeMiddleware())

// 健康检查 - 简化版本，不依赖数据库
app.get('/health', (req, res) => {
  console.log('🏥 健康检查请求收到')
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    environment: process.env.NODE_ENV || 'development'
  })
  console.log('✅ 健康检查响应已发送')
})

// 性能监控端点
app.get('/api/monitoring/performance', async (req, res) => {
  try {
    const stats = await performanceOptimizer.getConnectionPoolStats()
    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取性能统计失败'
    })
  }
})

// 数据库健康检查 - 独立接口
app.get('/health/db', async (req, res) => {
  try {
    const db = DatabaseManager.getInstance()
    await db.query('SELECT 1 as test')
    res.json({ status: 'ok', database: 'connected' })
  } catch (error: any) {
    res.status(500).json({ status: 'error', database: 'disconnected', error: error.message })
  }
})

// API路由
setupRoutes(app)

// 404处理
app.use(notFoundHandler)

// 错误处理
app.use(errorHandler)

// 启动服务器
const PORT = config.server.port || 3002
const HOST = config.server.host || 'localhost'

async function startServer() {
  try {
    // 设置全局错误处理
    handleUnhandledRejection()
    handleUncaughtException()
    
    // 初始化数据库连接
    await DatabaseManager.getInstance().initialize()
    console.log('✅ 数据库连接成功')
    
    app.listen(PORT, HOST, () => {
      console.log(`🚀 MBTI后端服务启动成功!`)
      console.log(`   - 地址: http://${HOST}:${PORT}`)
      console.log(`   - 环境: ${process.env.NODE_ENV || 'development'}`)
      console.log(`   - 健康检查: http://${HOST}:${PORT}/health`)
      console.log(`   - API文档: http://${HOST}:${PORT}/api/v1`)
    })
  } catch (error) {
    console.error('❌ 服务器启动失败:', error)
    process.exit(1)
  }
}

// 导出app供测试使用
export { app }

// 仅在非测试环境启动服务器
if (process.env.NODE_ENV !== 'test') {
  startServer()
}
