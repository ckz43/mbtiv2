import { Router } from 'express'
import { DatabaseManager } from '../services/DatabaseManager'

const router = Router()

// 前端错误上报
router.post('/report', async (req, res, next) => {
  try {
    const {
      error_type,
      error_message,
      error_stack,
      error_code,
      context,
      user_agent,
      url,
      timestamp,
      level,
      user_id,
      additional_data
    } = req.body

    // 基本验证
    if (!error_type || !error_message) {
      return res.status(400).json({
        success: false,
        error: 'error_type和error_message是必需的',
        errorCode: 'VALIDATION_ERROR'
      })
    }

    // 构建错误日志数据
    const errorLog = {
      error_type: error_type.substring(0, 100), // 限制长度
      error_message: error_message.substring(0, 1000),
      error_stack: error_stack ? error_stack.substring(0, 5000) : null,
      request_url: url ? url.substring(0, 500) : null,
      request_method: 'CLIENT_SIDE',
      request_ip: req.ip,
      request_headers: JSON.stringify({
        'user-agent': user_agent,
        'referer': req.get('Referer'),
        'x-forwarded-for': req.get('X-Forwarded-For')
      }),
      user_agent: user_agent ? user_agent.substring(0, 1000) : null,
      status_code: getStatusCodeFromLevel(level),
      user_id: user_id || null,
      admin_id: null,
      // 添加额外的前端错误信息
      error_context: JSON.stringify({
        context,
        error_code,
        level,
        timestamp,
        additional_data,
        browser_info: {
          language: req.get('Accept-Language'),
          encoding: req.get('Accept-Encoding')
        }
      })
    }

    // 保存到数据库
    await DatabaseManager.getInstance().saveImmediate('error_logs', errorLog)

    // 如果是严重错误，可以发送通知
    if (level === 'critical' || level === 'error') {
      // 这里可以添加邮件通知、钉钉通知等
      console.error('🚨 严重前端错误:', {
        type: error_type,
        message: error_message,
        url,
        user_id,
        timestamp
      })
    }

    res.json({
      success: true,
      data: {
        reported: true,
        timestamp: new Date().toISOString()
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取错误统计（管理员功能）
router.get('/stats', async (req, res, next) => {
  try {
    const { startDate, endDate, errorType, level } = req.query

    let whereClause = 'WHERE 1=1'
    const params: any[] = []

    if (startDate) {
      whereClause += ' AND created_at >= ?'
      params.push(startDate)
    }

    if (endDate) {
      whereClause += ' AND created_at <= ?'
      params.push(endDate)
    }

    if (errorType) {
      whereClause += ' AND error_type = ?'
      params.push(errorType)
    }

    if (level) {
      whereClause += ' AND JSON_EXTRACT(error_context, "$.level") = ?'
      params.push(level)
    }

    // 错误类型统计
    const typeStatsQuery = `
      SELECT 
        error_type,
        COUNT(*) as count,
        COUNT(DISTINCT user_id) as affected_users,
        MAX(created_at) as last_occurrence
      FROM error_logs 
      ${whereClause}
      GROUP BY error_type
      ORDER BY count DESC
      LIMIT 20
    `

    // 错误级别统计
    const levelStatsQuery = `
      SELECT 
        JSON_EXTRACT(error_context, "$.level") as error_level,
        COUNT(*) as count
      FROM error_logs 
      ${whereClause}
      GROUP BY error_level
      ORDER BY count DESC
    `

    // 时间趋势统计
    const trendQuery = `
      SELECT 
        DATE(created_at) as error_date,
        COUNT(*) as count,
        COUNT(DISTINCT user_id) as affected_users
      FROM error_logs 
      ${whereClause}
      GROUP BY DATE(created_at)
      ORDER BY error_date DESC
      LIMIT 30
    `

    const [typeStats, levelStats, trendStats] = await Promise.all([
      DatabaseManager.getInstance().query(typeStatsQuery, params),
      DatabaseManager.getInstance().query(levelStatsQuery, params),
      DatabaseManager.getInstance().query(trendQuery, params)
    ])

    res.json({
      success: true,
      data: {
        errorTypes: typeStats,
        errorLevels: levelStats,
        trend: trendStats,
        period: {
          startDate,
          endDate
        }
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取错误详情列表（管理员功能）
router.get('/list', async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      errorType, 
      level, 
      userId,
      startDate,
      endDate,
      search
    } = req.query

    const offset = (Number(page) - 1) * Number(limit)
    const safeLimit = Math.max(1, Math.min(100, Number(limit)))
    const safeOffset = Math.max(0, offset)

    let whereClause = 'WHERE 1=1'
    const params: any[] = []

    if (errorType) {
      whereClause += ' AND error_type = ?'
      params.push(errorType)
    }

    if (level) {
      whereClause += ' AND JSON_EXTRACT(error_context, "$.level") = ?'
      params.push(level)
    }

    if (userId) {
      whereClause += ' AND user_id = ?'
      params.push(userId)
    }

    if (startDate) {
      whereClause += ' AND created_at >= ?'
      params.push(startDate)
    }

    if (endDate) {
      whereClause += ' AND created_at <= ?'
      params.push(endDate)
    }

    if (search) {
      whereClause += ' AND (error_message LIKE ? OR error_type LIKE ?)'
      params.push(`%${search}%`, `%${search}%`)
    }

    const query = `
      SELECT 
        id,
        error_type,
        error_message,
        error_stack,
        request_url,
        status_code,
        user_id,
        created_at,
        JSON_EXTRACT(error_context, "$.level") as error_level,
        JSON_EXTRACT(error_context, "$.context") as error_context_detail
      FROM error_logs 
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ${safeLimit} OFFSET ${safeOffset}
    `

    const countQuery = `
      SELECT COUNT(*) as total
      FROM error_logs 
      ${whereClause}
    `

    const [errors, countResult] = await Promise.all([
      DatabaseManager.getInstance().query(query, params),
      DatabaseManager.getInstance().query(countQuery, params)
    ])

    const total = countResult[0]?.total || 0

    res.json({
      success: true,
      data: {
        errors,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit))
        }
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取单个错误详情
router.get('/:errorId', async (req, res, next) => {
  try {
    const { errorId } = req.params

    const query = 'SELECT * FROM error_logs WHERE id = ?'
    const errors = await DatabaseManager.getInstance().query(query, [errorId])

    if (errors.length === 0) {
      return res.status(404).json({
        success: false,
        error: '错误记录不存在',
        errorCode: 'NOT_FOUND'
      })
    }

    const errorDetail = errors[0]
    
    // 解析JSON字段
    try {
      if (errorDetail.request_headers) {
        errorDetail.request_headers = JSON.parse(errorDetail.request_headers)
      }
      if (errorDetail.error_context) {
        errorDetail.error_context = JSON.parse(errorDetail.error_context)
      }
    } catch (parseError) {
      console.warn('解析错误详情JSON失败:', parseError)
    }

    res.json({
      success: true,
      data: errorDetail
    })
  } catch (error) {
    next(error)
  }
})

// 批量标记错误为已处理
router.patch('/batch-resolve', async (req, res, next) => {
  try {
    const { errorIds, status = 'resolved' } = req.body

    if (!errorIds || !Array.isArray(errorIds) || errorIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'errorIds数组是必需的',
        errorCode: 'VALIDATION_ERROR'
      })
    }

    // 这里可以添加一个status字段到error_logs表来跟踪处理状态
    // 当前只是示例，实际可能需要修改表结构
    const placeholders = errorIds.map(() => '?').join(',')
    const updateQuery = `
      UPDATE error_logs 
      SET error_message = CONCAT('[${status}] ', error_message)
      WHERE id IN (${placeholders})
    `

    await DatabaseManager.getInstance().query(updateQuery, errorIds)

    res.json({
      success: true,
      data: {
        updated: errorIds.length,
        status
      }
    })
  } catch (error) {
    next(error)
  }
})

// 辅助函数：根据错误级别获取状态码
function getStatusCodeFromLevel(level: string): number {
  switch (level) {
    case 'critical':
      return 500
    case 'error':
      return 400
    case 'warning':
      return 300
    case 'info':
      return 200
    default:
      return 400
  }
}

export default router
