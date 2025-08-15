/**
 * 数据同步工具 - 确保所有数据实时写入数据库
 * 不允许任何数据存储在本地
 */

import { useUserStore } from '@/stores/userStore'
import { useTestStore } from '@/stores/testStore'
import { usePaymentStore } from '@/stores/paymentStore'

export interface SyncStatus {
  isOnline: boolean
  lastSyncAt: Date | null
  pendingOperations: number
  errors: string[]
}

class DataSyncManager {
  private isOnline = navigator.onLine
  private syncStatus: SyncStatus = {
    isOnline: true,
    lastSyncAt: null,
    pendingOperations: 0,
    errors: []
  }

  constructor() {
    this.initializeNetworkMonitoring()
  }

  // 初始化网络监控
  private initializeNetworkMonitoring() {
    window.addEventListener('online', () => {
      this.isOnline = true
      this.syncStatus.isOnline = true
      console.log('网络已连接，开始同步数据')
      this.performFullSync()
    })

    window.addEventListener('offline', () => {
      this.isOnline = false
      this.syncStatus.isOnline = false
      console.warn('网络已断开，数据同步暂停')
    })
  }

  // 执行完整同步
  async performFullSync(): Promise<boolean> {
    if (!this.isOnline) {
      console.warn('网络离线，无法同步数据')
      return false
    }

    try {
      this.syncStatus.pendingOperations = 3
      this.syncStatus.errors = []

      const userStore = useUserStore()
      const testStore = useTestStore()
      const paymentStore = usePaymentStore()

      // 同步用户状态
      if (userStore.currentUser) {
        await userStore.updateLastActiveInDB()
        console.log('用户状态同步完成')
      }

      // 同步测试状态
      if (testStore.currentSession) {
        await testStore.refreshSession()
        console.log('测试状态同步完成')
      }

      // 同步支付状态
      if (paymentStore.currentOrder && testStore.sessionId) {
        await paymentStore.refreshPaymentStatus(testStore.sessionId)
        console.log('支付状态同步完成')
      }

      this.syncStatus.lastSyncAt = new Date()
      this.syncStatus.pendingOperations = 0
      return true
    } catch (error: any) {
      console.error('数据同步失败:', error)
      this.syncStatus.errors.push(error.message || '同步失败')
      this.syncStatus.pendingOperations = 0
      return false
    }
  }

  // 强制刷新所有数据（从数据库重新获取）
  async forceRefreshAllData(): Promise<boolean> {
    if (!this.isOnline) {
      console.warn('网络离线，无法刷新数据')
      return false
    }

    try {
      const userStore = useUserStore()
      const testStore = useTestStore()
      const paymentStore = usePaymentStore()

      // 刷新用户数据
      if (userStore.currentUser) {
        await userStore.refreshUser()
      }

      // 刷新测试数据
      if (testStore.currentSession) {
        await testStore.refreshSession()
      }

      // 刷新支付数据
      if (paymentStore.currentOrder) {
        await paymentStore.getPaymentOrder(paymentStore.currentOrder.id)
      }

      this.syncStatus.lastSyncAt = new Date()
      console.log('所有数据强制刷新完成')
      return true
    } catch (error: any) {
      console.error('强制刷新数据失败:', error)
      this.syncStatus.errors.push(error.message || '刷新失败')
      return false
    }
  }

  // 验证数据一致性
  async validateDataConsistency(): Promise<{
    isConsistent: boolean
    issues: string[]
  }> {
    const issues: string[] = []

    try {
      const userStore = useUserStore()
      const testStore = useTestStore()
      const paymentStore = usePaymentStore()

      // 检查用户状态一致性
      if (userStore.currentUser) {
        const freshUser = await userStore.refreshUser()
        if (!freshUser) {
          issues.push('用户数据不一致：无法从数据库获取用户信息')
        }
      }

      // 检查测试状态一致性
      if (testStore.currentSession) {
        const freshSession = await testStore.getSession(testStore.currentSession.id)
        if (!freshSession) {
          issues.push('测试数据不一致：无法从数据库获取测试会话')
        } else if (freshSession.updatedAt !== testStore.currentSession.updatedAt) {
          issues.push('测试数据不一致：本地数据与数据库不同步')
        }
      }

      // 检查支付状态一致性
      if (paymentStore.currentOrder && testStore.sessionId) {
        const paymentStatus = await paymentStore.checkPaymentStatus(testStore.sessionId)
        // 这里可以添加更具体的一致性检查
      }

      return {
        isConsistent: issues.length === 0,
        issues
      }
    } catch (error: any) {
      issues.push(`数据一致性检查失败: ${error.message}`)
      return {
        isConsistent: false,
        issues
      }
    }
  }

  // 获取同步状态
  getSyncStatus(): SyncStatus {
    return { ...this.syncStatus }
  }

  // 清除错误
  clearErrors() {
    this.syncStatus.errors = []
  }

  // 检查是否有未保存的数据
  hasUnsavedData(): boolean {
    const testStore = useTestStore()
    return testStore.hasUnsavedChanges
  }

  // 启动定期同步（每30秒检查一次）
  startPeriodicSync() {
    setInterval(async () => {
      if (this.isOnline && !this.hasUnsavedData()) {
        await this.performFullSync()
      }
    }, 30000) // 30秒
  }
}

// 创建全局实例
export const dataSyncManager = new DataSyncManager()

// 页面加载时启动定期同步
if (typeof window !== 'undefined') {
  dataSyncManager.startPeriodicSync()
}

// 导出工具函数
export const syncUtils = {
  // 确保操作后立即同步
  async ensureSync<T>(operation: () => Promise<T>): Promise<T> {
    const result = await operation()
    
    // 操作完成后立即同步
    setTimeout(() => {
      dataSyncManager.performFullSync()
    }, 100)
    
    return result
  },

  // 检查网络状态
  isOnline(): boolean {
    return navigator.onLine
  },

  // 等待网络恢复
  async waitForOnline(timeout = 10000): Promise<boolean> {
    if (navigator.onLine) return true

    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        window.removeEventListener('online', onlineHandler)
        resolve(false)
      }, timeout)

      const onlineHandler = () => {
        clearTimeout(timeoutId)
        window.removeEventListener('online', onlineHandler)
        resolve(true)
      }

      window.addEventListener('online', onlineHandler)
    })
  },

  // 数据库优先原则：所有读取都从API获取
  async readFromDatabase<T>(apiCall: () => Promise<T>): Promise<T> {
    if (!navigator.onLine) {
      throw new Error('网络离线，无法从数据库读取数据')
    }
    return await apiCall()
  }
}
