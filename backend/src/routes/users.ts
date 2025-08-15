import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { DatabaseManager } from '../services/DatabaseManager'

const router = Router()

// 输入验证中间件
const validateUserInput = (req: any, res: any, next: any) => {
  const { deviceInfo } = req.body
  
  // 基础设备信息验证
  if (deviceInfo && typeof deviceInfo !== 'object') {
    return res.status(400).json({
      success: false,
      error: 'deviceInfo must be an object'
    })
  }
  
  next()
}

// 用户ID验证中间件
const validateUserId = (req: any, res: any, next: any) => {
  const { userId } = req.params
  
  if (!userId || typeof userId !== 'string' || userId.length < 10) {
    return res.status(400).json({
      success: false,
      error: 'Invalid userId format'
    })
  }
  
  next()
}

// 创建或获取用户
router.post('/', validateUserInput, async (req, res, next) => {
  try {
    const { deviceInfo, openId, existingUserId } = req.body
    
    // 如果提供了现有用户ID，尝试获取用户
    if (existingUserId) {
      const query = 'SELECT * FROM users WHERE id = ?'
      const users = await DatabaseManager.getInstance().query(query, [existingUserId])
      
      if (users.length > 0) {
        const user = users[0]
        // 更新最后活跃时间
        await DatabaseManager.getInstance().query(
          'UPDATE users SET last_active_at = CURRENT_TIMESTAMP WHERE id = ?',
          [existingUserId]
        )
        
        return res.json({
          success: true,
          data: {
            id: user.id,
            createdAt: user.created_at,
            lastActiveAt: new Date(),
            status: user.status,
            deviceInfo: JSON.parse(user.device_info || '{}'),
            preferences: JSON.parse(user.preferences || '{}'),
            isExisting: true
          }
        })
      }
    }
    
    // 创建新用户
    const userId = uuidv4()
    const defaultPreferences = { 
      language: 'zh-CN', 
      theme: 'light',
      notifications: true,
      dataCollection: true
    }
    
    const userData = {
      id: userId,
      device_info: JSON.stringify(deviceInfo || {}),
      preferences: JSON.stringify(defaultPreferences),
      status: 'active',
      open_id: openId || null
    }
    
    await DatabaseManager.getInstance().saveImmediate('users', userData)
    
    // 记录用户创建事件
    await DatabaseManager.getInstance().saveEvent(userId, 'user_created', {
      deviceInfo,
      openId: openId || null,
      source: 'api'
    })
    
    res.json({
      success: true,
      data: {
        id: userId,
        createdAt: new Date(),
        lastActiveAt: new Date(),
        status: 'active',
        deviceInfo: deviceInfo || {},
        preferences: defaultPreferences,
        isExisting: false
      }
    })
  } catch (error) {
    next(error)
  }
})

// 更新用户活跃状态
router.put('/:userId/activity', validateUserId, async (req, res, next) => {
  try {
    const { userId } = req.params
    const { action, page, duration } = req.body
    
    // 更新最后活跃时间
    const query = 'UPDATE users SET last_active_at = CURRENT_TIMESTAMP WHERE id = ?'
    const result = await DatabaseManager.getInstance().query(query, [userId])
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    // 记录用户行为事件
    if (action) {
      await DatabaseManager.getInstance().saveEvent(userId, 'user_activity', {
        action,
        page,
        duration,
        timestamp: new Date()
      })
    }
    
    res.json({
      success: true,
      message: '用户活跃状态已更新',
      timestamp: new Date()
    })
  } catch (error) {
    next(error)
  }
})

// 获取用户信息
router.get('/:userId', validateUserId, async (req, res, next) => {
  try {
    const { userId } = req.params
    const { includeStats } = req.query
    
    const query = 'SELECT * FROM users WHERE id = ?'
    const users = await DatabaseManager.getInstance().query(query, [userId])
    
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    const user = users[0]
    let userStats = null
    
    // 如果请求包含统计信息 - 使用优化查询
    if (includeStats === 'true') {
      const { PerformanceOptimizer } = await import('../services/PerformanceOptimizer')
      const optimizer = PerformanceOptimizer.getInstance()
      const stats = await optimizer.getOptimizedUserStats(userId)
      
      if (stats) {
        userStats = {
          testsCompleted: stats.completed_tests || 0,
          paymentsCompleted: stats.paid_orders || 0,
          lastTestAt: stats.last_test_date || null,
          lastTestStatus: null // 这需要额外查询，暂时设为null以提升性能
        }
      }
    }
    
    res.json({
      success: true,
      data: {
        id: user.id,
        createdAt: user.created_at,
        lastActiveAt: user.last_active_at,
        status: user.status,
        deviceInfo: typeof user.device_info === 'string' ? JSON.parse(user.device_info || '{}') : (user.device_info || {}),
        preferences: typeof user.preferences === 'string' ? JSON.parse(user.preferences || '{}') : (user.preferences || {}),
        openId: user.open_id,
        stats: userStats
      }
    })
  } catch (error) {
    next(error)
  }
})

