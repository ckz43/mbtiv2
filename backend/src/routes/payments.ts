import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { DatabaseManager } from '../services/DatabaseManager'
import { ConfigLoader } from '../config/ConfigLoader'
import { wechatPayService } from '../services/wechatPayService'
import type { WeChatPayOrder } from '../services/wechatPayService'
import { PaymentOrderData, PaymentStatus, PaymentMethod, PaymentTestScenario } from '../types/payment'
// 辅助函数：安全解析JSON字段
const parseJSONField = (field: any, defaultValue: any = null) => {
  if (!field) return defaultValue
  if (typeof field === 'object') return field
  try {
    return JSON.parse(field)
  } catch {
    return defaultValue
  }
}

const router = Router()

// 验证支付请求参数
const validatePaymentRequest = (req: any, res: any, next: any) => {
  const { userId, amount } = req.body
  
  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Valid userId is required'
    })
  }
  
  if (amount && (typeof amount !== 'number' || amount <= 0)) {
    return res.status(400).json({
      success: false,
      error: 'Amount must be a positive number'
    })
  }
  
  next()
}

// 验证订单ID
const validateOrderId = (req: any, res: any, next: any) => {
  const { orderId } = req.params
  
  if (!orderId || typeof orderId !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Valid orderId is required'
    })
  }
  
  next()
}

