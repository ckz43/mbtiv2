<template>
  <div class="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4">
    <div class="max-w-4xl mx-auto">
      <!-- 页面标题 -->
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-800 mb-2">网络状态监控</h1>
        <p class="text-gray-600">实时监控网络状态和数据同步情况</p>
      </div>

      <!-- 网络状态卡片 -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <!-- 网络连接状态 -->
        <div class="bg-white rounded-xl shadow-lg p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-800">网络连接</h3>
            <div :class="isOnline ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'" 
                 class="px-3 py-1 rounded-full text-sm font-medium">
              {{ isOnline ? '在线' : '离线' }}
            </div>
          </div>
          <div class="flex items-center">
            <div :class="isOnline ? 'bg-green-500' : 'bg-red-500'" 
                 class="w-4 h-4 rounded-full mr-3"></div>
            <span class="text-gray-600">
              {{ isOnline ? '网络连接正常' : '网络连接断开' }}
            </span>
          </div>
        </div>

        <!-- 服务器状态 -->
        <div class="bg-white rounded-xl shadow-lg p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-800">服务器状态</h3>
            <div :class="isServerAvailable ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'" 
                 class="px-3 py-1 rounded-full text-sm font-medium">
              {{ isServerAvailable ? '可用' : '不可用' }}
            </div>
          </div>
          <div class="flex items-center">
            <div :class="isServerAvailable ? 'bg-green-500' : 'bg-red-500'" 
                 class="w-4 h-4 rounded-full mr-3"></div>
            <span class="text-gray-600">
              {{ isServerAvailable ? '服务器响应正常' : '服务器无响应' }}
            </span>
          </div>
          <div class="mt-2 text-sm text-gray-500">
            延迟: {{ latency }}ms
          </div>
        </div>

        <!-- 离线数据状态 -->
        <div class="bg-white rounded-xl shadow-lg p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-800">离线数据</h3>
            <div :class="offlineDataCount > 0 ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'" 
                 class="px-3 py-1 rounded-full text-sm font-medium">
              {{ offlineDataCount }} 条待同步
            </div>
          </div>
          <div class="flex items-center">
            <div :class="offlineDataCount > 0 ? 'bg-yellow-500' : 'bg-green-500'" 
                 class="w-4 h-4 rounded-full mr-3"></div>
            <span class="text-gray-600">
              {{ offlineDataCount > 0 ? `${offlineDataCount} 条数据待同步` : '所有数据已同步' }}
            </span>
          </div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <button @click="checkServerHealth" 
                class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors">
          检查服务器状态
        </button>
        <button @click="simulateOfflineData" 
                class="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg transition-colors">
          模拟离线数据
        </button>
        <button @click="syncOfflineData" 
                :disabled="!isOnline || !isServerAvailable || offlineDataCount === 0"
                class="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors">
          手动同步数据
        </button>
        <button @click="clearOfflineData" 
                :disabled="offlineDataCount === 0"
                class="bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors">
          清除离线数据
        </button>
      </div>

      <!-- 网络事件日志 -->
      <div class="bg-white rounded-xl shadow-lg p-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-4">网络事件日志</h3>
        <div class="max-h-64 overflow-y-auto space-y-2">
          <div v-for="log in networkLogs" :key="log.id" 
               class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center">
              <div :class="getLogTypeColor(log.type)" 
                   class="w-3 h-3 rounded-full mr-3"></div>
              <span class="text-sm text-gray-700">{{ log.message }}</span>
            </div>
            <span class="text-xs text-gray-500">{{ formatTime(log.timestamp) }}</span>
          </div>
        </div>
        <div v-if="networkLogs.length === 0" class="text-center py-8 text-gray-500">
          暂无网络事件记录
        </div>
      </div>

      <!-- 数据统计 -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <div class="bg-white rounded-xl shadow-lg p-6">
          <h4 class="text-lg font-semibold text-gray-800 mb-2">总请求数</h4>
          <div class="text-3xl font-bold text-blue-600">{{ stats.totalRequests }}</div>
        </div>
        <div class="bg-white rounded-xl shadow-lg p-6">
          <h4 class="text-lg font-semibold text-gray-800 mb-2">成功请求</h4>
          <div class="text-3xl font-bold text-green-600">{{ stats.successfulRequests }}</div>
        </div>
        <div class="bg-white rounded-xl shadow-lg p-6">
          <h4 class="text-lg font-semibold text-gray-800 mb-2">失败请求</h4>
          <div class="text-3xl font-bold text-red-600">{{ stats.failedRequests }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { getHealthCheckUrl } from '@/config'

// 网络状态
const isOnline = ref(navigator.onLine)
const isServerAvailable = ref(true)
const latency = ref(0)
const offlineDataCount = ref(0)

// 网络日志
const networkLogs = ref<Array<{
  id: number
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
  timestamp: number
}>>([])

// 统计数据
const stats = ref({
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0
})

let logId = 1

// 添加日志
const addLog = (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
  networkLogs.value.unshift({
    id: logId++,
    type,
    message,
    timestamp: Date.now()
  })
  
  // 限制日志数量
  if (networkLogs.value.length > 50) {
    networkLogs.value = networkLogs.value.slice(0, 50)
  }
}

// 检查服务器健康状态
const checkServerHealth = async () => {
  const startTime = Date.now()
  stats.value.totalRequests++
  
  try {
    addLog('info', '正在检查服务器状态...')
    
    const response = await fetch(getHealthCheckUrl(), {
      method: 'GET',
      signal: AbortSignal.timeout(5000)
    })
    
    latency.value = Date.now() - startTime
    isServerAvailable.value = response.ok
    
    if (response.ok) {
      stats.value.successfulRequests++
      addLog('success', `服务器健康检查成功 (延迟: ${latency.value}ms)`)
    } else {
      stats.value.failedRequests++
      addLog('error', `服务器响应异常: ${response.status}`)
    }
  } catch (error) {
    latency.value = Date.now() - startTime
    isServerAvailable.value = false
    stats.value.failedRequests++
    addLog('error', `服务器连接失败: ${error instanceof Error ? error.message : '未知错误'}`)
  }
}

// 模拟离线数据
const simulateOfflineData = () => {
  const mockData = {
    timestamp: Date.now(),
    userId: 'test_user_' + Date.now(),
    userInfo: {
      user_id: 'test_user_' + Date.now(),
      registration_source: 'direct',
      device_info: { os: 'test' },
      status: 1
    },
    behavior: {
      event_type: 'test_event',
      event_category: 'test',
      event_action: 'simulate_offline',
      timestamp: Date.now()
    }
  }
  
  const existingData = JSON.parse(localStorage.getItem('mbti_offline_data') || '[]')
  existingData.push(mockData)
  localStorage.setItem('mbti_offline_data', JSON.stringify(existingData))
  
  updateOfflineDataCount()
  addLog('warning', '已添加模拟离线数据')
}

// 同步离线数据
const syncOfflineData = async () => {
  if (!isOnline.value || !isServerAvailable.value) {
    addLog('error', '无法同步：网络不可用或服务器离线')
    return
  }

  try {
    const offlineData = JSON.parse(localStorage.getItem('mbti_offline_data') || '[]')
    if (offlineData.length === 0) {
      addLog('info', '没有需要同步的离线数据')
      return
    }

    addLog('info', `开始同步 ${offlineData.length} 条离线数据...`)
    
    let syncCount = 0
    for (const data of offlineData) {
      try {
        // 模拟API调用
        await new Promise(resolve => setTimeout(resolve, 100))
        syncCount++
        stats.value.totalRequests++
        stats.value.successfulRequests++
      } catch (error) {
        stats.value.totalRequests++
        stats.value.failedRequests++
        addLog('error', `同步数据失败: ${error instanceof Error ? error.message : '未知错误'}`)
      }
    }

    // 清除已同步的数据
    localStorage.removeItem('mbti_offline_data')
    updateOfflineDataCount()
    addLog('success', `成功同步 ${syncCount} 条离线数据`)
    
  } catch (error) {
    addLog('error', `同步离线数据失败: ${error instanceof Error ? error.message : '未知错误'}`)
  }
}

// 清除离线数据
const clearOfflineData = () => {
  localStorage.removeItem('mbti_offline_data')
  updateOfflineDataCount()
  addLog('warning', '已清除所有离线数据')
}

// 更新离线数据计数
const updateOfflineDataCount = () => {
  const offlineData = JSON.parse(localStorage.getItem('mbti_offline_data') || '[]')
  offlineDataCount.value = offlineData.length
}

// 获取日志类型颜色
const getLogTypeColor = (type: string) => {
  switch (type) {
    case 'success': return 'bg-green-500'
    case 'error': return 'bg-red-500'
    case 'warning': return 'bg-yellow-500'
    case 'info': return 'bg-blue-500'
    default: return 'bg-gray-500'
  }
}

// 格式化时间
const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleTimeString()
}

// 网络状态监听
const handleOnline = () => {
  isOnline.value = true
  addLog('success', '网络连接已恢复')
  // 自动同步离线数据
  if (offlineDataCount.value > 0) {
    syncOfflineData()
  }
}

const handleOffline = () => {
  isOnline.value = false
  addLog('error', '网络连接断开')
}

// 定期检查服务器状态
let healthCheckInterval: number

onMounted(() => {
  // 初始化
  updateOfflineDataCount()
  checkServerHealth()
  
  // 监听网络状态
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  
  // 定期健康检查
  healthCheckInterval = setInterval(checkServerHealth, 30000) // 每30秒检查一次
  
  addLog('info', '网络状态监控已启动')
})

onUnmounted(() => {
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
  
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval)
  }
})
</script>
