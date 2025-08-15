import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import Test from '@/views/Test.vue'
import { useTestStore } from '@/stores/testStore'
import { useUserStore } from '@/stores/userStore'

// Mock API calls
vi.mock('@/services/api', () => ({
  testAPI: {
    startTest: vi.fn(),
    saveAnswers: vi.fn(),
    completeTest: vi.fn(),
    getSession: vi.fn()
  },
  userAPI: {
    updateActiveTime: vi.fn()
  }
}))

describe('Test.vue', () => {
  let wrapper: any
  let testStore: any
  let userStore: any

  beforeEach(() => {
    const pinia = createPinia()
    wrapper = mount(Test, {
      global: {
        plugins: [pinia],
        stubs: {
          'router-link': true,
          'router-view': true
        }
      }
    })
    
    testStore = useTestStore()
    userStore = useUserStore()
  })

  it('should render test interface correctly', () => {
    expect(wrapper.find('.test-container').exists()).toBe(true)
    expect(wrapper.find('.question-container').exists()).toBe(true)
    expect(wrapper.find('.options-container').exists()).toBe(true)
    expect(wrapper.find('.progress-bar').exists()).toBe(true)
  })

  it('should show loading state initially', () => {
    testStore.isLoading = true
    wrapper.vm.$nextTick()
    
    expect(wrapper.find('.loading-spinner').exists()).toBe(true)
    expect(wrapper.find('.question-container').isVisible()).toBe(false)
  })

  it('should display current question and options', async () => {
    testStore.currentQuestion = {
      id: 1,
      text: 'Test question?',
      options: [
        { id: 1, text: 'Option A' },
        { id: 2, text: 'Option B' }
      ]
    }
    testStore.currentQuestionIndex = 0
    testStore.totalQuestions = 10
    
    await wrapper.vm.$nextTick()
    
    expect(wrapper.find('.question-text').text()).toContain('Test question?')
    expect(wrapper.findAll('.option-button')).toHaveLength(2)
    expect(wrapper.find('.option-button').text()).toContain('Option A')
  })

  it('should handle option selection', async () => {
    testStore.currentQuestion = {
      id: 1,
      text: 'Test question?',
      options: [
        { id: 1, text: 'Option A' },
        { id: 2, text: 'Option B' }
      ]
    }
    testStore.currentQuestionIndex = 0
    
    await wrapper.vm.$nextTick()
    
    const firstOption = wrapper.findAll('.option-button')[0]
    await firstOption.trigger('click')
    
    expect(testStore.recordAnswer).toHaveBeenCalledWith(0, 0)
  })

  it('should show progress correctly', async () => {
    testStore.currentQuestionIndex = 5
    testStore.totalQuestions = 20
    
    await wrapper.vm.$nextTick()
    
    const progressBar = wrapper.find('.progress-bar')
    expect(progressBar.attributes('style')).toContain('width: 25%')
  })

  it('should handle test completion', async () => {
    testStore.currentQuestionIndex = 19
    testStore.totalQuestions = 20
    testStore.currentQuestion = {
      id: 20,
      text: 'Last question?',
      options: [
        { id: 1, text: 'Option A' },
        { id: 2, text: 'Option B' }
      ]
    }
    
    await wrapper.vm.$nextTick()
    
    const lastOption = wrapper.findAll('.option-button')[0]
    await lastOption.trigger('click')
    
    expect(testStore.completeTest).toHaveBeenCalled()
  })

  it('should show error message when API fails', async () => {
    testStore.error = 'Failed to load questions'
    
    await wrapper.vm.$nextTick()
    
    expect(wrapper.find('.error-message').text()).toContain('Failed to load questions')
  })

  it('should update user activity on mount', () => {
    expect(userStore.updateActiveTime).toHaveBeenCalled()
  })

  it('should handle navigation buttons correctly', async () => {
    testStore.currentQuestionIndex = 5
    testStore.totalQuestions = 20
    
    await wrapper.vm.$nextTick()
    
    const prevButton = wrapper.find('.prev-button')
    const nextButton = wrapper.find('.next-button')
    
    expect(prevButton.exists()).toBe(true)
    expect(nextButton.exists()).toBe(true)
    
    await prevButton.trigger('click')
    expect(testStore.previousQuestion).toHaveBeenCalled()
    
    await nextButton.trigger('click')
    expect(testStore.nextQuestion).toHaveBeenCalled()
  })

  it('should disable navigation when appropriate', async () => {
    testStore.currentQuestionIndex = 0
    testStore.totalQuestions = 20
    
    await wrapper.vm.$nextTick()
    
    const prevButton = wrapper.find('.prev-button')
    expect(prevButton.attributes('disabled')).toBeDefined()
    
    testStore.currentQuestionIndex = 19
    await wrapper.vm.$nextTick()
    
    const nextButton = wrapper.find('.next-button')
    expect(nextButton.attributes('disabled')).toBeDefined()
  })

  it('should show completion message on last question', async () => {
    testStore.currentQuestionIndex = 19
    testStore.totalQuestions = 20
    
    await wrapper.vm.$nextTick()
    
    expect(wrapper.find('.completion-message').exists()).toBe(true)
    expect(wrapper.find('.completion-message').text()).toContain('最后一题')
  })
})
