// 前端API服务 - 与后端API通信
import type { 
  User, 
  TestSession, 
  AnswerRecord, 
  PaymentOrder, 
  UserBehaviorLog, 
  ShareRecord 
} from './database';

class ApiService {
  private baseURL = '/api/v1';

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        const error = new Error(`API请求失败: ${response.status} ${response.statusText}`) as any;
        error.status = response.status;
        throw error;
      }

      return await response.json();
    } catch (error: any) {
      // 对于用户查询的404错误，不记录为错误（这是正常情况）
      if (error.status === 404 && endpoint.includes('/users/') && options.method !== 'POST') {
        console.debug(`用户查询404 [${endpoint}]:`, '用户不存在（正常情况）');
      } else {
        console.error(`API请求错误 [${endpoint}]:`, error);
      }
      throw error;
    }
  }

  // 用户相关
  async createUser(user: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<User> {
    return this.request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(user),
    });
  }

  async getUserById(id: string): Promise<User | null> {
    try {
      return await this.request<User>(`/users/${id}`);
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) {
        return null;
      }
      throw error;
    }
  }

  async updateUser(id: string, updates: Partial<User>): Promise<void> {
    await this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // 测试会话相关
  async createTestSession(session: Omit<TestSession, 'id' | 'created_at' | 'updated_at'>): Promise<TestSession> {
    return this.request<TestSession>('/test-sessions', {
      method: 'POST',
      body: JSON.stringify(session),
    });
  }

  async getTestSessionById(id: string): Promise<TestSession | null> {
    try {
      return await this.request<TestSession>(`/test-sessions/${id}`);
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) {
        return null;
      }
      throw error;
    }
  }

  async updateTestSession(id: string, updates: Partial<TestSession>): Promise<void> {
    await this.request(`/test-sessions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async getTestSessionsByUserId(userId: string): Promise<TestSession[]> {
    return this.request<TestSession[]>(`/users/${userId}/test-sessions`);
  }

  // 答案记录相关
  async saveAnswer(answer: Omit<AnswerRecord, 'id' | 'created_at'>): Promise<AnswerRecord> {
    return this.request<AnswerRecord>('/answers', {
      method: 'POST',
      body: JSON.stringify(answer),
    });
  }

  async getAnswersBySessionId(sessionId: string): Promise<AnswerRecord[]> {
    return this.request<AnswerRecord[]>(`/test-sessions/${sessionId}/answers`);
  }

  // 支付订单相关
  async createPaymentOrder(order: Omit<PaymentOrder, 'id' | 'created_at' | 'updated_at'>): Promise<PaymentOrder> {
    return this.request<PaymentOrder>('/payment-orders', {
      method: 'POST',
      body: JSON.stringify(order),
    });
  }

  async getPaymentOrderById(id: string): Promise<PaymentOrder | null> {
    try {
      return await this.request<PaymentOrder>(`/payment-orders/${id}`);
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) {
        return null;
      }
      throw error;
    }
  }

  async updatePaymentOrder(id: string, updates: Partial<PaymentOrder>): Promise<void> {
    await this.request(`/payment-orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // 用户行为日志
  async logUserBehavior(log: Omit<UserBehaviorLog, 'id' | 'created_at'>): Promise<void> {
    await this.request('/user-behavior', {
      method: 'POST',
      body: JSON.stringify(log),
    });
  }

  async getUserBehaviorLogs(userId: string, limit?: number): Promise<UserBehaviorLog[]> {
    const params = limit ? `?limit=${limit}` : '';
    return this.request<UserBehaviorLog[]>(`/users/${userId}/behavior-logs${params}`);
  }

  // 分享记录相关
  async createShareRecord(share: Omit<ShareRecord, 'id' | 'created_at'>): Promise<ShareRecord> {
    return this.request<ShareRecord>('/share-records', {
      method: 'POST',
      body: JSON.stringify(share),
    });
  }

  async getShareRecordsBySessionId(sessionId: string): Promise<ShareRecord[]> {
    return this.request<ShareRecord[]>(`/test-sessions/${sessionId}/shares`);
  }

  // 健康检查
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request<{ status: string; timestamp: string }>('/../health');
  }

  // 统计数据
  async getStatistics(): Promise<{
    totalUsers: number;
    totalSessions: number;
    completedSessions: number;
    todayTests: number;
  }> {
    return this.request('/statistics');
  }
}

// 创建并导出API服务实例
export const apiService = new ApiService();
