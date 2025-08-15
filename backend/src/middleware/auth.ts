import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { ConfigLoader } from '../config/ConfigLoader'

// 扩展Request类型以包含admin信息
declare global {
  namespace Express {
    interface Request {
      admin?: {
        id: string
        username: string
        email?: string
      }
    }
  }
}

export interface JWTPayload {
  id: string
  username: string
  email?: string
  iat?: number
  exp?: number
}

export class AuthMiddleware {
  /**
   * JWT Token验证中间件
   */
  static verifyAdminToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = AuthMiddleware.extractToken(req)
      
      if (!token) {
        return res.status(401).json({
          success: false,
          error: '未提供认证令牌'
        })
      }

      const config = ConfigLoader.getServerConfig()
      const jwtSecret = config.jwtSecret

      if (!jwtSecret) {
        console.error('JWT_SECRET未配置')
        return res.status(500).json({
          success: false,
          error: '服务器认证配置错误'
        })
      }

      // 验证JWT Token
      const decoded = jwt.verify(token, jwtSecret) as JWTPayload
      
      // 将管理员信息添加到请求对象
      req.admin = {
        id: decoded.id,
        username: decoded.username,
        email: decoded.email
      }

      next()
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        return res.status(401).json({
          success: false,
          error: '认证令牌已过期'
        })
      }
      
      if (error instanceof jwt.JsonWebTokenError) {
        return res.status(401).json({
          success: false,
          error: '认证令牌无效'
        })
      }

      console.error('Token验证失败:', error)
      return res.status(401).json({
        success: false,
        error: '认证验证失败'
      })
    }
  }

  /**
   * 从请求中提取Token
   */
  private static extractToken(req: Request): string | null {
    // 从Authorization header中提取 (Bearer token)
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7)
    }

    // 从query参数中提取 (用于某些特殊情况)
    const queryToken = req.query.token as string
    if (queryToken) {
      return queryToken
    }

    // 从cookie中提取 (如果前端使用cookie存储)
    const cookieToken = req.cookies?.adminToken
    if (cookieToken) {
      return cookieToken
    }

    return null
  }

  /**
   * 生成JWT Token
   */
  static generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    const config = ConfigLoader.getServerConfig()
    const jwtSecret = config.jwtSecret

    if (!jwtSecret) {
      throw new Error('JWT_SECRET未配置')
    }

    return jwt.sign(
      payload,
      jwtSecret,
      {
        expiresIn: '24h',
        algorithm: 'HS256'
      }
    )
  }

  /**
   * 验证Token但不阻止请求（可选认证）
   */
  static optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = AuthMiddleware.extractToken(req)
      
      if (token) {
        const config = ConfigLoader.getServerConfig()
        const jwtSecret = config.jwtSecret

        if (jwtSecret) {
          const decoded = jwt.verify(token, jwtSecret) as JWTPayload
          req.admin = {
            id: decoded.id,
            username: decoded.username,
            email: decoded.email
          }
        }
      }
    } catch (error) {
      // 可选认证失败不阻止请求
      console.warn('可选认证失败:', error)
    }
    
    next()
  }
}

export default AuthMiddleware
