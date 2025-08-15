<template>
  <div v-if="visible" class="payment-modal-overlay" @click="handleClose">
    <div class="payment-modal" @click.stop>
      <!-- 头部 -->
      <div class="modal-header">
        <h3 class="modal-title">微信支付</h3>
        <button class="close-btn" @click="handleClose">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
          </svg>
        </button>
      </div>

      <!-- 支付信息 -->
      <div class="payment-info">
        <div class="amount-section">
          <div class="amount-label">支付金额</div>
          <div class="amount-value">¥{{ amount.toFixed(2) }}</div>
        </div>
        <div class="product-info">
          <div class="product-name">MBTI性格测试详细报告</div>
          <div class="product-desc">包含完整的性格分析、职业建议、人际关系指导等</div>
        </div>
      </div>

      <!-- 支付方式选择 -->
      <div class="payment-methods">
        <div class="method-title">选择支付方式</div>
        <div class="methods-list">
          <div 
            class="method-item"
            :class="{ active: selectedMethod === 'wechat' }"
            @click="selectedMethod = 'wechat'"
          >
            <div class="method-icon wechat-icon">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.162 4.203 2.97 5.498L2.098 17.5l3.201-1.606c.888.197 1.85.295 2.392.295 5.201 0 8.691-3.288 8.691-7.342 0-4.054-3.49-7.659-8.691-7.659zm-2.46 5.532c-.405 0-.733-.329-.733-.735 0-.405.328-.734.733-.734.406 0 .734.329.734.734 0 .406-.328.735-.734.735zm4.92 0c-.405 0-.733-.329-.733-.735 0-.405.328-.734.733-.734.405 0 .733.329.733.734 0 .406-.328.735-.733.735z"/>
                <path d="M15.785 9.6c-.651 0-1.312.651-1.312 1.312 0 .651.661 1.312 1.312 1.312.651 0 1.313-.661 1.313-1.312 0-.661-.662-1.312-1.313-1.312zm5.523 0c-.651 0-1.312.651-1.312 1.312 0 .651.661 1.312 1.312 1.312.651 0 1.312-.661 1.312-1.312 0-.661-.661-1.312-1.312-1.312z"/>
              </svg>
            </div>
            <div class="method-info">
              <div class="method-name">微信支付</div>
              <div class="method-desc">安全便捷，支持微信内和外部浏览器</div>
            </div>
            <div class="method-radio">
              <div class="radio-dot" :class="{ active: selectedMethod === 'wechat' }"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 支付状态 -->
      <div v-if="paymentStatus !== 'idle'" class="payment-status">
        <div v-if="paymentStatus === 'creating'" class="status-creating">
          <div class="loading-spinner"></div>
          <div class="status-text">正在创建订单...</div>
        </div>
        
        <div v-if="paymentStatus === 'waiting'" class="status-waiting">
          <div class="qr-code-section" v-if="qrCodeUrl">
            <div class="qr-title">请使用微信扫码支付</div>
            <div class="qr-code">
              <canvas ref="qrCanvas" width="200" height="200"></canvas>
            </div>
            <div class="qr-tips">
              <div class="tip-item">1. 打开微信扫一扫</div>
              <div class="tip-item">2. 扫描上方二维码</div>
              <div class="tip-item">3. 确认支付金额</div>
            </div>
          </div>
          
          <div class="jsapi-section" v-if="paymentParams && isWechatBrowser">
            <div class="wechat-pay-btn" @click="handleWechatPay">
              <div class="btn-icon">
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.162 4.203 2.97 5.498L2.098 17.5l3.201-1.606c.888.197 1.85.295 2.392.295 5.201 0 8.691-3.288 8.691-7.342 0-4.054-3.49-7.659-8.691-7.659z"/>
                </svg>
              </div>
              <span>立即支付</span>
            </div>
          </div>

          <div class="payment-timer">
            <div class="timer-text">支付剩余时间: {{ formatTime(remainingTime) }}</div>
            <div class="timer-bar">
              <div class="timer-progress" :style="{ width: `${(remainingTime / totalTime) * 100}%` }"></div>
            </div>
          </div>
        </div>

        <div v-if="paymentStatus === 'success'" class="status-success">
          <div class="success-icon">
            <svg viewBox="0 0 24 24" width="48" height="48">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
            </svg>
          </div>
          <div class="success-text">支付成功！</div>
          <div class="success-desc">正在为您生成详细报告...</div>
        </div>

        <div v-if="paymentStatus === 'failed'" class="status-failed">
          <div class="failed-icon">
            <svg viewBox="0 0 24 24" width="48" height="48">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </div>
          <div class="failed-text">支付失败</div>
          <div class="failed-desc">{{ errorMessage || '请重试或联系客服' }}</div>
          <button class="retry-btn" @click="handleRetry">重新支付</button>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div v-if="paymentStatus === 'idle'" class="modal-actions">
        <button class="cancel-btn" @click="handleClose">取消</button>
        <button 
          class="pay-btn" 
          :disabled="!selectedMethod || isLoading"
          @click="handleStartPayment"
        >
          <span v-if="isLoading">创建订单中...</span>
          <span v-else>确认支付 ¥{{ amount.toFixed(2) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useTestStore } from '@/stores/testStore'
import { useUserStore } from '@/stores/userStore'
import { apiService } from '@/services/api'

interface PaymentModalProps {
  visible: boolean
  amount: number
}

interface PaymentModalEmits {
  (e: 'close'): void
  (e: 'success', orderId: string): void
  (e: 'failed', error: string): void
}

const props = defineProps<PaymentModalProps>()
const emit = defineEmits<PaymentModalEmits>()

const testStore = useTestStore()
const userStore = useUserStore()

// 支付状态
const paymentStatus = ref<'idle' | 'creating' | 'waiting' | 'success' | 'failed'>('idle')
const selectedMethod = ref<'wechat'>('wechat')
const isLoading = ref(false)
const errorMessage = ref('')

// 支付数据
const currentOrderId = ref('')
const qrCodeUrl = ref('')
const paymentParams = ref<any>(null)
const qrCanvas = ref<HTMLCanvasElement>()

// 定时器相关
const totalTime = ref(15 * 60) // 15分钟
const remainingTime = ref(15 * 60)
let paymentTimer: NodeJS.Timeout | null = null
let statusCheckTimer: NodeJS.Timeout | null = null

// 计算属性
const isWechatBrowser = computed(() => {
  const ua = navigator.userAgent.toLowerCase()
  return ua.includes('micromessenger')
})

// 处理关闭
const handleClose = () => {
  if (paymentStatus.value === 'waiting') {
    if (!confirm('支付正在进行中，确定要关闭吗？')) {
      return
    }
  }
  clearTimers()
  emit('close')
}

// 开始支付
const handleStartPayment = async () => {
  if (!selectedMethod.value) return
  
  try {
    isLoading.value = true
    paymentStatus.value = 'creating'
    
    // 创建支付订单
    if (!userStore.currentUser?.id || !testStore.sessionId) {
      throw new Error('用户信息或测试会话缺失')
    }
    
    const response = await apiService.createPaymentOrder(
      userStore.currentUser.id,
      testStore.sessionId,
      props.amount,
      selectedMethod.value,
      { userAgent: navigator.userAgent },
      'test' // 测试场景
    )
    
    if (response.success) {
      currentOrderId.value = response.data.orderId
      
      if (response.data.testMode) {
        // 测试模式
        handleTestPayment(response.data)
      } else {
        // 真实微信支付
        handleWechatPayment(response.data)
      }
    } else {
      throw new Error(response.error || '创建订单失败')
    }
  } catch (error: any) {
    console.error('创建支付订单失败:', error)
    paymentStatus.value = 'failed'
    errorMessage.value = error.message || '创建订单失败'
  } finally {
    isLoading.value = false
  }
}

// 处理测试支付
const handleTestPayment = (data: any) => {
  paymentStatus.value = 'waiting'
  
  // 模拟支付过程
  setTimeout(() => {
    paymentStatus.value = 'success'
    setTimeout(() => {
      emit('success', currentOrderId.value)
    }, 1500)
  }, data.testData?.simulateDelay || 2000)
}

// 处理微信支付
const handleWechatPayment = (data: any) => {
  paymentStatus.value = 'waiting'
  
  if (data.codeUrl) {
    // 扫码支付
    qrCodeUrl.value = data.codeUrl
    nextTick(() => {
      generateQRCode(data.codeUrl)
    })
  }
  
  if (data.paymentParams) {
    // JSAPI支付参数
    paymentParams.value = data.paymentParams
  }
  
  // 开始倒计时
  startPaymentTimer()
  
  // 开始轮询支付状态
  startStatusCheck()
}

// 微信内支付
const handleWechatPay = () => {
  if (!paymentParams.value) return
  
  // 调用微信JSAPI
  if (typeof WeixinJSBridge !== 'undefined') {
    WeixinJSBridge.invoke('getBrandWCPayRequest', paymentParams.value, (res: any) => {
      if (res.err_msg === 'get_brand_wcpay_request:ok') {
        // 支付成功
        paymentStatus.value = 'success'
        setTimeout(() => {
          emit('success', currentOrderId.value)
        }, 1500)
      } else {
        // 支付失败
        paymentStatus.value = 'failed'
        errorMessage.value = '支付已取消或失败'
      }
    })
  } else {
    // 微信JSAPI未准备好
    alert('请在微信内打开此页面进行支付')
  }
}

// 生成二维码
const generateQRCode = async (url: string) => {
  if (!qrCanvas.value) return
  
  try {
    // 这里应该使用二维码生成库，比如 qrcode
    // 暂时用简单的方式显示
    const ctx = qrCanvas.value.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, 200, 200)
      ctx.fillStyle = '#fff'
      ctx.font = '12px Arial'
      ctx.fillText('二维码', 80, 100)
      ctx.fillText(url.substring(0, 20) + '...', 20, 120)
    }
  } catch (error) {
    console.error('生成二维码失败:', error)
  }
}

