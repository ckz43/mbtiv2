// 测试专用的内存数据库模拟
class MockDatabase {
  private static instance: MockDatabase;
  private data: {
    users: Map<string, any>;
    test_sessions: Map<string, any>;
    payment_orders: Map<string, any>;
    user_analytics: Map<string, any>;
  };

  private constructor() {
    this.data = {
      users: new Map(),
      test_sessions: new Map(),
      payment_orders: new Map(),
      user_analytics: new Map()
    };
  }

  static getInstance(): MockDatabase {
    if (!this.instance) {
      this.instance = new MockDatabase();
    }
    return this.instance;
  }

  async initialize(): Promise<void> {
    // 清空所有数据
    this.data.users.clear();
    this.data.test_sessions.clear();
    this.data.payment_orders.clear();
    this.data.user_analytics.clear();
  }

  async query(sql: string, params: any[] = []): Promise<any> {
    // 简单的SQL解析和模拟执行
    const upperSql = sql.toUpperCase();
    
    if (upperSql.includes('INSERT INTO')) {
      return this.handleInsert(sql, params);
    } else if (upperSql.includes('SELECT')) {
      return this.handleSelect(sql, params);
    } else if (upperSql.includes('UPDATE')) {
      return this.handleUpdate(sql, params);
    } else if (upperSql.includes('DELETE')) {
      return this.handleDelete(sql, params);
    }
    
    return [];
  }

  private handleInsert(sql: string, params: any[]): any {
    if (sql.includes('users')) {
      const user = {
        id: params[0],
        device_info: params[1],
        created_at: params[2],
        last_active_at: params[3]
      };
      this.data.users.set(user.id, user);
      return [{ insertId: user.id }];
    } else if (sql.includes('test_sessions')) {
      const session = {
        id: params[0],
        user_id: params[1],
        started_at: params[2],
        updated_at: params[3],
        completed_at: params[4],
        current_question: params[5],
        is_completed: params[6],
        result: params[7]
      };
      this.data.test_sessions.set(session.id, session);
      return [{ insertId: session.id }];
    } else if (sql.includes('payment_orders')) {
      const order = {
        id: params[0],
        user_id: params[1],
        session_id: params[2],
        amount: params[3],
        status: params[4],
        payment_method: params[5],
        transaction_id: params[6],
        is_test_mode: params[7],
        test_data: params[8],
        created_at: params[9],
        paid_at: params[10]
      };
      this.data.payment_orders.set(order.id, order);
      return [{ insertId: order.id }];
    }
    return [];
  }

  private handleSelect(sql: string, params: any[]): any {
    if (sql.includes('users')) {
      if (sql.includes('WHERE id =')) {
        const userId = params[0];
        const user = this.data.users.get(userId);
        return user ? [user] : [];
      }
      return Array.from(this.data.users.values());
    } else if (sql.includes('test_sessions')) {
      if (sql.includes('WHERE id =')) {
        const sessionId = params[0];
        const session = this.data.test_sessions.get(sessionId);
        return session ? [session] : [];
      } else if (sql.includes('WHERE user_id =')) {
        const userId = params[0];
        return Array.from(this.data.test_sessions.values()).filter(s => s.user_id === userId);
      }
      return Array.from(this.data.test_sessions.values());
    } else if (sql.includes('payment_orders')) {
      if (sql.includes('WHERE id =')) {
        const orderId = params[0];
        const order = this.data.payment_orders.get(orderId);
        return order ? [order] : [];
      } else if (sql.includes('WHERE user_id =')) {
        const userId = params[0];
        return Array.from(this.data.payment_orders.values()).filter(o => o.user_id === userId);
      }
      return Array.from(this.data.payment_orders.values());
    }
    return [];
  }

  private handleUpdate(sql: string, params: any[]): any {
    if (sql.includes('users')) {
      const userId = params[params.length - 1]; // 假设WHERE条件在最后
      const user = this.data.users.get(userId);
      if (user) {
        if (sql.includes('last_active_at')) {
          user.last_active_at = new Date().toISOString();
        }
        return { affectedRows: 1 };
      }
      return { affectedRows: 0 };
    } else if (sql.includes('test_sessions')) {
      const sessionId = params[params.length - 1];
      const session = this.data.test_sessions.get(sessionId);
      if (session) {
        Object.assign(session, {
          current_question: params[0],
          is_completed: params[1],
          result: params[2],
          completed_at: params[3]
        });
        return { affectedRows: 1 };
      }
    } else if (sql.includes('payment_orders')) {
      const orderId = params[params.length - 1];
      const order = this.data.payment_orders.get(orderId);
      if (order) {
        Object.assign(order, {
          status: params[0],
          transaction_id: params[1],
          paid_at: params[2]
        });
        return { affectedRows: 1 };
      }
    }
    return { affectedRows: 0 };
  }

  private handleDelete(sql: string, params: any[]): any {
    if (sql.includes('users')) {
      this.data.users.clear();
    } else if (sql.includes('test_sessions')) {
      this.data.test_sessions.clear();
    } else if (sql.includes('payment_orders')) {
      this.data.payment_orders.clear();
    } else if (sql.includes('user_analytics')) {
      this.data.user_analytics.clear();
    }
    return [{ affectedRows: 1 }];
  }

  async saveImmediate(table: string, data: any): Promise<void> {
    // 模拟INSERT ... ON DUPLICATE KEY UPDATE
    const id = data.id;
    if (table === 'users') {
      this.data.users.set(id, data);
    } else if (table === 'test_sessions') {
      this.data.test_sessions.set(id, data);
    } else if (table === 'payment_orders') {
      this.data.payment_orders.set(id, data);
    }
  }

  async saveEvent(userId: string, eventType: string, eventData: any): Promise<void> {
    // 模拟事件保存，在测试中可以忽略
    console.log(`Mock event: ${eventType} for user ${userId}`, eventData);
  }

  async close(): Promise<void> {
    // 清理数据
    this.data.users.clear();
    this.data.test_sessions.clear();
    this.data.payment_orders.clear();
    this.data.user_analytics.clear();
  }
}

export { MockDatabase };
