import { ref, reactive } from 'vue'

export interface Toast {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title?: string
  message: string
  duration?: number
  persistent?: boolean
}

const toasts = ref<Toast[]>([])
let toastIdCounter = 0

export const useToast = () => {
  const showToast = (toast: Omit<Toast, 'id'>) => {
    const id = `toast-${++toastIdCounter}`
    const newToast: Toast = {
      id,
      duration: 4000,
      ...toast
    }
    
    toasts.value.push(newToast)
    
    if (!newToast.persistent && newToast.duration) {
      setTimeout(() => {
        removeToast(id)
      }, newToast.duration)
    }
    
    return id
  }

  const removeToast = (id: string) => {
    const index = toasts.value.findIndex(toast => toast.id === id)
    if (index > -1) {
      toasts.value.splice(index, 1)
    }
  }

  const clearAllToasts = () => {
    toasts.value = []
  }

  const success = (message: string, title?: string, options?: Partial<Toast>) => {
    return showToast({ type: 'success', message, title, ...options })
  }

  const error = (message: string, title?: string, options?: Partial<Toast>) => {
    return showToast({ type: 'error', message, title, ...options })
  }

  const warning = (message: string, title?: string, options?: Partial<Toast>) => {
    return showToast({ type: 'warning', message, title, ...options })
  }

  const info = (message: string, title?: string, options?: Partial<Toast>) => {
    return showToast({ type: 'info', message, title, ...options })
  }

  return {
    toasts,
    showToast,
    removeToast,
    clearAllToasts,
    success,
    error,
    warning,
    info
  }
}