// 开始支付倒计时
const startPaymentTimer = () => {
  remainingTime.value = totalTime.value
  
  paymentTimer = setInterval(() => {
    remainingTime.value--
    
    if (remainingTime.value <= 0) {
      // 支付超时
      paymentStatus.value = 'failed'
      errorMessage.value = '支付超时，请重新创建订单'
      clearTimers()
    }
  }, 1000)
}

// 开始状态检查
const startStatusCheck = () => {
  statusCheckTimer = setInterval(async () => {
    try {
      const response = await apiService.getPaymentOrder(currentOrderId.value)
      
      if (response.success && response.data.status === 'paid') {
        paymentStatus.value = 'success'
        clearTimers()
        
        setTimeout(() => {
          emit('success', currentOrderId.value)
        }, 1500)
      }
    } catch (error) {
      console.error('检查支付状态失败:', error)
    }
  }, 3000) // 每3秒检查一次
}

// 清理定时器
const clearTimers = () => {
  if (paymentTimer) {
    clearInterval(paymentTimer)
    paymentTimer = null
  }
  
  if (statusCheckTimer) {
    clearInterval(statusCheckTimer)
    statusCheckTimer = null
  }
}

// 重试支付
const handleRetry = () => {
  paymentStatus.value = 'idle'
  errorMessage.value = ''
  currentOrderId.value = ''
  qrCodeUrl.value = ''
  paymentParams.value = null
  clearTimers()
}

