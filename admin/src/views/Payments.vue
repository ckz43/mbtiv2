<template>
  <div class="payments-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="card-title">支付管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="refreshData">
              <el-icon><Refresh /></el-icon>
              刷新数据
            </el-button>
            <el-button @click="exportData">
              <el-icon><Download /></el-icon>
              导出数据
            </el-button>
          </div>
        </div>
      </template>

      <!-- 收入统计 -->
      <el-row :gutter="20" class="revenue-stats">
        <el-col :xs="24" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon revenue">
                <el-icon><Money /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-number">¥{{ stats.totalRevenue }}</div>
                <div class="stat-label">总收入</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon orders">
                <el-icon><ShoppingCart /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-number">{{ stats.totalOrders }}</div>
                <div class="stat-label">总订单数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon success">
                <el-icon><CircleCheck /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-number">{{ stats.successRate }}%</div>
                <div class="stat-label">成功率</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon avg">
                <el-icon><Odometer /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-number">¥{{ stats.avgAmount }}</div>
                <div class="stat-label">平均金额</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 筛选条件 -->
      <div class="filters">
        <el-form :model="filters" :inline="true">
          <el-form-item label="支付状态">
            <el-select v-model="filters.status" placeholder="选择状态" @change="handleFilter">
              <el-option label="全部" value="" />
              <el-option label="待支付" value="pending" />
              <el-option label="已支付" value="paid" />
              <el-option label="已失败" value="failed" />
              <el-option label="已取消" value="cancelled" />
              <el-option label="已退款" value="refunded" />
            </el-select>
          </el-form-item>
          <el-form-item label="支付方式">
            <el-select v-model="filters.method" placeholder="选择方式" @change="handleFilter">
              <el-option label="全部" value="" />
              <el-option label="微信支付" value="wechat" />
              <el-option label="支付宝" value="alipay" />
              <el-option label="测试模式" value="test" />
            </el-select>
          </el-form-item>
          <el-form-item label="时间范围">
            <el-date-picker
              v-model="filters.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleFilter"
            />
          </el-form-item>
        </el-form>
      </div>

      <!-- 支付订单表格 -->
      <el-table :data="payments" :loading="loading" stripe>
        <el-table-column prop="id" label="订单ID" width="120">
          <template #default="{ row }">
            <span class="order-id">{{ row.id.slice(0, 8) }}...</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="userId" label="用户ID" width="120">
          <template #default="{ row }">
            <span class="user-id">{{ row.userId.slice(0, 8) }}...</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">
            <span class="amount">¥{{ row.amount }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="paymentMethod" label="支付方式" width="100">
          <template #default="{ row }">
            <el-tag :type="getMethodType(row.paymentMethod)" size="small">
              {{ getMethodText(row.paymentMethod) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="测试模式" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.isTestMode" type="warning" size="small">测试</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="transactionId" label="交易号" width="120">
          <template #default="{ row }">
            <span v-if="row.transactionId" class="transaction-id">
              {{ row.transactionId.slice(0, 12) }}...
            </span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="createdAt" label="创建时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="paidAt" label="支付时间" width="160">
          <template #default="{ row }">
            <span v-if="row.paidAt">{{ formatDate(row.paidAt) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="viewDetail(row)">
              详情
            </el-button>
            <el-dropdown v-if="row.status === 'paid'" @command="(cmd) => handleAction(cmd, row)">
              <el-button size="small" type="text">
                更多<el-icon><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="refund">申请退款</el-dropdown-item>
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
        />
      </div>
    </el-card>

    <!-- 订单详情弹窗 -->
    <el-dialog v-model="detailVisible" title="订单详情" width="800px">
      <div v-if="selectedPayment" class="payment-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单ID">{{ selectedPayment.id }}</el-descriptions-item>
          <el-descriptions-item label="用户ID">{{ selectedPayment.userId }}</el-descriptions-item>
          <el-descriptions-item label="金额">¥{{ selectedPayment.amount }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(selectedPayment.status)">
              {{ getStatusText(selectedPayment.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="支付方式">{{ getMethodText(selectedPayment.paymentMethod) }}</el-descriptions-item>
          <el-descriptions-item label="测试模式">
            {{ selectedPayment.isTestMode ? '是' : '否' }}
          </el-descriptions-item>
          <el-descriptions-item label="交易号">{{ selectedPayment.transactionId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="会话ID">{{ selectedPayment.sessionId }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDate(selectedPayment.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="支付时间">
            {{ selectedPayment.paidAt ? formatDate(selectedPayment.paidAt) : '-' }}
          </el-descriptions-item>
        </el-descriptions>
        
        <div v-if="selectedPayment.testData" class="test-data">
          <h4>测试数据</h4>
          <pre>{{ JSON.stringify(selectedPayment.testData, null, 2) }}</pre>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

// 响应式数据
const loading = ref(false)
const detailVisible = ref(false)
const selectedPayment = ref<any>(null)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 筛选条件
const filters = reactive({
  status: '',
  method: '',
  dateRange: []
})

// 统计数据
const stats = reactive({
  totalRevenue: 45678.90,
  totalOrders: 2145,
  successRate: 92.5,
  avgAmount: 21.30
})

// 支付数据
const payments = ref([
  {
    id: 'pay_123456789',
    userId: 'user_123456789',
    sessionId: 'session_123456789',
    amount: 19.90,
    status: 'paid',
    paymentMethod: 'wechat',
    transactionId: 'wx_transaction_123',
    isTestMode: false,
    createdAt: '2024-01-20T10:00:00Z',
    paidAt: '2024-01-20T10:01:30Z'
  },
  {
    id: 'pay_987654321',
    userId: 'user_987654321',
    sessionId: 'session_987654321',
    amount: 19.90,
    status: 'pending',
    paymentMethod: 'wechat',
    transactionId: null,
    isTestMode: false,
    createdAt: '2024-01-20T11:30:00Z',
    paidAt: null
  },
  {
    id: 'pay_test_456789',
    userId: 'user_456789123',
    sessionId: 'session_456789123',
    amount: 19.90,
    status: 'paid',
    paymentMethod: 'test_mode',
    transactionId: 'mock_transaction_123',
    isTestMode: true,
    testData: { mockTransactionId: 'mock_transaction_123', autoComplete: true },
    createdAt: '2024-01-19T14:20:00Z',
    paidAt: '2024-01-19T14:20:05Z'
  }
])

// 方法
const refreshData = async () => {
  loading.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    total.value = payments.value.length
    ElMessage.success('数据刷新成功')
  } finally {
    loading.value = false
  }
}

const exportData = () => {
  ElMessage.info('导出功能开发中...')
}

const handleFilter = () => {
  console.log('筛选条件:', filters)
  // TODO: 实现筛选逻辑
}

const getStatusType = (status: string) => {
  const typeMap: Record<string, string> = {
    'pending': 'warning',
    'paid': 'success',
    'failed': 'danger',
    'cancelled': 'info',
    'refunded': 'danger'
  }
  return typeMap[status] || 'info'
}

const getStatusText = (status: string) => {
  const textMap: Record<string, string> = {
    'pending': '待支付',
    'paid': '已支付',
    'failed': '已失败',
    'cancelled': '已取消',
    'refunded': '已退款'
  }
  return textMap[status] || status
}

const getMethodType = (method: string) => {
  const typeMap: Record<string, string> = {
    'wechat': 'success',
    'alipay': 'primary',
    'test_mode': 'warning'
  }
  return typeMap[method] || 'info'
}

const getMethodText = (method: string) => {
  const textMap: Record<string, string> = {
    'wechat': '微信支付',
    'alipay': '支付宝',
    'test_mode': '测试模式'
  }
  return textMap[method] || method
}

const viewDetail = (payment: any) => {
  selectedPayment.value = payment
  detailVisible.value = true
}

const handleAction = async (command: string, payment: any) => {
  if (command === 'refund') {
    try {
      await ElMessageBox.confirm('确定要申请退款吗？', '确认操作', {
        type: 'warning'
      })
      
      // TODO: 调用退款API
      ElMessage.success('退款申请已提交')
    } catch {
      // 用户取消
    }
  }
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

onMounted(() => {
  refreshData()
})
</script>

<style scoped>
.payments-page {
  padding: 0;
}

.revenue-stats {
  margin-bottom: 20px;
}

.stat-card {
  height: 100px;
}

.stat-content {
  display: flex;
  align-items: center;
  height: 100%;
}

.stat-icon {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  font-size: 20px;
  color: white;
}

.stat-icon.revenue {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
}

.stat-icon.orders {
  background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
}

.stat-icon.success {
  background: linear-gradient(135deg, #e6a23c 0%, #ebb563 100%);
}

.stat-icon.avg {
  background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
}

.stat-info {
  flex: 1;
}

.stat-number {
  font-size: 20px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #909399;
}

.filters {
  margin-bottom: 20px;
  padding: 16px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.order-id, .user-id, .transaction-id {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  color: #666;
}

.amount {
  font-weight: 600;
  color: #67c23a;
}

.text-muted {
  color: #c0c4cc;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.payment-detail {
  padding: 0;
}

.test-data {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

.test-data h4 {
  margin: 0 0 12px 0;
  color: #303133;
}

.test-data pre {
  background-color: #f8f9fa;
  padding: 12px;
  border-radius: 4px;
  font-size: 12px;
  color: #606266;
  overflow-x: auto;
}
</style>
