import request from 'supertest';
import { app } from '../src/server';

describe('Integration Tests - Complete User Journey', () => {
  let userId: string;
  let sessionId: string;
  let orderId: string;

  describe('Complete MBTI Test Flow', () => {
    it('should complete full user journey: create user → start test → answer questions → complete test → create payment → pay → unlock report', async () => {
      // Step 1: Create user
      const userResponse = await request(app)
        .post('/api/users')
        .send({
          deviceInfo: JSON.stringify({ userAgent: 'integration-test' }),
          ipAddress: '127.0.0.1'
        })
        .expect(200);

      expect(userResponse.body.success).toBe(true);
      userId = userResponse.body.data.id;
      expect(userId).toBeDefined();

      // Step 2: Start test
      const testStartResponse = await request(app)
        .post('/api/tests/start')
        .send({ userId })
        .expect(200);

      expect(testStartResponse.body.success).toBe(true);
      sessionId = testStartResponse.body.data.sessionId;
      expect(sessionId).toBeDefined();
      expect(testStartResponse.body.data.currentQuestion).toBe(0);
      expect(testStartResponse.body.data.isCompleted).toBe(false);
      expect(Array.isArray(testStartResponse.body.data.questions)).toBe(true);
      expect(testStartResponse.body.data.questions.length).toBeGreaterThan(0);

      // Step 3: Answer questions (simulate answering first 5 questions)
      const questions = testStartResponse.body.data.questions;
      const answers = [];
      
      for (let i = 0; i < Math.min(5, questions.length); i++) {
        answers.push({
          questionIndex: i,
          answerIndex: i % 2 // Alternate between 0 and 1
        });
      }

      const answersResponse = await request(app)
        .post(`/api/tests/session/${sessionId}/answers`)
        .send({ answers })
        .expect(200);

      expect(answersResponse.body.success).toBe(true);
      expect(answersResponse.body.data.currentQuestion).toBe(answers.length);
      expect(Array.isArray(answersResponse.body.data.answers)).toBe(true);
      expect(answersResponse.body.data.answers.length).toBe(answers.length);

      // Step 4: Complete test
      const completeResponse = await request(app)
        .post(`/api/tests/session/${sessionId}/complete`)
        .expect(200);

      expect(completeResponse.body.success).toBe(true);
      expect(completeResponse.body.data.isCompleted).toBe(true);
      expect(completeResponse.body.data.result).toBeDefined();
      expect(completeResponse.body.data.result.type).toBeDefined();
      expect(completeResponse.body.data.result.description).toBeDefined();

      // Step 5: Create payment order
      const orderResponse = await request(app)
        .post('/api/payments/orders')
        .send({
          userId,
          sessionId,
          amount: 9.99,
          paymentMethod: 'wechat',
          testScenario: 'success'
        })
        .expect(200);

      expect(orderResponse.body.success).toBe(true);
      orderId = orderResponse.body.data.id;
      expect(orderId).toBeDefined();
      expect(orderResponse.body.data.status).toBe('pending');
      expect(orderResponse.body.data.isTestMode).toBe(true);

      // Step 6: Complete payment (test mode)
      const paymentCompleteResponse = await request(app)
        .post(`/api/payments/orders/${orderId}/test-complete`)
        .send({ success: true })
        .expect(200);

      expect(paymentCompleteResponse.body.success).toBe(true);
      expect(paymentCompleteResponse.body.data.status).toBe('paid');
      expect(paymentCompleteResponse.body.data.paidAt).toBeDefined();
      expect(paymentCompleteResponse.body.data.transactionId).toBeDefined();

      // Step 7: Check payment status for report unlock
      const paymentStatusResponse = await request(app)
        .get(`/api/reports/payment-status/${sessionId}`)
        .expect(200);

      expect(paymentStatusResponse.body.success).toBe(true);
      expect(paymentStatusResponse.body.data.isPaid).toBe(true);
      expect(paymentStatusResponse.body.data.orderId).toBe(orderId);

      // Step 8: Get full report (should be unlocked)
      const reportResponse = await request(app)
        .get(`/api/reports/full/${sessionId}`)
        .expect(200);

      expect(reportResponse.body.success).toBe(true);
      expect(reportResponse.body.data).toHaveProperty('basicResult');
      expect(reportResponse.body.data).toHaveProperty('detailedAnalysis');
      expect(reportResponse.body.data).toHaveProperty('personalityTraits');
      expect(reportResponse.body.data).toHaveProperty('careerSuggestions');
      expect(reportResponse.body.data).toHaveProperty('relationshipInsights');
      expect(reportResponse.body.data).toHaveProperty('growthRecommendations');
    }, 30000); // 30 second timeout for full flow

    it('should handle payment failure scenario', async () => {
      // Create user and complete test
      const userResponse = await request(app)
        .post('/api/users')
        .send({})
        .expect(200);
      
      const testStartResponse = await request(app)
        .post('/api/tests/start')
        .send({ userId: userResponse.body.data.id })
        .expect(200);

      const completeResponse = await request(app)
        .post(`/api/tests/session/${testStartResponse.body.data.sessionId}/complete`)
        .expect(200);

      // Create payment order
      const orderResponse = await request(app)
        .post('/api/payments/orders')
        .send({
          userId: userResponse.body.data.id,
          sessionId: testStartResponse.body.data.sessionId,
          amount: 9.99,
          paymentMethod: 'wechat',
          testScenario: 'failure'
        })
        .expect(200);

      // Simulate payment failure
      const paymentFailResponse = await request(app)
        .post(`/api/payments/orders/${orderResponse.body.data.id}/test-complete`)
        .send({ success: false })
        .expect(200);

      expect(paymentFailResponse.body.success).toBe(true);
      expect(paymentFailResponse.body.data.status).toBe('failed');

      // Check payment status (should be unpaid)
      const paymentStatusResponse = await request(app)
        .get(`/api/reports/payment-status/${testStartResponse.body.data.sessionId}`)
        .expect(200);

      expect(paymentStatusResponse.body.success).toBe(true);
      expect(paymentStatusResponse.body.data.isPaid).toBe(false);
    });

    it('should handle network errors gracefully', async () => {
      // Test with invalid session ID
      const response = await request(app)
        .get('/api/tests/session/invalid-session-id')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('请求的资源不存在');
    });

    it('should validate data consistency across API calls', async () => {
      // Create user
      const userResponse = await request(app)
        .post('/api/users')
        .send({})
        .expect(200);

      const userId = userResponse.body.data.id;

      // Start test
      const testResponse = await request(app)
        .post('/api/tests/start')
        .send({ userId })
        .expect(200);

      const sessionId = testResponse.body.data.sessionId;

      // Verify session belongs to user
      const sessionResponse = await request(app)
        .get(`/api/tests/session/${sessionId}`)
        .expect(200);

      expect(sessionResponse.body.data.userId).toBe(userId);

      // Complete test
      await request(app)
        .post(`/api/tests/session/${sessionId}/complete`)
        .expect(200);

      // Create payment
      const orderResponse = await request(app)
        .post('/api/payments/orders')
        .send({
          userId,
          sessionId,
          amount: 9.99,
          paymentMethod: 'wechat'
        })
        .expect(200);

      // Verify order belongs to correct user and session
      expect(orderResponse.body.data.userId).toBe(userId);
      expect(orderResponse.body.data.sessionId).toBe(sessionId);

      // Get user history and verify consistency
      const historyResponse = await request(app)
        .get(`/api/tests/user/${userId}/history`)
        .expect(200);

      expect(historyResponse.body.data.length).toBeGreaterThan(0);
      expect(historyResponse.body.data[0].userId).toBe(userId);

      // Get user payments and verify consistency
      const paymentsResponse = await request(app)
        .get(`/api/payments/user/${userId}`)
        .expect(200);

      expect(paymentsResponse.body.data.length).toBeGreaterThan(0);
      expect(paymentsResponse.body.data[0].userId).toBe(userId);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle concurrent requests gracefully', async () => {
      const userResponse = await request(app)
        .post('/api/users')
        .send({})
        .expect(200);

      const userId = userResponse.body.data.id;

      // Make concurrent requests to start test
      const promises = [
        request(app).post('/api/tests/start').send({ userId }),
        request(app).post('/api/tests/start').send({ userId }),
        request(app).post('/api/tests/start').send({ userId })
      ];

      const responses = await Promise.all(promises);
      
      // At least one should succeed
      const successfulResponses = responses.filter(r => r.status === 201);
      expect(successfulResponses.length).toBeGreaterThan(0);
    });

    it('should handle malformed requests', async () => {
      // Test with invalid JSON
      const response = await request(app)
        .post('/api/users')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should handle missing required fields', async () => {
      const response = await request(app)
        .post('/api/tests/start')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Valid userId is required');
    });

    it('should handle invalid data types', async () => {
      const response = await request(app)
        .post('/api/payments/orders')
        .send({
          userId: 'test-user',
          sessionId: 'test-session',
          amount: 'not-a-number',
          paymentMethod: 'wechat'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Amount must be a positive number');
    });
  });

  describe('Performance and Load Testing', () => {
    it('should handle multiple users efficiently', async () => {
      const userPromises = [];
      
      // Create 10 users concurrently
      for (let i = 0; i < 10; i++) {
        userPromises.push(
          request(app)
            .post('/api/users')
            .send({ deviceInfo: JSON.stringify({ userAgent: `test-${i}` }) })
        );
      }

      const userResponses = await Promise.all(userPromises);
      
      // All should succeed
      userResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      // Verify all users were created
      const uniqueUserIds = new Set(userResponses.map(r => r.body.data.id));
      expect(uniqueUserIds.size).toBe(10);
    }, 10000);

    it('should handle rapid API calls', async () => {
      const userResponse = await request(app)
        .post('/api/users')
        .send({})
        .expect(200);

      const userId = userResponse.body.data.id;

      // Make rapid calls to update user activity
      const activityPromises = [];
      for (let i = 0; i < 5; i++) {
        activityPromises.push(
          request(app)
            .put(`/api/users/${userId}/active`)
        );
      }

      const activityResponses = await Promise.all(activityPromises);
      
      // All should succeed
      activityResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });
    });
  });
});