// 创建支付订单 - 支持完整支付数据
router.post('/orders', validatePaymentRequest, async (req, res, next) => {
  try {
    const { 
      userId, 
      sessionId, 
      amount, 
      paymentMethod = PaymentMethod.WECHAT_PAY,
      testScenario,
      deviceInfo,
      clientIp,
      userAgent,
      attachData 
    } = req.body
    
    const config = ConfigLoader.getPaymentConfig()
    
    if (!config.enabled) {
      return res.status(400).json({
        success: false,
        error: '支付功能暂未开放'
      })
    }
    
    // 检查用户是否存在
    const userQuery = 'SELECT id FROM users WHERE id = ?'
    const users = await DatabaseManager.getInstance().query(userQuery, [userId])
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    // 检查是否有未完成的订单
    const pendingOrderQuery = `
      SELECT id FROM payment_orders 
      WHERE user_id = ? AND status IN ('pending', 'processing') 
      AND created_at > DATE_SUB(NOW(), INTERVAL 2 HOUR)
    `
    const pendingOrders = await DatabaseManager.getInstance().query(pendingOrderQuery, [userId])
    if (pendingOrders.length > 0) {
      return res.status(400).json({
        success: false,
        error: '您有未完成的订单，请先完成或等待超时',
        pendingOrderId: pendingOrders[0].id
      })
    }
    
    const orderId = uuidv4()
    const orderAmount = amount || config.defaultAmount
    const outTradeNo = `MBTI_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    // 构建完整的支付订单数据
    const orderData: PaymentOrderData = {
      id: orderId,
      user_id: userId,
      session_id: sessionId,
      amount: orderAmount,
      currency: 'CNY',
      status: PaymentStatus.PENDING,
      payment_method: config.testMode ? PaymentMethod.TEST_MODE : paymentMethod,
      out_trade_no: outTradeNo,
      is_test_mode: config.testMode,
      test_scenario: testScenario,
      device_info: deviceInfo,
      client_ip: clientIp || req.ip,
      user_agent: userAgent || req.get('User-Agent'),
      attach_data: attachData,
      fee_type: 'CNY',
      time_start: new Date(),
      time_expire: new Date(Date.now() + 2 * 60 * 60 * 1000) // 2小时后过期
    }
    
    // 只保存数据库表中存在的字段，确保没有undefined值
    const dbOrderData = {
      id: orderData.id,
      user_id: orderData.user_id,
      session_id: orderData.session_id || null,
      amount: orderData.amount,
      currency: orderData.currency || 'CNY',
      status: orderData.status,
      payment_method: orderData.payment_method || null,
      out_trade_no: orderData.out_trade_no || null,
      is_test_mode: orderData.is_test_mode || false,
      test_scenario: orderData.test_scenario || null,
      device_info: orderData.device_info || null,
      client_ip: orderData.client_ip || null,
      user_agent: orderData.user_agent || null,
      attach_data: orderData.attach_data || null,
      fee_type: orderData.fee_type || 'CNY',
      time_start: orderData.time_start || new Date(),
      time_expire: orderData.time_expire || new Date(Date.now() + 2 * 60 * 60 * 1000)
    }
    
    await DatabaseManager.getInstance().saveImmediate('payment_orders', dbOrderData)
    
    // 记录支付订单创建事件
    await DatabaseManager.getInstance().saveEvent(userId, 'payment_order_created', {
      orderId,
      amount: orderAmount,
      paymentMethod: dbOrderData.payment_method,
      isTestMode: dbOrderData.is_test_mode,
      sessionId
    })
    
    if (config.testMode) {
      // 测试模式处理
      const testData = {
        mockTransactionId: config.testConfig.mockTransactionId,
        simulateDelay: config.testConfig.simulateDelay,
        autoComplete: config.testConfig.autoComplete
      }
      
      // 更新测试数据到payment_response字段
      const query = 'UPDATE payment_orders SET payment_response = ? WHERE id = ?'
      await DatabaseManager.getInstance().query(query, [
        JSON.stringify(testData),
        orderId
      ])
      
      // 自动完成支付（如果配置了）
      if (config.testConfig.autoComplete) {
        setTimeout(async () => {
          try {
            const success = Math.random() * 100 < config.testConfig.successRate
            const newStatus = success ? 'paid' : 'failed'
            const updateQuery = `
              UPDATE payment_orders 
              SET status = ?, paid_at = ?, transaction_id = ?
              WHERE id = ?
            `
            
            await DatabaseManager.getInstance().query(updateQuery, [
              newStatus,
              success ? new Date() : null,
              success ? testData.mockTransactionId : null,
              orderId
            ])
            
            console.log(`🧪 测试支付自动${success ? '成功' : '失败'}: ${orderId}`)
          } catch (error) {
            console.error('测试支付自动完成失败:', error)
          }
        }, config.testConfig.simulateDelay)
      }
      
      res.json({
        success: true,
        data: {
          orderId,
          amount: orderAmount,
          paymentMethod: 'test',
          testMode: true,
          testData
        }
      })
    } else {
      // 正式微信支付处理
      const wechatOrder: WeChatPayOrder = {
        orderId: outTradeNo,
        userId,
        amount: orderAmount * 100, // 转换为分
        description: 'MBTI性格测试报告',
        attach: JSON.stringify({
          userId,
          sessionId,
          originalOrderId: orderId
        })
      }

      // 根据用户环境选择支付方式
      let paymentResult
      const userAgent = req.get('User-Agent') || ''
      
      if (userAgent.includes('MicroMessenger')) {
        // 微信内H5支付
        paymentResult = await wechatPayService.createH5Order(wechatOrder, {
          payer_client_ip: req.ip || '127.0.0.1',
          h5_info: {
            type: 'Wap',
            app_name: 'MBTI性格测试',
            app_url: process.env.FRONTEND_URL || 'http://localhost:5175'
          }
        })
      } else {
        // Native扫码支付
        paymentResult = await wechatPayService.createNativeOrder(wechatOrder)
      }
      
      if (paymentResult.success) {
        // 更新支付订单信息
        const updateQuery = `
          UPDATE payment_orders 
          SET prepay_id = ?, code_url = ?, h5_url = ?, payment_response = ?
          WHERE id = ?
        `
        
        await DatabaseManager.getInstance().query(updateQuery, [
          paymentResult.prepayId || null,
          paymentResult.codeUrl || null,
          paymentResult.h5Url || null,
          JSON.stringify(paymentResult.data),
          orderId
        ])

        res.json({
          success: true,
          data: {
            orderId,
            amount: orderAmount,
            paymentMethod: 'wechat',
            testMode: wechatPayService.isInTestMode(),
            prepayId: paymentResult.prepayId,
            codeUrl: paymentResult.codeUrl,
            h5Url: paymentResult.h5Url,
            paymentType: userAgent.includes('MicroMessenger') ? 'h5' : 'native'
          }
        })
      } else {
        res.status(400).json({
          success: false,
          error: paymentResult.error || '创建支付订单失败'
        })
      }
    }
  } catch (error) {
    next(error)
  }
})

// 查询订单状态
router.get('/orders/:orderId', validateOrderId, async (req, res, next) => {
  try {
    const { orderId } = req.params
    
    const query = 'SELECT * FROM payment_orders WHERE id = ?'
    const orders = await DatabaseManager.getInstance().query(query, [orderId])
    
    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        error: '订单不存在'
      })
    }
    
    const order = orders[0]
    
    // 检查订单是否过期
    const isExpired = order.time_expire && new Date() > new Date(order.time_expire)
    if (isExpired && order.status === 'pending') {
      // 自动更新过期订单状态
      const updateQuery = 'UPDATE payment_orders SET status = ? WHERE id = ?'
      await DatabaseManager.getInstance().query(updateQuery, ['expired', order.id])
      order.status = 'expired'
    }
    
    res.json({
      success: true,
      data: {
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
        testScenario: order.test_scenario,
        timeStart: order.time_start,
        timeExpire: order.time_expire,
        createdAt: order.created_at,
        paidAt: order.paid_at,
        isExpired,
        paymentResponse: parseJSONField(order.payment_response, null),
        notifyData: parseJSONField(order.notify_data, null)
      }
    })
  } catch (error) {
    next(error)
  }
})

// 支付回调（微信支付）
router.post('/callback/wechat', async (req, res, next) => {
  try {
    console.log('📞 收到微信支付回调:', req.headers, req.body)
    
    // 验证微信支付回调
    const verifyResult = await wechatPayService.verifyNotify(req.headers, req.body)
    
    if (!verifyResult.success) {
      console.error('❌ 回调验证失败:', verifyResult.error)
      return res.status(400).json({
        code: 'FAIL',
        message: verifyResult.error || '回调验证失败'
      })
    }

    const notifyData = verifyResult.data!
    
    if (notifyData.tradeState === 'SUCCESS') {
      // 更新订单状态为已支付
      const updateQuery = `
        UPDATE payment_orders 
        SET 
          status = 'paid', 
          transaction_id = ?, 
          paid_at = ?, 
          notify_data = ?,
          wechat_openid = ?
        WHERE out_trade_no = ?
      `
      
      await DatabaseManager.getInstance().query(updateQuery, [
        notifyData.transactionId,
        notifyData.successTime ? new Date(notifyData.successTime) : new Date(),
        JSON.stringify(req.body),
        notifyData.openid || null,
        notifyData.orderId
      ])
      
      // 记录支付成功事件
      try {
        // 通过订单号查找用户ID
        const orderQuery = 'SELECT user_id FROM payment_orders WHERE out_trade_no = ?'
        const orderResult = await DatabaseManager.getInstance().query(orderQuery, [notifyData.orderId])
        
        if (orderResult.length > 0) {
          await DatabaseManager.getInstance().saveEvent(orderResult[0].user_id, 'payment_success', {
            orderId: notifyData.orderId,
            transactionId: notifyData.transactionId,
            amount: notifyData.amount,
            tradeState: notifyData.tradeState
          })
        }
      } catch (eventError) {
        console.error('记录支付成功事件失败:', eventError)
      }
      
      console.log(`✅ 支付成功: ${notifyData.orderId} -> ${notifyData.transactionId}`)
    } else {
      console.log(`❌ 支付状态: ${notifyData.tradeState} for ${notifyData.orderId}`)
    }
    
    // 微信支付要求返回特定格式
    res.json({
      code: 'SUCCESS',
      message: '成功'
    })
  } catch (error) {
    console.error('❌ 处理微信支付回调失败:', error)
    res.status(500).json({
      code: 'FAIL',
      message: '处理失败'
    })
  }
})

// 获取用户的支付历史
router.get('/users/:userId/orders', async (req, res, next) => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 20, status } = req.query
    
    // 检查用户是否存在
    const userQuery = 'SELECT id FROM users WHERE id = ?'
    const users = await DatabaseManager.getInstance().query(userQuery, [userId])
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      })
    }
    
    let query = 'SELECT * FROM payment_orders WHERE user_id = ?'
    const params = [userId]
    
    if (status && typeof status === 'string') {
      query += ' AND status = ?'
      params.push(status)
    }
    
    query += ' ORDER BY created_at DESC'
    
    const offset = (Number(page) - 1) * Number(limit)
    query += ` LIMIT ${Number(limit)} OFFSET ${offset}`
    
    const orders = await DatabaseManager.getInstance().query(query, params)
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM payment_orders WHERE user_id = ?'
    const countParams = [userId]
    if (status && typeof status === 'string') {
      countQuery += ' AND status = ?'
      countParams.push(status)
    }
    
    const countResult = await DatabaseManager.getInstance().query(countQuery, countParams)
    const total = countResult[0].total
    
    res.json({
      success: true,
      data: orders.map((order: any) => ({
        id: order.id,
        sessionId: order.session_id,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
        paymentMethod: order.payment_method,
        transactionId: order.transaction_id,
        isTestMode: order.is_test_mode,
        createdAt: order.created_at,
        paidAt: order.paid_at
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

// 取消订单
router.post('/orders/:orderId/cancel', validateOrderId, async (req, res, next) => {
  try {
    const { orderId } = req.params
    const { reason } = req.body
    
    const query = 'SELECT * FROM payment_orders WHERE id = ?'
    const orders = await DatabaseManager.getInstance().query(query, [orderId])
    
    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        error: '订单不存在'
      })
    }
    
    const order = orders[0]
    
    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: '只能取消待支付状态的订单',
        currentStatus: order.status
      })
    }
    
    // 更新订单状态
    const updateQuery = `
      UPDATE payment_orders 
      SET status = ?, cancel_reason = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
    
    await DatabaseManager.getInstance().query(updateQuery, [
      'cancelled',
      reason || '用户取消',
      orderId
    ])
    
    // 记录取消事件
    await DatabaseManager.getInstance().saveEvent(order.user_id, 'payment_order_cancelled', {
      orderId,
      reason: reason || '用户取消',
      originalAmount: order.amount
    })
    
    res.json({
      success: true,
      message: '订单已取消',
      orderId,
      status: 'cancelled'
    })
  } catch (error) {
    next(error)
  }
})

