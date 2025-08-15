<template>
  <div class="analytics-page">
    <!-- 快速概览 -->
    <el-row :gutter="20" class="overview-row">
      <el-col :xs="12" :sm="6">
        <el-card class="overview-card">
          <div class="overview-content">
            <div class="overview-number">{{ overview.dailyUsers }}</div>
            <div class="overview-label">今日活跃用户</div>
            <div class="overview-trend trend-up">↑ 12%</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card class="overview-card">
          <div class="overview-content">
            <div class="overview-number">{{ overview.dailyTests }}</div>
            <div class="overview-label">今日完成测试</div>
            <div class="overview-trend trend-up">↑ 8%</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card class="overview-card">
          <div class="overview-content">
            <div class="overview-number">¥{{ overview.dailyRevenue }}</div>
            <div class="overview-label">今日收入</div>
            <div class="overview-trend trend-down">↓ 3%</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card class="overview-card">
          <div class="overview-content">
            <div class="overview-number">{{ overview.conversionRate }}%</div>
            <div class="overview-label">转化率</div>
            <div class="overview-trend trend-up">↑ 2%</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="charts-row">
      <!-- 用户趋势图 -->
      <el-col :xs="24" :lg="12">
        <el-card>
          <template #header>
            <span class="card-title">用户增长趋势</span>
          </template>
          <div class="chart-container">
            <v-chart :option="userTrendChart" autoresize />
          </div>
        </el-card>
      </el-col>
      
      <!-- 收入趋势图 -->
      <el-col :xs="24" :lg="12">
        <el-card>
          <template #header>
            <span class="card-title">收入趋势</span>
          </template>
          <div class="chart-container">
            <v-chart :option="revenueTrendChart" autoresize />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="charts-row">
      <!-- 性格类型分布 -->
      <el-col :xs="24" :lg="8">
        <el-card>
          <template #header>
            <span class="card-title">性格类型分布</span>
          </template>
          <div class="chart-container">
            <v-chart :option="personalityChart" autoresize />
          </div>
        </el-card>
      </el-col>
      
      <!-- 设备统计 -->
      <el-col :xs="24" :lg="8">
        <el-card>
          <template #header>
            <span class="card-title">设备分布</span>
          </template>
          <div class="chart-container">
            <v-chart :option="deviceChart" autoresize />
          </div>
        </el-card>
      </el-col>
      
      <!-- 支付方式统计 -->
      <el-col :xs="24" :lg="8">
        <el-card>
          <template #header>
            <span class="card-title">支付方式</span>
          </template>
          <div class="chart-container">
            <v-chart :option="paymentChart" autoresize />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 热力图和表格 -->
    <el-row :gutter="20" class="data-row">
      <!-- 用户活跃度热力图 -->
      <el-col :xs="24" :lg="14">
        <el-card>
          <template #header>
            <span class="card-title">用户活跃度热力图</span>
          </template>
          <div class="chart-container">
            <v-chart :option="heatmapChart" autoresize />
          </div>
        </el-card>
      </el-col>
      
      <!-- TOP用户排行 -->
      <el-col :xs="24" :lg="10">
        <el-card>
          <template #header>
            <span class="card-title">活跃用户排行</span>
          </template>
          <div class="ranking-list">
            <div v-for="(user, index) in topUsers" :key="user.id" class="ranking-item">
              <div class="ranking-badge" :class="`rank-${index + 1}`">{{ index + 1 }}</div>
              <div class="user-info">
                <div class="user-name">用户{{ user.id.slice(-4) }}</div>
                <div class="user-stats">{{ user.testCount }}次测试 · ¥{{ user.revenue }}</div>
              </div>
              <div class="user-score">{{ user.score }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import VChart from 'vue-echarts'

// 概览数据
const overview = reactive({
  dailyUsers: 245,
  dailyTests: 189,
  dailyRevenue: 3756.30,
  conversionRate: 14.2
})

// TOP用户数据
const topUsers = ref([
  { id: 'user_123456', testCount: 15, revenue: 298.50, score: 95 },
  { id: 'user_789012', testCount: 12, revenue: 238.80, score: 88 },
  { id: 'user_345678', testCount: 10, revenue: 199.00, score: 82 },
  { id: 'user_901234', testCount: 8, revenue: 159.20, score: 75 },
  { id: 'user_567890', testCount: 7, revenue: 139.30, score: 68 }
])

// 用户趋势图
const userTrendChart = ref({
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月']
  },
  yAxis: { type: 'value' },
  series: [{
    name: '新增用户',
    type: 'line',
    data: [120, 200, 150, 280, 320, 400, 450],
    smooth: true,
    areaStyle: { opacity: 0.3 },
    itemStyle: { color: '#409EFF' }
  }, {
    name: '活跃用户',
    type: 'line',
    data: [80, 150, 120, 220, 280, 350, 400],
    smooth: true,
    areaStyle: { opacity: 0.3 },
    itemStyle: { color: '#67C23A' }
  }]
})

