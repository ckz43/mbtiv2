import { getOrCreateUserId, getCurrentUserId } from './userIdManager.js';

// API配置
const API_CONFIG = {
  // 基础配置
  BASE_URL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  TIMEOUT: 10000,
  
  // 请求头配置
  HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
};

// 获取认证token
function getAuthToken() {
  return localStorage.getItem('auth_token') || null;
}

// 获取用户ID
function getUserId() {
  return getCurrentUserId() || getOrCreateUserId();
}

// 基础请求函数
async function apiRequest(endpoint, options = {}) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  
  // 默认配置
  const defaultOptions = {
    method: 'GET',
    headers: {
      ...API_CONFIG.HEADERS,
      ...options.headers
    },
    timeout: API_CONFIG.TIMEOUT
  };

  // 合并选项
  const finalOptions = { ...defaultOptions, ...options };
  
  // 添加认证token
  const token = getAuthToken();
  if (token) {
    finalOptions.headers.Authorization = `Bearer ${token}`;
  }

  try {
    console.log(`📤 发送请求: ${finalOptions.method} ${url}`);
    
    const response = await fetch(url, finalOptions);
    
    console.log(`📥 收到响应: ${response.status} ${url}`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data;
    
  } catch (error) {
    console.error(`❌ 请求失败: ${finalOptions.method} ${url}`, error);
    throw error;
  }
}

// GET请求
export async function apiGet(endpoint, options = {}) {
  return apiRequest(endpoint, { ...options, method: 'GET' });
}

// POST请求
export async function apiPost(endpoint, data = {}, options = {}) {
  return apiRequest(endpoint, {
    ...options,
    method: 'POST',
    body: JSON.stringify(data)
  });
}

// PUT请求
export async function apiPut(endpoint, data = {}, options = {}) {
  return apiRequest(endpoint, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

// DELETE请求
export async function apiDelete(endpoint, options = {}) {
  return apiRequest(endpoint, { ...options, method: 'DELETE' });
}

// 用户相关API
export const userAPI = {
  // 创建或获取用户
  async createOrGetUser(userData = {}) {
    const userId = getUserId();
    
    // 如果前端没有提供user_id，使用本地存储的
    if (!userData.user_id) {
      userData.user_id = userId;
    }
    
    console.log('🆔 使用用户ID:', userData.user_id);
    
    return apiPost('/users', userData);
  },
  
  // 获取用户信息
  async getUserInfo(userId = null) {
    const targetUserId = userId || getUserId();
    return apiGet(`/users/${targetUserId}`);
  },
  
  // 更新用户信息
  async updateUser(userId, userData) {
    const targetUserId = userId || getUserId();
    return apiPut(`/users/${targetUserId}`, userData);
  }
};

// 测试相关API
export const testAPI = {
  // 创建测试会话
  async createTestSession(sessionData = {}) {
    const userId = getUserId();
    
    if (!sessionData.user_id) {
      sessionData.user_id = userId;
    }
    
    return apiPost('/tests/sessions', sessionData);
  },
  
  // 获取测试会话
  async getTestSession(sessionId) {
    return apiGet(`/tests/sessions/${sessionId}`);
  },
  
  // 提交测试答案
  async submitAnswer(sessionId, answerData) {
    return apiPost(`/tests/sessions/${sessionId}/answers`, answerData);
  },
  
  // 完成测试
  async completeTest(sessionId, completionData) {
    return apiPost(`/tests/sessions/${sessionId}/complete`, completionData);
  }
};

// 结果相关API
export const resultAPI = {
  // 获取测试结果
  async getTestResult(sessionId) {
    return apiGet(`/tests/results/${sessionId}`);
  },
  
  // 保存测试结果
  async saveTestResult(resultData) {
    return apiPost('/tests/results', resultData);
  }
};

// 行为日志API
export const behaviorAPI = {
  // 记录用户行为
  async logUserBehavior(behaviorData = {}) {
    const userId = getUserId();
    
    if (!behaviorData.user_id) {
      behaviorData.user_id = userId;
    }
    
    return apiPost('/analytics/behavior', behaviorData);
  }
};

// 导出配置
export { API_CONFIG }
