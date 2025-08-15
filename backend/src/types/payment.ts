// 支付相关类型定义

export interface PaymentOrderData {
  // 基本订单信息
  id: string
  user_id: string
  session_id: string
  amount: number
  currency?: string
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded'
  payment_method?: string
  
  // 微信支付相关字段
  appid?: string
  mch_id?: string
  out_trade_no?: string
  transaction_id?: string
  trade_type?: string
  prepay_id?: string
  code_url?: string
  
  // 支付宝相关字段
  alipay_trade_no?: string
  buyer_id?: string
  seller_id?: string
  
  // 银行卡支付相关
  bank_type?: string
  card_type?: string
  
  // 时间字段
  time_start?: Date
  time_expire?: Date
  created_at?: Date
  paid_at?: Date
  refunded_at?: Date
  
  // 完整响应数据
  payment_response?: any
  callback_data?: any
  notify_data?: any
  
  // 测试相关
  is_test_mode?: boolean
  test_scenario?: string
  
  // 其他信息
  device_info?: string
  client_ip?: string
  user_agent?: string
  attach_data?: string
  goods_tag?: string
  detail?: any
  fee_type?: string
}

// 微信支付统一下单请求参数
export interface WechatPayUnifiedOrderRequest {
  appid: string
  mch_id: string
  device_info?: string
  nonce_str: string
  sign: string
  sign_type?: string
  body: string
  detail?: string
  attach?: string
  out_trade_no: string
  fee_type?: string
  total_fee: number
  spbill_create_ip: string
  time_start?: string
  time_expire?: string
  goods_tag?: string
  notify_url: string
  trade_type: string
  product_id?: string
  limit_pay?: string
  openid?: string
  scene_info?: string
}

// 微信支付统一下单响应
export interface WechatPayUnifiedOrderResponse {
  return_code: string
  return_msg?: string
  appid?: string
  mch_id?: string
  device_info?: string
  nonce_str?: string
  sign?: string
  result_code?: string
  err_code?: string
  err_code_des?: string
  trade_type?: string
  prepay_id?: string
  code_url?: string
}

// 微信支付回调通知
export interface WechatPayNotifyData {
  appid: string
  bank_type: string
  cash_fee: string
  fee_type: string
  is_subscribe: string
  mch_id: string
  nonce_str: string
  openid: string
  out_trade_no: string
  result_code: string
  return_code: string
  sign: string
  time_end: string
  total_fee: string
  trade_type: string
  transaction_id: string
}

// 支付宝支付相关接口
export interface AlipayTradeCreateRequest {
  out_trade_no: string
  total_amount: string
  subject: string
  buyer_id: string
  body?: string
  goods_detail?: any
  extend_params?: any
  timeout_express?: string
  settle_info?: any
}

export interface AlipayTradeCreateResponse {
  code: string
  msg: string
  out_trade_no?: string
  trade_no?: string
  sub_code?: string
  sub_msg?: string
}

// 支付测试场景
export type PaymentTestScenario = 
  | 'success_immediately'    // 立即成功
  | 'success_delayed'        // 延迟成功
  | 'fail_insufficient_balance' // 余额不足
  | 'fail_network_error'     // 网络错误
  | 'fail_invalid_params'    // 参数错误
  | 'cancel_by_user'         // 用户取消
  | 'timeout'                // 支付超时

// 支付结果枚举
export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid', 
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}

// 支付方式枚举
export enum PaymentMethod {
  WECHAT_PAY = 'wechat_pay',
  ALIPAY = 'alipay',
  BANK_CARD = 'bank_card',
  APPLE_PAY = 'apple_pay',
  TEST_MODE = 'test_mode'
}
