import axios from 'axios'
import { handleNetworkError, wrapAPICall, withRetry } from '@/utils/errorHandler'

// 创建axios实例
const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 添加请求时间戳用于重试标识
    config.metadata = { startTime: Date.now() }
    
    // MBTI系统使用匿名用户模式，不需要持久化token
    // 用户身份通过API参数中的userId传递
    
    return config
  },
  (error) => {
    handleNetworkError(error)
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    // 检查业务逻辑成功
    if (response.data && response.data.success === false) {
      const error = new Error(response.data.error || '业务处理失败')
      ;(error as any).code = response.data.errorCode || 'BUSINESS_ERROR'
      ;(error as any).response = { status: 200, data: response.data }
      return Promise.reject(error)
    }
    
    return response.data
  },
  async (error) => {
    // 网络错误处理
    if (error.code === 'ERR_NETWORK') {
      error.message = '网络连接失败，请检查网络设置'
    } else if (error.code === 'ECONNABORTED') {
      error.message = '请求超时，请稍后重试'
    } else if (error.response) {
      // 服务器响应错误
      const { status, data } = error.response
      error.message = data?.error || `请求失败 (${status})`
      error.code = data?.errorCode || `HTTP_${status}`
    }
    
    // 自动处理网络错误
    await handleNetworkError(error)
    return Promise.reject(error)
  }
)

// API接口定义
export const userAPI = {
  // 创建用户
  createUser: wrapAPICall(
    (deviceInfo: any) => api.post('/users', { deviceInfo }),
    '创建用户',
    { retryable: true, maxRetries: 2 }
  ),
  
  // 获取用户信息
  getUser: wrapAPICall(
    (userId: string) => api.get(`/users/${userId}`),
    '获取用户信息',
    { retryable: true, maxRetries: 3 }
  ),
}

export const testAPI = {
  // 开始测试
  startTest: wrapAPICall(
    (userId: string) => api.post('/tests/start', { userId }),
    '开始测试',
    { retryable: true, maxRetries: 2 }
  ),
  
  // 保存答案
  saveAnswers: wrapAPICall(
    (sessionId: string, answers: number[]) => 
      api.put(`/tests/sessions/${sessionId}/answers`, { answers }),
    '保存答案',
    { retryable: true, maxRetries: 3, showNotification: false }
  ),
  
  // 完成测试
  completeTest: wrapAPICall(
    (sessionId: string, answers: number[], result: any) =>
      api.post(`/tests/sessions/${sessionId}/complete`, { answers, result }),
    '完成测试',
    { retryable: true, maxRetries: 2 }
  ),
  
  // 获取测试会话
  getSession: wrapAPICall(
    (sessionId: string) => api.get(`/tests/sessions/${sessionId}`),
    '获取测试会话',
    { retryable: true, maxRetries: 3 }
  ),
  
  // 获取用户测试历史
  getUserHistory: wrapAPICall(
    (userId: string, page = 1, limit = 10) =>
      api.get(`/tests/users/${userId}/history`, { params: { page, limit } }),
    '获取测试历史',
    { retryable: true, maxRetries: 3 }
  ),
}

export const paymentAPI = {
  // 创建支付订单
  createOrder: wrapAPICall(
    (userId: string, sessionId: string, amount: number, paymentMethod: string, deviceInfo?: any, testScenario?: string) =>
      api.post('/payments/orders', { 
        userId, 
        sessionId, 
        amount, 
        paymentMethod, 
        deviceInfo, 
        testScenario 
      }),
    '创建支付订单',
    { retryable: true, maxRetries: 2, reportToServer: true }
  ),
  
  // 获取订单状态
  getOrder: wrapAPICall(
    (orderId: string) => api.get(`/payments/orders/${orderId}`),
    '获取订单状态',
    { retryable: true, maxRetries: 3, showNotification: false }
  ),
  
  // 测试模式完成支付
  testComplete: wrapAPICall(
    (orderId: string, success = true) =>
      api.post(`/payments/orders/${orderId}/test-complete`, { success }),
    '测试支付完成',
    { retryable: true, maxRetries: 2 }
  ),
  
  // 获取用户支付历史
  getUserPayments: wrapAPICall(
    (userId: string) => api.get(`/payments/users/${userId}/history`),
    '获取支付历史',
    { retryable: true, maxRetries: 3 }
  ),
}

// 报告相关API
export const reportAPI = {
  // 获取完整报告数据
  getFullReport: wrapAPICall(
    (sessionId: string) => api.get(`/tests/sessions/${sessionId}/report`),
    '获取完整报告',
    { retryable: true, maxRetries: 2, reportToServer: true }
  ),
  
  // 检查支付状态
  checkPaymentStatus: wrapAPICall(
    (sessionId: string) => api.get(`/tests/sessions/${sessionId}/payment-status`),
    '检查支付状态',
    { retryable: true, maxRetries: 3, showNotification: false }
  ),
  
  // 解锁完整报告
  unlockReport: wrapAPICall(
    (orderId: string) => api.post(`/tests/unlock/${orderId}`),
    '解锁报告',
    { retryable: true, maxRetries: 2, reportToServer: true }
  ),
}

// 统一的API服务
export const apiService = {
  // 用户相关
  createUser: userAPI.createUser,
  getUser: userAPI.getUser,
  
  // 测试相关
  startTest: testAPI.startTest,
  saveAnswers: testAPI.saveAnswers,
  completeTest: testAPI.completeTest,
  getTestSession: testAPI.getSession,
  getUserTestHistory: testAPI.getUserHistory,
  
  // 支付相关
  createPaymentOrder: paymentAPI.createOrder,
  getPaymentOrder: paymentAPI.getOrder,
  testCompletePayment: paymentAPI.testComplete,
  getUserPayments: paymentAPI.getUserPayments,
  
  // 报告相关
  getFullReport: reportAPI.getFullReport,
  checkPaymentStatus: reportAPI.checkPaymentStatus,
  unlockReport: reportAPI.unlockReport,
}

export default api
