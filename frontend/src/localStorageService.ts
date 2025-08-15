// 本地存储服务 - 管理localStorage数据
import type { User, TestSession, AnswerRecord, PaymentOrder } from './database';

class LocalStorageService {
  private readonly PREFIX = 'mbti_';
  
  // 获取键名
  private getKey(key: string): string {
    return `${this.PREFIX}${key}`;
  }
  
  // 基础存储操作
  setItem(key: string, value: any): void {
    try {
      const serializedValue = JSON.stringify(value);
      localStorage.setItem(this.getKey(key), serializedValue);
    } catch (error) {
      console.error('存储数据失败:', error);
    }
  }
  
  getItem<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(this.getKey(key));
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error('读取数据失败:', error);
      return null;
    }
  }
  
  removeItem(key: string): void {
    try {
      localStorage.removeItem(this.getKey(key));
    } catch (error) {
      console.error('删除数据失败:', error);
    }
  }
  
  clear(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.PREFIX)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('清空数据失败:', error);
    }
  }
  
  // 用户相关
  saveUser(user: User): void {
    this.setItem(`user_${user.user_id}`, user);
    this.setItem('current_user_id', user.user_id);
  }
  
  getCurrentUser(): User | null {
    const userId = this.getItem<string>('current_user_id');
    if (!userId) return null;
    return this.getUser(userId);
  }
  
  getUser(userId: string): User | null {
    return this.getItem<User>(`user_${userId}`);
  }
  
  // 测试会话相关
  saveTestSession(session: TestSession): void {
    this.setItem(`session_${session.session_id}`, session);
    this.setItem('current_session_id', session.session_id);
  }
  
  getCurrentTestSession(): TestSession | null {
    const sessionId = this.getItem<string>('current_session_id');
    if (!sessionId) return null;
    return this.getTestSession(sessionId);
  }
  
  getTestSession(sessionId: string): TestSession | null {
    return this.getItem<TestSession>(`session_${sessionId}`);
  }
  
  getUserTestSessions(userId: string): TestSession[] {
    const keys = Object.keys(localStorage);
    const sessions: TestSession[] = [];
    
    keys.forEach(key => {
      if (key.startsWith(`${this.PREFIX}session_`)) {
        const session = this.getItem<TestSession>(key.replace(this.PREFIX, ''));
        if (session && session.user_id === userId) {
          sessions.push(session);
        }
      }
    });
    
    return sessions.sort((a, b) => 
      new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }
  
  // 答题记录相关
  saveAnswer(answer: AnswerRecord): void {
    const key = `answer_${answer.session_id}_${answer.question_index}`;
    this.setItem(key, answer);
    
    // 同时更新会话中的答题进度
    const session = this.getTestSession(answer.session_id);
    if (session) {
      const answers = this.getSessionAnswers(answer.session_id);
      session.answered_questions = answers.length;
      session.current_question_index = Math.max(
        session.current_question_index || 0,
        answer.question_index + 1
      );
      this.saveTestSession(session);
    }
  }
  
  getSessionAnswers(sessionId: string): AnswerRecord[] {
    const keys = Object.keys(localStorage);
    const answers: AnswerRecord[] = [];
    
    keys.forEach(key => {
      if (key.startsWith(`${this.PREFIX}answer_${sessionId}_`)) {
        const answer = this.getItem<AnswerRecord>(key.replace(this.PREFIX, ''));
        if (answer) {
          answers.push(answer);
        }
      }
    });
    
    return answers.sort((a, b) => a.question_index - b.question_index);
  }
  
  getAnswer(sessionId: string, questionIndex: number): AnswerRecord | null {
    return this.getItem<AnswerRecord>(`answer_${sessionId}_${questionIndex}`);
  }
  
  // 支付订单相关
  savePaymentOrder(order: PaymentOrder): void {
    this.setItem(`order_${order.order_id}`, order);
  }
  
  getPaymentOrder(orderId: string): PaymentOrder | null {
    return this.getItem<PaymentOrder>(`order_${orderId}`);
  }
  
  getUserPaymentOrders(userId: string): PaymentOrder[] {
    const keys = Object.keys(localStorage);
    const orders: PaymentOrder[] = [];
    
    keys.forEach(key => {
      if (key.startsWith(`${this.PREFIX}order_`)) {
        const order = this.getItem<PaymentOrder>(key.replace(this.PREFIX, ''));
        if (order && order.user_id === userId) {
          orders.push(order);
        }
      }
    });
    
    return orders.sort((a, b) => 
      new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }
  
  // 获取存储使用情况
  getStorageUsage(): {
    used: number;
    available: number;
    usedFormatted: string;
    availableFormatted: string;
    percentage: number;
  } {
    let totalSize = 0;
    
    try {
      for (const key in localStorage) {
        if (key.startsWith(this.PREFIX)) {
          totalSize += localStorage[key].length + key.length;
        }
      }
    } catch (error) {
      console.error('计算存储大小失败:', error);
    }
    
    const totalSizeBytes = totalSize * 2; // 每个字符约2字节
    const totalSizeMB = totalSizeBytes / (1024 * 1024);
    const availableMB = 5; // localStorage通常限制为5MB
    const usedMB = Math.min(totalSizeMB, availableMB);
    const percentage = (usedMB / availableMB) * 100;
    
    return {
      used: totalSizeBytes,
      available: availableMB * 1024 * 1024,
      usedFormatted: `${usedMB.toFixed(2)}MB`,
      availableFormatted: `${availableMB}MB`,
      percentage: Math.round(percentage)
    };
  }
  
  // 导出数据
  exportData(): string {
    const data: Record<string, any> = {};
    
    for (const key in localStorage) {
      if (key.startsWith(this.PREFIX)) {
        data[key] = localStorage[key];
      }
    }
    
    return JSON.stringify(data, null, 2);
  }

  // 导入数据
  importData(dataString: string): boolean {
    try {
      const data = JSON.parse(dataString);
      
      // 清空现有数据
      this.clear();
      
      // 导入新数据
      for (const key in data) {
        if (key.startsWith(this.PREFIX)) {
          localStorage.setItem(key, data[key]);
        }
      }
      
      return true;
    } catch (error) {
      console.error('导入数据失败:', error);
      return false;
    }
  }
  
  // 清空所有数据
  clearAllData(): void {
    this.clear();
  }
  
  // 获取所有存储的键
  getAllKeys(): string[] {
    const keys: string[] = [];
    
    for (const key in localStorage) {
      if (key.startsWith(this.PREFIX)) {
        keys.push(key.replace(this.PREFIX, ''));
      }
    }
    
    return keys;
  }
  
  // 数据统计
  getDataStats(): {
    userCount: number;
    sessionCount: number;
    answerCount: number;
    orderCount: number;
    totalSize: string;
  } {
    const keys = this.getAllKeys();
    
    const userCount = keys.filter(key => key.startsWith('user_')).length;
    const sessionCount = keys.filter(key => key.startsWith('session_')).length;
    const answerCount = keys.filter(key => key.startsWith('answer_')).length;
    const orderCount = keys.filter(key => key.startsWith('order_')).length;
    
    const { usedFormatted } = this.getStorageUsage();
    
    return {
      userCount,
      sessionCount,
      answerCount,
      orderCount,
      totalSize: usedFormatted
    };
  }
}

// 导出单例实例
export const localStorageService = new LocalStorageService();
export default localStorageService;
