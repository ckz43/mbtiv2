<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup lang="ts">
// 全局样式和配置
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f5f7fa;
}

#app {
  height: 100vh;
  overflow: hidden;
}

.page-container {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 0 16px 0;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.status-tag {
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 4px;
}

.status-success {
  background-color: #f0f9ff;
  color: #1890ff;
  border: 1px solid #b3d8ff;
}

.status-warning {
  background-color: #fffbf0;
  color: #fa8c16;
  border: 1px solid #ffd591;
}

.status-error {
  background-color: #fff2f0;
  color: #f5222d;
  border: 1px solid #ffb3b3;
}

.number-display {
  font-size: 24px;
  font-weight: 700;
  color: #1890ff;
}

.trend-up {
  color: #52c41a;
}

.trend-down {
  color: #f5222d;
}

.chart-container {
  height: 400px;
  width: 100%;
}

@media (max-width: 768px) {
  .page-container {
    padding: 12px;
  }
  
  .el-card {
    margin-bottom: 12px;
  }
  
  .chart-container {
    height: 300px;
  }
}
</style>
