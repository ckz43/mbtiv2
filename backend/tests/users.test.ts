import request from 'supertest';
import { app } from '../src/server';
import { createTestUser } from './setup';

describe('Users API', () => {
  describe('POST /api/users', () => {
    it('should create a new user successfully', async () => {
      const userData = {
        deviceInfo: { userAgent: 'test-browser' },
        ipAddress: '192.168.1.1'
      };

      const response = await request(app)
        .post('/api/users')
        .send(userData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.deviceInfo).toEqual(userData.deviceInfo);
      expect(response.body.data).toHaveProperty('createdAt');
      expect(response.body.data).toHaveProperty('lastActiveAt');
    });

    it('should create user with minimal data', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({})
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.deviceInfo).toEqual({});
    });

    it('should handle invalid device info gracefully', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({ deviceInfo: 'invalid-json' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('deviceInfo must be an object');
    });
  });

  describe('GET /api/users/:id', () => {
    it('should get user by ID successfully', async () => {
      const testUser = await createTestUser();

      const response = await request(app)
        .get(`/api/users/${testUser.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(testUser.id);
      expect(response.body.data.deviceInfo).toEqual(JSON.parse(testUser.device_info));
    });

    it('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/users/non-existent-id')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('用户不存在');
    });

    it('should handle invalid user ID format', async () => {
      const response = await request(app)
        .get('/api/users/short')  // 使用真正短的ID触发验证
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid userId format');
    });
  });

  describe('PUT /api/users/:id/activity', () => {
    it('should update user active time successfully', async () => {
      const testUser = await createTestUser();

      const response = await request(app)
        .put(`/api/users/${testUser.id}/activity`)
        .send({ action: 'test-action', page: 'test-page' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('用户活跃状态已更新');
    });

    it('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .put('/api/users/non-existent-id/activity')
        .send({ action: 'test-action' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('用户不存在');
    });
  });


});
