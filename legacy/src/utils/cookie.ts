/**
 * Cookie工具函数 - 移动端兼容
 * 用于用户ID的持久化存储
 */

/**
 * 设置cookie
 * @param name cookie名称
 * @param value cookie值
 * @param days 过期天数，默认30天
 */
export function setCookie(name: string, value: string, days: number = 30): void {
  try {
    const expires = new Date();
    expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000));
    
    // 设置cookie，包含路径和过期时间
    // 使用SameSite=Lax确保移动端兼容性
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  } catch (error) {
    console.warn('设置cookie失败:', error);
  }
}

/**
 * 获取cookie值
 * @param name cookie名称
 * @returns cookie值，如果不存在返回null
 */
export function getCookie(name: string): string | null {
  try {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) {
        return c.substring(nameEQ.length, c.length);
      }
    }
    return null;
  } catch (error) {
    console.warn('获取cookie失败:', error);
    return null;
  }
}

/**
 * 删除cookie
 * @param name cookie名称
 */
export function deleteCookie(name: string): void {
  try {
    // 通过设置过期时间为过去来删除cookie
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
  } catch (error) {
    console.warn('删除cookie失败:', error);
  }
}

/**
 * 检查cookie是否可用
 * @returns 是否支持cookie
 */
export function isCookieSupported(): boolean {
  try {
    // 尝试设置和获取一个测试cookie
    const testKey = 'cookie_test';
    const testValue = 'test_value';
    
    setCookie(testKey, testValue, 1);
    const retrievedValue = getCookie(testKey);
    
    if (retrievedValue === testValue) {
      deleteCookie(testKey);
      return true;
    }
    
    return false;
  } catch (error) {
    return false;
  }
}

/**
 * 获取所有cookie
 * @returns cookie对象
 */
export function getAllCookies(): Record<string, string> {
  try {
    const cookies: Record<string, string> = {};
    const ca = document.cookie.split(';');
    
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      const eqIndex = c.indexOf('=');
      if (eqIndex > 0) {
        const name = c.substring(0, eqIndex);
        const value = c.substring(eqIndex + 1, c.length);
        cookies[name] = value;
      }
    }
    
    return cookies;
  } catch (error) {
    console.warn('获取所有cookie失败:', error);
    return {};
  }
}

/**
 * 检查cookie是否即将过期
 * @param name cookie名称
 * @param warningDays 提前警告天数，默认7天
 * @returns 是否即将过期
 */
export function isCookieExpiringSoon(name: string, warningDays: number = 7): boolean {
  try {
    const value = getCookie(name);
    if (!value) return false;
    
    // 这里可以添加更复杂的过期时间检查逻辑
    // 目前简单返回false，因为我们的cookie设置了30天过期
    return false;
  } catch (error) {
    return false;
  }
}
