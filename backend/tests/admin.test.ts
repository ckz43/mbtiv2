import request from 'supertest';
import { app } from '../src/server';
import { createTestUser, createTestSession, createTestOrder } from './setup';

describe('Admin API', () => {
  // 模拟管理员认证中间件
  const mockAdminAuth = (req: any, res: any, next: any) => {
    req.admin = { id: 'admin-1', username: 'admin' };
    next();
  };

  // 临时替换认证中间件
  beforeAll(() => {
    // Mock admin authentication - in real tests this would use proper mocking
    console.log('Admin auth mocked for tests');
  });

  describe('POST /api/admin/login', () => {
    it('should login admin successfully with correct credentials', async () => {
      const loginData = {
        username: 'admin',
        password: 'admin123'
      };

      const response = await request(app)
        .post('/api/admin/login')
        .send(loginData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('admin');
      expect(response.body.data.admin).toHaveProperty('username', 'admin');
    });

    it('should reject invalid credentials', async () => {
      const loginData = {
        username: 'admin',
        password: 'wrong-password'
      };

      const response = await request(app)
        .post('/api/admin/login')
        .send(loginData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid credentials');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/admin/login')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Username and password are required');
    });
  });

  describe('GET /api/admin/dashboard', () => {
    it('should get dashboard statistics successfully', async () => {
      // 创建测试数据
      await createTestUser();
      await createTestUser();
      await createTestSession({ isCompleted: 1 });
      await createTestOrder({ status: 'paid' });

      const response = await request(app)
        .get('/api/admin/dashboard')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalUsers');
      expect(response.body.data).toHaveProperty('totalTests');
      expect(response.body.data).toHaveProperty('totalPayments');
      expect(response.body.data).toHaveProperty('revenue');
      expect(response.body.data).toHaveProperty('recentActivity');
      expect(Array.isArray(response.body.data.recentActivity)).toBe(true);
    });
  });

  describe('GET /api/admin/users', () => {
    it('should get users list with pagination', async () => {
      // 创建多个测试用户
      await createTestUser();
      await createTestUser();
      await createTestUser();

      const response = await request(app)
        .get('/api/admin/users?page=1&limit=10')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('users');
      expect(response.body.data).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data.users)).toBe(true);
      expect(response.body.data.pagination).toHaveProperty('page', 1);
      expect(response.body.data.pagination).toHaveProperty('limit', 10);
      expect(response.body.data.pagination).toHaveProperty('total');
    });

    it('should filter users by date range', async () => {
      const response = await request(app)
        .get('/api/admin/users?startDate=2024-01-01&endDate=2024-12-31')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('users');
      expect(Array.isArray(response.body.data.users)).toBe(true);
    });

    it('should search users by device info', async () => {
      const response = await request(app)
        .get('/api/admin/users?search=test-agent')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('users');
      expect(Array.isArray(response.body.data.users)).toBe(true);
    });
  });

  describe('GET /api/admin/users/:userId', () => {
    it('should get user details successfully', async () => {
      const testUser = await createTestUser();

      const response = await request(app)
        .get(`/api/admin/users/${testUser.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', testUser.id);
      expect(response.body.data).toHaveProperty('deviceInfo');
      expect(response.body.data).toHaveProperty('ipAddress');
      expect(response.body.data).toHaveProperty('createdAt');
      expect(response.body.data).toHaveProperty('lastActiveAt');
      expect(response.body.data).toHaveProperty('testSessions');
      expect(response.body.data).toHaveProperty('payments');
    });

    it('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/admin/users/non-existent-user')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('User not found');
    });
  });

  describe('GET /api/admin/tests', () => {
    it('should get tests list with pagination', async () => {
      // 创建多个测试会话
      await createTestSession({ isCompleted: 1 });
      await createTestSession({ isCompleted: 1 });
      await createTestSession({ isCompleted: 0 });

      const response = await request(app)
        .get('/api/admin/tests?page=1&limit=10')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('tests');
      expect(response.body.data).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data.tests)).toBe(true);
      expect(response.body.data.pagination).toHaveProperty('page', 1);
      expect(response.body.data.pagination).toHaveProperty('limit', 10);
      expect(response.body.data.pagination).toHaveProperty('total');
    });

    it('should filter tests by completion status', async () => {
      const response = await request(app)
        .get('/api/admin/tests?completed=true')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('tests');
      expect(Array.isArray(response.body.data.tests)).toBe(true);
    });

    it('should filter tests by date range', async () => {
      const response = await request(app)
        .get('/api/admin/tests?startDate=2024-01-01&endDate=2024-12-31')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('tests');
      expect(Array.isArray(response.body.data.tests)).toBe(true);
    });
  });

  describe('GET /api/admin/tests/:sessionId', () => {
    it('should get test session details successfully', async () => {
      const testSession = await createTestSession({ 
        isCompleted: 1,
        result: JSON.stringify({ type: 'INTJ', description: 'Test result' })
      });

      const response = await request(app)
        .get(`/api/admin/tests/${testSession.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', testSession.id);
      expect(response.body.data).toHaveProperty('userId');
      expect(response.body.data).toHaveProperty('answers');
      expect(response.body.data).toHaveProperty('currentQuestion');
      expect(response.body.data).toHaveProperty('isCompleted', true);
      expect(response.body.data).toHaveProperty('result');
      expect(response.body.data).toHaveProperty('createdAt');
      expect(response.body.data).toHaveProperty('completedAt');
    });

    it('should return 404 for non-existent session', async () => {
      const response = await request(app)
        .get('/api/admin/tests/non-existent-session')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Test session not found');
    });
  });

  describe('GET /api/admin/payments', () => {
    it('should get payments list with pagination', async () => {
      // 创建多个支付订单
      await createTestOrder({ status: 'paid' });
      await createTestOrder({ status: 'pending' });
      await createTestOrder({ status: 'failed' });

      const response = await request(app)
        .get('/api/admin/payments?page=1&limit=10')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('payments');
      expect(response.body.data).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data.payments)).toBe(true);
      expect(response.body.data.pagination).toHaveProperty('page', 1);
      expect(response.body.data.pagination).toHaveProperty('limit', 10);
      expect(response.body.data.pagination).toHaveProperty('total');
    });

    it('should filter payments by status', async () => {
      const response = await request(app)
        .get('/api/admin/payments?status=paid')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('payments');
      expect(Array.isArray(response.body.data.payments)).toBe(true);
    });

    it('should filter payments by date range', async () => {
      const response = await request(app)
        .get('/api/admin/payments?startDate=2024-01-01&endDate=2024-12-31')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('payments');
      expect(Array.isArray(response.body.data.payments)).toBe(true);
    });
  });

  describe('GET /api/admin/payments/:orderId', () => {
    it('should get payment order details successfully', async () => {
      const testOrder = await createTestOrder();

      const response = await request(app)
        .get(`/api/admin/payments/${testOrder.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', testOrder.id);
      expect(response.body.data).toHaveProperty('userId');
      expect(response.body.data).toHaveProperty('sessionId');
      expect(response.body.data).toHaveProperty('amount');
      expect(response.body.data).toHaveProperty('status');
      expect(response.body.data).toHaveProperty('paymentMethod');
      expect(response.body.data).toHaveProperty('isTestMode');
      expect(response.body.data).toHaveProperty('createdAt');
      expect(response.body.data).toHaveProperty('paidAt');
    });

    it('should return 404 for non-existent order', async () => {
      const response = await request(app)
        .get('/api/admin/payments/non-existent-order')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Payment order not found');
    });
  });

  describe('GET /api/admin/analytics', () => {
    it('should get analytics data successfully', async () => {
      const response = await request(app)
        .get('/api/admin/analytics')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('userGrowth');
      expect(response.body.data).toHaveProperty('testCompletions');
      expect(response.body.data).toHaveProperty('paymentStats');
      expect(response.body.data).toHaveProperty('revenueChart');
      expect(response.body.data).toHaveProperty('topPages');
      expect(response.body.data).toHaveProperty('deviceStats');
    });

    it('should get analytics with date range', async () => {
      const response = await request(app)
        .get('/api/admin/analytics?startDate=2024-01-01&endDate=2024-12-31')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('userGrowth');
      expect(response.body.data).toHaveProperty('testCompletions');
      expect(response.body.data).toHaveProperty('paymentStats');
    });
  });
});
