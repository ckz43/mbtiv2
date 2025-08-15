#!/usr/bin/env ts-node

import fetch from 'node-fetch'

const API_BASE = 'http://localhost:5175/api/v1'

interface TestResult {
  success: boolean
  message: string
  error?: string
}

async function apiRequest(endpoint: string, options: any = {}): Promise<any> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  })
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`)
  }
  
  return await response.json()
}

async function testApiEndpoint(name: string, endpoint: string, options: any = {}): Promise<TestResult> {
  try {
    console.log(`📤 测试: ${name}`)
    const result = await apiRequest(endpoint, options)
    
    if (result.success !== false) {
      console.log(`✅ ${name}: 成功`)
      return { success: true, message: name }
    } else {
      console.log(`❌ ${name}: ${result.error || '未知错误'}`)
      return { success: false, message: name, error: result.error }
    }
  } catch (error: any) {
    console.log(`❌ ${name}: ${error.message}`)
    return { success: false, message: name, error: error.message }
  }
}

async function runIntegrationTests(): Promise<void> {
  console.log('🚀 开始服务连通性集成测试...\n')
  
  const results: TestResult[] = []
  let userId: string = ''
  let sessionId: string = ''
  let orderId: string = ''
  
  // 1. 健康检查
  try {
    console.log('📤 测试: 健康检查')
    const response = await fetch('http://localhost:3002/health')
    if (response.ok) {
      console.log('✅ 健康检查: 成功')
      results.push({ success: true, message: '健康检查' })
    } else {
      throw new Error('健康检查失败')
    }
  } catch (error: any) {
    console.log(`❌ 健康检查: ${error.message}`)
    results.push({ success: false, message: '健康检查', error: error.message })
  }
  
  // 2. API文档
  results.push(await testApiEndpoint(
    'API文档', 
    '/docs/endpoints'
  ))
  
  // 3. 创建用户
  try {
    console.log('📤 测试: 创建用户')
    const userResult = await apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify({
        device_info: { platform: 'web', browser: 'test' },
        preferences: { theme: 'light', language: 'zh-CN' }
      })
    })
    
    if (userResult.success && userResult.data?.id) {
      userId = userResult.data.id
      console.log(`✅ 创建用户: 成功 (ID: ${userId})`)
      results.push({ success: true, message: '创建用户' })
    } else {
      throw new Error('用户创建失败')
    }
  } catch (error: any) {
    console.log(`❌ 创建用户: ${error.message}`)
    results.push({ success: false, message: '创建用户', error: error.message })
  }
  
  // 4. 获取测试题目
  results.push(await testApiEndpoint(
    '获取测试题目', 
    '/tests/questions'
  ))
  
  // 5. 开始测试
  if (userId) {
    try {
      console.log('📤 测试: 开始测试')
      const sessionResult = await apiRequest('/tests/start', {
        method: 'POST',
        body: JSON.stringify({
          userId: userId,
          testType: 'mbti-93'
        })
      })
      
      if (sessionResult.success && sessionResult.data?.sessionId) {
        sessionId = sessionResult.data.sessionId
        console.log(`✅ 开始测试: 成功 (Session: ${sessionId})`)
        results.push({ success: true, message: '开始测试' })
      } else {
        throw new Error('测试会话创建失败')
      }
    } catch (error: any) {
      console.log(`❌ 开始测试: ${error.message}`)
      results.push({ success: false, message: '开始测试', error: error.message })
    }
  }
  
  // 6. 保存答案
  if (sessionId) {
    try {
      console.log('📤 测试: 保存答案')
      const answersResult = await apiRequest(`/tests/sessions/${sessionId}/answers`, {
        method: 'PUT',
        body: JSON.stringify({
          answers: [
            { questionId: 1, value: 3 },
            { questionId: 2, value: 4 },
            { questionId: 3, value: 2 }
          ]
        })
      })
      
      if (answersResult.success) {
        console.log(`✅ 保存答案: 成功`)
        results.push({ success: true, message: '保存答案' })
      } else {
        throw new Error('答案保存失败')
      }
    } catch (error: any) {
      console.log(`❌ 保存答案: ${error.message}`)
      results.push({ success: false, message: '保存答案', error: error.message })
    }
  }
  
  // 7. 创建支付订单 (测试模式)
  if (userId && sessionId) {
    try {
      console.log('📤 测试: 创建支付订单')
      const paymentResult = await apiRequest('/payments/orders', {
        method: 'POST',
        body: JSON.stringify({
          userId: userId,
          sessionId: sessionId,
          amount: 29.00,
          testMode: true
        })
      })
      
      if (paymentResult.success && paymentResult.data?.orderId) {
        orderId = paymentResult.data.orderId
        console.log(`✅ 创建支付订单: 成功 (Order: ${orderId})`)
        results.push({ success: true, message: '创建支付订单' })
      } else {
        throw new Error('支付订单创建失败')
      }
    } catch (error: any) {
      console.log(`❌ 创建支付订单: ${error.message}`)
      results.push({ success: false, message: '创建支付订单', error: error.message })
    }
  }
  
  // 8. 查询订单状态
  if (orderId) {
    results.push(await testApiEndpoint(
      '查询订单状态', 
      `/payments/orders/${orderId}`
    ))
  }
  
  // 9. 获取用户信息
  if (userId) {
    results.push(await testApiEndpoint(
      '获取用户信息', 
      `/users/${userId}`
    ))
  }
  
  // 10. 记录用户行为
  if (userId) {
    results.push(await testApiEndpoint(
      '记录用户行为',
      '/analytics/behavior',
      {
        method: 'POST',
        body: JSON.stringify({
          user_id: userId,
          event_type: 'integration_test',
          event_data: { test: true, timestamp: new Date() }
        })
      }
    ))
  }
  
  // 测试结果统计
  console.log('\n📊 测试结果统计:')
  console.log('='.repeat(50))
  
  const totalTests = results.length
  const successfulTests = results.filter(r => r.success).length
  const failedTests = totalTests - successfulTests
  
  results.forEach(result => {
    const status = result.success ? '✅' : '❌'
    console.log(`${status} ${result.message}${result.error ? `: ${result.error}` : ''}`)
  })
  
  console.log('='.repeat(50))
  console.log(`📈 成功: ${successfulTests}/${totalTests} (${Math.round(successfulTests/totalTests*100)}%)`)
  console.log(`📉 失败: ${failedTests}/${totalTests}`)
  
  if (successfulTests === totalTests) {
    console.log('\n🎉 所有测试通过！系统连通性正常！')
  } else if (successfulTests >= totalTests * 0.8) {
    console.log('\n⚠️ 大部分测试通过，系统基本正常！')
  } else {
    console.log('\n🚨 多个测试失败，系统存在问题！')
  }
  
  console.log('\n📋 测试环境信息:')
  console.log(`- 前端代理: http://localhost:5175`)
  console.log(`- 后端API: http://localhost:3002`)
  console.log(`- 数据库: MySQL (mbti_dev)`)
  console.log(`- 微信支付: 测试模式`)
  
  if (userId) console.log(`- 测试用户ID: ${userId}`)
  if (sessionId) console.log(`- 测试会话ID: ${sessionId}`)
  if (orderId) console.log(`- 测试订单ID: ${orderId}`)
}

// 运行集成测试
runIntegrationTests().catch(error => {
  console.error('\n💥 集成测试执行失败:', error)
  process.exit(1)
})
