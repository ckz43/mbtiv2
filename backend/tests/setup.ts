import { MockDatabase } from './mockDatabase';

// Mock DatabaseManager
jest.mock('../src/services/DatabaseManager', () => ({
  DatabaseManager: {
    getInstance: () => MockDatabase.getInstance()
  }
}));

// 全局测试设置
beforeAll(async () => {
  // 初始化数据库管理器
  const dbManager = MockDatabase.getInstance();
  await dbManager.initialize();
});

// 每个测试后清理数据
afterEach(async () => {
  const dbManager = MockDatabase.getInstance();
  
  // 清理所有表数据
  await dbManager.query('DELETE FROM users');
  await dbManager.query('DELETE FROM test_sessions');
  await dbManager.query('DELETE FROM payment_orders');
  await dbManager.query('DELETE FROM user_analytics');
});

// 测试完成后关闭数据库连接
afterAll(async () => {
  const dbManager = MockDatabase.getInstance();
  await dbManager.close();
});

// 全局测试工具函数
export const createTestUser = async (userData = {}) => {
  const defaultData = {
    id: 'test-user-' + Date.now(),
    device_info: JSON.stringify({ userAgent: 'test-agent' }),
    created_at: new Date().toISOString(),
    last_active_at: new Date().toISOString()
  };
  
  const user = { ...defaultData, ...userData };
  const dbManager = MockDatabase.getInstance();
  
  await dbManager.query(
    'INSERT INTO users (id, device_info, created_at, last_active_at) VALUES (?, ?, ?, ?)',
    [user.id, user.device_info, user.created_at, user.last_active_at]
  );
  
  return user;
};

export const createTestSession = async (sessionData = {}) => {
  const defaultData = {
    id: 'test-session-' + Date.now(),
    user_id: 'test-user-' + Date.now(),
    started_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    completed_at: null,
    current_question: 0,
    is_completed: 0,
    result: null
  };
  
  const session = { ...defaultData, ...sessionData };
  const dbManager = MockDatabase.getInstance();
  
  await dbManager.query(
    'INSERT INTO test_sessions (id, user_id, started_at, updated_at, completed_at, current_question, is_completed, result) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [session.id, session.user_id, session.started_at, session.updated_at, session.completed_at, session.current_question, session.is_completed, session.result]
  );
  
  return session;
};

export const createTestOrder = async (orderData = {}) => {
  const defaultData = {
    id: 'test-order-' + Date.now(),
    user_id: 'test-user-' + Date.now(),
    session_id: 'test-session-' + Date.now(),
    amount: '9.99',
    status: 'pending',
    payment_method: 'wechat',
    transaction_id: null,
    is_test_mode: 1,
    test_data: null,
    created_at: new Date().toISOString(),
    paid_at: null
  };
  
  const order = { ...defaultData, ...orderData };
  const dbManager = MockDatabase.getInstance();
  
  await dbManager.query(
    'INSERT INTO payment_orders (id, user_id, session_id, amount, status, payment_method, transaction_id, is_test_mode, test_data, created_at, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [order.id, order.user_id, order.session_id, order.amount, order.status, order.payment_method, order.transaction_id, order.is_test_mode, order.test_data, order.created_at, order.paid_at]
  );
  
  return order;
};
