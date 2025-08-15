import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { DatabaseManager } from '../services/DatabaseManager'
import { AuthMiddleware } from '../middleware/auth'

const router = Router()
const db = DatabaseManager.getInstance()

export interface UserEvent {
  event_type: string
  event_data?: any
  page_url?: string
  user_agent?: string
  ip_address?: string
  user_id?: string
  session_id?: string
}

// 记录用户行为事件
router.post('/behavior', async (req, res, next) => {
  try {
    const {
      event_type,
      event_data,
      page_url,
      user_id,
      session_id
    } = req.body

    if (!event_type) {
      return res.status(400).json({
        success: false,
        error: '事件类型不能为空'
      })
    }

    // 获取客户端信息
    const user_agent = req.headers['user-agent'] || ''
    const ip_address = req.ip || req.connection.remoteAddress || ''

    const connection = await db.getConnection()

    try {
      await connection.execute(`
        INSERT INTO user_analytics (
          user_id, session_id, event_type, event_data, 
          page_url, user_agent, ip_address, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
      `, [
        user_id || null,
        session_id || null,
        event_type,
        event_data ? JSON.stringify(event_data) : null,
        page_url || null,
        user_agent,
        ip_address
      ])

      res.json({
        success: true,
        message: '事件记录成功'
      })
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('记录用户行为失败:', error)
    next(error)
  }
})

// 记录用户行为事件 (兼容旧路径)
router.post('/events', async (req, res, next) => {
  try {
    const {
      event_type,
      event_data,
      page_url,
      user_id,
      session_id
    } = req.body

    if (!event_type) {
      return res.status(400).json({
        success: false,
        error: '事件类型不能为空'
      })
    }

    // 获取客户端信息
    const user_agent = req.headers['user-agent'] || ''
    const ip_address = req.ip || req.connection.remoteAddress || ''

    const connection = await db.getConnection()

    try {
      await connection.execute(`
        INSERT INTO user_analytics (
          user_id, session_id, event_type, event_data, 
          page_url, user_agent, ip_address, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
      `, [
        user_id || null,
        session_id || null,
        event_type,
        event_data ? JSON.stringify(event_data) : null,
        page_url || null,
        user_agent,
        ip_address
      ])

      res.json({
        success: true,
        message: '事件记录成功'
      })
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('记录用户行为失败:', error)
    next(error)
  }
})

// 批量记录用户行为事件
router.post('/events/batch', async (req, res, next) => {
  try {
    const { events } = req.body

    if (!Array.isArray(events) || events.length === 0) {
      return res.status(400).json({
        success: false,
        error: '事件数组不能为空'
      })
    }

    if (events.length > 100) {
      return res.status(400).json({
        success: false,
        error: '单次最多提交100个事件'
      })
    }

    const user_agent = req.headers['user-agent'] || ''
    const ip_address = req.ip || req.connection.remoteAddress || ''

    const connection = await db.getConnection()

    try {
      // 准备批量插入数据
      const values = events.map((event: UserEvent) => [
        event.user_id || null,
        event.session_id || null,
        event.event_type,
        event.event_data ? JSON.stringify(event.event_data) : null,
        event.page_url || null,
        event.user_agent || user_agent,
        event.ip_address || ip_address
      ])

      // 批量插入
      const placeholders = events.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(', ')
      const flatValues = values.flat()

      await connection.execute(`
        INSERT INTO user_analytics (
          user_id, session_id, event_type, event_data,
          page_url, user_agent, ip_address
        ) VALUES ${placeholders}
      `, flatValues)

      res.json({
        success: true,
        message: `成功记录${events.length}个事件`
      })
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('批量记录用户行为失败:', error)
    next(error)
  }
})

// 获取用户行为统计 (需要管理员权限)
router.get('/user-behavior', AuthMiddleware.verifyAdminToken, async (req, res, next) => {
  try {
    const { 
      start_date = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end_date = new Date().toISOString().split('T')[0],
      event_type 
    } = req.query

    const connection = await db.getConnection()

    try {
      let whereClause = 'WHERE DATE(created_at) BETWEEN ? AND ?'
      const params: any[] = [start_date, end_date]

      if (event_type) {
        whereClause += ' AND event_type = ?'
        params.push(event_type)
      }

      // 获取事件统计
      const [eventStats] = await connection.execute(`
        SELECT 
          event_type,
          COUNT(*) as count,
          COUNT(DISTINCT user_id) as unique_users,
          DATE(created_at) as date
        FROM user_analytics 
        ${whereClause}
        GROUP BY event_type, DATE(created_at)
        ORDER BY date DESC, count DESC
      `, params) as [any[], any]

      // 获取时间分布
      const [hourlyStats] = await connection.execute(`
        SELECT 
          HOUR(created_at) as hour,
          COUNT(*) as count
        FROM user_analytics 
        ${whereClause}
        GROUP BY HOUR(created_at)
        ORDER BY hour
      `, params) as [any[], any]

      // 获取页面访问统计
      const [pageStats] = await connection.execute(`
        SELECT 
          page_url,
          COUNT(*) as count,
          COUNT(DISTINCT user_id) as unique_users
        FROM user_analytics 
        ${whereClause} AND page_url IS NOT NULL
        GROUP BY page_url
        ORDER BY count DESC
        LIMIT 20
      `, params) as [any[], any]

      res.json({
        success: true,
        data: {
          events: eventStats,
          hourly: hourlyStats,
          pages: pageStats,
          period: { start_date, end_date }
        }
      })
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('获取用户行为统计失败:', error)
    next(error)
  }
})

// 获取测试数据分析 (需要管理员权限)
router.get('/test-statistics', AuthMiddleware.verifyAdminToken, async (req, res, next) => {
  try {
    const {
      start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end_date = new Date().toISOString().split('T')[0]
    } = req.query

    const connection = await db.getConnection()

    try {
      // 获取测试完成率统计
      const [completionStats] = await connection.execute(`
        SELECT 
          DATE(started_at) as date,
          COUNT(*) as total_tests,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tests,
          ROUND(COUNT(CASE WHEN status = 'completed' THEN 1 END) * 100.0 / COUNT(*), 2) as completion_rate
        FROM test_sessions 
        WHERE DATE(started_at) BETWEEN ? AND ?
        GROUP BY DATE(started_at)
        ORDER BY date DESC
      `, [start_date, end_date]) as [any[], any]

      // 获取MBTI类型分布
      const [typeDistribution] = await connection.execute(`
        SELECT 
          JSON_EXTRACT(result, '$.type') as mbti_type,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM test_sessions WHERE status = 'completed' AND DATE(completed_at) BETWEEN ? AND ?), 2) as percentage
        FROM test_sessions 
        WHERE status = 'completed' 
          AND DATE(completed_at) BETWEEN ? AND ?
          AND JSON_EXTRACT(result, '$.type') IS NOT NULL
        GROUP BY JSON_EXTRACT(result, '$.type')
        ORDER BY count DESC
      `, [start_date, end_date, start_date, end_date]) as [any[], any]

      // 获取维度得分统计
      const [dimensionStats] = await connection.execute(`
        SELECT 
          'E_I' as dimension,
          AVG(CAST(JSON_EXTRACT(result, '$.scores.E') as DECIMAL(5,2))) as avg_score
        FROM test_sessions 
        WHERE status = 'completed' 
          AND DATE(completed_at) BETWEEN ? AND ?
          AND JSON_EXTRACT(result, '$.scores') IS NOT NULL
        UNION ALL
        SELECT 
          'S_N' as dimension,
          AVG(CAST(JSON_EXTRACT(result, '$.scores.S') as DECIMAL(5,2))) as avg_score
        FROM test_sessions 
        WHERE status = 'completed' 
          AND DATE(completed_at) BETWEEN ? AND ?
          AND JSON_EXTRACT(result, '$.scores') IS NOT NULL
        UNION ALL
        SELECT 
          'T_F' as dimension,
          AVG(CAST(JSON_EXTRACT(result, '$.scores.T') as DECIMAL(5,2))) as avg_score
        FROM test_sessions 
        WHERE status = 'completed' 
          AND DATE(completed_at) BETWEEN ? AND ?
          AND JSON_EXTRACT(result, '$.scores') IS NOT NULL
        UNION ALL
        SELECT 
          'J_P' as dimension,
          AVG(CAST(JSON_EXTRACT(result, '$.scores.J') as DECIMAL(5,2))) as avg_score
        FROM test_sessions 
        WHERE status = 'completed' 
          AND DATE(completed_at) BETWEEN ? AND ?
          AND JSON_EXTRACT(result, '$.scores') IS NOT NULL
      `, [start_date, end_date, start_date, end_date, start_date, end_date, start_date, end_date]) as [any[], any]

      // 获取测试时长统计
      const [durationStats] = await connection.execute(`
        SELECT 
          ROUND(AVG(TIMESTAMPDIFF(MINUTE, started_at, completed_at)), 2) as avg_duration_minutes,
          MIN(TIMESTAMPDIFF(MINUTE, started_at, completed_at)) as min_duration_minutes,
          MAX(TIMESTAMPDIFF(MINUTE, started_at, completed_at)) as max_duration_minutes,
          COUNT(*) as sample_size
        FROM test_sessions 
        WHERE status = 'completed' 
          AND completed_at IS NOT NULL
          AND DATE(completed_at) BETWEEN ? AND ?
          AND TIMESTAMPDIFF(MINUTE, started_at, completed_at) BETWEEN 1 AND 120
      `, [start_date, end_date]) as [any[], any]

      res.json({
        success: true,
        data: {
          completion: completionStats,
          types: typeDistribution,
          dimensions: dimensionStats,
          duration: durationStats[0] || {},
          period: { start_date, end_date }
        }
      })
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('获取测试数据分析失败:', error)
    next(error)
  }
})

// 获取支付数据统计 (需要管理员权限)
router.get('/payment-stats', AuthMiddleware.verifyAdminToken, async (req, res, next) => {
  try {
    const {
      start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end_date = new Date().toISOString().split('T')[0]
    } = req.query

    const connection = await db.getConnection()

    try {
      // 获取支付统计
      const [paymentStats] = await connection.execute(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as total_orders,
          COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_orders,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount END), 0) as revenue,
          ROUND(COUNT(CASE WHEN status = 'paid' THEN 1 END) * 100.0 / COUNT(*), 2) as success_rate
        FROM payment_orders 
        WHERE DATE(created_at) BETWEEN ? AND ?
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `, [start_date, end_date]) as [any[], any]

      // 获取支付方式统计
      const [methodStats] = await connection.execute(`
        SELECT 
          payment_method,
          COUNT(*) as total_orders,
          COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_orders,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount END), 0) as revenue
        FROM payment_orders 
        WHERE DATE(created_at) BETWEEN ? AND ?
        GROUP BY payment_method
        ORDER BY total_orders DESC
      `, [start_date, end_date]) as [any[], any]

      // 获取测试模式统计
      const [testModeStats] = await connection.execute(`
        SELECT 
          is_test_mode,
          test_scenario,
          COUNT(*) as count,
          COALESCE(SUM(amount), 0) as total_amount
        FROM payment_orders 
        WHERE DATE(created_at) BETWEEN ? AND ?
        GROUP BY is_test_mode, test_scenario
        ORDER BY count DESC
      `, [start_date, end_date]) as [any[], any]

      // 获取转化漏斗数据
      const [funnelStats] = await connection.execute(`
        SELECT 
          'test_completed' as stage,
          COUNT(DISTINCT ts.user_id) as users
        FROM test_sessions ts
        WHERE ts.status = 'completed' 
          AND DATE(ts.completed_at) BETWEEN ? AND ?
        UNION ALL
        SELECT 
          'payment_initiated' as stage,
          COUNT(DISTINCT po.user_id) as users
        FROM payment_orders po
        WHERE DATE(po.created_at) BETWEEN ? AND ?
        UNION ALL
        SELECT 
          'payment_completed' as stage,
          COUNT(DISTINCT po.user_id) as users
        FROM payment_orders po
        WHERE po.status = 'paid' 
          AND DATE(po.created_at) BETWEEN ? AND ?
      `, [start_date, end_date, start_date, end_date, start_date, end_date]) as [any[], any]

      res.json({
        success: true,
        data: {
          daily: paymentStats,
          methods: methodStats,
          testMode: testModeStats,
          funnel: funnelStats,
          period: { start_date, end_date }
        }
      })
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('获取支付数据统计失败:', error)
    next(error)
  }
})

// 获取综合分析报表 (需要管理员权限)
router.get('/reports', AuthMiddleware.verifyAdminToken, async (req, res, next) => {
  try {
    const {
      start_date = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end_date = new Date().toISOString().split('T')[0]
    } = req.query

    const connection = await db.getConnection()

    try {
      // 获取核心指标
      const [coreMetrics] = await connection.execute(`
        SELECT 
          (SELECT COUNT(DISTINCT user_id) FROM user_analytics WHERE DATE(created_at) BETWEEN ? AND ?) as total_visitors,
          (SELECT COUNT(*) FROM test_sessions WHERE DATE(started_at) BETWEEN ? AND ?) as total_tests,
          (SELECT COUNT(*) FROM test_sessions WHERE status = 'completed' AND DATE(completed_at) BETWEEN ? AND ?) as completed_tests,
          (SELECT COUNT(*) FROM payment_orders WHERE DATE(created_at) BETWEEN ? AND ?) as total_orders,
          (SELECT COUNT(*) FROM payment_orders WHERE status = 'paid' AND DATE(created_at) BETWEEN ? AND ?) as paid_orders,
          (SELECT COALESCE(SUM(amount), 0) FROM payment_orders WHERE status = 'paid' AND DATE(created_at) BETWEEN ? AND ?) as total_revenue
      `, [
        start_date, end_date,
        start_date, end_date,
        start_date, end_date,
        start_date, end_date,
        start_date, end_date,
        start_date, end_date
      ]) as [any[], any]

      // 计算转化率
      const metrics = coreMetrics[0]
      const visitorToTestRate = metrics.total_visitors > 0 ? (metrics.total_tests / metrics.total_visitors * 100).toFixed(2) : '0'
      const testCompletionRate = metrics.total_tests > 0 ? (metrics.completed_tests / metrics.total_tests * 100).toFixed(2) : '0'
      const paymentSuccessRate = metrics.total_orders > 0 ? (metrics.paid_orders / metrics.total_orders * 100).toFixed(2) : '0'
      const testToPaymentRate = metrics.completed_tests > 0 ? (metrics.total_orders / metrics.completed_tests * 100).toFixed(2) : '0'

      res.json({
        success: true,
        data: {
          metrics: {
            ...metrics,
            visitor_to_test_rate: parseFloat(visitorToTestRate),
            test_completion_rate: parseFloat(testCompletionRate),
            payment_success_rate: parseFloat(paymentSuccessRate),
            test_to_payment_rate: parseFloat(testToPaymentRate)
          },
          period: { start_date, end_date },
          generated_at: new Date().toISOString()
        }
      })
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('获取综合分析报表失败:', error)
    next(error)
  }
})

export default router