// 更新用户偏好设置
router.put('/:userId/preferences', validateUserId, async (req, res, next) => {
  try {
    const { userId } = req.params
    const { language, theme, notifications, dataCollection } = req.body
    
    // 获取当前偏好
    const currentUser = await DatabaseManager.getInstance().query(
      'SELECT preferences FROM users WHERE id = ?',
      [userId]
    )
    
    if (currentUser.length === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    const currentPreferences = JSON.parse(currentUser[0].preferences || '{}')
    
    // 合并新偏好
    const newPreferences = {
      ...currentPreferences,
      ...(language && { language }),
      ...(theme && { theme }),
      ...(notifications !== undefined && { notifications }),
      ...(dataCollection !== undefined && { dataCollection })
    }
    
    // 更新数据库
    await DatabaseManager.getInstance().query(
      'UPDATE users SET preferences = ? WHERE id = ?',
      [JSON.stringify(newPreferences), userId]
    )
    
    // 记录偏好更新事件
    await DatabaseManager.getInstance().saveEvent(userId, 'preferences_updated', {
      oldPreferences: currentPreferences,
      newPreferences,
      changedFields: Object.keys(req.body)
    })
    
    res.json({
      success: true,
      data: {
        preferences: newPreferences,
        updatedAt: new Date()
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取用户行为事件历史
router.get('/:userId/events', validateUserId, async (req, res, next) => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 20, eventType } = req.query
    
    const offset = (Number(page) - 1) * Number(limit)
    const safeLimit = Math.max(1, Math.min(100, Number(limit)))
    const safeOffset = Math.max(0, offset)
    
    let query = `
      SELECT event_type, event_data, created_at
      FROM user_events 
      WHERE user_id = ?
    `
    const params = [userId]
    
    // 如果指定了事件类型
    if (eventType) {
      query += ' AND event_type = ?'
      params.push(eventType as string)
    }
    
    query += ` ORDER BY created_at DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`
    
    const events = await DatabaseManager.getInstance().query(query, params)
    
    res.json({
      success: true,
      data: events.map((event: any) => ({
        eventType: event.event_type,
        eventData: JSON.parse(event.event_data || '{}'),
        createdAt: event.created_at
      })),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: events.length
      }
    })
  } catch (error) {
    next(error)
  }
})

// 用户数据导出（GDPR合规）
router.get('/:userId/export', validateUserId, async (req, res, next) => {
  try {
    const { userId } = req.params
    
    // 并行获取用户所有相关数据
    const [userData, testSessions, paymentOrders, userEvents] = await Promise.all([
      DatabaseManager.getInstance().query('SELECT * FROM users WHERE id = ?', [userId]),
      DatabaseManager.getInstance().query('SELECT * FROM test_sessions WHERE user_id = ?', [userId]),
      DatabaseManager.getInstance().query('SELECT * FROM payment_orders WHERE user_id = ?', [userId]),
      DatabaseManager.getInstance().query('SELECT * FROM user_events WHERE user_id = ? ORDER BY created_at DESC', [userId])
    ])
    
    if (userData.length === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    const user = userData[0]
    const exportData = {
      user: {
        id: user.id,
        createdAt: user.created_at,
        lastActiveAt: user.last_active_at,
        status: user.status,
        deviceInfo: JSON.parse(user.device_info || '{}'),
        preferences: JSON.parse(user.preferences || '{}'),
        openId: user.open_id
      },
      testSessions: testSessions.map((session: any) => ({
        id: session.id,
        startedAt: session.started_at,
        completedAt: session.completed_at,
        status: session.status,
        answers: JSON.parse(session.answers || '[]'),
        result: JSON.parse(session.result || 'null')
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
        eventData: JSON.parse(event.event_data || '{}'),
        createdAt: event.created_at
      })),
      exportedAt: new Date(),
      exportVersion: '1.0'
    }
    
    // 记录数据导出事件
    await DatabaseManager.getInstance().saveEvent(userId, 'data_exported', {
      exportedAt: new Date(),
      dataTypes: ['user', 'testSessions', 'paymentOrders', 'userEvents']
    })
    
    res.json({
      success: true,
      data: exportData
    })
  } catch (error) {
    next(error)
  }
})

// 记录用户行为事件（通用接口）
router.post('/:userId/events', validateUserId, async (req, res, next) => {
  try {
    const { userId } = req.params
    const { eventType, eventData } = req.body
    
    if (!eventType || typeof eventType !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'eventType is required and must be a string'
      })
    }
    
    await DatabaseManager.getInstance().saveEvent(userId, eventType, eventData || {})
    
    res.json({
      success: true,
      message: '事件记录成功',
      eventType,
      recordedAt: new Date()
    })
  } catch (error) {
    next(error)
  }
})

export default router
