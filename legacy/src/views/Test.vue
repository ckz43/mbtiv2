<template>
  <div class="min-h-screen bg-gradient-soft">
    <!-- 导航栏 -->
    <header class="sticky top-0 z-40 bg-white/90 backdrop-blur-sm border-b border-gray-200">
      <nav class="container py-4">
        <div class="flex items-center gap-3">
          <button 
            class="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-colors"
            @click="goBack"
          >
            <svg class="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
            </svg>
          </button>
          <div>
            <h1 class="font-bold text-gray-900">MBTI专业测评</h1>
            <p class="text-xs text-gray-500">基于荣格心理学</p>
          </div>
        </div>
      </nav>
    </header>

    <!-- 测试内容区域 -->
    <main class="container py-12">
      <div class="max-w-2xl mx-auto">
        <!-- 测试介绍（第一步） -->
        <div v-if="currentStep === 1" class="text-center">
          <div class="w-24 h-24  rounded-full flex items-center justify-center mx-auto mb-8">
            <img data-v-18355f2a="" src="/images/mbtilogo.png"  class="avatar-image">
          </div>
          
          <h1 class="text-4xl font-bold text-gray-900 mb-6">
            探索你的
            <span class="text-gradient">真实性格</span>
          </h1>
          
          <p class="text-lg text-gray-600 mb-8 leading-relaxed">
            这个测评基于卡尔·荣格的心理类型理论，通过 <strong class="text-primary-600">93个精心设计的问题</strong>，
            帮你深入了解自己的性格特点、优势潜能和成长方向。
          </p>

          <div class="bg-white rounded-2xl p-8 shadow-soft mb-8">
            <h3 class="text-xl font-bold text-gray-900 mb-6">测评包含内容</h3>
            <div class="grid sm:grid-cols-2 gap-4 text-left">
              <div class="flex items-start gap-3">
                <div class="w-6 h-6 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg class="w-3 h-3 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                  </svg>
                </div>
                <div>
                  <h4 class="font-semibold text-gray-900 mb-1">职业发展指南</h4>
                  <p class="text-sm text-gray-600">适合的职业方向和发展路径</p>
                </div>
              </div>
              
              <div class="flex items-start gap-3">
                <div class="w-6 h-6 bg-secondary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg class="w-3 h-3 text-secondary-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                  </svg>
                </div>
                <div>
                  <h4 class="font-semibold text-gray-900 mb-1">恋爱关系攻略</h4>
                  <p class="text-sm text-gray-600">理想伴侣类型和相处之道</p>
                </div>
              </div>
              
              <div class="flex items-start gap-3">
                <div class="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg class="w-3 h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                  </svg>
                </div>
                <div>
                  <h4 class="font-semibold text-gray-900 mb-1">人际交往密码</h4>
                  <p class="text-sm text-gray-600">沟通技巧和社交策略</p>
                </div>
              </div>
              
              <div class="flex items-start gap-3">
                <div class="w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg class="w-3 h-3 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                  </svg>
                </div>
                <div>
                  <h4 class="font-semibold text-gray-900 mb-1">个人成长路径</h4>
                  <p class="text-sm text-gray-600">性格优化和潜能开发</p>
                </div>
              </div>
            </div>
          </div>

          <div class="flex flex-col items-center gap-4">
            <button 
              class="btn-primary text-lg px-8 py-4 group relative"
              @click="startTest"
              :disabled="isSessionInitializing"
            >
              <div class="flex items-center gap-3">
                <div v-if="isSessionInitializing" class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>{{ isSessionInitializing ? '初始化中...' : '开始专业测评' }}</span>
                <svg v-if="!isSessionInitializing" class="w-6 h-6 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>
                </svg>
              </div>
            </button>
            <p class="text-sm text-gray-500">大约需要 5-8 分钟完成</p>
          </div>
        </div>

        <!-- 测试问题（第2-94步） -->
        <div v-else-if="currentStep <= totalSteps" class="space-y-8">
          <div class="text-center mb-6">
            <div class="inline-flex items-center gap-2 mb-3">
              <span class="px-3 py-1.5 rounded-full bg-primary-50 text-primary-700 text-sm sm:text-base font-semibold shadow-sm">{{ currentCategoryName }}</span>
            </div>
            <div class="mx-auto max-w-xs sm:max-w-sm flex items-center gap-2 justify-center">
              <div class="flex-1 h-2 bg-gray-200/80 rounded-full overflow-hidden shadow-inner">
                <div class="h-full bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full transition-all duration-300" :style="{ width: `${categoryProgress}%` }"></div>
              </div>
              <span class="text-sm text-gray-600 tabular-nums">{{ categoryStep }}/{{ CATEGORY_SIZE }}</span>
            </div>
            <p class="text-gray-600 mt-3">请根据你的真实感受选择最符合的选项</p>
          </div>

          <div class="bg-white rounded-2xl p-8 shadow-soft">
            <h3 class="text-xl font-semibold text-gray-900 mb-8 leading-relaxed">
              {{ currentQuestion.question }}
            </h3>

            <div class="space-y-4">
              <button
                v-for="(option, index) in currentQuestion.options"
                :key="index"
                class="w-full p-6 text-left bg-gray-50 hover:bg-primary-50 border-2 border-transparent hover:border-primary-200 rounded-xl transition-all duration-300 group relative"
                :class="{ 'bg-primary-50 border-primary-300': selectedAnswer === index, 'opacity-50 cursor-not-allowed': isSaving }"
                @click="selectAnswer(index)"
                :disabled="isSaving"
              >
                <div class="flex items-start gap-4">
                  <div class="w-6 h-6 border-2 border-gray-300 rounded-full flex items-center justify-center flex-shrink-0 group-hover:border-primary-400 transition-colors"
                       :class="{ 'border-primary-500 bg-primary-500': selectedAnswer === index }">
                    <div v-if="selectedAnswer === index && !isSaving" class="w-2 h-2 bg-white rounded-full"></div>
                    <div v-if="selectedAnswer === index && isSaving" class="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin"></div>
                  </div>
                  <span class="text-gray-700 group-hover:text-gray-900">{{ option }}</span>
                </div>
                
                <!-- 保存状态指示 -->  
                <div v-if="selectedAnswer === index && isSaving" class="absolute top-2 right-2">
                  <div class="flex items-center gap-1 text-xs text-primary-600">
                    <div class="w-3 h-3 border border-primary-600/30 border-t-primary-600 rounded-full animate-spin"></div>
                    <span>保存中</span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div class="flex justify-end">
            <button 
              class="btn-secondary"
              @click="previousQuestion"
              :disabled="currentStep <= 2"
            >
              上一题
            </button>
          </div>
        </div>

        <!-- 完成页面 -->
        <div v-else class="text-center">
          <div class="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-8">
            <svg class="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          
          <h1 class="text-4xl font-bold text-gray-900 mb-6">测评完成！</h1>
          <p class="text-lg text-gray-600 mb-8">正在分析你的性格类型...</p>
          
          <div class="flex justify-center">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
          </div>
        </div>
      </div>
    </main>

    <!-- 完成确认弹窗 -->
    <div v-if="showCompletionModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div class="bg-white rounded-3xl max-w-md w-full mx-4 overflow-hidden animate-scale-in">
        <!-- 弹窗头部 -->
        <div class="bg-gradient-to-r from-primary-500 to-secondary-500 text-white p-6 text-center">
          <div class="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </div>
          <h3 class="text-2xl font-bold mb-2">测评即将完成</h3>
          <p class="text-white/90">确认提交你的答案</p>
        </div>
        
        <!-- 弹窗内容 -->
        <div class="p-6">
          <div class="text-center mb-6">
            <p class="text-gray-700 mb-4">你已完成全部 {{ totalSteps }} 道题目</p>
            <div class="bg-green-50 border border-green-200 rounded-xl p-4">
              <div class="flex items-center justify-center gap-2 mb-2">
                <svg class="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                </svg>
                <span class="font-semibold text-green-800">准备生成专业报告</span>
              </div>
              <p class="text-sm text-green-700">基于你的答案生成个性化MBTI分析</p>
            </div>
          </div>
          
          <div class="flex flex-col gap-3">
            <button 
              @click="confirmSubmitTest" 
              class="w-full bg-gradient-to-r from-primary-600 to-secondary-600 text-white font-bold py-3 px-6 rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed relative"
              :disabled="isSaving"
            >
              <div class="flex items-center justify-center gap-2">
                <div v-if="isSaving" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>{{ isSaving ? '提交中...' : '确认提交，生成报告' }}</span>
              </div>
            </button>
            <button 
              @click="cancelSubmitTest" 
              class="w-full border-2 border-gray-300 text-gray-700 font-semibold py-3 px-6 rounded-xl hover:bg-gray-50 transition-colors"
            >
              再检查一遍
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { questions103, baseOptions } from '@/data/questions-93'
import { useEnhancedAssessmentStore } from '@/stores/enhancedAssessment'
import { useToast } from '@/composables/useToast'

