<template>
  <div class="tests-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="card-title">测试管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="refreshData">
              <el-icon><Refresh /></el-icon>
              刷新数据
            </el-button>
          </div>
        </div>
      </template>

      <!-- 统计卡片 -->
      <el-row :gutter="20" class="stats-row">
        <el-col :xs="12" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-number">{{ stats.total }}</div>
              <div class="stat-label">总测试次数</div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-number">{{ stats.completed }}</div>
              <div class="stat-label">已完成</div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-number">{{ stats.abandoned }}</div>
              <div class="stat-label">已放弃</div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-number">{{ stats.avgTime }}min</div>
              <div class="stat-label">平均用时</div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 测试记录表格 -->
      <el-table :data="tests" :loading="loading" stripe>
        <el-table-column prop="id" label="测试ID" width="120">
          <template #default="{ row }">
            <span class="test-id">{{ row.id.slice(0, 8) }}...</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="userId" label="用户ID" width="120">
          <template #default="{ row }">
            <span class="user-id">{{ row.userId.slice(0, 8) }}...</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="结果" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.result" type="success">
              {{ row.result.personality }}
            </el-tag>
            <span v-else class="text-muted">未完成</span>
          </template>
        </el-table-column>
        
        <el-table-column label="答题进度" width="120">
          <template #default="{ row }">
            <el-progress
              :percentage="getProgress(row)"
              :status="row.status === 'completed' ? 'success' : undefined"
            />
          </template>
        </el-table-column>
        
        <el-table-column prop="startedAt" label="开始时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.startedAt) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="completedAt" label="完成时间" width="160">
          <template #default="{ row }">
            <span v-if="row.completedAt">{{ formatDate(row.completedAt) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="用时" width="80">
          <template #default="{ row }">
            <span v-if="row.completedAt">{{ getDuration(row) }}min</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="viewDetail(row)">
              查看详情
            </el-button>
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
        />
      </div>
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="测试详情" width="900px">
      <div v-if="selectedTest" class="test-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="测试ID">{{ selectedTest.id }}</el-descriptions-item>
          <el-descriptions-item label="用户ID">{{ selectedTest.userId }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(selectedTest.status)">
              {{ getStatusText(selectedTest.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="结果">
            <el-tag v-if="selectedTest.result" type="success">
              {{ selectedTest.result.personality }}
            </el-tag>
            <span v-else>未完成</span>
          </el-descriptions-item>
          <el-descriptions-item label="开始时间">{{ formatDate(selectedTest.startedAt) }}</el-descriptions-item>
          <el-descriptions-item label="完成时间">
            {{ selectedTest.completedAt ? formatDate(selectedTest.completedAt) : '未完成' }}
          </el-descriptions-item>
        </el-descriptions>
        
        <div v-if="selectedTest.result" class="result-detail">
          <h4>测试结果详情</h4>
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="dimensions">
                <h5>维度得分</h5>
                <div v-for="(score, key) in selectedTest.result.dimensions" :key="key" class="dimension-item">
                  <span class="dimension-label">{{ key }}</span>
                  <el-progress :percentage="score" :show-text="true" />
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="traits">
                <h5>性格特质</h5>
                <div class="trait-list">
                  <el-tag v-for="strength in selectedTest.result.strengths" :key="strength" class="trait-tag">
                    {{ strength }}
                  </el-tag>
                </div>
              </div>
            </el-col>
          </el-row>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

// 响应式数据
const loading = ref(false)
const detailVisible = ref(false)
const selectedTest = ref<any>(null)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 统计数据
const stats = reactive({
  total: 2856,
  completed: 2134,
  abandoned: 722,
  avgTime: 12.5
})

// 测试数据
const tests = ref([
  {
    id: 'test_123456789',
    userId: 'user_123456789',
    status: 'completed',
    startedAt: '2024-01-20T10:00:00Z',
    completedAt: '2024-01-20T10:15:00Z',
    answers: [1,2,3,4,5],
    result: {
      personality: 'ENFP',
      dimensions: { E_I: 80, S_N: 75, T_F: 20, J_P: 85 },
      strengths: ['富有创造力', '善于交流', '充满热情']
    }
  },
  {
    id: 'test_987654321',
    userId: 'user_987654321',
    status: 'in_progress',
    startedAt: '2024-01-20T11:30:00Z',
    completedAt: null,
    answers: [1,2,3],
    result: null
  },
  {
    id: 'test_456789123',
    userId: 'user_456789123',
    status: 'abandoned',
    startedAt: '2024-01-19T14:20:00Z',
    completedAt: null,
    answers: [1],
    result: null
  }
])

// 方法
const refreshData = async () => {
  loading.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    total.value = tests.value.length
    ElMessage.success('数据刷新成功')
  } finally {
    loading.value = false
  }
}

const getStatusType = (status: string) => {
  const typeMap: Record<string, string> = {
    'completed': 'success',
    'in_progress': 'warning',
    'abandoned': 'danger',
    'started': 'info'
  }
  return typeMap[status] || 'info'
}

const getStatusText = (status: string) => {
  const textMap: Record<string, string> = {
    'completed': '已完成',
    'in_progress': '进行中',
    'abandoned': '已放弃',
    'started': '已开始'
  }
  return textMap[status] || status
}

const getProgress = (test: any) => {
  if (test.status === 'completed') return 100
  if (!test.answers) return 0
  return Math.round((test.answers.length / 93) * 100)
}

const getDuration = (test: any) => {
  if (!test.completedAt) return 0
  const start = new Date(test.startedAt)
  const end = new Date(test.completedAt)
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60))
}

const viewDetail = (test: any) => {
  selectedTest.value = test
  detailVisible.value = true
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

onMounted(() => {
  refreshData()
})
</script>

<style scoped>
.tests-page {
  padding: 0;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
  padding: 20px 0;
}

.stat-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-number {
  font-size: 24px;
  font-weight: 700;
  color: #409EFF;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.test-id, .user-id {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  color: #666;
}

.text-muted {
  color: #c0c4cc;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.test-detail {
  padding: 0;
}

.result-detail {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

.result-detail h4, .result-detail h5 {
  margin: 0 0 16px 0;
  color: #303133;
}

.dimensions {
  padding-right: 20px;
}

.dimension-item {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.dimension-label {
  width: 60px;
  font-size: 12px;
  color: #606266;
  margin-right: 12px;
}

.dimension-item .el-progress {
  flex: 1;
}

.trait-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.trait-tag {
  margin: 0;
}
</style>