// 测试模式手动完成支付
router.post('/orders/:orderId/test-complete', validateOrderId, async (req, res, next) => {
  try {
    const { orderId } = req.params
    const { success = true } = req.body
    const config = ConfigLoader.getPaymentConfig()
    
    if (!config.testMode) {
      return res.status(400).json({
        success: false,
        error: '仅测试模式可用'
      })
    }
    
    const newStatus = success ? 'paid' : 'failed'
    const query = `
      UPDATE payment_orders 
      SET status = ?, paid_at = ?, transaction_id = ?
      WHERE id = ? AND is_test_mode = TRUE
    `
    
    const result = await DatabaseManager.getInstance().query(query, [
      newStatus,
      success ? new Date() : null,
      success ? config.testConfig.mockTransactionId : null,
      orderId
    ])
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: '订单不存在或非测试模式订单'
      })
    }
    
    // 获取订单信息用于事件记录
    const orderQuery = 'SELECT user_id, amount FROM payment_orders WHERE id = ?'
    const orders = await DatabaseManager.getInstance().query(orderQuery, [orderId])
    
    if (orders.length > 0) {
      // 记录测试支付完成事件
      await DatabaseManager.getInstance().saveEvent(orders[0].user_id, 'test_payment_completed', {
        orderId,
        success,
        amount: orders[0].amount,
        completedAt: new Date()
      })
    }
    
    res.json({
      success: true,
      message: `测试支付已${success ? '成功' : '失败'}`,
      orderId,
      status: newStatus
    })
  } catch (error) {
    next(error)
  }
})

export default router
