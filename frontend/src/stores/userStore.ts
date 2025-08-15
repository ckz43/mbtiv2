import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userAPI } from '@/services/api'
import type { User, DeviceInfo, StandardAPIResponse } from '@/types'


export const useUserStore = defineStore('user', () => {
  // 状态
  const currentUser = ref<User | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const isInitialized = ref(false)

  // 计算属性
  const userId = computed(() => currentUser.value?.id)
  const isActive = computed(() => currentUser.value?.status === 'active')

  // 获取设备信息
  const getDeviceInfo = (): DeviceInfo => {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      isMobile: /Mobi|Android/i.test(navigator.userAgent),
      isWeChat: /MicroMessenger/i.test(navigator.userAgent)
    }
  }

  // 生成用户指纹（基于设备信息的唯一标识）
  const generateUserFingerprint = (): string => {
    const deviceInfo = getDeviceInfo()
    const fingerprint = btoa(
      `${deviceInfo.userAgent}-${deviceInfo.platform}-${Date.now()}`
    ).substring(0, 32)
    return fingerprint
  }

  // 初始化用户（应用启动时调用）
  const initializeUser = async (): Promise<User | null> => {
    if (isInitialized.value && currentUser.value) {
      return currentUser.value
    }

    try {
      isLoading.value = true
      error.value = null

      // 尝试从设备指纹或其他方式恢复用户
      // 如果没有现有用户，创建新用户
      const user = await createNewUser()
      
      isInitialized.value = true
      return user
    } catch (err: any) {
      error.value = err.message || '初始化用户失败'
      isInitialized.value = true
      return null
    } finally {
      isLoading.value = false
    }
  }

  // 创建新用户（每次访问都创建，确保数据库追踪）
  const createNewUser = async (): Promise<User | null> => {
    try {
      isLoading.value = true
      error.value = null

      const deviceInfo = getDeviceInfo()
      const response = await userAPI.createUser(deviceInfo)

      if (response.data) {
        currentUser.value = response.data
        // 立即更新用户活跃状态到数据库
        await updateLastActiveInDB()
        return response.data
      } else {
        error.value = '创建用户失败'
        return null
      }
    } catch (err: any) {
      error.value = err.message || '创建用户失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  // 通过ID获取用户（用于会话恢复）
  const getUserById = async (id: string): Promise<User | null> => {
    try {
      isLoading.value = true
      error.value = null

      const response = await userAPI.getUser(id)

      if (response.data) {
        currentUser.value = response.data
        return response.data
      } else {
        error.value = '用户不存在'
        return null
      }
    } catch (err: any) {
      error.value = err.message || '获取用户失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  // 实时更新用户活跃状态到数据库
  const updateLastActiveInDB = async (): Promise<boolean> => {
    if (!currentUser.value) return false

    try {
      // 注意：userAPI中没有updateLastActive方法，需要实现或使用其他方式
      // 暂时使用更新时间代替
      currentUser.value.lastActiveAt = new Date().toISOString()
      return true
      // TODO: 实现 userAPI.updateLastActive 方法
    } catch (err) {
      console.error('更新用户活跃状态失败:', err)
      return false
    }
  }

  // 定时更新活跃状态（每5分钟）
  let activityInterval: number | null = null
  const startActivityTracking = () => {
    // 清除之前的定时器
    if (activityInterval) {
      clearInterval(activityInterval)
    }

    // 每5分钟更新一次活跃状态
    activityInterval = setInterval(async () => {
      if (currentUser.value) {
        await updateLastActiveInDB()
      }
    }, 5 * 60 * 1000) // 5分钟

    // 页面可见性变化时更新
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && currentUser.value) {
        updateLastActiveInDB()
      }
    })
  }

  // 停止活跃状态跟踪
  const stopActivityTracking = () => {
    if (activityInterval) {
      clearInterval(activityInterval)
      activityInterval = null
    }
  }

  // 刷新用户数据（从数据库重新获取）
  const refreshUser = async (): Promise<User | null> => {
    if (!currentUser.value) return null
    
    return await getUserById(currentUser.value.id)
  }

  // 清除用户状态（登出）
  const clearUser = () => {
    currentUser.value = null
    isInitialized.value = false
    error.value = null
    stopActivityTracking()
  }

  return {
    // 状态
    currentUser,
    isLoading,
    error,
    isInitialized,
    
    // 计算属性
    userId,
    isActive,
    
    // 方法
    initializeUser,
    createNewUser,
    getUserById,
    updateLastActiveInDB,
    startActivityTracking,
    stopActivityTracking,
    refreshUser,
    clearUser,
    getDeviceInfo,
    generateUserFingerprint
  }
})

