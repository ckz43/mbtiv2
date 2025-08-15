<template>
  <div class="mobile-layout" :class="layoutClasses">
    <!-- 顶部安全区域 -->
    <div v-if="showSafeArea" class="safe-area-top"></div>
    
    <!-- 头部导航栏 -->
    <header v-if="showHeader" class="mobile-header">
      <div class="header-content">
        <!-- 返回按钮 -->
        <button 
          v-if="showBack" 
          class="back-button touchable"
          @click="handleBack"
          :aria-label="backLabel"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        
        <!-- 标题 -->
        <h1 class="header-title">{{ title }}</h1>
        
        <!-- 右侧操作区域 -->
        <div class="header-actions">
          <slot name="header-actions"></slot>
        </div>
      </div>
    </header>
    
    <!-- 主要内容区域 -->
    <main class="mobile-main" :class="mainClasses">
      <div class="main-content" :class="contentClasses">
        <slot></slot>
      </div>
    </main>
    
    <!-- 底部操作栏 -->
    <footer v-if="showFooter" class="mobile-footer">
      <div class="footer-content">
        <slot name="footer"></slot>
      </div>
    </footer>
    
    <!-- 底部安全区域 -->
    <div v-if="showSafeArea" class="safe-area-bottom"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useDevice } from '@/utils/device'

interface Props {
  title?: string
  showHeader?: boolean
  showBack?: boolean
  showFooter?: boolean
  showSafeArea?: boolean
  backLabel?: string
  scrollable?: boolean
  padding?: boolean
  fullHeight?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  showHeader: true,
  showBack: true,
  showFooter: false,
  showSafeArea: true,
  backLabel: '返回',
  scrollable: true,
  padding: true,
  fullHeight: true
})

const emit = defineEmits<{
  back: []
}>()

const router = useRouter()
const { deviceInfo } = useDevice()

// 计算样式类
const layoutClasses = computed(() => ({
  'is-mobile': deviceInfo.isMobile,
  'is-tablet': deviceInfo.isTablet,
  'is-ios': deviceInfo.isIOS,
  'is-android': deviceInfo.isAndroid,
  'is-wechat': deviceInfo.isWeChat,
  'is-portrait': deviceInfo.orientation === 'portrait',
  'is-landscape': deviceInfo.orientation === 'landscape',
  'full-height': props.fullHeight
}))

const mainClasses = computed(() => ({
  'scrollable': props.scrollable,
  'no-header': !props.showHeader,
  'no-footer': !props.showFooter
}))

const contentClasses = computed(() => ({
  'with-padding': props.padding
}))

// 处理返回操作
const handleBack = () => {
  emit('back')
  
  // 如果没有监听back事件，则执行默认返回操作
  if (!emit) {
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push('/')
    }
  }
}

// 监听屏幕方向变化
let orientationCleanup: (() => void) | null = null

onMounted(async () => {
  // 设置视口元标签
  const { deviceDetector } = await import('@/utils/device')
  deviceDetector.setViewportMeta()
  deviceDetector.addDeviceClasses()
  
  // 监听方向变化
  orientationCleanup = deviceDetector.onOrientationChange(() => {
    deviceDetector.addDeviceClasses()
  })
})

onUnmounted(() => {
  if (orientationCleanup) {
    orientationCleanup()
  }
})
</script>

<style scoped>
.mobile-layout {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100vh;
  background-color: #f8f9fa;
}

.mobile-layout.full-height {
  height: 100vh;
}

/* 安全区域 */
.safe-area-top {
  height: env(safe-area-inset-top);
  background-color: #fff;
}

.safe-area-bottom {
  height: env(safe-area-inset-bottom);
  background-color: #fff;
}

/* 头部导航栏 */
.mobile-header {
  background: #fff;
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  z-index: 100;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 16px;
  max-width: 100%;
}

.back-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-left: -12px;
  background: none;
  border: none;
  border-radius: 50%;
  color: #495057;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.back-button:active {
  background-color: #f8f9fa;
}

.header-title {
  flex: 1;
  margin: 0;
  padding: 0 16px;
  font-size: 18px;
  font-weight: 600;
  color: #212529;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 主要内容区域 */
.mobile-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mobile-main.scrollable {
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.main-content {
  flex: 1;
  width: 100%;
}

.main-content.with-padding {
  padding: 16px;
}

/* 底部操作栏 */
.mobile-footer {
  background: #fff;
  border-top: 1px solid #e9ecef;
  box-shadow: 0 -2px 4px rgba(0, 0, 0, 0.05);
  z-index: 100;
}

.footer-content {
  padding: 12px 16px;
  max-width: 100%;
}

/* 响应式适配 */
@media (max-width: 375px) {
  .header-content {
    height: 52px;
    padding: 0 12px;
  }
  
  .header-title {
    font-size: 16px;
    padding: 0 12px;
  }
  
  .main-content.with-padding {
    padding: 12px;
  }
}

/* 横屏适配 */
.mobile-layout.is-landscape .header-content {
  height: 48px;
}

.mobile-layout.is-landscape .main-content.with-padding {
  padding: 12px 16px;
}

/* iOS适配 */
.mobile-layout.is-ios {
  /* iOS特有的样式调整 */
}

/* Android适配 */
.mobile-layout.is-android {
  /* Android特有的样式调整 */
}

/* 微信浏览器适配 */
.mobile-layout.is-wechat {
  /* 微信浏览器特有的样式调整 */
}
</style>
