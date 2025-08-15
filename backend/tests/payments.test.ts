import request from 'supertest';
import { app } from '../src/server';
import { createTestUser, createTestSession, createTestOrder } from './setup';

describe('Payments API', () => {
  describe('POST /api/payments/orders', () => {
    it('should create payment order successfully', async () => {
      const testUser = await createTestUser();
      const testSession = await createTestSession({ userId: testUser.id });

      const orderData = {
        userId: testUser.id,
        sessionId: testSession.id,
        amount: 9.99,
        paymentMethod: 'wechat',
        deviceInfo: { userAgent: 'test-browser' },
        testScenario: 'normal'
      };

      const response = await request(app)
        .post('/api/payments/orders')
        .send(orderData);

      if (response.status !== 200) {
        console.log('❌ 支付创建失败:', response.status, response.body);
      }
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('orderId');
      expect(response.body.data).toHaveProperty('amount', 9.99);
      expect(response.body.data).toHaveProperty('paymentMethod', 'test');
      expect(response.body.data).toHaveProperty('testMode', true);
      expect(response.body.data).toHaveProperty('testData');
    });

    it('should create test order with test scenario', async () => {
      const testUser = await createTestUser();
      const testSession = await createTestSession({ userId: testUser.id });

      const orderData = {
        userId: testUser.id,
        sessionId: testSession.id,
        amount: 9.99,
        paymentMethod: 'wechat',
        testScenario: 'success'
      };

      const response = await request(app)
        .post('/api/payments/orders')
        .send(orderData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('testMode', true);
      expect(response.body.data).toHaveProperty('testData');
      expect(response.body.data.testData).toHaveProperty('scenario', 'success');
    });

    it('should return 404 for non-existent user', async () => {
      const testSession = await createTestSession();

      const response = await request(app)
        .post('/api/payments/orders')
        .send({
          userId: 'non-existent-user',
          sessionId: testSession.id,
          amount: 9.99,
          paymentMethod: 'wechat'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('用户不存在');
    });

    it('should return 404 for non-existent session', async () => {
      const testUser = await createTestUser();

      const response = await request(app)
        .post('/api/payments/orders')
        .send({
          userId: testUser.id,
          sessionId: 'non-existent-session',
          amount: 9.99,
          paymentMethod: 'wechat'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Test session not found');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/payments/orders')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Valid userId is required');
    });

    it('should validate amount format', async () => {
      const testUser = await createTestUser();
      const testSession = await createTestSession({ userId: testUser.id });

      const response = await request(app)
        .post('/api/payments/orders')
        .send({
          userId: testUser.id,
          sessionId: testSession.id,
          amount: 'invalid-amount',
          paymentMethod: 'wechat'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Amount must be a positive number');
    });
  });

  describe('GET /api/payments/orders/:orderId', () => {
    it('should get payment order successfully', async () => {
      const testOrder = await createTestOrder();

      const response = await request(app)
        .get(`/api/payments/orders/${testOrder.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', testOrder.id);
      expect(response.body.data).toHaveProperty('userId', testOrder.user_id);
      expect(response.body.data).toHaveProperty('sessionId', testOrder.session_id);
      expect(response.body.data).toHaveProperty('amount', testOrder.amount);
      expect(response.body.data).toHaveProperty('status', testOrder.status);
    });

    it('should return 404 for non-existent order', async () => {
      const response = await request(app)
        .get('/api/payments/orders/non-existent-order')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('订单不存在');
    });
  });

  describe('POST /api/payments/orders/:orderId/test-complete', () => {
    it('should complete test payment successfully', async () => {
      const testOrder = await createTestOrder({ isTestMode: 1 });

      const response = await request(app)
        .post(`/api/payments/orders/${testOrder.id}/test-complete`)
        .send({ success: true })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('status', 'paid');
      expect(response.body.data).toHaveProperty('paidAt');
      expect(response.body.data).toHaveProperty('transactionId');
    });

    it('should handle test payment failure', async () => {
      const testOrder = await createTestOrder({ isTestMode: 1 });

      const response = await request(app)
        .post(`/api/payments/orders/${testOrder.id}/test-complete`)
        .send({ success: false })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('status', 'failed');
    });

    it('should return 404 for non-existent order', async () => {
      const response = await request(app)
        .post('/api/payments/orders/non-existent-order/test-complete')
        .send({ success: true })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('订单不存在');
    });

    it('should return 400 for non-test orders', async () => {
      const testOrder = await createTestOrder({ isTestMode: 0 });

      const response = await request(app)
        .post(`/api/payments/orders/${testOrder.id}/test-complete`)
        .send({ success: true })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('仅测试模式可用');
    });
  });

  describe('GET /api/payments/users/:userId', () => {
    it('should get user payments successfully', async () => {
      const testUser = await createTestUser();
      await createTestOrder({ userId: testUser.id });
      await createTestOrder({ userId: testUser.id });

      const response = await request(app)
        .get(`/api/payments/users/${testUser.id}/orders`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data[0]).toHaveProperty('id');
      expect(response.body.data[0]).toHaveProperty('userId', testUser.id);
      expect(response.body.data[0]).toHaveProperty('amount');
      expect(response.body.data[0]).toHaveProperty('status');
    });

    it('should return empty array for user with no payments', async () => {
      const testUser = await createTestUser();

      const response = await request(app)
        .get(`/api/payments/users/${testUser.id}/orders`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(0);
    });

    it('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/payments/users/non-existent-user/orders')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('用户不存在');
    });
  });

  describe('POST /api/payments/callback/wechat', () => {
    it('should handle wechat payment callback successfully', async () => {
      const testOrder = await createTestOrder();

      const callbackData = {
        orderId: testOrder.id,
        transactionId: 'test-transaction-' + Date.now(),
        status: 'success',
        amount: testOrder.amount,
        timestamp: new Date().toISOString()
      };

      const response = await request(app)
        .post('/api/payments/callback/wechat')
        .send(callbackData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('status', 'paid');
      expect(response.body.data).toHaveProperty('transactionId', callbackData.transactionId);
      expect(response.body.data).toHaveProperty('paidAt');
    });

    it('should handle payment failure callback', async () => {
      const testOrder = await createTestOrder();

      const callbackData = {
        orderId: testOrder.id,
        status: 'failed',
        error: 'Payment failed',
        timestamp: new Date().toISOString()
      };

      const response = await request(app)
        .post('/api/payments/callback/wechat')
        .send(callbackData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('status', 'failed');
    });

    it('should return 404 for non-existent order', async () => {
      const callbackData = {
        orderId: 'non-existent-order',
        status: 'success',
        timestamp: new Date().toISOString()
      };

      const response = await request(app)
        .post('/api/payments/callback/wechat')
        .send(callbackData)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('订单不存在');
    });

    it('should validate callback data', async () => {
      const response = await request(app)
        .post('/api/payments/callback/wechat')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Missing required callback data');
    });
  });
});
