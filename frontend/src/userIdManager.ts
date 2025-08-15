/**
 * 用户ID管理工具
 * 确保用户ID的唯一性和一致性，避免重复创建用户
 */

const USER_ID_KEY = 'mbti_user_id';
const USER_ID_PREFIX = 'user_';

/**
 * 生成唯一的用户ID
 * @returns {string} 唯一的用户ID
 */
export function generateUniqueUserId() {
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substr(2, 12);
  return `${USER_ID_PREFIX}${timestamp}_${randomStr}`;
}

/**
 * 获取或创建用户ID
 * @returns {string} 用户ID
 */
export function getOrCreateUserId() {
  let userId = localStorage.getItem(USER_ID_KEY);
  
  if (!userId) {
    userId = generateUniqueUserId();
    localStorage.setItem(USER_ID_KEY, userId);
    console.log('🆔 创建新用户ID:', userId);
  } else {
    console.log('🆔 使用现有用户ID:', userId);
  }
  
  return userId;
}

/**
 * 获取当前用户ID
 * @returns {string|null} 用户ID，如果不存在则返回null
 */
export function getCurrentUserId() {
  return localStorage.getItem(USER_ID_KEY);
}

/**
 * 设置用户ID
 * @param {string} userId 用户ID
 */
export function setUserId(userId) {
  if (userId && typeof userId === 'string') {
    localStorage.setItem(USER_ID_KEY, userId);
    console.log('🆔 设置用户ID:', userId);
  } else {
    console.warn('⚠️ 无效的用户ID:', userId);
  }
}

/**
 * 清除用户ID
 */
export function clearUserId() {
  localStorage.removeItem(USER_ID_KEY);
  console.log('🗑️ 清除用户ID');
}

/**
 * 验证用户ID格式
 * @param {string} userId 用户ID
 * @returns {boolean} 是否为有效格式
 */
export function isValidUserId(userId) {
  if (!userId || typeof userId !== 'string') {
    return false;
  }
  
  // 检查格式: user_timestamp_randomstring
  const pattern = /^user_\d+_[a-z0-9]+$/;
  return pattern.test(userId);
}

/**
 * 检查用户ID是否过期（可选功能）
 * @param {string} userId 用户ID
 * @param {number} maxAge 最大年龄（毫秒），默认7天
 * @returns {boolean} 是否过期
 */
export function isUserIdExpired(userId, maxAge = 7 * 24 * 60 * 60 * 1000) {
  if (!userId) return true;
  
  try {
    const parts = userId.split('_');
    if (parts.length < 2) return true;
    
    const timestamp = parseInt(parts[1]);
    if (isNaN(timestamp)) return true;
    
    const age = Date.now() - timestamp;
    return age > maxAge;
  } catch (error) {
    console.error('检查用户ID过期时出错:', error);
    return true;
  }
}

/**
 * 刷新用户ID（如果过期）
 * @param {number} maxAge 最大年龄（毫秒）
 * @returns {string} 新的或现有的用户ID
 */
export function refreshUserIdIfNeeded(maxAge = 7 * 24 * 60 * 60 * 1000) {
  const currentUserId = getCurrentUserId();
  
  if (!currentUserId || isUserIdExpired(currentUserId, maxAge)) {
    console.log('🔄 用户ID已过期，创建新的用户ID');
    clearUserId();
    return getOrCreateUserId();
  }
  
  return currentUserId;
}

/**
 * 获取用户ID信息
 * @returns {Object} 用户ID相关信息
 */
export function getUserIdInfo() {
  const userId = getCurrentUserId();
  
  if (!userId) {
    return {
      exists: false,
      userId: null,
      isValid: false,
      isExpired: true,
      age: null
    };
  }
  
  try {
    const parts = userId.split('_');
    const timestamp = parseInt(parts[1]);
    const age = Date.now() - timestamp;
    
    return {
      exists: true,
      userId,
      isValid: isValidUserId(userId),
      isExpired: isUserIdExpired(userId),
      age,
      ageFormatted: formatAge(age)
    };
  } catch (error) {
    return {
      exists: true,
      userId,
      isValid: false,
      isExpired: true,
      age: null
    };
  }
}

/**
 * 格式化年龄显示
 * @param {number} age 年龄（毫秒）
 * @returns {string} 格式化的年龄
 */
function formatAge(age) {
  if (age < 1000) return '刚刚';
  if (age < 60 * 1000) return `${Math.floor(age / 1000)}秒前`;
  if (age < 60 * 60 * 1000) return `${Math.floor(age / (60 * 1000))}分钟前`;
  if (age < 24 * 60 * 60 * 1000) return `${Math.floor(age / (60 * 60 * 1000))}小时前`;
  return `${Math.floor(age / (24 * 60 * 60 * 1000))}天前`;
}

// 导出所有函数
export default {
  generateUniqueUserId,
  getOrCreateUserId,
  getCurrentUserId,
  setUserId,
  clearUserId,
  isValidUserId,
  isUserIdExpired,
  refreshUserIdIfNeeded,
  getUserIdInfo
};
