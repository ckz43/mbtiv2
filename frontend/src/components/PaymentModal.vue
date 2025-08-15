<template>
  <div class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <!-- 关闭按钮 -->
      <button @click="$emit('close')" class="close-button">
        <span>×</span>
      </button>

      <!-- 支付内容 -->
      <div class="payment-content">
        <div class="payment-header">
          <div class="payment-icon">💳</div>
          <h3 class="payment-title">解锁完整报告</h3>
          <div class="payment-amount">¥{{ amount }}</div>
        </div>

        <!-- 测试模式提示 -->
        <div v-if="isTestMode" class="test-mode-tip">
          <span class="tip-icon">🧪</span>
          <span class="tip-text">当前为测试模式，不会产生真实扣费</span>
        </div>

        <!-- 支付方式 -->
        <div class="payment-methods">
          <h4 class="methods-title">选择支付方式</h4>
          <div class="methods-list">
            <button 
              @click="selectedMethod = 'wechat'"
              :class="['method-button', { active: selectedMethod === 'wechat' }]"
            >
              <span class="method-icon">💚</span>
              <span class="method-name">微信支付</span>
              <span v-if="selectedMethod === 'wechat'" class="method-check">✓</span>
            </button>
            
            <button 
              @click="selectedMethod = 'test_mode'"
              :class="['method-button', { active: selectedMethod === 'test_mode' }]"
            >
              <span class="method-icon">🧪</span>
              <span class="method-name">测试模式</span>
              <span v-if="selectedMethod === 'test_mode'" class="method-check">✓</span>
            </button>
          </div>
        </div>

        <!-- 支付按钮 -->
        <button 
          @click="handlePay"
          :disabled="isLoading || !selectedMethod"
          class="pay-button"
        >
          <span v-if="isLoading">处理中...</span>
          <span v-else-if="selectedMethod === 'test_mode'">模拟支付</span>
          <span v-else>立即支付</span>
        </button>

        <!-- 支付说明 -->
        <div class="payment-notes">
          <div class="note-item">
            <span class="note-icon">🔒</span>
            <span class="note-text">支付安全由微信保障</span>
          </div>
          <div class="note-item">
            <span class="note-icon">📄</span>
            <span class="note-text">支付完成后立即获得完整报告</span>
          </div>
          <div class="note-item">
            <span class="note-icon">💯</span>
            <span class="note-text">7天内不满意可申请退款</span>
          </div>
        </div>
      </div>

      <!-- 支付处理中 -->
      <div v-if="showProcessing" class="processing-overlay">
        <div class="processing-content">
          <div class="processing-spinner"></div>
          <h4>{{ processingText }}</h4>
          <p>请稍候，正在处理您的支付...</p>
        </div>
      </div>

      <!-- 支付成功 -->
      <div v-if="showSuccess" class="success-overlay">
        <div class="success-content">
          <div class="success-icon">✅</div>
          <h4>支付成功！</h4>
          <p>您的完整报告已解锁，正在跳转...</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { paymentAPI } from '@/services/api'
import { useUserStore } from '@/stores/userStore'

// Props
const props = defineProps<{
  amount: number
  sessionId: string
}>()

// Emits
const emit = defineEmits<{
  close: []
  success: []
}>()

const userStore = useUserStore()

// 状态
const selectedMethod = ref<'wechat' | 'test_mode'>('test_mode')
const isLoading = ref(false)
const showProcessing = ref(false)
const showSuccess = ref(false)
const processingText = ref('')

// 计算属性
const isTestMode = computed(() => selectedMethod.value === 'test_mode')

// 方法
const handlePay = async () => {
  if (!userStore.currentUser) {
    await userStore.getCurrentUser()
  }

  if (!userStore.currentUser) {
    alert('用户信息获取失败，请重试')
    return
  }

  try {
    isLoading.value = true
    showProcessing.value = true
    
    // 创建支付订单
    processingText.value = '创建支付订单...'
    
    const deviceInfo = userStore.getDeviceInfo()
    const testScenario = selectedMethod.value === 'test_mode' ? 'success_immediately' : undefined
    
    const orderResponse = await paymentAPI.createOrder(
      userStore.currentUser.id,
      props.sessionId,
      props.amount,
      selectedMethod.value,
      deviceInfo,
      testScenario
    )

    if (!orderResponse.success) {
      throw new Error(orderResponse.message || '创建支付订单失败')
    }

    const order = orderResponse.data

    if (selectedMethod.value === 'test_mode') {
      // 测试模式：模拟支付流程
      await handleTestPayment(order.id)
    } else {
      // 微信支付：调用微信支付接口
      await handleWeChatPayment(order)
    }

  } catch (error: any) {
    console.error('支付失败:', error)
    alert(error.message || '支付失败，请重试')
    showProcessing.value = false
  } finally {
    isLoading.value = false
  }
}

