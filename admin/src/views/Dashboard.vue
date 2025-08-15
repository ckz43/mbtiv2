<template>
  <div class="dashboard">
    <!-- 数据概览卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="12" :sm="6" :md="6" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon users">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">{{ stats.totalUsers }}</div>
              <div class="stat-label">总用户数</div>
              <div class="stat-trend trend-up">
                <el-icon><TrendCharts /></el-icon>
                +{{ stats.userGrowth }}%
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="12" :sm="6" :md="6" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon tests">
              <el-icon><Document /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">{{ stats.totalTests }}</div>
              <div class="stat-label">完成测试</div>
              <div class="stat-trend trend-up">
                <el-icon><TrendCharts /></el-icon>
                +{{ stats.testGrowth }}%
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="12" :sm="6" :md="6" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon revenue">
              <el-icon><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">¥{{ stats.totalRevenue }}</div>
              <div class="stat-label">总收入</div>
              <div class="stat-trend trend-up">
                <el-icon><TrendCharts /></el-icon>
                +{{ stats.revenueGrowth }}%
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="12" :sm="6" :md="6" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon conversion">
              <el-icon><Odometer /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">{{ stats.conversionRate }}%</div>
              <div class="stat-label">付费转化率</div>
              <div class="stat-trend trend-up">
                <el-icon><TrendCharts /></el-icon>
                +{{ stats.conversionGrowth }}%
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :xs="24" :sm="24" :md="16" :lg="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <span class="card-title">用户增长趋势</span>
              <el-radio-group v-model="chartPeriod" size="small">
                <el-radio-button label="7d">7天</el-radio-button>
                <el-radio-button label="30d">30天</el-radio-button>
                <el-radio-button label="90d">90天</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div class="chart-container">
            <v-chart :option="userTrendOption" autoresize />
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="24" :md="8" :lg="8">
        <el-card>
          <template #header>
            <span class="card-title">性格类型分布</span>
          </template>
          <div class="chart-container">
            <v-chart :option="personalityDistributionOption" autoresize />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 实时数据和活动 -->
    <el-row :gutter="20" class="activity-row">
      <el-col :xs="24" :sm="24" :md="12" :lg="12">
        <el-card>
          <template #header>
            <span class="card-title">实时活动</span>
          </template>
          <div class="activity-list">
            <div 
              v-for="activity in recentActivities" 
              :key="activity.id"
              class="activity-item"
            >
              <div class="activity-avatar">
                <el-avatar :size="32">{{ activity.user.charAt(0) }}</el-avatar>
              </div>
              <div class="activity-content">
                <div class="activity-text">
                  <strong>{{ activity.user }}</strong> {{ activity.action }}
                </div>
                <div class="activity-time">{{ activity.time }}</div>
              </div>
              <div class="activity-status">
                <el-tag 
                  :type="getActivityTagType(activity.type)"
                  size="small"
                >
                  {{ activity.type }}
                </el-tag>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :sm="24" :md="12" :lg="12">
        <el-card>
          <template #header>
            <span class="card-title">系统状态</span>
          </template>
          <div class="system-status">
            <div class="status-item">
              <div class="status-label">系统运行时间</div>
              <div class="status-value">{{ systemStatus.uptime }}</div>
            </div>
            <div class="status-item">
              <div class="status-label">CPU使用率</div>
              <div class="status-value">
                <el-progress :percentage="systemStatus.cpu" :show-text="false" />
                <span>{{ systemStatus.cpu }}%</span>
              </div>
            </div>
            <div class="status-item">
              <div class="status-label">内存使用率</div>
              <div class="status-value">
                <el-progress :percentage="systemStatus.memory" :show-text="false" />
                <span>{{ systemStatus.memory }}%</span>
              </div>
            </div>
            <div class="status-item">
              <div class="status-label">数据库连接</div>
              <div class="status-value">
                <el-tag type="success" size="small">正常</el-tag>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import {
  CanvasRenderer
} from 'echarts/renderers'
import {
  LineChart,
  PieChart
} from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent
} from 'echarts/components'

