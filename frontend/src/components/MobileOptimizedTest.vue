<template>
  <div class="mobile-test-container">
    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-screen">
      <div class="loading-spinner"></div>
      <p>{{ loadingMessage }}</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="error-screen">
      <div class="error-icon">⚠️</div>
      <h3>出现了一些问题</h3>
      <p>{{ error }}</p>
      <button @click="retryOperation" class="retry-btn">重试</button>
    </div>

    <!-- 测试主界面 -->
    <div v-else class="test-main">
      <!-- 进度条 -->
      <div class="progress-section">
        <div class="progress-bar">
          <div 
            class="progress-fill" 
            :style="{ width: `${overallProgress}%` }"
          ></div>
        </div>
        <div class="progress-text">
          <span>第 {{ currentQuestionIndex + 1 }} / {{ totalQuestions }} 题</span>
          <span>{{ Math.round(overallProgress) }}%</span>
        </div>
        <div class="batch-info" v-if="currentBatch">
          <span class="batch-tag">{{ currentBatch.name }}</span>
          <span class="batch-progress">{{ currentBatchProgress }}/{{ currentBatch.size }}</span>
        </div>
      </div>

      <!-- 题目内容 -->
      <div class="question-section" v-if="currentQuestion">
        <div class="question-number">
          问题 {{ currentQuestionIndex + 1 }}
        </div>
        <div class="question-text">
          {{ currentQuestion.text }}
        </div>

        <!-- 选项列表 -->
        <div class="options-list">
          <label 
            v-for="(option, index) in currentQuestion.options" 
            :key="index"
            class="option-item"
            :class="{ active: selectedAnswer === index + 1 }"
          >
            <input 
              type="radio" 
              :value="index + 1" 
              v-model="selectedAnswer"
              @change="handleAnswerChange"
            >
            <span class="option-text">{{ option.text }}</span>
            <span class="option-indicator"></span>
          </label>
        </div>

        <!-- 操作按钮 -->
        <div class="action-buttons">
          <button 
            @click="previousQuestion" 
            class="btn-secondary"
            :disabled="currentQuestionIndex === 0"
          >
            上一题
          </button>
          <button 
            @click="nextQuestion" 
            class="btn-primary"
            :disabled="selectedAnswer === null"
          >
            {{ currentQuestionIndex === totalQuestions - 1 ? '完成测试' : '下一题' }}
          </button>
        </div>
      </div>

      <!-- 批次保存提示 -->
      <div v-if="showSaveIndicator" class="save-indicator">
        <div class="save-animation">💾</div>
        <span>正在保存进度...</span>
      </div>
    </div>

    <!-- 完成提示 -->
    <div v-if="isCompleted" class="completion-screen">
      <div class="completion-icon">🎉</div>
      <h2>测试完成！</h2>
      <p>正在生成您的专属性格报告...</p>
      <div class="completion-stats">
        <div class="stat-item">
          <span class="stat-label">总题数</span>
          <span class="stat-value">{{ totalQuestions }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">用时</span>
          <span class="stat-value">{{ formatTime(totalTimeSpent) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { enhancedApiService } from '../services/enhancedApiService'

// Props
interface Props {
  userId?: string
  sessionId?: string
}

const props = withDefaults(defineProps<Props>(), {
  userId: '',
  sessionId: ''
})

// Router
const router = useRouter()

// 响应式状态
const isLoading = ref(true)
const loadingMessage = ref('正在加载测试题目...')
const error = ref<string | null>(null)
const isCompleted = ref(false)
const showSaveIndicator = ref(false)

// 测试数据
const questions = ref<any[]>([])
const totalQuestions = ref(93)
const currentQuestionIndex = ref(0)
const selectedAnswer = ref<number | null>(null)
const answers = ref<Array<{questionId: number, value: number, timestamp: string}>>([])

// 会话信息
const currentSession = ref<any>(null)
const startTime = ref<Date>(new Date())
const totalTimeSpent = ref(0)

// 批次管理 - 每31题一个批次
const BATCH_SIZE = 31
const batches = computed(() => [
  { name: '基础性格', size: 31, start: 0, end: 30 },
  { name: '深度分析', size: 31, start: 31, end: 61 },
  { name: '行为倾向', size: 31, start: 62, end: 92 }
])

const currentBatch = computed(() => {
  return batches.value.find(batch => 
    currentQuestionIndex.value >= batch.start && 
    currentQuestionIndex.value <= batch.end
  )
})

const currentBatchProgress = computed(() => {
  if (!currentBatch.value) return 0
  return currentQuestionIndex.value - currentBatch.value.start + 1
})

const overallProgress = computed(() => {
  return (currentQuestionIndex.value / totalQuestions.value) * 100
})

const currentQuestion = computed(() => {
  return questions.value[currentQuestionIndex.value]
})

// 生命周期
onMounted(async () => {
  await initializeTest()
})

// 监听答题进度，实现自动批量保存
watch(answers, async (newAnswers) => {
  // 每31题自动保存一次
  if (newAnswers.length > 0 && newAnswers.length % BATCH_SIZE === 0) {
    await performBatchSave()
  }
}, { deep: true })

// 方法
async function initializeTest() {
  try {
    isLoading.value = true
    loadingMessage.value = '正在初始化测试...'

    // 1. 获取或创建用户
    let userId = props.userId
    if (!userId) {
      const deviceInfo = getDeviceInfo()
      const user = await enhancedApiService.createUser(deviceInfo)
      userId = user.id
    }

    // 2. 开始测试会话
    loadingMessage.value = '正在创建测试会话...'
    const session = await enhancedApiService.startTest(userId, 'mbti-93', false)
    currentSession.value = session

    // 3. 获取题目
    loadingMessage.value = '正在加载测试题目...'
    const questionsData = await enhancedApiService.getTestQuestions(false)
    questions.value = questionsData.questions
    totalQuestions.value = questionsData.totalQuestions

    console.log(`📱 移动端测试初始化完成: 用户 ${userId}, 会话 ${session.sessionId}, 题目 ${questions.value.length} 道`)

    isLoading.value = false
  } catch (err: any) {
    console.error('测试初始化失败:', err)
    error.value = err.message || '测试初始化失败，请重试'
    isLoading.value = false
  }
}

function getDeviceInfo() {
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    screenSize: `${screen.width}x${screen.height}`,
    isMobile: /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
    timestamp: new Date().toISOString()
  }
}

function handleAnswerChange() {
  // 移动端可以考虑添加触觉反馈
  if (navigator.vibrate) {
    navigator.vibrate(50)
  }
}

async function nextQuestion() {
  if (selectedAnswer.value === null) return

  // 记录答案
  answers.value.push({
    questionId: currentQuestionIndex.value + 1,
    value: selectedAnswer.value,
    timestamp: new Date().toISOString()
  })

  // 检查是否完成测试
  if (currentQuestionIndex.value === totalQuestions.value - 1) {
    await completeTest()
    return
  }

  // 进入下一题
  currentQuestionIndex.value++
  selectedAnswer.value = null

  // 检查是否需要批量保存
  if (answers.value.length % BATCH_SIZE === 0) {
    await performBatchSave()
  }
}

async function previousQuestion() {
  if (currentQuestionIndex.value > 0) {
    currentQuestionIndex.value--
    // 移除最后一个答案
    answers.value.pop()
    selectedAnswer.value = null
  }
}

async function performBatchSave() {
  if (!currentSession.value) return

  try {
    showSaveIndicator.value = true

    // 获取当前批次的答案
    const batchStartIndex = Math.floor((answers.value.length - 1) / BATCH_SIZE) * BATCH_SIZE
    const batchAnswers = answers.value.slice(batchStartIndex)
    
    const batchNumber = Math.floor(answers.value.length / BATCH_SIZE)
    const totalBatches = Math.ceil(totalQuestions.value / BATCH_SIZE)
    
    const batchInfo = {
      batchNumber,
      totalBatches,
      categoryName: batches.value[batchNumber - 1]?.name || '扩展分析',
      timeSpent: Date.now() - startTime.value.getTime(),
      startQuestionIndex: batchStartIndex,
      endQuestionIndex: Math.min(batchStartIndex + BATCH_SIZE - 1, answers.value.length - 1)
    }

    await enhancedApiService.saveBatchAnswers(
      currentSession.value.sessionId,
      batchAnswers,
      batchInfo
    )

    console.log(`📱 批次保存成功: 批次 ${batchNumber}/${totalBatches}`)

  } catch (err: any) {
    console.error('批量保存失败:', err)
    // 移动端保存失败时给出提示，但不阻断答题
    error.value = '数据保存失败，请检查网络连接'
    setTimeout(() => {
      error.value = null
    }, 3000)
  } finally {
    showSaveIndicator.value = false
  }
}

async function completeTest() {
  try {
    isLoading.value = true
    loadingMessage.value = '正在保存最终答案...'

    // 保存剩余答案
    if (answers.value.length % BATCH_SIZE !== 0) {
      await performBatchSave()
    }

    // 完成测试
    loadingMessage.value = '正在计算测试结果...'
    const result = await enhancedApiService.completeTest(
      currentSession.value.sessionId,
      answers.value
    )

    totalTimeSpent.value = Date.now() - startTime.value.getTime()
    isCompleted.value = true
    isLoading.value = false

    // 跳转到结果页面
    setTimeout(() => {
      router.push(`/result/${currentSession.value.sessionId}`)
    }, 2000)

  } catch (err: any) {
    console.error('完成测试失败:', err)
    error.value = err.message || '完成测试失败，请重试'
    isLoading.value = false
  }
}

async function retryOperation() {
  error.value = null
  await initializeTest()
}

function formatTime(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / 60000)
  const seconds = Math.floor((milliseconds % 60000) / 1000)
  return `${minutes}分${seconds}秒`
}
</script>

<style scoped>
.mobile-test-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
  box-sizing: border-box;
}

