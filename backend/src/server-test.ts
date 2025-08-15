import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import dotenv from 'dotenv'
import { ConfigLoader } from './config/ConfigLoader'

// 加载环境配置
dotenv.config()

const app = express()
const config = ConfigLoader.load()

// 基础中间件
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      frameAncestors: ["'self'", "https://*.qq.com", "https://*.wechat.com"],
    },
  },
}))

app.use(compression() as any)

app.use(cors({
  origin: config.frontend.url || 'http://localhost:5175',
  credentials: true,
}))

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// 健康检查
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    environment: process.env.NODE_ENV || 'development',
    message: '🚀 MBTI后端服务运行正常!'
  })
})

// 测试路由
app.get('/api/v1/test', (req, res) => {
  res.json({
    success: true,
    message: '✅ API路由工作正常',
    config: {
      paymentEnabled: config.payment.enabled,
      paymentTestMode: config.payment.testMode,
      frontendUrl: config.frontend.url
    }
  })
})

// 启动服务器
const PORT = config.server.port || 3002
const HOST = config.server.host || 'localhost'

app.listen(PORT, HOST, () => {
  console.log(`🚀 MBTI后端服务测试版启动成功!`)
  console.log(`   - 地址: http://${HOST}:${PORT}`)
  console.log(`   - 环境: ${process.env.NODE_ENV || 'development'}`)
  console.log(`   - 健康检查: http://${HOST}:${PORT}/health`)
  console.log(`   - 测试API: http://${HOST}:${PORT}/api/v1/test`)
})