const router = useRouter()

// 先初始化全局答题 store，再使用其属性
const store = useEnhancedAssessmentStore()
const toast = useToast()

// 从 store 获取会话信息
const { sessionId, userId, isSaving, isSessionInitializing, lastError } = store

// 完成确认弹窗状态
const showCompletionModal = ref(false)

// ========= 题目分组（3类 × 31题）========= 
// 仅供内部分组与后续拓展使用，UI保持无感切换；如需更改名称，仅修改此数组
const CATEGORY_SIZE = 31
const categoryNames = ref<string[]>(['基础偏好', '认知与思维', '情境与行为'])
const categoryIndex = computed(() => {
  const qIndex = Math.max(0, (currentStep.value - 2)) // 0-based题目索引
  return Math.min(categoryNames.value.length - 1, Math.floor(qIndex / CATEGORY_SIZE))
})
const currentCategoryName = computed(() => categoryNames.value[categoryIndex.value])
const categoryStep = computed(() => {
  if (currentStep.value <= 1) return 0
  const idx = currentStep.value - 2
  return (idx % CATEGORY_SIZE) + 1
})
const categoryProgress = computed(() => Math.round((categoryStep.value / CATEGORY_SIZE) * 100))

// 测试状态
const currentStep = ref(1)
const totalSteps = ref(store.totalQuestions + 1) // 1个介绍页 + 题目数
const selectedAnswer = ref<number | null>(null)

