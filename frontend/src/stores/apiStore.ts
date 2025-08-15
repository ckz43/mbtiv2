// API状态管理 - 统一管理所有API调用和数据缓存
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { enhancedApiService } from '../services/enhancedApiService'
import type { TestQuestion, TestResult, PaymentOrderResponse } from '../services/enhancedApiService'
import { getDeviceInfo } from '../database'
import { getWechatUserInfo } from '../main'

// 用户信息接口
interface User {
  id: string
  createdAt: string
  lastActiveAt: string
  status: string
  deviceInfo: any
  preferences: any
  openId?: string
  stats?: {
    testsCompleted: number
    paymentsCompleted: number
    lastTestAt?: string
  }
}

// 测试会话接口
interface TestSession {
  id: string
  userId: string
  testType: string
  status: 'started' | 'in_progress' | 'completed' | 'abandoned'
  startedAt: string
  updatedAt: string
  completedAt?: string
  progress: {
    answeredQuestions: number
    totalQuestions: number
    percentage: number
    currentQuestion: number
    timeSpent: number
  }
  result?: TestResult
}

export const useApiStore = defineStore('api', () => {
  // ==================== 状态定义 ====================
  
  // 用户相关状态
  const currentUser = ref<User | null>(null)
  const isUserLoading = ref(false)
  
  // 测试相关状态
  const testQuestions = ref<TestQuestion[]>([])
  const currentTestSession = ref<TestSession | null>(null)
  const testResult = ref<TestResult | null>(null)
  const isTestLoading = ref(false)
  
  // 支付相关状态
  const currentPaymentOrder = ref<PaymentOrderResponse | null>(null)
  const paymentStatus = ref<'pending' | 'paid' | 'failed' | null>(null)
  const isPaymentLoading = ref(false)
  
  // 系统状态
  const isOnline = ref(navigator.onLine)
  const apiHealthy = ref(true)
  const lastSyncTime = ref<Date | null>(null)

  // ==================== 计算属性 ====================
  
  const isLoggedIn = computed(() => !!currentUser.value)
  const hasCompletedTest = computed(() => currentTestSession.value?.status === 'completed')
  const hasPaidForReport = computed(() => paymentStatus.value === 'paid')
  const testProgress = computed(() => currentTestSession.value?.progress?.percentage || 0)

  // ==================== 用户管理操作 ====================
  
  /**
   * 初始化或获取用户
   */
  async function initializeUser(existingUserId?: string): Promise<User> {
    isUserLoading.value = true
    
    try {
      // 获取设备信息和微信信息
      const deviceInfo = getDeviceInfo()
      const wechatInfo = getWechatUserInfo()
      
      // 尝试获取现有用户或创建新用户
      const userData = await enhancedApiService.createUser(
        deviceInfo,
        wechatInfo.openid || undefined,
        existingUserId
      )
      
      currentUser.value = userData
      
      // 记录用户初始化事件
      await logUserBehavior('user_initialized', {
        isExisting: userData.isExisting,
        hasWechatInfo: !!(wechatInfo.openid || wechatInfo.unionid)
      })
      
      return userData
    } finally {
      isUserLoading.value = false
    }
  }

  /**
   * 更新用户活跃状态
   */
  async function updateUserActivity(action?: string, page?: string, duration?: number) {
    if (!currentUser.value) return
    
    try {
      await enhancedApiService.updateUserActivity(
        currentUser.value.id,
        action,
        page,
        duration
      )
      
      // 更新本地时间戳
      if (currentUser.value) {
        currentUser.value.lastActiveAt = new Date().toISOString()
      }
    } catch (error) {
      console.warn('更新用户活跃状态失败:', error)
    }
  }

  /**
   * 记录用户行为
   */
  async function logUserBehavior(eventType: string, eventData: any) {
    if (!currentUser.value) return
    
    await enhancedApiService.logUserBehavior(
      currentUser.value.id,
      eventType,
      eventData
    )
  }

  // ==================== 测试管理操作 ====================
  
  /**
   * 获取测试题目
   */
  async function loadTestQuestions(shuffle: boolean = false) {
    try {
      const questionsData = await enhancedApiService.getTestQuestions(shuffle)
      testQuestions.value = questionsData.questions
      return questionsData
    } catch (error) {
      console.error('加载测试题目失败:', error)
      throw error
    }
  }

  /**
   * 开始测试
   */
  async function startTest(resumeSession: boolean = false): Promise<TestSession> {
    if (!currentUser.value) {
      throw new Error('用户未初始化')
    }
    
    isTestLoading.value = true
    
    try {
      const sessionData = await enhancedApiService.startTest(
        currentUser.value.id,
        'mbti-93',
        resumeSession
      )
      
      // 构建测试会话对象
      currentTestSession.value = {
        id: sessionData.sessionId,
        userId: sessionData.userId,
        testType: 'mbti-93',
        status: sessionData.status as any,
        startedAt: sessionData.startedAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        progress: {
          answeredQuestions: sessionData.progress || 0,
          totalQuestions: sessionData.totalQuestions || 93,
          percentage: Math.round(((sessionData.progress || 0) / (sessionData.totalQuestions || 93)) * 100),
          currentQuestion: (sessionData.progress || 0) + 1,
          timeSpent: 0
        }
      }
      
      // 记录测试开始事件
      await logUserBehavior('test_started', {
        sessionId: sessionData.sessionId,
        isResumed: sessionData.isResumed
      })
      
      return currentTestSession.value
    } finally {
      isTestLoading.value = false
    }
  }

  /**
   * 保存答案
   */
  async function saveAnswers(answers: Array<{questionId: number, value: number}>, questionTimes?: number[]) {
    if (!currentTestSession.value) {
      throw new Error('测试会话不存在')
    }
    
    try {
      const result = await enhancedApiService.saveAnswers(
        currentTestSession.value.id,
        answers,
        questionTimes,
        {
          currentQuestion: answers.length + 1,
          timeSpent: questionTimes?.reduce((sum, time) => sum + time, 0) || 0
        }
      )
      
      // 更新本地会话状态
      if (currentTestSession.value) {
        currentTestSession.value.status = result.status
        currentTestSession.value.progress = {
          answeredQuestions: result.progress,
          totalQuestions: result.totalQuestions,
          percentage: Math.round((result.progress / result.totalQuestions) * 100),
          currentQuestion: result.progress + 1,
          timeSpent: currentTestSession.value.progress.timeSpent + (questionTimes?.reduce((sum, time) => sum + time, 0) || 0)
        }
        currentTestSession.value.updatedAt = new Date().toISOString()
      }
      
      return result
    } catch (error) {
      console.error('保存答案失败:', error)
      throw error
    }
  }

  /**
   * 完成测试
   */
  async function completeTest(finalAnswers?: any[]): Promise<TestResult> {
    if (!currentTestSession.value) {
      throw new Error('测试会话不存在')
    }
    
    isTestLoading.value = true
    
    try {
      const result = await enhancedApiService.completeTest(
        currentTestSession.value.id,
        finalAnswers
      )
      
      // 更新本地状态
      testResult.value = result.result
      if (currentTestSession.value) {
        currentTestSession.value.status = 'completed'
        currentTestSession.value.completedAt = result.completedAt
        currentTestSession.value.result = result.result
      }
      
      // 记录测试完成事件
      await logUserBehavior('test_completed', {
        sessionId: result.sessionId,
        mbtiType: result.result.type,
        answersCount: result.result.answersCount
      })
      
      return result.result
    } finally {
      isTestLoading.value = false
    }
  }

  /**
   * 获取测试结果
   */
  async function loadTestResult(sessionId: string): Promise<TestResult> {
    try {
      const resultData = await enhancedApiService.getTestResult(sessionId)
      testResult.value = resultData.result
      return resultData.result
    } catch (error) {
      console.error('获取测试结果失败:', error)
      throw error
    }
  }

  // ==================== 支付管理操作 ====================
  
  /**
   * 创建支付订单
   */
  async function createPaymentOrder(amount: number, paymentMethod: 'wechat' | 'alipay' = 'wechat'): Promise<PaymentOrderResponse> {
    if (!currentUser.value || !currentTestSession.value) {
      throw new Error('用户或测试会话不存在')
    }
    
    isPaymentLoading.value = true
    
    try {
      const wechatInfo = getWechatUserInfo()
      
      const orderData = {
        userId: currentUser.value.id,
        sessionId: currentTestSession.value.id,
        productType: 'mbti_full_report',
        amount,
        paymentMethod,
        openid: wechatInfo.openid,
        unionid: wechatInfo.unionid
      }
      
      const paymentOrder = await enhancedApiService.createPaymentOrder(orderData)
      currentPaymentOrder.value = paymentOrder
      paymentStatus.value = 'pending'
      
      // 记录支付创建事件
      await logUserBehavior('payment_created', {
        orderId: paymentOrder.orderId,
        amount,
        paymentMethod
      })
      
      return paymentOrder
    } finally {
      isPaymentLoading.value = false
    }
  }

  /**
   * 检查支付状态
   */
  async function checkPaymentStatus(orderId?: string) {
    const targetOrderId = orderId || currentPaymentOrder.value?.orderId
    if (!targetOrderId) {
      throw new Error('支付订单不存在')
    }
    
    try {
      const status = await enhancedApiService.checkPaymentStatus(targetOrderId)
      paymentStatus.value = status.status as any
      
      if (status.status === 'paid') {
        // 记录支付成功事件
        await logUserBehavior('payment_completed', {
          orderId: targetOrderId,
          paidAt: status.paidAt
        })
      }
      
      return status
    } catch (error) {
      console.error('检查支付状态失败:', error)
      throw error
    }
  }

  /**
   * 获取完整报告
   */
  async function getFullReport(sessionId?: string) {
    const targetSessionId = sessionId || currentTestSession.value?.id
    if (!targetSessionId) {
      throw new Error('测试会话不存在')
    }
    
    try {
      const reportData = await enhancedApiService.getFullReport(targetSessionId)
      
      // 记录报告查看事件
      await logUserBehavior('report_viewed', {
        sessionId: targetSessionId,
        orderId: reportData.paymentInfo?.orderId
      })
      
      return reportData
    } catch (error) {
      console.error('获取完整报告失败:', error)
      throw error
    }
  }

  // ==================== 系统管理操作 ====================
  
  /**
   * 健康检查
   */
  async function performHealthCheck() {
    try {
      const health = await enhancedApiService.healthCheck()
      apiHealthy.value = health.status === 'ok'
      lastSyncTime.value = new Date()
      return health
    } catch (error) {
      apiHealthy.value = false
      console.error('健康检查失败:', error)
      throw error
    }
  }

  /**
   * 重置所有状态
   */
  function resetAllState() {
    currentUser.value = null
    testQuestions.value = []
    currentTestSession.value = null
    testResult.value = null
    currentPaymentOrder.value = null
    paymentStatus.value = null
    lastSyncTime.value = null
  }

  /**
   * 网络状态监听
   */
  function setupNetworkListeners() {
    window.addEventListener('online', () => {
      isOnline.value = true
      console.log('🌐 网络连接恢复')
      // 网络恢复后执行健康检查
      performHealthCheck().catch(console.error)
    })
    
    window.addEventListener('offline', () => {
      isOnline.value = false
      apiHealthy.value = false
      console.log('📴 网络连接断开')
    })
  }

  // 初始化网络监听
  setupNetworkListeners()

  return {
    // 状态
    currentUser,
    isUserLoading,
    testQuestions,
    currentTestSession,
    testResult,
    isTestLoading,
    currentPaymentOrder,
    paymentStatus,
    isPaymentLoading,
    isOnline,
    apiHealthy,
    lastSyncTime,
    
    // 计算属性
    isLoggedIn,
    hasCompletedTest,
    hasPaidForReport,
    testProgress,
    
    // 方法
    initializeUser,
    updateUserActivity,
    logUserBehavior,
    loadTestQuestions,
    startTest,
    saveAnswers,
    completeTest,
    loadTestResult,
    createPaymentOrder,
    checkPaymentStatus,
    getFullReport,
    performHealthCheck,
    resetAllState
  }
})
