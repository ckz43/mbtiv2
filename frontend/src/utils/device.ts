/**
 * 设备检测和移动端适配工具
 */

export interface DeviceInfo {
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  isIOS: boolean
  isAndroid: boolean
  isWeChat: boolean
  screenWidth: number
  screenHeight: number
  pixelRatio: number
  orientation: 'portrait' | 'landscape'
  safeArea: {
    top: number
    bottom: number
    left: number
    right: number
  }
}

class DeviceDetector {
  private _deviceInfo: DeviceInfo | null = null

  /**
   * 获取设备信息
   */
  getDeviceInfo(): DeviceInfo {
    if (this._deviceInfo) {
      return this._deviceInfo
    }

    const userAgent = navigator.userAgent.toLowerCase()
    const screenWidth = window.innerWidth
    const screenHeight = window.innerHeight

    // 基础设备类型判断
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent) || screenWidth <= 768
    const isTablet = /ipad|android(?!.*mobile)/i.test(userAgent) || (screenWidth > 768 && screenWidth <= 1024)
    const isDesktop = !isMobile && !isTablet

    // 操作系统判断
    const isIOS = /iphone|ipad|ipod/i.test(userAgent)
    const isAndroid = /android/i.test(userAgent)

    // 微信浏览器判断
    const isWeChat = /micromessenger/i.test(userAgent)

    // 屏幕方向
    const orientation = screenWidth > screenHeight ? 'landscape' : 'portrait'

    // 安全区域（主要用于iOS刘海屏适配）
    const safeArea = this.getSafeArea()

    this._deviceInfo = {
      isMobile,
      isTablet,
      isDesktop,
      isIOS,
      isAndroid,
      isWeChat,
      screenWidth,
      screenHeight,
      pixelRatio: window.devicePixelRatio || 1,
      orientation,
      safeArea
    }

    return this._deviceInfo
  }

  /**
   * 获取安全区域信息
   */
  private getSafeArea() {
    // 尝试获取CSS环境变量
    const computedStyle = getComputedStyle(document.documentElement)
    
    return {
      top: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-top)')) || 0,
      bottom: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-bottom)')) || 0,
      left: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-left)')) || 0,
      right: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-right)')) || 0
    }
  }

  /**
   * 监听屏幕方向变化
   */
  onOrientationChange(callback: (orientation: 'portrait' | 'landscape') => void) {
    const handleOrientationChange = () => {
      const newOrientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'
      
      // 更新缓存的设备信息
      if (this._deviceInfo) {
        this._deviceInfo.orientation = newOrientation
        this._deviceInfo.screenWidth = window.innerWidth
        this._deviceInfo.screenHeight = window.innerHeight
      }
      
      callback(newOrientation)
    }

    window.addEventListener('orientationchange', handleOrientationChange)
    window.addEventListener('resize', handleOrientationChange)

    // 返回清理函数
    return () => {
      window.removeEventListener('orientationchange', handleOrientationChange)
      window.removeEventListener('resize', handleOrientationChange)
    }
  }

  /**
   * 设置视口元标签（用于移动端适配）
   */
  setViewportMeta() {
    let viewportMeta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement
    
    if (!viewportMeta) {
      viewportMeta = document.createElement('meta')
      viewportMeta.name = 'viewport'
      document.head.appendChild(viewportMeta)
    }

    // 设置移动端优化的视口参数
    viewportMeta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
  }

  /**
   * 添加设备相关的CSS类到body
   */
  addDeviceClasses() {
    const deviceInfo = this.getDeviceInfo()
    const body = document.body

    // 清除之前的设备类
    body.classList.remove('mobile', 'tablet', 'desktop', 'ios', 'android', 'wechat', 'portrait', 'landscape')

    // 添加设备类型类
    if (deviceInfo.isMobile) body.classList.add('mobile')
    if (deviceInfo.isTablet) body.classList.add('tablet')
    if (deviceInfo.isDesktop) body.classList.add('desktop')
    
    // 添加操作系统类
    if (deviceInfo.isIOS) body.classList.add('ios')
    if (deviceInfo.isAndroid) body.classList.add('android')
    
    // 添加浏览器类
    if (deviceInfo.isWeChat) body.classList.add('wechat')
    
    // 添加方向类
    body.classList.add(deviceInfo.orientation)
  }

  /**
   * 重置设备信息缓存（在屏幕尺寸变化时调用）
   */
  resetCache() {
    this._deviceInfo = null
  }
}

// 导出单例实例
export const deviceDetector = new DeviceDetector()

// 导出便捷的检测函数
export const isMobile = () => deviceDetector.getDeviceInfo().isMobile
export const isTablet = () => deviceDetector.getDeviceInfo().isTablet
export const isDesktop = () => deviceDetector.getDeviceInfo().isDesktop
export const isIOS = () => deviceDetector.getDeviceInfo().isIOS
export const isAndroid = () => deviceDetector.getDeviceInfo().isAndroid
export const isWeChat = () => deviceDetector.getDeviceInfo().isWeChat

// Vue 3 Composition API 集成
export function useDevice() {
  const deviceInfo = deviceDetector.getDeviceInfo()
  
  return {
    deviceInfo,
    isMobile: deviceInfo.isMobile,
    isTablet: deviceInfo.isTablet,
    isDesktop: deviceInfo.isDesktop,
    isIOS: deviceInfo.isIOS,
    isAndroid: deviceInfo.isAndroid,
    isWeChat: deviceInfo.isWeChat,
    orientation: deviceInfo.orientation,
    screenWidth: deviceInfo.screenWidth,
    screenHeight: deviceInfo.screenHeight
  }
}