// 格式化时间
const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
}

// 组件卸载时清理
onUnmounted(() => {
  clearTimers()
})
</script>

<style scoped>
.payment-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.payment-modal {
  background: white;
  border-radius: 16px;
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #f0f0f0;
}

.modal-title {
  font-size: 20px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  color: #666;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #333;
}

.close-btn svg {
  fill: currentColor;
}

.payment-info {
  padding: 24px;
  border-bottom: 1px solid #f0f0f0;
}

.amount-section {
  text-align: center;
  margin-bottom: 20px;
}

.amount-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.amount-value {
  font-size: 32px;
  font-weight: 700;
  color: #ff6b35;
}

.product-info {
  text-align: center;
}

.product-name {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 4px;
}

.product-desc {
  font-size: 14px;
  color: #666;
  line-height: 1.4;
}

.payment-methods {
  padding: 24px;
}

.method-title {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 16px;
}

.method-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 2px solid #f0f0f0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.method-item:hover {
  border-color: #07c160;
}

.method-item.active {
  border-color: #07c160;
  background: #f7fffc;
}

.method-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
}

.wechat-icon {
  background: #07c160;
}

.wechat-icon svg {
  fill: white;
}

.method-info {
  flex: 1;
}

.method-name {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 2px;
}

.method-desc {
  font-size: 12px;
  color: #666;
}