// 收入趋势图
const revenueTrendChart = ref({
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月']
  },
  yAxis: { type: 'value' },
  series: [{
    name: '收入',
    type: 'bar',
    data: [2400, 4000, 3000, 5600, 6400, 8000, 9000],
    itemStyle: { color: '#E6A23C' }
  }]
})

// 性格类型分布
const personalityChart = ref({
  tooltip: { trigger: 'item' },
  series: [{
    name: '性格类型',
    type: 'pie',
    radius: '70%',
    data: [
      { value: 335, name: 'ENFP' },
      { value: 310, name: 'INFP' },
      { value: 234, name: 'ENFJ' },
      { value: 135, name: 'INFJ' },
      { value: 148, name: 'ENTP' }
    ]
  }]
})

// 设备分布
const deviceChart = ref({
  tooltip: { trigger: 'item' },
  series: [{
    name: '设备类型',
    type: 'doughnut',
    radius: ['40%', '70%'],
    data: [
      { value: 1048, name: '移动端' },
      { value: 735, name: '桌面端' },
      { value: 580, name: '平板' }
    ]
  }]
})

// 支付方式统计
const paymentChart = ref({
  tooltip: { trigger: 'item' },
  series: [{
    name: '支付方式',
    type: 'pie',
    radius: '60%',
    data: [
      { value: 1200, name: '微信支付' },
      { value: 800, name: '支付宝' },
      { value: 200, name: '其他' }
    ]
  }]
})

// 热力图
const heatmapChart = ref({
  tooltip: { position: 'top' },
  grid: { height: '50%', top: '10%' },
  xAxis: {
    type: 'category',
    data: ['12a', '1a', '2a', '3a', '4a', '5a', '6a', '7a', '8a', '9a', '10a', '11a', '12p', '1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p', '10p', '11p']
  },
  yAxis: {
    type: 'category',
    data: ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  },
  visualMap: {
    min: 0,
    max: 10,
    calculable: true,
    orient: 'horizontal',
    left: 'center',
    bottom: '15%'
  },
  series: [{
    name: '活跃度',
    type: 'heatmap',
    data: generateHeatmapData(),
    label: { show: true }
  }]
})

// 生成热力图数据
function generateHeatmapData() {
  const data = []
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 24; j++) {
      data.push([j, i, Math.floor(Math.random() * 10)])
    }
  }
  return data
}
</script>

<style scoped>
.analytics-page {
  padding: 0;
}

.overview-row {
  margin-bottom: 20px;
}

.overview-card {
  text-align: center;
  padding: 20px 0;
}

.overview-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.overview-number {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 8px;
}

.overview-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 4px;
}

.overview-trend {
  font-size: 12px;
  font-weight: 600;
}

.trend-up {
  color: #67c23a;
}

.trend-down {
  color: #f56c6c;
}

.charts-row, .data-row {
  margin-bottom: 20px;
}

.chart-container {
  height: 300px;
  width: 100%;
}

.ranking-list {
  max-height: 300px;
  overflow-y: auto;
}

.ranking-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.ranking-item:last-child {
  border-bottom: none;
}

.ranking-badge {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: white;
  margin-right: 12px;
}

.rank-1 {
  background: #ffd700;
}

.rank-2 {
  background: #c0c0c0;
}

.rank-3 {
  background: #cd7f32;
}

.ranking-badge:not(.rank-1):not(.rank-2):not(.rank-3) {
  background: #909399;
}

.user-info {
  flex: 1;
}

.user-name {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.user-stats {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.user-score {
  font-size: 16px;
  font-weight: 700;
  color: #409eff;
}
</style>
