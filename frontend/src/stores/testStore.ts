import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { testAPI } from '@/services/api'
import type { TestSession, TestResult, Question, StandardAPIResponse } from '@/types'
import { useUserStore } from './userStore'


export const useTestStore = defineStore('test', () => {
  // 状态
  const currentSession = ref<TestSession | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const isSaving = ref(false)
  const lastSavedAt = ref<Date | null>(null)

  // 计算属性
  const sessionId = computed(() => currentSession.value?.id)
  const isCompleted = computed(() => currentSession.value?.status === 'completed')
  const totalQuestions = computed(() => 93) // MBTI 93题版本
  const answers = computed(() => currentSession.value?.answers || [])
  const currentQuestionIndex = computed(() => answers.value.length)
  const progress = computed(() => {
    if (totalQuestions.value === 0) return 0
    return Math.round((answers.value.length / totalQuestions.value) * 100)
  })
  const canCompleteTest = computed(() => answers.value.length >= totalQuestions.value)
  const hasUnsavedChanges = computed(() => {
    if (!currentSession.value || !lastSavedAt.value) return false
    return new Date(currentSession.value.updatedAt || 0) > lastSavedAt.value
  })

  // 开始新测试
  const startTest = async (): Promise<boolean> => {
    const userStore = useUserStore()
    
    try {
      isLoading.value = true
      error.value = null
      
      // 确保有用户
      if (!userStore.currentUser) {
        await userStore.initializeUser()
      }
      
      if (!userStore.currentUser) {
        error.value = '用户初始化失败'
        return false
      }
      
      const response = await testAPI.startTest(userStore.currentUser!.id)
      
      if (response.data) {
        currentSession.value = response.data
        lastSavedAt.value = new Date()
        return true
      } else {
        error.value = '开始测试失败'
        return false
      }
    } catch (err: any) {
      error.value = err.message || '开始测试失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  // 记录答案（实时保存到数据库）
  const recordAnswer = async (questionIndex: number, answerIndex: number): Promise<boolean> => {
    if (!currentSession.value) {
      error.value = '测试会话不存在'
      return false
    }

    try {
      isSaving.value = true
      error.value = null

      // 直接保存到数据库
      // 注意：testAPI中没有saveAnswer方法，使用saveAnswers代替
      const answers = [...(currentSession.value.answers || [])]
      answers[questionIndex] = answerIndex
      const response = await testAPI.saveAnswers(currentSession.value!.id, answers)

      if (response.data) {
        // 更新本地会话状态
        currentSession.value = response.data
        lastSavedAt.value = new Date()
        return true
      } else {
        error.value = '保存答案失败'
        return false
      }
    } catch (err: any) {
      error.value = err.message || '保存答案失败'
      return false
    } finally {
      isSaving.value = false
    }
  }

  // 批量保存答案（用于断网恢复等场景）
  const saveAnswersBatch = async (answers: number[]): Promise<boolean> => {
    if (!currentSession.value) {
      error.value = '测试会话不存在'
      return false
    }

    try {
      isSaving.value = true
      error.value = null

      const response = await testAPI.saveAnswers(currentSession.value!.id, answers)

      if (response.data) {
        currentSession.value = response.data
        lastSavedAt.value = new Date()
        return true
      } else {
        error.value = '批量保存答案失败'
        return false
      }
    } catch (err: any) {
      error.value = err.message || '批量保存答案失败'
      return false
    } finally {
      isSaving.value = false
    }
  }

  // 完成测试（基于数据库中的答案）
  const completeTest = async (): Promise<boolean> => {
    if (!currentSession.value) {
      error.value = '测试会话不存在'
      return false
    }

    if (!canCompleteTest.value) {
      error.value = '测试尚未完成所有题目'
      return false
    }

    try {
      isLoading.value = true
      error.value = null

      // 调用后端API完成测试，后端会计算结果
      // 注意：需要根据实际API调整参数
      const answers = currentSession.value.answers || []
      const response = await testAPI.completeTest(currentSession.value!.id, answers, {})

      if (response.data) {
        currentSession.value = response.data
        lastSavedAt.value = new Date()
        return true
      } else {
        error.value = '完成测试失败'
        return false
      }
    } catch (err: any) {
      error.value = err.message || '完成测试失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  // 获取测试会话（从数据库）
  const getSession = async (sessionId: string): Promise<TestSession | null> => {
    try {
      isLoading.value = true
      error.value = null

      const response = await testAPI.getSession(sessionId)
      
      if (response.data) {
        currentSession.value = response.data
        lastSavedAt.value = new Date()
        return response.data
      } else {
        error.value = '获取测试会话失败'
        return null
      }
    } catch (err: any) {
      error.value = err.message || '获取测试会话失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  // 刷新当前会话状态（从数据库重新获取）
  const refreshSession = async (): Promise<boolean> => {
    if (!currentSession.value) return false
    
    const session = await getSession(currentSession.value.id)
    return session !== null
  }

  // 重置测试状态
  const resetTest = () => {
    currentSession.value = null
    error.value = null
    lastSavedAt.value = null
  }

  // 获取当前题目（如果需要显示题目）
  const getCurrentQuestion = (questionIndex: number): Question | null => {
    // 这里可以从API获取题目，或者从本地题目数据获取
    // 实际实现时需要导入题目数据
    return null
  }

  return {
    // 状态
    currentSession,
    isLoading,
    error,
    isSaving,
    lastSavedAt,
    
    // 计算属性
    sessionId,
    isCompleted,
    totalQuestions,
    answers,
    currentQuestionIndex,
    progress,
    canCompleteTest,
    hasUnsavedChanges,
    
    // 方法
    startTest,
    recordAnswer,
    saveAnswersBatch,
    completeTest,
    getSession,
    refreshSession,
    resetTest,
    getCurrentQuestion
  }
})
