<template>
  <div class="progress-bar-container">
    <div v-if="showLabel" class="progress-label">
      <span class="progress-text">{{ label }}</span>
      <span class="progress-percentage">{{ Math.round(percentage) }}%</span>
    </div>
    <div class="progress-bar" :style="{ height: height }">
      <div class="progress-track">
        <div 
          class="progress-fill"
          :class="[`progress-${type}`, { 'progress-animated': animated }]"
          :style="{ 
            width: `${Math.min(100, Math.max(0, percentage))}%`,
            background: customColor || undefined
          }"
        >
          <div v-if="showStripes" class="progress-stripes"></div>
          <div v-if="showGlow" class="progress-glow"></div>
        </div>
      </div>
    </div>
    <div v-if="showSteps" class="progress-steps">
      <div 
        v-for="step in steps" 
        :key="step"
        class="progress-step"
        :class="{ 'step-completed': (step / steps) * 100 <= percentage }"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface ProgressBarProps {
  percentage: number
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  height?: string
  label?: string
  showLabel?: boolean
  showStripes?: boolean
  showGlow?: boolean
  showSteps?: boolean
  steps?: number
  animated?: boolean
  customColor?: string
}

withDefaults(defineProps<ProgressBarProps>(), {
  percentage: 0,
  type: 'primary',
  height: '8px',
  label: '',
  showLabel: false,
  showStripes: false,
  showGlow: false,
  showSteps: false,
  steps: 10,
  animated: true,
  customColor: ''
})
</script>

<style scoped>
.progress-bar-container {
  width: 100%;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
}

.progress-text {
  color: #303133;
  font-weight: 500;
}

.progress-percentage {
  color: #909399;
  font-weight: 600;
  font-family: 'Monaco', 'Menlo', monospace;
}

.progress-bar {
  width: 100%;
  position: relative;
  border-radius: 10px;
  overflow: hidden;
}

.progress-track {
  width: 100%;
  height: 100%;
  background: #f0f2f5;
  border-radius: inherit;
  position: relative;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  position: relative;
  transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

/* 进度条类型 */
.progress-primary {
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
}

.progress-success {
  background: linear-gradient(90deg, #67c23a 0%, #85ce61 100%);
}

.progress-warning {
  background: linear-gradient(90deg, #e6a23c 0%, #f7ba2a 100%);
}

.progress-danger {
  background: linear-gradient(90deg, #f56c6c 0%, #f78989 100%);
}

.progress-info {
  background: linear-gradient(90deg, #409eff 0%, #66b1ff 100%);
}

/* 条纹效果 */
.progress-stripes {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: repeating-linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.1) 0,
    rgba(255, 255, 255, 0.1) 10px,
    transparent 10px,
    transparent 20px
  );
  animation: progress-stripes 1s linear infinite;
}

@keyframes progress-stripes {
  0% {
    background-position: 0 0;
  }
  100% {
    background-position: 20px 0;
  }
}

/* 发光效果 */
.progress-glow {
  position: absolute;
  top: 0;
  right: 0;
  width: 30px;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
  animation: progress-glow 2s ease-in-out infinite;
}

@keyframes progress-glow {
  0%, 100% {
    opacity: 0;
    transform: translateX(100%);
  }
  50% {
    opacity: 1;
    transform: translateX(-100%);
  }
}

/* 动画效果 */
.progress-animated {
  position: relative;
}

.progress-animated::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.2) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  animation: progress-shimmer 2s infinite;
}

@keyframes progress-shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

/* 步骤指示器 */
.progress-steps {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  padding: 0 2px;
}

.progress-step {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #dcdfe6;
  transition: all 0.3s ease;
}

.step-completed {
  background: #67c23a;
  transform: scale(1.2);
  box-shadow: 0 0 8px rgba(103, 194, 58, 0.5);
}

/* 脉冲效果 */
.progress-fill.progress-animated {
  animation: progress-pulse 2s ease-in-out infinite;
}

@keyframes progress-pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .progress-label {
    font-size: 12px;
  }
  
  .progress-step {
    width: 4px;
    height: 4px;
  }
}

/* 深色模式支持 */
@media (prefers-color-scheme: dark) {
  .progress-track {
    background: #2c2c2c;
  }
  
  .progress-text {
    color: #e4e7ed;
  }
  
  .progress-percentage {
    color: #909399;
  }
  
  .progress-step {
    background: #4c4d4f;
  }
}

/* 特殊效果：彩虹进度条 */
.progress-rainbow {
  background: linear-gradient(
    90deg,
    #ff6b6b 0%,
    #feca57 16.66%,
    #48dbfb 33.33%,
    #ff9ff3 50%,
    #54a0ff 66.66%,
    #5f27cd 83.33%,
    #00d2d3 100%
  );
  background-size: 200% 100%;
  animation: rainbow-flow 3s linear infinite;
}

@keyframes rainbow-flow {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* 特殊效果：渐变闪烁 */
.progress-gradient-flash {
  background: linear-gradient(45deg, #667eea, #764ba2, #667eea, #764ba2);
  background-size: 400% 400%;
  animation: gradient-flash 2s ease infinite;
}

@keyframes gradient-flash {
  0%, 100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}
</style>