.method-radio {
  width: 20px;
  height: 20px;
  border: 2px solid #ddd;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.radio-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: transparent;
  transition: background 0.2s;
}

.radio-dot.active {
  background: #07c160;
}

.payment-status {
  padding: 24px;
  text-align: center;
}

.status-creating {
  padding: 40px 0;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #f0f0f0;
  border-top: 3px solid #07c160;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.status-text {
  font-size: 16px;
  color: #666;
}

.qr-code-section {
  padding: 20px 0;
}

.qr-title {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 20px;
}

.qr-code {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.qr-code canvas {
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.qr-tips {
  text-align: left;
  max-width: 200px;
  margin: 0 auto;
}

.tip-item {
  font-size: 14px;
  color: #666;
  margin-bottom: 4px;
}

.jsapi-section {
  padding: 20px 0;
}

.wechat-pay-btn {
  background: #07c160;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 16px 32px;
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s;
  margin: 0 auto;
}

.wechat-pay-btn:hover {
  background: #06ad56;
}

.btn-icon {
  margin-right: 8px;
}

.btn-icon svg {
  fill: currentColor;
}

.payment-timer {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #f0f0f0;
}

.timer-text {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.timer-bar {
  width: 100%;
  height: 4px;
  background: #f0f0f0;
  border-radius: 2px;
  overflow: hidden;
}

.timer-progress {
  height: 100%;
  background: #07c160;
  transition: width 1s linear;
}

.status-success {
  padding: 40px 0;
}

.success-icon {
  color: #07c160;
  margin-bottom: 16px;
}

.success-icon svg {
  fill: currentColor;
}

.success-text {
  font-size: 20px;
  font-weight: 600;
  color: #07c160;
  margin-bottom: 8px;
}

.success-desc {
  font-size: 14px;
  color: #666;
}

.status-failed {
  padding: 40px 0;
}

.failed-icon {
  color: #ff4d4f;
  margin-bottom: 16px;
}

.failed-icon svg {
  fill: currentColor;
}

.failed-text {
  font-size: 20px;
  font-weight: 600;
  color: #ff4d4f;
  margin-bottom: 8px;
}

.failed-desc {
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
}

.retry-btn {
  background: #ff6b35;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 12px 24px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.retry-btn:hover {
  background: #e55a2b;
}

.modal-actions {
  display: flex;
  gap: 12px;
  padding: 24px;
  border-top: 1px solid #f0f0f0;
}

.cancel-btn {
  flex: 1;
  background: white;
  color: #666;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 16px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s;
}

.cancel-btn:hover {
  border-color: #999;
  color: #333;
}

.pay-btn {
  flex: 2;
  background: #07c160;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 16px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.pay-btn:hover:not(:disabled) {
  background: #06ad56;
}

.pay-btn:disabled {
  background: #ccc;
  cursor: not-allowed;
}
</style>
