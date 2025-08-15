// MBTI相关类型定义
export type MBTIType = 
  | 'INTJ' | 'INTP' | 'ENTJ' | 'ENTP'
  | 'INFJ' | 'INFP' | 'ENFJ' | 'ENFP'
  | 'ISTJ' | 'ISFJ' | 'ESTJ' | 'ESFJ'
  | 'ISTP' | 'ISFP' | 'ESTP' | 'ESFP'

export type Dimension = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P'

// 问题选项接口
export interface QuestionOption {
  text: string
  dimension: Dimension
  score: number
}

// 问题接口
export interface Question {
  id: number
  text: string
  options: QuestionOption[]
  category?: string
}

// 答案接口
export interface Answer {
  questionId: number
  selectedOption: number
  dimension: Dimension
  score: number
}

// 测试结果接口
export interface TestResult {
  type: MBTIType
  scores: Record<Dimension, number>
  percentages: {
    EI: number
    SN: number
    TF: number
    JP: number
  }
  timestamp?: number
  sessionId?: string
}

// 详细报告接口
export interface DetailedReport {
  id: string
  type: MBTIType
  result: TestResult
  analysis: {
    overview: string
    strengths: string[]
    weaknesses: string[]
    career: {
      suitable: string[]
      unsuitable: string[]
      development: string
    }
    relationships: {
      romantic: string
      friendship: string
      family: string
    }
    growth: {
      suggestions: string[]
      challenges: string[]
    }
  }
  createdAt: string
  updatedAt: string
}

// 性格类型详细信息
export interface PersonalityTypeInfo {
  type: MBTIType
  name: string
  nickname: string
  description: string
  characteristics: string[]
  strengths: string[]
  challenges: string[]
  careers: string[]
  relationships: {
    compatible: MBTIType[]
    challenging: MBTIType[]
  }
  famous: string[]
  percentage: number // 在人群中的占比
}

// 支付相关类型
export interface PaymentOrder {
  id: string
  amount: number
  status: 'pending' | 'paid' | 'failed' | 'cancelled'
  paymentMethod: 'wechat' | 'alipay'
  createdAt: string
  sessionId: string
  qrCode?: string
  transactionId?: string
}

// API响应通用格式
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  code?: number
}

// 用户信息（如果需要）
export interface UserInfo {
  id?: string
  sessionId: string
  testCount: number
  lastTestAt?: string
  reports: string[]
}

// 创始人信息
export interface FounderInfo {
  id: 'jung' | 'briggs' | 'myers'
  name: string
  englishName: string
  birth: string
  death?: string
  nationality: string
  profession: string
  achievements: string[]
  biography: string
  contributions: string[]
  quotes: string[]
  image: string
}

// 动画配置
export interface AnimationConfig {
  duration: number
  delay?: number
  easing?: string
}

// 主题颜色配置
export interface ThemeColors {
  primary: string
  secondary: string
  accent: string
  background: string
  surface: string
  text: string
}

// 错误类型
export interface AppError {
  code: string
  message: string
  details?: any
  timestamp: number
}

// 加载状态
export interface LoadingState {
  isLoading: boolean
  message?: string
  progress?: number
}

// 模态框配置
export interface ModalConfig {
  title: string
  content: string
  confirmText?: string
  cancelText?: string
  type?: 'info' | 'warning' | 'error' | 'success'
}

// 路由元信息
export interface RouteMeta {
  title?: string
  requiresAuth?: boolean
  requiresPayment?: boolean
  layout?: string
}

// 本地存储键名
export const STORAGE_KEYS = {
  TEST_PROGRESS: 'mbti_test_progress',
  TEST_RESULT: 'mbti_test_result',
  SESSION_ID: 'mbti_session_id',
  PAYMENT_STATUS: 'mbti_payment_status',
  USER_PREFERENCES: 'mbti_user_preferences'
} as const

// 常量定义
export const CONSTANTS = {
  QUESTION_COUNT: 60,
  PAYMENT_AMOUNT: 9.9,
  SESSION_TIMEOUT: 30 * 60 * 1000, // 30分钟
  API_TIMEOUT: 10000, // 10秒
  RETRY_ATTEMPTS: 3
} as const

// MBTI类型映射
export const MBTI_TYPE_NAMES: Record<MBTIType, string> = {
  'INTJ': '建筑师',
  'INTP': '思想家', 
  'ENTJ': '指挥官',
  'ENTP': '辩论家',
  'INFJ': '提倡者',
  'INFP': '调停者',
  'ENFJ': '主人公',
  'ENFP': '竞选者',
  'ISTJ': '物流师',
  'ISFJ': '守护者',
  'ESTJ': '总经理',
  'ESFJ': '执政官',
  'ISTP': '鉴赏家',
  'ISFP': '探险家',
  'ESTP': '企业家',
  'ESFP': '娱乐家'
}

// 维度描述
export const DIMENSION_DESCRIPTIONS = {
  E: '外向 - 从外部世界获得能量',
  I: '内向 - 从内心世界获得能量',
  S: '感觉 - 关注具体信息和细节',
  N: '直觉 - 关注可能性和概念',
  T: '思考 - 基于逻辑做决定',
  F: '情感 - 基于价值观做决定',
  J: '判断 - 偏好有序和计划',
  P: '感知 - 偏好灵活和适应'
} as const