import { reactive } from 'vue'

export interface Toast {
  id: string
  title?: string
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
  duration?: number
  persistent?: boolean
}

interface ToastState {
  toasts: Toast[]
}

const state = reactive<ToastState>({
  toasts: []
})

let toastIdCounter = 0

export function useToast() {
  const show = (toast: Omit<Toast, 'id'>) => {
    const id = `toast-${++toastIdCounter}`
    const newToast: Toast = {
      id,
      duration: 5000, // 默认5秒
      ...toast
    }
    
    state.toasts.push(newToast)
    
    // 如果不是持久化toast，设置自动移除
    if (!newToast.persistent && newToast.duration && newToast.duration > 0) {
      setTimeout(() => {
        remove(id)
      }, newToast.duration)
    }
    
    return id
  }
  
  const remove = (id: string) => {
    const index = state.toasts.findIndex(toast => toast.id === id)
    if (index > -1) {
      state.toasts.splice(index, 1)
    }
  }
  
  const clear = () => {
    state.toasts.splice(0)
  }
  
  // 便捷方法
  const success = (message: string, options?: Partial<Omit<Toast, 'id' | 'type' | 'message'>>) => {
    return show({ ...options, message, type: 'success' })
  }
  
  const error = (message: string, options?: Partial<Omit<Toast, 'id' | 'type' | 'message'>>) => {
    return show({ ...options, message, type: 'error', duration: 8000 }) // 错误消息显示更久
  }
  
  const warning = (message: string, options?: Partial<Omit<Toast, 'id' | 'type' | 'message'>>) => {
    return show({ ...options, message, type: 'warning' })
  }
  
  const info = (message: string, options?: Partial<Omit<Toast, 'id' | 'type' | 'message'>>) => {
    return show({ ...options, message, type: 'info' })
  }
  
  return {
    toasts: state.toasts,
    show,
    remove,
    clear,
    success,
    error,
    warning,
    info
  }
}
