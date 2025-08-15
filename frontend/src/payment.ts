// 微信支付相关工具函数
import { paymentConfig, isTestMode, getTestModeMessage } from '@/config/payment'

interface WechatPayConfig {
  appId: string
  timeStamp: string
  nonceStr: string
  package: string
  signType: string
  paySign: string
  isTestMode?: boolean
  testConfig?: {
    delay: number
    successRate: number
    transactionId: string
    bankType: string
  }
}

interface PaymentResult {
  success: boolean
  message: string
  orderId?: string
  isTestMode?: boolean
  testInfo?: any
}

// 检查微信环境
export const isWechatBrowser = (): boolean => {
  // 测试模式下跳过微信环境检查
  if (isTestMode()) {
    return true
  }
  
  const ua = navigator.userAgent.toLowerCase()
  return ua.includes('micromessenger')
}

// 调用微信支付
export const invokeWechatPay = (config: WechatPayConfig): Promise<PaymentResult> => {
  return new Promise((resolve) => {
    // 测试模式模拟支付成功
    if (isTestMode()) {
      const delay = config.testConfig?.delay || paymentConfig.testConfig.delay;
      const successRate = config.testConfig?.successRate || paymentConfig.testConfig.successRate;
      
      setTimeout(() => {
        // 根据成功率决定支付结果
        const isSuccess = Math.random() * 100 < successRate;
        
        if (isSuccess) {
          const testInfo = {
            delay,
            successRate,
            transactionId: config.testConfig?.transactionId || paymentConfig.testConfig.transactionId,
            bankType: config.testConfig?.bankType || paymentConfig.testConfig.bankType
          };
          
          resolve({
            success: true,
            message: '支付成功（测试模式模拟）',
            isTestMode: true,
            testInfo
          });
        } else {
          resolve({
            success: false,
            message: '支付失败（测试模式模拟）',
            isTestMode: true
          });
        }
      }, delay);
      return;
    }
    
    if (!isWechatBrowser()) {
      resolve({
        success: false,
        message: '请在微信中打开此页面进行支付'
      })
      return
    }

    // 检查微信JS-SDK是否已加载
    if (typeof window.WeixinJSBridge === 'undefined') {
      resolve({
        success: false,
        message: '微信支付环境未就绪，请稍后重试'
      })
      return
    }

    // v3 使用 signType=RSA
    window.WeixinJSBridge.invoke('getBrandWCPayRequest', {
      appId: config.appId,
      timeStamp: config.timeStamp,
      nonceStr: config.nonceStr,
      package: config.package,
      signType: config.signType || 'RSA',
      paySign: config.paySign
    }, (res: any) => {
      if (res.err_msg === 'get_brand_wcpay_request:ok') {
        resolve({
          success: true,
          message: '支付成功'
        })
      } else if (res.err_msg === 'get_brand_wcpay_request:cancel') {
        resolve({
          success: false,
          message: '用户取消支付'
        })
      } else {
        resolve({
          success: false,
          message: '支付失败，请重试'
        })
      }
    })
  })
}

// 创建支付订单
export const createPaymentOrder = async (amount: number, productName: string): Promise<WechatPayConfig | null> => {
  try {
    // 测试模式使用模拟数据
    if (isTestMode()) {
      // 模拟网络延迟
      const delay = paymentConfig.testConfig.delay;
      await new Promise(resolve => setTimeout(resolve, delay));
      
      return {
        appId: paymentConfig.wechat.appId || 'wx1234567890abcdef',
        timeStamp: Math.floor(Date.now() / 1000).toString(),
        nonceStr: Math.random().toString(36).substring(2, 15),
        package: `prepay_id=wx${Date.now()}`,
        signType: 'MD5',
        paySign: 'A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6',
        isTestMode: true,
        testConfig: {
          delay: paymentConfig.testConfig.delay,
          successRate: paymentConfig.testConfig.successRate,
          transactionId: paymentConfig.testConfig.transactionId,
          bankType: paymentConfig.testConfig.bankType
        }
      }
    }
    
    // 生产环境调用真实API：使用统一的支付订单接口
    const userId = localStorage.getItem('user_id') || `user_${Date.now()}`
    localStorage.setItem('user_id', userId)
    const sessionId = localStorage.getItem('session_id') || null
    const openid = localStorage.getItem('wechat_openid') || null
    const response = await fetch('/api/payment-orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: userId,
        session_id: sessionId,
        product_type: 'premium_report',
        product_name: productName,
        original_amount: amount * 100,
        final_amount: amount * 100,
        currency: 'CNY',
        payment_method: 'wechat',
        openid
      })
    })

    if (!response.ok) {
      throw new Error('创建订单失败')
    }

    const data = await response.json()
    return data?.data?.paymentConfig || null
  } catch (error) {
    console.error('创建支付订单失败:', error)
    return null
  }
}

// 处理支付流程
export const handlePayment = async (amount: number, productName: string): Promise<PaymentResult> => {
  try {
    // 创建订单
    const paymentConfig = await createPaymentOrder(amount, productName)
    if (!paymentConfig) {
      return {
        success: false,
        message: '创建订单失败，请重试'
      }
    }

    // 调用微信支付
    const result = await invokeWechatPay(paymentConfig)
    return result
  } catch (error) {
    console.error('支付处理失败:', error)
    return {
      success: false,
      message: '支付处理失败，请重试'
    }
  }
}

// 声明全局微信对象类型
declare global {
  interface Window {
    WeixinJSBridge: any
  }
}