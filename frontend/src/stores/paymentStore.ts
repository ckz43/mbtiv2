import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { paymentAPI, reportAPI } from '@/services/api'
import type { PaymentOrder, StandardAPIResponse, PaymentStatusResponse } from '@/types'

import { useUserStore } from './userStore'
import { useTestStore } from './testStore'

export const usePaymentStore = defineStore('payment', () => {
  // 状态
  const currentOrder = ref<PaymentOrder | null>(null)
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const error = ref<string | null>(null)
  const paymentStatus = ref<'idle' | 'pending' | 'success' | 'failed' | 'cancelled'>('idle')
  const lastCheckedAt = ref<Date | null>(null)

  // 计算属性
  const orderId = computed(() => currentOrder.value?.id)
  const isPaid = computed(() => currentOrder.value?.status === 'paid')
  const isPending = computed(() => currentOrder.value?.status === 'pending')
  const isFailed = computed(() => currentOrder.value?.status === 'failed')
  const paymentAmount = computed(() => currentOrder.value?.amount || 0)
  const qrCodeUrl = computed(() => (currentOrder.value as any)?.codeUrl || null)

  // 创建支付订单
  const createPaymentOrder = async (sessionId: string): Promise<PaymentOrder | null> => {
    const userStore = useUserStore()
    
    try {
      isLoading.value = true
      error.value = null
      paymentStatus.value = 'pending'

      // 确保有用户
      if (!userStore.currentUser) {
        await userStore.initializeUser()
      }

      if (!userStore.currentUser) {
        error.value = '用户信息获取失败'
        paymentStatus.value = 'failed'
        return null
      }

      // paymentAPI已经被wrapAPICall包装过，直接调用
      const response = await paymentAPI.createOrder(
        userStore.currentUser!.id, 
        sessionId, 
        29.9, // 默认价格
        'wechat_h5', // 支付方式
        userStore.getDeviceInfo()
      )

      if (response.data) {
        currentOrder.value = response.data
        paymentStatus.value = 'pending'
        // 开始轮询支付状态
        startPaymentStatusPolling()
        return response.data
      } else {
        error.value = '创建支付订单失败'
        paymentStatus.value = 'failed'
        return null
      }
    } catch (err: any) {
      error.value = err.message || '创建支付订单失败'
      paymentStatus.value = 'failed'
      return null
    } finally {
      isLoading.value = false
    }
  }

  // 检查支付状态（实时从数据库获取）
  const checkPaymentStatus = async (sessionId: string): Promise<boolean> => {
    try {
      isLoading.value = true
      error.value = null

      // 使用reportAPI的checkPaymentStatus方法
      const response = await reportAPI.checkPaymentStatus(sessionId)

      if (response.data) {
        lastCheckedAt.value = new Date()
        
        if (response.data.isPaid) {
          paymentStatus.value = 'success'
          // 如果有订单信息，更新当前订单
                  if (response.data.orderId && currentOrder.value?.id === response.data.orderId) {
          const order = currentOrder.value as any
          order.status = 'paid'
          order.paidAt = response.data.paidAt
        }
          stopPaymentStatusPolling()
          return true
        } else if (response.data.hasPaymentOrder) {
          paymentStatus.value = 'pending'
          return false
        } else {
          paymentStatus.value = 'idle'
          return false
        }
      } else {
        error.value = '检查支付状态失败'
        return false
      }
    } catch (err: any) {
      error.value = err.message || '检查支付状态失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  // 获取支付订单详情
  const getPaymentOrder = async (orderId: string): Promise<PaymentOrder | null> => {
    try {
      isLoading.value = true
      error.value = null

      const response = await paymentAPI.getOrder(orderId)

      if (response.data) {
        currentOrder.value = response.data
        
        // 更新支付状态
        switch (response.data.status) {
          case 'paid':
            paymentStatus.value = 'success'
            break
          case 'failed':
          case 'cancelled':
            paymentStatus.value = 'failed'
            break
          default:
            paymentStatus.value = 'pending'
        }
        
        return response.data
      } else {
        error.value = '获取支付订单失败'
        return null
      }
    } catch (err: any) {
      error.value = err.message || '获取支付订单失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  // 轮询支付状态
  let pollingInterval: number | null = null
  const startPaymentStatusPolling = () => {
    // 清除之前的轮询
    stopPaymentStatusPolling()

    if (!currentOrder.value) return

    // 每3秒检查一次支付状态
    pollingInterval = setInterval(async () => {
      if (currentOrder.value && currentOrder.value.status === 'pending') {
        const testStore = useTestStore()
        if (testStore.sessionId) {
          await checkPaymentStatus(testStore.sessionId)
        }
      } else {
        stopPaymentStatusPolling()
      }
    }, 3000)

    // 30秒后停止轮询（防止无限轮询）
    setTimeout(() => {
      stopPaymentStatusPolling()
    }, 30000)
  }

  // 停止轮询支付状态
  const stopPaymentStatusPolling = () => {
    if (pollingInterval) {
      clearInterval(pollingInterval)
      pollingInterval = null
    }
  }

  // 取消支付订单
  const cancelPaymentOrder = async (): Promise<boolean> => {
    if (!currentOrder.value || currentOrder.value.status !== 'pending') {
      return false
    }

    try {
      isProcessing.value = true
      error.value = null

      // paymentAPI中没有cancelOrder方法，暂时使用本地状态更新
      // const response = await paymentAPI.cancelOrder(currentOrder.value!.id)
      
      if (currentOrder.value) {
        (currentOrder.value as any).status = 'cancelled'
      }
        paymentStatus.value = 'cancelled'
        stopPaymentStatusPolling()
        paymentStatus.value = 'cancelled'
        stopPaymentStatusPolling()
        return true
    } catch (err: any) {
      error.value = err.message || '取消支付订单失败'
      return false
    } finally {
      isProcessing.value = false
    }
  }

  // 重试支付（重新创建订单）
  const retryPayment = async (sessionId: string): Promise<PaymentOrder | null> => {
    // 清除当前订单状态
    resetPayment()
    
    // 重新创建订单
    return await createPaymentOrder(sessionId)
  }

  // 刷新支付状态（从数据库重新获取）
  const refreshPaymentStatus = async (sessionId: string): Promise<boolean> => {
    return await checkPaymentStatus(sessionId)
  }

  // 重置支付状态
  const resetPayment = () => {
    currentOrder.value = null
    error.value = null
    paymentStatus.value = 'idle'
    lastCheckedAt.value = null
    stopPaymentStatusPolling()
  }

  // 验证支付结果（用于支付完成后的最终确认）
  const verifyPaymentResult = async (sessionId: string): Promise<boolean> => {
    try {
      isLoading.value = true
      error.value = null

      // 最终验证支付状态
      const isPaymentSuccess = await checkPaymentStatus(sessionId)
      
      if (isPaymentSuccess) {
        // 如果支付成功，确保测试store也更新状态
        const testStore = useTestStore()
        await testStore.refreshSession()
      }

      return isPaymentSuccess
    } catch (err: any) {
      error.value = err.message || '验证支付结果失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  return {
    // 状态
    currentOrder,
    isLoading,
    isProcessing,
    error,
    paymentStatus,
    lastCheckedAt,
    
    // 计算属性
    orderId,
    isPaid,
    isPending,
    isFailed,
    paymentAmount,
    qrCodeUrl,
    
    // 方法
    createPaymentOrder,
    checkPaymentStatus,
    getPaymentOrder,
    startPaymentStatusPolling,
    stopPaymentStatusPolling,
    cancelPaymentOrder,
    retryPayment,
    refreshPaymentStatus,
    resetPayment,
    verifyPaymentResult
  }
})
