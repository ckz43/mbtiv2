<template>
  <div class="users-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="card-title">用户管理</span>
          <div class="header-actions">
            <el-input
              v-model="searchQuery"
              placeholder="搜索用户..."
              style="width: 200px"
              prefix-icon="Search"
              clearable
              @input="handleSearch"
            />
            <el-button type="primary" @click="refreshData">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </div>
      </template>

      <!-- 筛选条件 -->
      <div class="filters">
        <el-form :model="filters" :inline="true">
          <el-form-item label="注册时间">
            <el-date-picker
              v-model="filters.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              @change="handleFilter"
            />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="filters.status" placeholder="选择状态" @change="handleFilter">
              <el-option label="全部" value="" />
              <el-option label="活跃" value="active" />
              <el-option label="非活跃" value="inactive" />
            </el-select>
          </el-form-item>
          <el-form-item label="设备类型">
            <el-select v-model="filters.deviceType" placeholder="选择设备" @change="handleFilter">
              <el-option label="全部" value="" />
              <el-option label="移动端" value="mobile" />
              <el-option label="桌面端" value="desktop" />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <!-- 用户表格 -->
      <el-table
        :data="users"
        :loading="loading"
        stripe
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        
        <el-table-column prop="id" label="用户ID" width="120">
          <template #default="{ row }">
            <el-tooltip :content="row.id" placement="top">
              <span class="user-id">{{ row.id.slice(0, 8) }}...</span>
            </el-tooltip>
          </template>
        </el-table-column>
        
        <el-table-column label="用户信息" width="200">
          <template #default="{ row }">
            <div class="user-info">
              <el-avatar :size="32">
                {{ row.id.charAt(0).toUpperCase() }}
              </el-avatar>
              <div class="user-details">
                <div class="user-name">用户{{ row.id.slice(-4) }}</div>
                <div class="user-device">{{ getDeviceInfo(row.deviceInfo) }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '活跃' : '非活跃' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="测试次数" width="100">
          <template #default="{ row }">
            <el-badge :value="row.testCount" :max="99">
              <el-icon><Document /></el-icon>
            </el-badge>
          </template>
        </el-table-column>
        
        <el-table-column label="支付金额" width="120">
          <template #default="{ row }">
            <span class="amount">¥{{ row.totalPayment || 0 }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="createdAt" label="注册时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="lastActiveAt" label="最后活跃" width="160">
          <template #default="{ row }">
            {{ formatDate(row.lastActiveAt) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click="viewUserDetail(row)"
            >
              查看
            </el-button>
            <el-dropdown @command="(cmd) => handleUserAction(cmd, row)">
              <el-button size="small" type="text">
                更多<el-icon><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="tests">查看测试</el-dropdown-item>
                  <el-dropdown-item command="payments">查看支付</el-dropdown-item>
                  <el-dropdown-item command="disable" divided>
                    {{ row.status === 'active' ? '禁用' : '启用' }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 用户详情弹窗 -->
    <el-dialog
      v-model="detailVisible"
      title="用户详情"
      width="800px"
      :before-close="handleCloseDetail"
    >
      <div v-if="selectedUser" class="user-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="用户ID">{{ selectedUser.id }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="selectedUser.status === 'active' ? 'success' : 'info'">
              {{ selectedUser.status === 'active' ? '活跃' : '非活跃' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="注册时间">{{ formatDate(selectedUser.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="最后活跃">{{ formatDate(selectedUser.lastActiveAt) }}</el-descriptions-item>
          <el-descriptions-item label="设备信息" span="2">
            {{ JSON.stringify(selectedUser.deviceInfo, null, 2) }}
          </el-descriptions-item>
          <el-descriptions-item label="用户偏好" span="2">
            {{ JSON.stringify(selectedUser.preferences, null, 2) }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

// 响应式数据
const loading = ref(false)
const searchQuery = ref('')
const detailVisible = ref(false)
const selectedUser = ref<any>(null)
const selectedUsers = ref([])

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 筛选条件
const filters = reactive({
  dateRange: [],
  status: '',
  deviceType: ''
})

// 用户数据
const users = ref([
  {
    id: 'user_123456789',
    status: 'active',
    deviceInfo: { platform: 'iOS', isMobile: true, isWeChat: true },
    preferences: { language: 'zh-CN', theme: 'light' },
    testCount: 3,
    totalPayment: 59.70,
    createdAt: '2024-01-15T10:30:00Z',
    lastActiveAt: '2024-01-20T15:45:00Z'
  },
  {
    id: 'user_987654321',
    status: 'active',
    deviceInfo: { platform: 'Android', isMobile: true, isWeChat: false },
    preferences: { language: 'zh-CN', theme: 'dark' },
    testCount: 1,
    totalPayment: 19.90,
    createdAt: '2024-01-18T09:20:00Z',
    lastActiveAt: '2024-01-19T11:30:00Z'
  },
  {
    id: 'user_456789123',
    status: 'inactive',
    deviceInfo: { platform: 'Windows', isMobile: false, isWeChat: false },
    preferences: { language: 'zh-CN', theme: 'light' },
    testCount: 0,
    totalPayment: 0,
    createdAt: '2024-01-10T14:15:00Z',
    lastActiveAt: '2024-01-10T14:20:00Z'
  }
])

// 方法
const refreshData = async () => {
  loading.value = true
  try {
    // TODO: 调用API获取用户数据
    await new Promise(resolve => setTimeout(resolve, 1000))
    total.value = users.value.length
    ElMessage.success('数据刷新成功')
  } catch (error) {
    ElMessage.error('数据刷新失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  // TODO: 实现搜索逻辑
  console.log('搜索:', searchQuery.value)
}

const handleFilter = () => {
  // TODO: 实现筛选逻辑
  console.log('筛选:', filters)
}

const handleSelectionChange = (selection: any[]) => {
  selectedUsers.value = selection
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  // TODO: 重新加载数据
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
  // TODO: 重新加载数据
}

const viewUserDetail = (user: any) => {
  selectedUser.value = user
  detailVisible.value = true
}

const handleCloseDetail = () => {
  detailVisible.value = false
  selectedUser.value = null
}

const handleUserAction = async (command: string, user: any) => {
  switch (command) {
    case 'tests':
      ElMessage.info(`查看用户 ${user.id} 的测试记录`)
      break
    case 'payments':
      ElMessage.info(`查看用户 ${user.id} 的支付记录`)
      break
    case 'disable':
      try {
        const action = user.status === 'active' ? '禁用' : '启用'
        await ElMessageBox.confirm(`确定要${action}此用户吗？`, '确认操作', {
          type: 'warning'
        })
        
        // TODO: 调用API更新用户状态
        user.status = user.status === 'active' ? 'inactive' : 'active'
        ElMessage.success(`用户已${action}`)
      } catch {
        // 用户取消
      }
      break
  }
}

const getDeviceInfo = (deviceInfo: any) => {
  if (!deviceInfo) return '未知设备'
  
  const platform = deviceInfo.platform || '未知'
  const type = deviceInfo.isMobile ? '移动端' : '桌面端'
  const wechat = deviceInfo.isWeChat ? ' (微信)' : ''
  
  return `${platform} ${type}${wechat}`
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

// 生命周期
onMounted(() => {
  refreshData()
})
</script>

<style scoped>
.users-page {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.filters {
  margin-bottom: 20px;
  padding: 16px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.user-id {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  color: #666;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-details {
  flex: 1;
}

.user-name {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.user-device {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.amount {
  font-weight: 600;
  color: #67c23a;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.user-detail {
  padding: 0;
}

.user-detail .el-descriptions {
  margin-top: 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  
  .header-actions {
    justify-content: space-between;
  }
  
  .filters .el-form {
    flex-direction: column;
  }
  
  .filters .el-form-item {
    margin-bottom: 12px;
  }
}
</style>