.loading-screen, .error-screen, .completion-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 80vh;
  text-align: center;
  color: white;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(255,255,255,0.3);
  border-top: 4px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.error-icon, .completion-icon {
  font-size: 4rem;
  margin-bottom: 20px;
}

.retry-btn {
  background: white;
  color: #667eea;
  border: none;
  padding: 12px 24px;
  border-radius: 25px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 20px;
}

.test-main {
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0,0,0,0.2);
}

.progress-section {
  background: #f8f9fa;
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: #e9ecef;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 10px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  transition: width 0.3s ease;
}

.progress-text {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: #6c757d;
  margin-bottom: 10px;
}

.batch-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.batch-tag {
  background: #667eea;
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.batch-progress {
  font-size: 12px;
  color: #6c757d;
}

.question-section {
  padding: 30px 20px;
}

.question-number {
  color: #667eea;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
}

.question-text {
  font-size: 18px;
  font-weight: 500;
  line-height: 1.5;
  color: #2c3e50;
  margin-bottom: 30px;
}

.options-list {
  margin-bottom: 30px;
}

.option-item {
  display: flex;
  align-items: center;
  padding: 15px;
  margin-bottom: 10px;
  border: 2px solid #e9ecef;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.option-item:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.option-item.active {
  border-color: #667eea;
  background: #f8f9ff;
}

.option-item input[type="radio"] {
  display: none;
}

.option-text {
  flex: 1;
  font-size: 16px;
  color: #2c3e50;
  margin-left: 15px;
}

.option-indicator {
  width: 20px;
  height: 20px;
  border: 2px solid #e9ecef;
  border-radius: 50%;
  position: relative;
}

.option-item.active .option-indicator {
  border-color: #667eea;
  background: #667eea;
}

.option-item.active .option-indicator::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 8px;
  background: white;
  border-radius: 50%;
}

.action-buttons {
  display: flex;
  gap: 15px;
}

.btn-primary, .btn-secondary {
  flex: 1;
  padding: 15px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
}

.btn-primary:disabled {
  background: #e9ecef;
  color: #6c757d;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f8f9fa;
  color: #6c757d;
  border: 1px solid #e9ecef;
}

.btn-secondary:hover:not(:disabled) {
  background: #e9ecef;
}

.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.save-indicator {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0,0,0,0.8);
  color: white;
  padding: 15px 20px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  z-index: 1000;
}

.save-animation {
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.completion-stats {
  display: flex;
  gap: 30px;
  margin-top: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-label {
  font-size: 14px;
  color: rgba(255,255,255,0.8);
  margin-bottom: 5px;
}

.stat-value {
  font-size: 18px;
  font-weight: 600;
  color: white;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .mobile-test-container {
    padding: 10px;
  }
  
  .question-text {
    font-size: 16px;
  }
  
  .option-text {
    font-size: 14px;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .completion-stats {
    flex-direction: column;
    gap: 15px;
  }
}
</style>
