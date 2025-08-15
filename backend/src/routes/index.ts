import { Express } from 'express'
import userRoutes from './users'
import testRoutes from './tests'
import paymentRoutes from './payments'
import adminRoutes from './admin'
import analyticsRoutes from './analytics'
import docsRoutes from './docs'
import errorRoutes from './errors'

export const setupRoutes = (app: Express): void => {
  // API版本前缀
  const apiV1 = '/api/v1'
  
  // 健康检查路由
  app.get(`${apiV1}/health`, (req, res) => {
    res.json({
      success: true,
      message: 'MBTI Backend Service is running',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    })
  })
  
  // 用户相关路由
  app.use(`${apiV1}/users`, userRoutes)
  
  // 测试相关路由
  app.use(`${apiV1}/tests`, testRoutes)
  
  // 测试会话路由（兼容前端API调用）
  app.use(`${apiV1}/test-sessions`, testRoutes)
  
  // 支付相关路由
  app.use(`${apiV1}/payments`, paymentRoutes)
  
  // 管理后台路由
  app.use(`${apiV1}/admin`, adminRoutes)
  
  // 数据分析路由
  app.use(`${apiV1}/analytics`, analyticsRoutes)
  
  // API文档路由
  app.use(`${apiV1}/docs`, docsRoutes)
  
  // 错误上报路由
  app.use(`${apiV1}/errors`, errorRoutes)
  
  // 兼容旧版API（可选）
  app.use('/api/users', userRoutes)
  app.use('/api/tests', testRoutes)
  app.use('/api/payments', paymentRoutes)
  app.use('/api/admin', adminRoutes)
  app.use('/api/analytics', analyticsRoutes)
  
  console.log('✅ API路由设置完成')
}
