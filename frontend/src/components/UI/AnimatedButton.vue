<template>
  <button
    :class="[
      'animated-button',
      `button-${type}`,
      `button-${size}`,
      {
        'button-loading': loading,
        'button-disabled': disabled,
        'button-block': block
      }
    ]"
    :disabled="disabled || loading"
    @click="handleClick"
  >
    <div class="button-content">
      <div v-if="loading" class="button-spinner">
        <div class="spinner-dot"></div>
        <div class="spinner-dot"></div>
        <div class="spinner-dot"></div>
      </div>
      <span v-if="!loading" class="button-text">
        <slot />
      </span>
    </div>
    <div class="button-ripple" ref="rippleRef"></div>
  </button>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface AnimatedButtonProps {
  type?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger'
  size?: 'small' | 'medium' | 'large'
  loading?: boolean
  disabled?: boolean
  block?: boolean
}

interface AnimatedButtonEmits {
  (e: 'click', event: MouseEvent): void
}

const props = withDefaults(defineProps<AnimatedButtonProps>(), {
  type: 'primary',
  size: 'medium',
  loading: false,
  disabled: false,
  block: false
})

const emit = defineEmits<AnimatedButtonEmits>()

const rippleRef = ref<HTMLElement>()

const handleClick = (event: MouseEvent) => {
  if (props.loading || props.disabled) return
  
  // 创建波纹效果
  createRipple(event)
  
  // 发射点击事件
  emit('click', event)
}

const createRipple = (event: MouseEvent) => {
  if (!rippleRef.value) return
  
  const button = event.currentTarget as HTMLElement
  const rect = button.getBoundingClientRect()
  const size = Math.max(rect.width, rect.height)
  const x = event.clientX - rect.left - size / 2
  const y = event.clientY - rect.top - size / 2
  
  const ripple = document.createElement('span')
  ripple.className = 'ripple-effect'
  ripple.style.width = ripple.style.height = size + 'px'
  ripple.style.left = x + 'px'
  ripple.style.top = y + 'px'
  
  rippleRef.value.appendChild(ripple)
  
  // 动画结束后移除元素
  setTimeout(() => {
    if (rippleRef.value && ripple.parentNode) {
      rippleRef.value.removeChild(ripple)
    }
  }, 600)
}
</script>

<style scoped>
.animated-button {
  position: relative;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  outline: none;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  user-select: none;
  vertical-align: middle;
}

.animated-button:active {
  transform: translateY(1px);
}

.animated-button:focus {
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.3);
}

/* 按钮类型 */
.button-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

.button-primary:hover:not(.button-disabled):not(.button-loading) {
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
  transform: translateY(-2px);
}

.button-secondary {
  background: white;
  color: #667eea;
  border: 2px solid #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.button-secondary:hover:not(.button-disabled):not(.button-loading) {
  background: #667eea;
  color: white;
  transform: translateY(-2px);
}

.button-success {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(103, 194, 58, 0.3);
}

.button-warning {
  background: linear-gradient(135deg, #e6a23c 0%, #f7ba2a 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(230, 162, 60, 0.3);
}

.button-danger {
  background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(245, 108, 108, 0.3);
}

/* 按钮尺寸 */
.button-small {
  padding: 8px 16px;
  font-size: 12px;
  min-height: 32px;
}

.button-medium {
  padding: 12px 24px;
  font-size: 14px;
  min-height: 40px;
}

.button-large {
  padding: 16px 32px;
  font-size: 16px;
  min-height: 48px;
}

.button-block {
  width: 100%;
}

/* 按钮状态 */
.button-loading {
  pointer-events: none;
}

.button-disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none !important;
  box-shadow: none !important;
}

/* 按钮内容 */
.button-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  position: relative;
  z-index: 1;
}

.button-text {
  transition: opacity 0.3s ease;
}

/* 加载动画 */
.button-spinner {
  display: flex;
  gap: 4px;
}

.spinner-dot {
  width: 6px;
  height: 6px;
  background: currentColor;
  border-radius: 50%;
  animation: loading-bounce 1.4s ease-in-out infinite both;
}

.spinner-dot:nth-child(1) {
  animation-delay: -0.32s;
}

.spinner-dot:nth-child(2) {
  animation-delay: -0.16s;
}

@keyframes loading-bounce {
  0%, 80%, 100% {
    transform: scale(0);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* 波纹效果 */
.button-ripple {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
  border-radius: inherit;
}

:deep(.ripple-effect) {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  transform: scale(0);
  animation: ripple-animation 0.6s linear;
  pointer-events: none;
}

@keyframes ripple-animation {
  to {
    transform: scale(4);
    opacity: 0;
  }
}

/* 悬浮效果增强 */
.animated-button:hover:not(.button-disabled):not(.button-loading) {
  animation: button-float 2s ease-in-out infinite;
}

@keyframes button-float {
  0%, 100% {
    transform: translateY(-2px);
  }
  50% {
    transform: translateY(-4px);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .button-small {
    padding: 10px 16px;
    min-height: 36px;
  }
  
  .button-medium {
    padding: 14px 24px;
    min-height: 44px;
  }
  
  .button-large {
    padding: 18px 32px;
    min-height: 52px;
  }
}

/* 深色模式支持 */
@media (prefers-color-scheme: dark) {
  .button-secondary {
    background: #2c2c2c;
    color: #667eea;
    border-color: #667eea;
  }
}
</style>
