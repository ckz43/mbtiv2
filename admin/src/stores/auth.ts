import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface AdminUser {
  id: string
  username: string
  role: 'super_admin' | 'admin' | 'operator'
  permissions: string[]
  lastLoginAt: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AdminUser | null>(null)
  const token = ref<string>('')

  const isAuthenticated = computed(() => !!token.value)
  const userRole = computed(() => user.value?.role)
  const userPermissions = computed(() => user.value?.permissions || [])

  // 登录
  const login = async (username: string, password: string) => {
    try {
      // TODO: 实现真实的登录API调用
      console.log('登录:', username, password)
      
      // 模拟登录成功
      const mockUser: AdminUser = {
        id: '1',
        username,
        role: 'admin',
        permissions: ['users:read', 'tests:read', 'payments:read', 'analytics:read'],
        lastLoginAt: new Date().toISOString()
      }
      
      user.value = mockUser
      token.value = 'mock-jwt-token'
      
      // 保存到localStorage
      localStorage.setItem('admin_token', token.value)
      localStorage.setItem('admin_user', JSON.stringify(mockUser))
      
      return { success: true }
    } catch (error: any) {
      console.error('登录失败:', error)
      return { success: false, error: error.message }
    }
  }

  // 登出
  const logout = () => {
    user.value = null
    token.value = ''
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
  }

  // 初始化认证状态
  const initAuth = () => {
    const savedToken = localStorage.getItem('admin_token')
    const savedUser = localStorage.getItem('admin_user')
    
    if (savedToken && savedUser) {
      token.value = savedToken
      user.value = JSON.parse(savedUser)
    }
  }

  // 检查权限
  const hasPermission = (permission: string) => {
    if (!user.value) return false
    if (user.value.role === 'super_admin') return true
    return userPermissions.value.includes(permission)
  }

  return {
    user,
    token,
    isAuthenticated,
    userRole,
    userPermissions,
    login,
    logout,
    initAuth,
    hasPermission
  }
})
