import { v4 as uuidv4 } from 'uuid'
import bcrypt from 'bcryptjs'
import { DatabaseManager } from './DatabaseManager'
import { AuthMiddleware } from '../middleware/auth'

export interface AdminUser {
  id: string
  username: string
  email?: string
  last_login_at?: Date
  login_attempts: number
  locked_until?: Date
  created_at: Date
  updated_at: Date
  status: 'active' | 'inactive'
}

export interface AdminLoginRequest {
  username: string
  password: string
}

export interface AdminLoginResponse {
  success: boolean
  data?: {
    admin: Omit<AdminUser, 'password_hash'>
    token: string
    expiresIn: string
  }
  error?: string
}

export interface AdminCreateRequest {
  username: string
  password: string
  email?: string
}

export class AdminService {
  private static instance: AdminService
  private db: DatabaseManager

  private constructor() {
    this.db = DatabaseManager.getInstance()
  }

  static getInstance(): AdminService {
    if (!this.instance) {
      this.instance = new AdminService()
    }
    return this.instance
  }

  /**
   * 管理员登录
   */
  async login(loginData: AdminLoginRequest): Promise<AdminLoginResponse> {
    try {
      const { username, password } = loginData

      // 输入验证
      if (!username || !password) {
        return {
          success: false,
          error: '用户名和密码不能为空'
        }
      }

      // 查找管理员
      const admin = await this.findAdminByUsername(username)
      if (!admin) {
        return {
          success: false,
          error: '用户名或密码错误'
        }
      }

      // 检查账户状态
      if (admin.status !== 'active') {
        return {
          success: false,
          error: '账户已被禁用'
        }
      }

      // 检查是否被锁定
      if (admin.locked_until && admin.locked_until > new Date()) {
        return {
          success: false,
          error: '账户已被锁定，请稍后重试'
        }
      }

      // 验证密码
      const isPasswordValid = await bcrypt.compare(password, admin.password_hash)
      if (!isPasswordValid) {
        // 增加登录失败次数
        await this.incrementLoginAttempts(admin.id)
        return {
          success: false,
          error: '用户名或密码错误'
        }
      }

      // 重置登录失败次数和锁定状态
      await this.resetLoginAttempts(admin.id)

      // 更新最后登录时间
      await this.updateLastLogin(admin.id)

      // 生成JWT Token
      const token = AuthMiddleware.generateToken({
        id: admin.id,
        username: admin.username,
        email: admin.email
      })

      // 返回登录成功结果
      const { password_hash, ...adminData } = admin
      return {
        success: true,
        data: {
          admin: adminData,
          token,
          expiresIn: '24h'
        }
      }
    } catch (error) {
      console.error('管理员登录失败:', error)
      return {
        success: false,
        error: '登录失败，请稍后重试'
      }
    }
  }

  /**
   * 创建管理员账户（仅用于初始化）
   */
  async createAdmin(adminData: AdminCreateRequest): Promise<{ success: boolean; error?: string; adminId?: string }> {
    try {
      const { username, password, email } = adminData

      // 输入验证
      if (!username || !password) {
        return {
          success: false,
          error: '用户名和密码不能为空'
        }
      }

      if (password.length < 8) {
        return {
          success: false,
          error: '密码长度不能少于8位'
        }
      }

      // 检查用户名是否已存在
      const existingAdmin = await this.findAdminByUsername(username)
      if (existingAdmin) {
        return {
          success: false,
          error: '用户名已存在'
        }
      }

      // 加密密码
      const saltRounds = 12
      const passwordHash = await bcrypt.hash(password, saltRounds)

      // 创建管理员记录
      const adminId = uuidv4()
      const connection = await this.db.getConnection()

      try {
        await connection.execute(
          `INSERT INTO admin_users (id, username, password_hash, email, status) 
           VALUES (?, ?, ?, ?, 'active')`,
          [adminId, username, passwordHash, email || null]
        )

        return {
          success: true,
          adminId
        }
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('创建管理员失败:', error)
      return {
        success: false,
        error: '创建管理员失败'
      }
    }
  }

  /**
   * 根据用户名查找管理员
   */
  private async findAdminByUsername(username: string): Promise<(AdminUser & { password_hash: string }) | null> {
    try {
      const connection = await this.db.getConnection()
      
      try {
        const [rows] = await connection.execute(
          'SELECT * FROM admin_users WHERE username = ? LIMIT 1',
          [username]
        ) as [any[], any]

        if (rows.length === 0) {
          return null
        }

        return rows[0] as (AdminUser & { password_hash: string })
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('查找管理员失败:', error)
      return null
    }
  }

  /**
   * 增加登录失败次数
   */
  private async incrementLoginAttempts(adminId: string): Promise<void> {
    try {
      const connection = await this.db.getConnection()
      
      try {
        // 增加失败次数
        await connection.execute(
          'UPDATE admin_users SET login_attempts = login_attempts + 1 WHERE id = ?',
          [adminId]
        )

        // 如果失败次数达到5次，锁定30分钟
        await connection.execute(
          `UPDATE admin_users 
           SET locked_until = DATE_ADD(NOW(), INTERVAL 30 MINUTE) 
           WHERE id = ? AND login_attempts >= 5`,
          [adminId]
        )
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('更新登录失败次数失败:', error)
    }
  }

  /**
   * 重置登录失败次数
   */
  private async resetLoginAttempts(adminId: string): Promise<void> {
    try {
      const connection = await this.db.getConnection()
      
      try {
        await connection.execute(
          'UPDATE admin_users SET login_attempts = 0, locked_until = NULL WHERE id = ?',
          [adminId]
        )
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('重置登录失败次数失败:', error)
    }
  }

  /**
   * 更新最后登录时间
   */
  private async updateLastLogin(adminId: string): Promise<void> {
    try {
      const connection = await this.db.getConnection()
      
      try {
        await connection.execute(
          'UPDATE admin_users SET last_login_at = NOW() WHERE id = ?',
          [adminId]
        )
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('更新最后登录时间失败:', error)
    }
  }

  /**
   * 获取管理员信息
   */
  async getAdminById(adminId: string): Promise<Omit<AdminUser, 'password_hash'> | null> {
    try {
      const connection = await this.db.getConnection()
      
      try {
        const [rows] = await connection.execute(
          'SELECT id, username, email, last_login_at, login_attempts, locked_until, created_at, updated_at, status FROM admin_users WHERE id = ? LIMIT 1',
          [adminId]
        ) as [any[], any]

        if (rows.length === 0) {
          return null
        }

        return rows[0] as Omit<AdminUser, 'password_hash'>
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('获取管理员信息失败:', error)
      return null
    }
  }

  /**
   * 初始化默认管理员（仅在没有管理员时）
   */
  async initializeDefaultAdmin(): Promise<void> {
    try {
      const connection = await this.db.getConnection()
      
      try {
        // 检查是否已有管理员
        const [rows] = await connection.execute(
          'SELECT COUNT(*) as count FROM admin_users'
        ) as [any[], any]

        const adminCount = rows[0].count

        if (adminCount === 0) {
          // 创建默认管理员
          const result = await this.createAdmin({
            username: 'admin',
            password: 'admin123456',
            email: 'admin@mbti.local'
          })

          if (result.success) {
            console.log('✅ 默认管理员创建成功 - 用户名: admin, 密码: admin123456')
            console.log('⚠️  请立即修改默认密码！')
          } else {
            console.error('❌ 默认管理员创建失败:', result.error)
          }
        }
      } finally {
        connection.release()
      }
    } catch (error) {
      console.error('初始化默认管理员失败:', error)
    }
  }
}

export default AdminService