// 注册ECharts组件
use([
  CanvasRenderer,
  LineChart,
  PieChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent
])

// 响应式数据
const chartPeriod = ref('30d')

// 统计数据
const stats = reactive({
  totalUsers: 1234,
  userGrowth: 15.2,
  totalTests: 2856,
  testGrowth: 23.1,
  totalRevenue: 45678,
  revenueGrowth: 18.5,
  conversionRate: 12.5,
  conversionGrowth: 5.2
})

// 系统状态
const systemStatus = reactive({
  uptime: '15天 8小时',
  cpu: 45,
  memory: 62,
  database: 'connected'
})

// 最近活动
const recentActivities = ref([
  {
    id: 1,
    user: '张三',
    action: '完成了MBTI测试',
    type: '测试',
    time: '2分钟前'
  },
  {
    id: 2,
    user: '李四',
    action: '购买了完整报告',
    type: '支付',
    time: '5分钟前'
  },
  {
    id: 3,
    user: '王五',
    action: '注册了新账号',
    type: '注册',
    time: '8分钟前'
  },
  {
    id: 4,
    user: '赵六',
    action: '分享了测试结果',
    type: '分享',
    time: '12分钟前'
  }
])

// 用户增长趋势图表配置
const userTrendOption = ref({
  tooltip: {
    trigger: 'axis'
  },
  xAxis: {
    type: 'category',
    data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月']
  },
  yAxis: {
    type: 'value'
  },
  series: [{
    data: [120, 200, 150, 280, 320, 400, 450],
    type: 'line',
    smooth: true,
    areaStyle: {
      opacity: 0.3
    },
    itemStyle: {
      color: '#409EFF'
    }
  }]
})

// 性格类型分布图表配置
const personalityDistributionOption = ref({
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b}: {c} ({d}%)'
  },
  series: [{
    name: '性格类型',
    type: 'pie',
    radius: '70%',
    data: [
      { value: 335, name: 'ENFP' },
      { value: 310, name: 'INFP' },
      { value: 234, name: 'ENFJ' },
      { value: 135, name: 'INFJ' },
      { value: 148, name: 'ENTP' },
      { value: 178, name: 'INTP' }
    ],
    emphasis: {
      itemStyle: {
        shadowBlur: 10,
        shadowOffsetX: 0,
        shadowColor: 'rgba(0, 0, 0, 0.5)'
      }
    }
  }]
})

// 方法
const getActivityTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    '测试': 'primary',
    '支付': 'success',
    '注册': 'info',
    '分享': 'warning'
  }
  return typeMap[type] || 'info'
}

// 生命周期
onMounted(() => {
  // 初始化数据
  console.log('Dashboard mounted')
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  height: 120px;
}

.stat-content {
  display: flex;
  align-items: center;
  height: 100%;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  font-size: 24px;
  color: white;
}

.stat-icon.users {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-icon.tests {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-icon.revenue {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stat-icon.conversion {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-info {
  flex: 1;
}

.stat-number {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 4px;
}

.stat-trend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
}

.charts-row {
  margin-bottom: 20px;
}

.activity-row {
  margin-bottom: 20px;
}

.chart-container {
  height: 300px;
}

.activity-list {
  max-height: 300px;
  overflow-y: auto;
}

.activity-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-avatar {
  margin-right: 12px;
}

.activity-content {
  flex: 1;
}

.activity-text {
  font-size: 14px;
  color: #303133;
  margin-bottom: 4px;
}

.activity-time {
  font-size: 12px;
  color: #909399;
}

.activity-status {
  margin-left: 12px;
}

.system-status {
  padding: 0;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
}

.status-item:last-child {
  border-bottom: none;
}

.status-label {
  font-size: 14px;
  color: #606266;
}

.status-value {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #303133;
}

.status-value .el-progress {
  width: 80px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stat-number {
    font-size: 20px;
  }
  
  .stat-icon {
    width: 40px;
    height: 40px;
    font-size: 18px;
  }
  
  .chart-container {
    height: 250px;
  }
  
  .activity-list {
    max-height: 250px;
  }
}
</style>
