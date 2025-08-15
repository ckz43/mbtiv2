// 用户ID管理工具 - 处理用户唯一标识符的生成和管理

import { v4 as uuidv4 } from 'uuid';

const USER_ID_KEY = 'mbti_user_id';

/**
 * 生成新的用户ID
 */
export const generateUserId = (): string => {
  return uuidv4();
};

/**
 * 获取或创建用户ID
 * 如果本地存储中没有用户ID，则创建一个新的
 */
export const getOrCreateUserId = (): string => {
  try {
    let userId = localStorage.getItem(USER_ID_KEY);
    
    if (!userId) {
      userId = generateUserId();
      localStorage.setItem(USER_ID_KEY, userId);
    }
    
    return userId;
  } catch (error) {
    console.warn('Error accessing localStorage for user ID:', error);
    // 如果无法访问localStorage，返回临时ID
    return generateUserId();
  }
};

/**
 * 获取当前用户ID（不创建新的）
 */
export const getCurrentUserId = (): string | null => {
  try {
    return localStorage.getItem(USER_ID_KEY);
  } catch (error) {
    console.warn('Error accessing localStorage for user ID:', error);
    return null;
  }
};

/**
 * 设置用户ID
 */
export const setUserId = (userId: string): boolean => {
  try {
    localStorage.setItem(USER_ID_KEY, userId);
    return true;
  } catch (error) {
    console.warn('Error setting user ID in localStorage:', error);
    return false;
  }
};

/**
 * 清除用户ID
 */
export const clearUserId = (): boolean => {
  try {
    localStorage.removeItem(USER_ID_KEY);
    return true;
  } catch (error) {
    console.warn('Error clearing user ID from localStorage:', error);
    return false;
  }
};

/**
 * 验证用户ID格式是否有效
 */
export const isValidUserId = (userId: string): boolean => {
  // 检查是否为有效的UUID格式
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(userId);
};

/**
 * 生成会话ID
 */
export const generateSessionId = (): string => {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export default {
  generateUserId,
  getOrCreateUserId,
  getCurrentUserId,
  setUserId,
  clearUserId,
  isValidUserId,
  generateSessionId
};
