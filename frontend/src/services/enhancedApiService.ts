// 增强版API服务 - 完整的前后端分离解决方案
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { ElMessage } from 'element-plus'

// API响应数据结构
interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  code?: number
}

// 测试相关接口
interface TestQuestion {
  id: number
  text: string
  options: Array<{
    value: number
    text: string
  }>
}

interface TestStartResponse {
  sessionId: string
  userId: string
  status: string
  totalQuestions: number
  progress: number
  isResumed: boolean
}

interface TestResult {
  type: string
  scores: {
    EI: number
    SN: number
    TF: number
    JP: number
  }
  percentages: {
    E: number, I: number
    S: number, N: number
    T: number, F: number
    J: number, P: number
  }
  answersCount: number
  completedAt: string
}

// 支付相关接口
interface PaymentOrderRequest {
  userId: string
  sessionId: string
  productType: string
  amount: number
  paymentMethod: 'wechat' | 'alipay'
  openid?: string
  unionid?: string
}

interface PaymentOrderResponse {
  orderId: string
  paymentUrl?: string
  qrCode?: string
  prepayId?: string
  status: 'pending' | 'paid' | 'failed'
}

class EnhancedApiService {
  private api: AxiosInstance
  private baseURL: string

  constructor(baseURL: string = '/api/v1') {
    this.baseURL = baseURL
    
    // 创建axios实例
    this.api = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // 请求拦截器
    this.api.interceptors.request.use(
      (config) => {
        // 添加请求日志
        console.log(`🚀 API请求: ${config.method?.toUpperCase()} ${config.url}`, config.data)
        
        // 添加时间戳防止缓存
        if (config.method === 'get') {
          config.params = { ...config.params, _t: Date.now() }
        }

        return config
      },
      (error) => {
        console.error('❌ 请求拦截器错误:', error)
        return Promise.reject(error)
      }
    )

    // 响应拦截器
    this.api.interceptors.response.use(
      (response: AxiosResponse<ApiResponse>) => {
        console.log(`✅ API响应: ${response.config.url}`, response.data)
        
        // 统一处理业务错误
        if (!response.data.success) {
          const errorMsg = response.data.error || response.data.message || '请求失败'
          console.error('❌ 业务错误:', errorMsg)
          ElMessage.error(errorMsg)
          return Promise.reject(new Error(errorMsg))
        }
        
        return response
      },
      (error) => {
        // 统一错误处理
        const errorMsg = this.getErrorMessage(error)
        console.error('❌ API错误:', errorMsg, error)
        
        // 显示用户友好的错误信息
        if (error.response?.status !== 404) { // 404通常是正常的查询不存在
          ElMessage.error(errorMsg)
        }
        
        return Promise.reject(error)
      }
    )
  }

  private getErrorMessage(error: any): string {
    if (error.response) {
      const status = error.response.status
      const data = error.response.data
      
      switch (status) {
        case 400:
          return data?.error || '请求参数错误'
        case 401:
          return '未授权访问'
        case 403:
          return '访问被拒绝'
        case 404:
          return '资源不存在'
        case 500:
          return '服务器内部错误'
        default:
          return data?.error || `请求失败 (${status})`
      }
    } else if (error.request) {
      return '网络连接失败，请检查网络'
    } else {
      return error.message || '未知错误'
    }
  }

  // ==================== 用户相关API ====================
  
  /**
   * 创建或获取用户
   */
  async createUser(deviceInfo: any, openId?: string, existingUserId?: string) {
    const response = await this.api.post<ApiResponse<any>>('/users', {
      deviceInfo,
      openId,
      existingUserId
    })
    return response.data.data
  }