// 进度计算（总体，可保留备用）
const progress = computed(() => {
  if (currentStep.value === 1) return 0
  return Math.round(((currentStep.value - 1) / (totalSteps.value - 1)) * 100)
})

// 题库：把93条描述转为题目对象 + 通用选项（裁剪到映射题数）
const questions = ref(
  questions103.slice(0, store.totalQuestions).map((q, idx) => ({
    question: q,
    options: baseOptions,
    // 内部分组标签，不在UI展示；若未来需要按组统计或插入过渡，可直接复用
    category: categoryNames.value[Math.min(categoryNames.value.length - 1, Math.floor(idx / CATEGORY_SIZE))]
  }))
)

const currentQuestion = computed(() => {
  const questionIndex = currentStep.value - 2
  return questions.value[questionIndex] || questions.value[0]
})

const goBack = () => {
  router.push('/')
}

const startTest = async () => {
  try {
    await store.initializeSession()
    toast.success('测试会话初始化成功')
    currentStep.value = 2
  } catch (error) {
    console.error('初始化测试会话失败:', error)
    toast.error('初始化测试会话失败，请重试')
  }
}

const selectAnswer = (index: number) => {
  selectedAnswer.value = index
}

const nextQuestion = async () => {
  if (selectedAnswer.value === null) return
  
  try {
    // 使用新的 store 方法保存答案
    const success = await store.recordAnswer(selectedAnswer.value)
    
    if (success) {
      selectedAnswer.value = null
      
      if (currentStep.value === totalSteps.value) {
        // 显示完成确认弹窗
        showCompletionModal.value = true
      } else {
        // 继续下一题
        currentStep.value++
      }
    } else {
      // 保存失败，显示错误提示
      toast.error('保存答案失败，请重试')
    }
  } catch (error) {
    console.error('保存答案出错:', error)
    toast.error('保存答案出错，请重试')
  }
}

// 提交测试完成数据
const submitTestCompletion = async (): Promise<boolean> => {
  try {
    const success = await store.completeTest()
    if (success) {
      toast.success('测试完成，正在生成报告...')
      return true
    } else {
      toast.error('提交测试结果失败，请重试')
      return false
    }
  } catch (error) {
    console.error('提交测试完成数据失败:', error)
    toast.error('提交失败，请检查网络连接')
    return false
  }
}

// 确认提交测试
const confirmSubmitTest = async () => {
  const success = await submitTestCompletion()
  
  if (success) {
    showCompletionModal.value = false
    // 进入生成中转页
    router.push('/generating')
  } else {
    // 保持弹窗打开，让用户可以重试
    console.log('提交失败，保持弹窗打开')
  }
}

// 取消提交，返回最后一题
const cancelSubmitTest = () => {
  showCompletionModal.value = false
  // 可以允许用户重新检查最后一题
}

const previousQuestion = () => {
  if (currentStep.value > 2) {
    currentStep.value--
    // 回退一题时丢弃上一条答案
    store.answers.pop()
    selectedAnswer.value = null
  }
}

// 移除旧的初始化函数，使用 store 中的方法

// 组件初始化
onMounted(async () => {
  // store 会在组件初始化时自动进行初始化
  console.log('Test page mounted')
})

// 选择后自动进入下一题（100~250ms之间，确保视觉反馈但无卡顿）
watch(selectedAnswer, (val) => {
  if (val !== null) {
    setTimeout(() => {
      nextQuestion()
    }, 120)
  }
})
</script>