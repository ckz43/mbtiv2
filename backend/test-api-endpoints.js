#!/usr/bin/env node

const axios = require('axios');

const BASE_URL = 'http://localhost:3002/api/v1';

async function testAPI() {
  console.log('🧪 开始测试API接口...\n');
  
  try {
    // 1. 测试健康检查
    console.log('1️⃣ 测试健康检查...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log('✅ 健康检查:', healthResponse.data);
    
    // 2. 测试用户创建
    console.log('\n2️⃣ 测试用户创建...');
    const userResponse = await axios.post(`${BASE_URL}/users`, {
      deviceInfo: {
        userAgent: 'test-agent',
        platform: 'test'
      }
    });
    console.log('✅ 用户创建:', userResponse.data);
    const userId = userResponse.data.data.id;
    
    // 3. 测试测试开始
    console.log('\n3️⃣ 测试测试开始...');
    const startResponse = await axios.post(`${BASE_URL}/tests/start`, {
      userId: userId,
      testType: 'mbti-93'
    });
    console.log('✅ 测试开始:', startResponse.data);
    const sessionId = startResponse.data.data.sessionId;
    
    // 4. 测试获取题目
    console.log('\n4️⃣ 测试获取题目...');
    const questionsResponse = await axios.get(`${BASE_URL}/tests/questions?limit=5`);
    console.log('✅ 获取题目:', {
      ...questionsResponse.data,
      data: {
        ...questionsResponse.data.data,
        questions: questionsResponse.data.data.questions.slice(0, 2) + '...(省略其他题目)'
      }
    });
    
    // 5. 测试保存答案
    console.log('\n5️⃣ 测试保存答案...');
    const answersResponse = await axios.put(`${BASE_URL}/tests/sessions/${sessionId}/answers`, {
      answers: [
        { questionId: 1, value: 3 },
        { questionId: 2, value: 4 },
        { questionId: 3, value: 2 }
      ],
      currentProgress: {
        currentQuestion: 4,
        timeSpent: 120
      }
    });
    console.log('✅ 保存答案:', answersResponse.data);
    
    console.log('\n🎉 所有API测试通过!');
    
  } catch (error) {
    console.error('\n❌ API测试失败:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message
    });
    process.exit(1);
  }
}

testAPI();