  /**
   * 获取用户信息
   */
  async getUserById(userId: string, includeStats: boolean = false) {
    try {
      const response = await this.api.get<ApiResponse<any>>(`/users/${userId}`, {
        params: { includeStats: includeStats.toString() }
      })
      return response.data.data
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null
      }
      throw error
    }
  }

  /**
   * 更新用户活跃状态
   */
  async updateUserActivity(userId: string, action?: string, page?: string, duration?: number) {
    const response = await this.api.put<ApiResponse>(`/users/${userId}/activity`, {
      action,
      page,
      duration
    })
    return response.data
  }

  // ==================== 测试相关API ====================
  
  /**
   * 获取测试题目
   */
  async getTestQuestions(shuffle: boolean = false, offset?: number, limit?: number) {
    const response = await this.api.get<ApiResponse<{
      questions: TestQuestion[]
      totalQuestions: number
      estimatedTime: string
      description: string
      instructions: string
    }>>('/tests/questions', {
      params: { shuffle: shuffle.toString(), offset, limit }
    })
    return response.data.data
  }

  /**
   * 开始测试
   */
  async startTest(userId: string, testType: string = 'mbti-93', resumeSession: boolean = false) {
    const response = await this.api.post<ApiResponse<TestStartResponse>>('/tests/start', {
      userId,
      testType,
      resumeSession
    })
    return response.data.data
  }

  /**
   * 保存答案
   */
  async saveAnswers(sessionId: string, answers: Array<{questionId: number, value: number}>, questionTimes?: number[], currentProgress?: any) {
    const response = await this.api.put<ApiResponse<any>>(`/tests/sessions/${sessionId}/answers`, {
      answers,
      questionTimes,
      currentProgress
    })
    return response.data.data
  }

  /**
   * 批量保存答案 - 移动端优化版本
   * 每31题保存一次，减少请求频率
   */
  async saveBatchAnswers(sessionId: string, batchAnswers: Array<{questionId: number, value: number}>, batchInfo?: {
    batchNumber: number,
    totalBatches: number,
    categoryName?: string,
    timeSpent?: number,
    startQuestionIndex?: number,
    endQuestionIndex?: number
  }) {
    try {
      const response = await this.api.put<ApiResponse<any>>(`/tests/sessions/${sessionId}/batch-answers`, {
        answers: batchAnswers,
        batchInfo: {
          ...batchInfo,
          timestamp: new Date().toISOString(),
          questionsCount: batchAnswers.length
        }
      })
      
      console.log(`📱 批次 ${batchInfo?.batchNumber || 1}/${batchInfo?.totalBatches || 1} 保存成功，包含 ${batchAnswers.length} 道题目`)
      return response.data.data
    } catch (error) {
      console.error('❌ 批量保存失败:', error)
      // 移动端网络可能不稳定，提供重试机制
      throw new Error('数据保存失败，请检查网络连接')
    }
  }

  /**
   * 移动端智能保存策略
   * 根据网络状态和答题进度自动选择保存方式
   */
  async smartSave(sessionId: string, answers: Array<{questionId: number, value: number}>, options?: {
    forceImmediate?: boolean,
    batchSize?: number,
    categoryInfo?: any
  }) {
    const batchSize = options?.batchSize || 31
    const shouldBatchSave = !options?.forceImmediate && answers.length >= batchSize

    if (shouldBatchSave) {
      // 批量保存模式
      const totalBatches = Math.ceil(answers.length / batchSize)
      for (let i = 0; i < answers.length; i += batchSize) {
        const batchAnswers = answers.slice(i, i + batchSize)
        const batchNumber = Math.floor(i / batchSize) + 1
        
        await this.saveBatchAnswers(sessionId, batchAnswers, {
          batchNumber,
          totalBatches,
          categoryName: options?.categoryInfo?.name,
          startQuestionIndex: i,
          endQuestionIndex: Math.min(i + batchSize - 1, answers.length - 1)
        })
      }
    } else {
      // 立即保存模式
      await this.saveAnswers(sessionId, answers)
    }
  }

  /**
   * 完成测试
   */
  async completeTest(sessionId: string, finalAnswers?: any[], forceComplete: boolean = false) {
    const response = await this.api.post<ApiResponse<{
      sessionId: string
      status: string
      completedAt: string
      result: TestResult
      alreadyCompleted: boolean
    }>>(`/tests/sessions/${sessionId}/complete`, {
      finalAnswers,
      forceComplete
    })
    return response.data.data
  }

  /**
   * 获取测试会话详情
   */
  async getTestSession(sessionId: string, includeAnswers: boolean = false) {
    const response = await this.api.get<ApiResponse<any>>(`/tests/sessions/${sessionId}`, {
      params: { includeAnswers: includeAnswers.toString() }
    })
    return response.data.data
  }

  /**
   * 获取测试结果
   */
  async getTestResult(sessionId: string) {
    const response = await this.api.get<ApiResponse<{
      sessionId: string
      userId: string
      result: TestResult
      completedAt: string
      testType: string
    }>>(`/tests/results/${sessionId}`)
    return response.data.data
  }

  /**
   * 获取用户测试历史
   */
  async getUserTestHistory(userId: string, page: number = 1, limit: number = 10) {
    const response = await this.api.get<ApiResponse<any[]>>(`/tests/users/${userId}/history`, {
      params: { page, limit }
    })
    return response.data.data
  }

  // ==================== 支付相关API ====================
  
  /**
   * 创建支付订单
   */
  async createPaymentOrder(orderData: PaymentOrderRequest) {
    const response = await this.api.post<ApiResponse<PaymentOrderResponse>>('/payments/create', orderData)
    return response.data.data
  }

  /**
   * 查询支付状态
   */
  async checkPaymentStatus(orderId: string) {
    const response = await this.api.get<ApiResponse<{
      orderId: string
      status: string
      paidAt?: string
    }>>(`/payments/status/${orderId}`)
    return response.data.data
  }

  /**
   * 检查会话支付状态
   */
  async checkSessionPaymentStatus(sessionId: string) {
    const response = await this.api.get<ApiResponse<{
      isPaid: boolean
      hasPaymentOrder: boolean
      orderId?: string
      paymentStatus?: string
    }>>(`/tests/sessions/${sessionId}/payment-status`)
    return response.data.data
  }

  /**
   * 获取完整报告（需要支付）
   */
  async getFullReport(sessionId: string) {
    const response = await this.api.get<ApiResponse<{
      sessionId: string
      userId: string
      result: TestResult & { fullReport: any }
      paymentInfo: any
      completedAt: string
    }>>(`/tests/sessions/${sessionId}/report`)
    return response.data.data
  }

  /**
   * 解锁报告
   */
  async unlockReport(orderId: string) {
    const response = await this.api.post<ApiResponse<{
      sessionId: string
      orderId: string
      fullReport: any
      unlockedAt: string
    }>>(`/tests/unlock/${orderId}`)
    return response.data.data
  }

  // ==================== 数据分析API ====================
  
  /**
   * 记录用户行为
   */
  async logUserBehavior(userId: string, eventType: string, eventData: any) {
    try {
      await this.api.post(`/users/${userId}/events`, {
        eventType,
        eventData
      })
    } catch (error) {
      // 行为日志失败不影响主流程
      console.warn('用户行为记录失败:', error)
    }
  }

  /**
   * 获取系统统计
   */
  async getSystemStats() {
    const response = await this.api.get<ApiResponse<{
      totalUsers: number
      totalSessions: number
      completedSessions: number
      todayTests: number
    }>>('/analytics/stats')
    return response.data.data
  }

  // ==================== 健康检查API ====================
  
  /**
   * 健康检查
   */
  async healthCheck() {
    const response = await this.api.get<ApiResponse<{
      status: string
      timestamp: string
      version: string
    }>>('/health')
    return response.data.data
  }
}

// 创建并导出API服务实例
export const enhancedApiService = new EnhancedApiService()
export default enhancedApiService

// 导出类型定义
export type {
  ApiResponse,
  TestQuestion,
  TestStartResponse,
  TestResult,
  PaymentOrderRequest,
  PaymentOrderResponse
}
