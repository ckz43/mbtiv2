import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { userAPI } from '@/services/api'

// Mock API
vi.mock('@/services/api', () => ({
  userAPI: {
    createUser: vi.fn(),
    getUser: vi.fn(),
    updateActiveTime: vi.fn()
  }
}))

describe('UserStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('initializeUser', () => {
    it('should create new user successfully', async () => {
      const mockUser = {
        id: 'test-user-id',
        deviceInfo: '{"userAgent": "test"}',
        ipAddress: '127.0.0.1',
        createdAt: '2024-01-01T00:00:00Z',
        lastActiveAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(userAPI.createUser).mockResolvedValue({
        data: mockUser,
        status: 201
      } as any)

      const store = useUserStore()
      await store.initializeUser()

      expect(userAPI.createUser).toHaveBeenCalled()
      expect(store.currentUser).toEqual(mockUser)
      expect(store.isInitialized).toBe(true)
    })

    it('should handle API errors gracefully', async () => {
      vi.mocked(userAPI.createUser).mockRejectedValue(new Error('API Error'))

      const store = useUserStore()
      await store.initializeUser()

      expect(store.error).toBe('创建用户失败')
      expect(store.isInitialized).toBe(false)
    })
  })

  describe('updateActiveTime', () => {
    it('should update active time successfully', async () => {
      const mockUser = {
        id: 'test-user-id',
        lastActiveAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(userAPI.updateActiveTime).mockResolvedValue({
        data: mockUser,
        status: 200
      } as any)

      const store = useUserStore()
      store.currentUser = mockUser as any

      await store.updateActiveTime()

      expect(userAPI.updateActiveTime).toHaveBeenCalledWith(mockUser.id)
      expect(store.currentUser.lastActiveAt).toBe(mockUser.lastActiveAt)
    })

    it('should handle update errors', async () => {
      vi.mocked(userAPI.updateActiveTime).mockRejectedValue(new Error('Update failed'))

      const store = useUserStore()
      store.currentUser = { id: 'test-user-id' } as any

      await store.updateActiveTime()

      expect(store.error).toBe('更新活跃时间失败')
    })

    it('should not update if no current user', async () => {
      const store = useUserStore()
      store.currentUser = null

      await store.updateActiveTime()

      expect(userAPI.updateActiveTime).not.toHaveBeenCalled()
    })
  })

  describe('startActivityTracking', () => {
    it('should start activity tracking', () => {
      const store = useUserStore()
      store.startActivityTracking()

      expect(store.activityInterval).toBeDefined()
      expect(store.isTrackingActivity).toBe(true)
    })

    it('should not start tracking if already tracking', () => {
      const store = useUserStore()
      store.isTrackingActivity = true
      const originalInterval = setInterval(() => {}, 1000)
      store.activityInterval = originalInterval

      store.startActivityTracking()

      expect(store.activityInterval).toBe(originalInterval)
    })
  })

  describe('stopActivityTracking', () => {
    it('should stop activity tracking', () => {
      const store = useUserStore()
      const mockInterval = setInterval(() => {}, 1000)
      store.activityInterval = mockInterval
      store.isTrackingActivity = true

      store.stopActivityTracking()

      expect(store.activityInterval).toBeNull()
      expect(store.isTrackingActivity).toBe(false)
    })
  })

  describe('handleVisibilityChange', () => {
    it('should update active time when page becomes visible', async () => {
      const store = useUserStore()
      store.currentUser = { id: 'test-user-id' } as any
      
      vi.mocked(userAPI.updateActiveTime).mockResolvedValue({
        data: { id: 'test-user-id', lastActiveAt: '2024-01-01T00:00:00Z' },
        status: 200
      } as any)

      // Simulate page becoming visible
      Object.defineProperty(document, 'hidden', {
        value: false,
        writable: true
      })

      store.handleVisibilityChange()

      expect(userAPI.updateActiveTime).toHaveBeenCalled()
    })

    it('should not update if page is hidden', async () => {
      const store = useUserStore()
      store.currentUser = { id: 'test-user-id' } as any

      // Simulate page becoming hidden
      Object.defineProperty(document, 'hidden', {
        value: true,
        writable: true
      })

      store.handleVisibilityChange()

      expect(userAPI.updateActiveTime).not.toHaveBeenCalled()
    })
  })

  describe('computed properties', () => {
    it('should return correct user ID', () => {
      const store = useUserStore()
      store.currentUser = { id: 'test-user-id' } as any

      expect(store.userId).toBe('test-user-id')
    })

    it('should return null user ID when no user', () => {
      const store = useUserStore()
      store.currentUser = null

      expect(store.userId).toBeNull()
    })

    it('should return correct device info', () => {
      const store = useUserStore()
      store.currentUser = { deviceInfo: '{"userAgent": "test"}' } as any

      expect(store.deviceInfo).toEqual({ userAgent: 'test' })
    })

    it('should return empty object for invalid device info', () => {
      const store = useUserStore()
      store.currentUser = { deviceInfo: 'invalid-json' } as any

      expect(store.deviceInfo).toEqual({})
    })
  })

  describe('error handling', () => {
    it('should clear error after timeout', async () => {
      vi.useFakeTimers()
      
      const store = useUserStore()
      store.error = 'Test error'

      store.clearErrorAfterTimeout()

      vi.advanceTimersByTime(5000)
      await vi.runAllTimersAsync()

      expect(store.error).toBeNull()
      
      vi.useRealTimers()
    })
  })
})
