import { Router } from 'express'
import { DatabaseManager } from '../services/DatabaseManager'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

const router = Router()

// 管理员身份验证中间件
const adminAuth = async (req: any, res: any, next: any) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: '未提供管理员令牌'
      })
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret') as any
    
    if (decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: '需要管理员权限'
      })
    }
    
    req.admin = decoded
    next()
  } catch (error) {
    res.status(401).json({
      success: false,
      error: '无效的管理员令牌'
    })
  }
}

// 管理员登录
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body
    
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: '用户名和密码不能为空'
      })
    }
    
    const query = 'SELECT * FROM admin_users WHERE username = ? AND is_active = TRUE'
    const admins = await DatabaseManager.getInstance().query(query, [username])
    
    if (admins.length === 0) {
      return res.status(401).json({
        success: false,
        error: '用户名或密码错误'
      })
    }
    
    const admin = admins[0]
    const isPasswordValid = await bcrypt.compare(password, admin.password_hash)
    
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: '用户名或密码错误'
      })
    }
    
    // 更新最后登录时间
    const updateQuery = 'UPDATE admin_users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?'
    await DatabaseManager.getInstance().query(updateQuery, [admin.id])
    
    // 生成JWT令牌
    const token = jwt.sign(
      {
        id: admin.id,
        username: admin.username,
        role: 'admin',
        permissions: JSON.parse(admin.permissions || '[]')
      },
      process.env.JWT_SECRET || 'default_secret',
      { expiresIn: '24h' }
    )
    
    res.json({
      success: true,
      data: {
        token,
        admin: {
          id: admin.id,
          username: admin.username,
          displayName: admin.display_name,
          permissions: JSON.parse(admin.permissions || '[]'),
          lastLoginAt: new Date()
        }
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取系统统计信息
router.get('/stats', adminAuth, async (req, res, next) => {
  try {
    const { timeRange = '7d' } = req.query
    
    let dateFilter = ''
    if (timeRange === '24h') {
      dateFilter = 'AND created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)'
    } else if (timeRange === '7d') {
      dateFilter = 'AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'
    } else if (timeRange === '30d') {
      dateFilter = 'AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'
    }
    
    // 用户统计
    const userStatsQuery = `
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 1 END) as users_today,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as users_week,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_users
      FROM users
    `
    const userStats = await DatabaseManager.getInstance().query(userStatsQuery)
    
    // 测试统计
    const testStatsQuery = `
      SELECT 
        COUNT(*) as total_tests,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tests,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tests,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 1 END) as tests_today
      FROM test_sessions
      WHERE 1=1 ${dateFilter.replace('created_at', 'started_at')}
    `
    const testStats = await DatabaseManager.getInstance().query(testStatsQuery)
    
    // 支付统计
    const paymentStatsQuery = `
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_orders,
        SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as total_revenue,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders
      FROM payment_orders
      WHERE 1=1 ${dateFilter}
    `
    const paymentStats = await DatabaseManager.getInstance().query(paymentStatsQuery)
    
    // 获取最近活动
    const recentActivityQuery = `
      (SELECT 'user_created' as type, user_id as target_id, created_at, 
       JSON_OBJECT('event', 'User Registration') as data
       FROM users ORDER BY created_at DESC LIMIT 5)
      UNION ALL
      (SELECT 'test_completed' as type, user_id as target_id, completed_at as created_at,
       JSON_OBJECT('event', 'Test Completed', 'result', result) as data
       FROM test_sessions WHERE status = 'completed' ORDER BY completed_at DESC LIMIT 5)
      UNION ALL
      (SELECT 'payment_success' as type, user_id as target_id, paid_at as created_at,
       JSON_OBJECT('event', 'Payment Success', 'amount', amount) as data
       FROM payment_orders WHERE status = 'paid' ORDER BY paid_at DESC LIMIT 5)
      ORDER BY created_at DESC LIMIT 20
    `
    const recentActivity = await DatabaseManager.getInstance().query(recentActivityQuery)
    
    res.json({
      success: true,
      data: {
        overview: {
          users: userStats[0],
          tests: testStats[0],
          payments: paymentStats[0]
        },
        recentActivity: recentActivity.map((activity: any) => ({
          type: activity.type,
          targetId: activity.target_id,
          createdAt: activity.created_at,
          data: typeof activity.data === 'string' ? JSON.parse(activity.data) : activity.data
        })),
        timeRange
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取用户列表
router.get('/users', adminAuth, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, status, sortBy = 'created_at', sortOrder = 'DESC' } = req.query
    
    let query = 'SELECT * FROM users WHERE 1=1'
    const params: any[] = []
    
    if (search && typeof search === 'string') {
      query += ' AND (id LIKE ? OR display_name LIKE ?)'
      const searchPattern = `%${search}%`
      params.push(searchPattern, searchPattern)
    }
    
    if (status && typeof status === 'string') {
      query += ' AND status = ?'
      params.push(status)
    }
    
    const allowedSortFields = ['created_at', 'updated_at', 'display_name', 'status']
    const sortField = allowedSortFields.includes(sortBy as string) ? sortBy : 'created_at'
    const order = sortOrder === 'ASC' ? 'ASC' : 'DESC'
    
    query += ` ORDER BY ${sortField} ${order}`
    
    const offset = (Number(page) - 1) * Number(limit)
    query += ` LIMIT ${Number(limit)} OFFSET ${offset}`
    
    const users = await DatabaseManager.getInstance().query(query, params)
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1'
    const countParams: any[] = []
    
    if (search && typeof search === 'string') {
      countQuery += ' AND (id LIKE ? OR display_name LIKE ?)'
      const searchPattern = `%${search}%`
      countParams.push(searchPattern, searchPattern)
    }
    
    if (status && typeof status === 'string') {
      countQuery += ' AND status = ?'
      countParams.push(status)
    }
    
    const countResult = await DatabaseManager.getInstance().query(countQuery, countParams)
    const total = countResult[0].total
    
    res.json({
      success: true,
      data: users.map((user: any) => ({
        id: user.id,
        displayName: user.display_name,
        avatar: user.avatar,
        status: user.status,
        deviceInfo: user.device_info ? JSON.parse(user.device_info) : null,
        preferences: user.preferences ? JSON.parse(user.preferences) : null,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
        lastActiveAt: user.last_active_at
      })),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取用户详情（包含完整信息）
router.get('/users/:userId', adminAuth, async (req, res, next) => {
  try {
    const { userId } = req.params
    
    // 获取用户基本信息
    const userQuery = 'SELECT * FROM users WHERE id = ?'
    const users = await DatabaseManager.getInstance().query(userQuery, [userId])
    
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    const user = users[0]
    
    // 获取测试会话
    const testSessionsQuery = `
      SELECT id, started_at, completed_at, status, 
      JSON_LENGTH(answers) as answers_count,
      result
      FROM test_sessions 
      WHERE user_id = ? 
      ORDER BY started_at DESC
    `
    const testSessions = await DatabaseManager.getInstance().query(testSessionsQuery, [userId])
    
    // 获取支付订单
    const paymentOrdersQuery = `
      SELECT id, amount, status, payment_method, created_at, paid_at
      FROM payment_orders 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `
    const paymentOrders = await DatabaseManager.getInstance().query(paymentOrdersQuery, [userId])
    
    // 获取用户事件
    const userEventsQuery = `
      SELECT event_type, event_data, created_at
      FROM user_events 
      WHERE user_id = ? 
      ORDER BY created_at DESC 
      LIMIT 50
    `
    const userEvents = await DatabaseManager.getInstance().query(userEventsQuery, [userId])
    
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          displayName: user.display_name,
          avatar: user.avatar,
          status: user.status,
          deviceInfo: user.device_info ? JSON.parse(user.device_info) : null,
          preferences: user.preferences ? JSON.parse(user.preferences) : null,
          openId: user.open_id,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
          lastActiveAt: user.last_active_at
        },
        testSessions: testSessions.map((session: any) => ({
          id: session.id,
          startedAt: session.started_at,
          completedAt: session.completed_at,
          status: session.status,
          answersCount: session.answers_count || 0,
          result: session.result ? JSON.parse(session.result) : null
        })),
        paymentOrders: paymentOrders.map((order: any) => ({
          id: order.id,
          amount: order.amount,
          status: order.status,
          paymentMethod: order.payment_method,
          createdAt: order.created_at,
          paidAt: order.paid_at
        })),
        userEvents: userEvents.map((event: any) => ({
          eventType: event.event_type,
          eventData: event.event_data ? JSON.parse(event.event_data) : null,
          createdAt: event.created_at
        }))
      }
    })
  } catch (error) {
    next(error)
  }
})

// 更新用户状态
router.put('/users/:userId/status', adminAuth, async (req, res, next) => {
  try {
    const { userId } = req.params
    const { status, reason } = req.body
    
    const allowedStatuses = ['active', 'inactive', 'banned']
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: '无效的用户状态',
        allowedStatuses
      })
    }
    
    const query = 'UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    const result = await DatabaseManager.getInstance().query(query, [status, userId])
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    // 记录管理员操作
    await DatabaseManager.getInstance().saveEvent(userId, 'admin_status_update', {
      adminId: req.admin?.id,
      adminUsername: req.admin?.username,
      oldStatus: undefined, // 可以从数据库查询旧状态
      newStatus: status,
      reason: reason || '管理员操作',
      operatedAt: new Date()
    })
    
    res.json({
      success: true,
      message: '用户状态已更新',
      userId,
      newStatus: status
    })
  } catch (error) {
    next(error)
  }
})

// 获取支付订单列表
router.get('/payments', adminAuth, async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      paymentMethod, 
      dateFrom, 
      dateTo,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = req.query
    
    let query = 'SELECT * FROM payment_orders WHERE 1=1'
    const params: any[] = []
    
    if (status && typeof status === 'string') {
      query += ' AND status = ?'
      params.push(status)
    }
    
    if (paymentMethod && typeof paymentMethod === 'string') {
      query += ' AND payment_method = ?'
      params.push(paymentMethod)
    }
    
    if (dateFrom && typeof dateFrom === 'string') {
      query += ' AND created_at >= ?'
      params.push(dateFrom)
    }
    
    if (dateTo && typeof dateTo === 'string') {
      query += ' AND created_at <= ?'
      params.push(dateTo)
    }
    
    const allowedSortFields = ['created_at', 'amount', 'status', 'paid_at']
    const sortField = allowedSortFields.includes(sortBy as string) ? sortBy : 'created_at'
    const order = sortOrder === 'ASC' ? 'ASC' : 'DESC'
    
    query += ` ORDER BY ${sortField} ${order}`
    
    const offset = (Number(page) - 1) * Number(limit)
    query += ` LIMIT ${Number(limit)} OFFSET ${offset}`
    
    const orders = await DatabaseManager.getInstance().query(query, params)
    
    // 获取总数和统计
    let countQuery = 'SELECT COUNT(*) as total, SUM(CASE WHEN status = "paid" THEN amount ELSE 0 END) as total_revenue FROM payment_orders WHERE 1=1'
    const countParams = [...params] // 复制参数
    
    // 移除LIMIT和ORDER子句的参数影响
    if (status && typeof status === 'string') {
      // 参数已添加
    }
    if (paymentMethod && typeof paymentMethod === 'string') {
      // 参数已添加
    }
    if (dateFrom && typeof dateFrom === 'string') {
      // 参数已添加
    }
    if (dateTo && typeof dateTo === 'string') {
      // 参数已添加
    }
    
    const countResult = await DatabaseManager.getInstance().query(countQuery, countParams)
    const { total, total_revenue } = countResult[0]
    
    res.json({
      success: true,
      data: orders.map((order: any) => ({
        id: order.id,
        userId: order.user_id,
        sessionId: order.session_id,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
        paymentMethod: order.payment_method,
        transactionId: order.transaction_id,
        outTradeNo: order.out_trade_no,
        isTestMode: order.is_test_mode,
        createdAt: order.created_at,
        paidAt: order.paid_at,
        timeExpire: order.time_expire
      })),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      },
      statistics: {
        totalRevenue: total_revenue || 0
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取测试会话列表
router.get('/tests', adminAuth, async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      dateFrom, 
      dateTo,
      sortBy = 'started_at',
      sortOrder = 'DESC'
    } = req.query
    
    let query = 'SELECT * FROM test_sessions WHERE 1=1'
    const params: any[] = []
    
    if (status && typeof status === 'string') {
      query += ' AND status = ?'
      params.push(status)
    }
    
    if (dateFrom && typeof dateFrom === 'string') {
      query += ' AND started_at >= ?'
      params.push(dateFrom)
    }
    
    if (dateTo && typeof dateTo === 'string') {
      query += ' AND started_at <= ?'
      params.push(dateTo)
    }
    
    const allowedSortFields = ['started_at', 'completed_at', 'status']
    const sortField = allowedSortFields.includes(sortBy as string) ? sortBy : 'started_at'
    const order = sortOrder === 'ASC' ? 'ASC' : 'DESC'
    
    query += ` ORDER BY ${sortField} ${order}`
    
    const offset = (Number(page) - 1) * Number(limit)
    query += ` LIMIT ${Number(limit)} OFFSET ${offset}`
    
    const sessions = await DatabaseManager.getInstance().query(query, params)
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM test_sessions WHERE 1=1'
    const countParams = [...params]
    
    const countResult = await DatabaseManager.getInstance().query(countQuery, countParams)
    const total = countResult[0].total
    
    res.json({
      success: true,
      data: sessions.map((session: any) => ({
        id: session.id,
        userId: session.user_id,
        testType: session.test_type,
        status: session.status,
        startedAt: session.started_at,
        completedAt: session.completed_at,
        updatedAt: session.updated_at,
        answersCount: session.answers ? JSON.parse(session.answers).length : 0,
        result: session.result ? JSON.parse(session.result) : null
      })),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    next(error)
  }
})

// 导出数据
router.get('/export/:dataType', adminAuth, async (req, res, next) => {
  try {
    const { dataType } = req.params
    const { format = 'json', dateFrom, dateTo } = req.query
    
    let query = ''
    let filename = ''
    const params: any[] = []
    
    let dateFilter = ''
    if (dateFrom && typeof dateFrom === 'string') {
      dateFilter += ' AND created_at >= ?'
      params.push(dateFrom)
    }
    if (dateTo && typeof dateTo === 'string') {
      dateFilter += ' AND created_at <= ?'
      params.push(dateTo)
    }
    
    switch (dataType) {
      case 'users':
        query = `SELECT * FROM users WHERE 1=1 ${dateFilter} ORDER BY created_at DESC`
        filename = 'users_export'
        break
      case 'tests':
        query = `SELECT * FROM test_sessions WHERE 1=1 ${dateFilter.replace('created_at', 'started_at')} ORDER BY started_at DESC`
        filename = 'tests_export'
        break
      case 'payments':
        query = `SELECT * FROM payment_orders WHERE 1=1 ${dateFilter} ORDER BY created_at DESC`
        filename = 'payments_export'
        break
      default:
        return res.status(400).json({
          success: false,
          error: '不支持的数据类型',
          supportedTypes: ['users', 'tests', 'payments']
        })
    }
    
    const data = await DatabaseManager.getInstance().query(query, params)
    
    if (format === 'csv') {
      // 简单的CSV导出（实际项目中可能需要更完善的CSV库）
      const csvHeader = Object.keys(data[0] || {}).join(',')
      const csvRows = data.map((row: any) => 
        Object.values(row).map(value => 
          typeof value === 'string' ? `"${value}"` : value
        ).join(',')
      )
      const csvContent = [csvHeader, ...csvRows].join('\n')
      
      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`)
      res.send(csvContent)
    } else {
      // JSON导出
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`)
      res.json({
        success: true,
        exportInfo: {
          dataType,
          recordCount: data.length,
          exportedAt: new Date(),
          dateRange: { from: dateFrom, to: dateTo }
        },
        data
      })
    }
    
    // 记录导出操作
    await DatabaseManager.getInstance().saveEvent('system', 'admin_data_export', {
      adminId: req.admin?.id,
      adminUsername: req.admin?.username,
      dataType,
      format,
      recordCount: data.length,
      exportedAt: new Date()
    })
  } catch (error) {
    next(error)
  }
})

export default router