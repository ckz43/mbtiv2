import { Request, Response, NextFunction } from 'express'

export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const start = Date.now()
  
  // 记录请求开始
  console.log(`📥 ${req.method} ${req.url} - ${req.ip}`)
  
  // 监听响应完成
  res.on('finish', () => {
    const duration = Date.now() - start
    const statusColor = res.statusCode >= 400 ? '🔴' : res.statusCode >= 300 ? '🟡' : '🟢'
    
    console.log(
      `📤 ${statusColor} ${req.method} ${req.url} - ${res.statusCode} - ${duration}ms`
    )
    
    // 记录慢请求
    if (duration > 1000) {
      console.warn(`⚠️  慢请求警告: ${req.method} ${req.url} - ${duration}ms`)
    }
  })
  
  next()
}