const handleTestPayment = async (orderId: string) => {
  processingText.value = '模拟支付处理中...'
  
  // 模拟支付延迟
  await new Promise(resolve => setTimeout(resolve, 2000))
  
  // 检查支付状态
  processingText.value = '确认支付结果...'
  
  const statusResponse = await paymentAPI.getOrder(orderId)
  
  if (statusResponse.success && statusResponse.data.status === 'paid') {
    // 支付成功
    showProcessing.value = false
    showSuccess.value = true
    
    // 2秒后关闭弹窗并触发成功事件
    setTimeout(() => {
      emit('success')
    }, 2000)
  } else {
    throw new Error('支付未完成')
  }
}

const handleWeChatPayment = async (order: any) => {
  processingText.value = '调起微信支付...'
  
  // 这里应该调用微信支付SDK
  // 由于是演示版本，暂时模拟微信支付流程
  alert('微信支付功能正在开发中，请使用测试模式')
  showProcessing.value = false
}
</script>

<style scoped>
.modal-overlay {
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
  padding: 1rem;
}

.modal-content {
  background: white;
  border-radius: 20px;
  max-width: 400px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
}

.close-button {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 32px;
  height: 32px;
  border: none;
  background: #f0f0f0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
  transition: all 0.2s ease;
}

.close-button:hover {
  background: #e0e0e0;
}

.close-button span {
  font-size: 1.5rem;
  color: #666;
  line-height: 1;
}

.payment-content {
  padding: 2rem;
}

/* 支付头部 */
.payment-header {
  text-align: center;
  margin-bottom: 2rem;
}

.payment-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.payment-title {
  font-size: 1.5rem;
  font-weight: bold;
  color: #1a1a1a;
  margin-bottom: 1rem;
}

.payment-amount {
  font-size: 2rem;
  font-weight: bold;
  color: #667eea;
}

/* 测试模式提示 */
.test-mode-tip {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 12px;
  padding: 1rem;
  margin-bottom: 1.5rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tip-icon {
  font-size: 1.2rem;
  flex-shrink: 0;
}

.tip-text {
  color: #856404;
  font-size: 0.9rem;
}

/* 支付方式 */
.payment-methods {
  margin-bottom: 2rem;
}

.methods-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 1rem;
}

.methods-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.method-button {
  display: flex;
  align-items: center;
  padding: 1rem;
  border: 2px solid #e5e5e5;
  border-radius: 12px;
  background: white;
  cursor: pointer;
  transition: all 0.2s ease;
  gap: 0.75rem;
}

.method-button:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.method-button.active {
  border-color: #667eea;
  background: #f8f9ff;
}

.method-icon {
  font-size: 1.5rem;
  flex-shrink: 0;
}

.method-name {
  flex: 1;
  font-weight: 500;
  color: #333;
  text-align: left;
}

.method-check {
  color: #4CAF50;
  font-weight: bold;
  font-size: 1.2rem;
}

/* 支付按钮 */
.pay-button {
  width: 100%;
  padding: 1rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 1.5rem;
}

.pay-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
}

.pay-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* 支付说明 */
.payment-notes {
  border-top: 1px solid #f0f0f0;
  padding-top: 1rem;
}

.note-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.note-item:last-child {
  margin-bottom: 0;
}

.note-icon {
  font-size: 1rem;
  flex-shrink: 0;
}

.note-text {
  font-size: 0.9rem;
  color: #666;
}

/* 处理中覆盖层 */
.processing-overlay,
.success-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
}

.processing-content,
.success-content {
  text-align: center;
  padding: 2rem;
}

.processing-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e5e5e5;
  border-top: 3px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.success-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.processing-content h4,
.success-content h4 {
  font-size: 1.3rem;
  font-weight: bold;
  color: #1a1a1a;
  margin-bottom: 0.5rem;
}

.processing-content p,
.success-content p {
  color: #666;
  margin: 0;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .modal-content {
    margin: 0.5rem;
    max-height: 95vh;
  }
  
  .payment-content {
    padding: 1.5rem;
  }
  
  .payment-title {
    font-size: 1.3rem;
  }
  
  .payment-amount {
    font-size: 1.8rem;
  }
}
</style>
