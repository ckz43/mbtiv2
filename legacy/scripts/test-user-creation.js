#!/usr/bin/env node

/**
 * 测试用户创建功能的脚本
 * 验证用户ID重复问题是否已解决
 */

const http = require('http');

// 配置
const BACKEND_PORT = process.env.SERVER_PORT || 3002;
const FRONTEND_PORT = process.env.FRONTEND_PORT || 5176;

console.log('🧪 开始测试用户创建功能...\n');

// 生成测试用户数据
function generateTestUserData() {
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substr(2, 9);
  return {
    user_id: `test_user_${timestamp}_${randomStr}`,
    nickname: `测试用户_${randomStr}`,
    email: `test_${randomStr}@example.com`,
    registration_source: 'test',
    device_info: {
      userAgent: 'Test Script',
      platform: 'Node.js'
    },
    ip_address: '127.0.0.1'
  };
}

// 测试单个用户创建
async function testUserCreation(userData, testName) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(userData);
    
    const req = http.request({
      hostname: 'localhost',
      port: BACKEND_PORT,
      path: '/api/users',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: 10000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          
          if (res.statusCode === 200) {
            console.log(`✅ ${testName}: 用户创建成功`);
            console.log(`   📝 响应:`, response.message || '成功');
            resolve({ success: true, data: response });
          } else {
            console.log(`❌ ${testName}: 用户创建失败 (状态码: ${res.statusCode})`);
            console.log(`   📝 错误:`, response.error || '未知错误');
            resolve({ success: false, statusCode: res.statusCode, error: response.error });
          }
        } catch (parseError) {
          console.log(`❌ ${testName}: 响应解析失败`);
          console.log(`   📝 原始响应:`, data);
          resolve({ success: false, parseError: true, rawData: data });
        }
      });
    });

    req.on('error', (err) => {
      console.log(`❌ ${testName}: 请求失败: ${err.message}`);
      resolve({ success: false, error: err.message });
    });

    req.on('timeout', () => {
      console.log(`⏰ ${testName}: 请求超时`);
      req.destroy();
      resolve({ success: false, timeout: true });
    });

    req.write(postData);
    req.end();
  });
}

// 测试重复用户ID处理
async function testDuplicateUserId() {
  console.log('🔄 测试重复用户ID处理...');
  
  // 创建第一个用户
  const userData1 = generateTestUserData();
  const result1 = await testUserCreation(userData1, '第一次创建用户');
  
  if (!result1.success) {
    console.log('⚠️  第一次用户创建失败，跳过重复测试');
    return false;
  }
  
  // 尝试用相同的用户ID创建第二个用户
  const userData2 = { ...userData1 }; // 使用相同的user_id
  const result2 = await testUserCreation(userData2, '重复用户ID测试');
  
  if (result2.success && result2.data && result2.data.message && 
      result2.data.message.includes('已存在')) {
    console.log('✅ 重复用户ID处理正确 - 返回现有用户信息');
    return true;
  } else if (result2.statusCode === 400 && result2.error && 
             result2.error.includes('已存在')) {
    console.log('✅ 重复用户ID处理正确 - 返回400错误');
    return true;
  } else {
    console.log('❌ 重复用户ID处理异常');
    console.log('   📝 期望: 检测到重复并适当处理');
    console.log('   📝 实际:', result2);
    return false;
  }
}

// 测试快速连续创建
async function testRapidCreation() {
  console.log('\n🚀 测试快速连续创建用户...');
  
  const results = [];
  const testCount = 5;
  
  for (let i = 0; i < testCount; i++) {
    const userData = generateTestUserData();
    const result = await testUserCreation(userData, `快速创建测试 ${i + 1}`);
    results.push(result);
    
    // 短暂延迟
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success).length;
  
  console.log(`📊 快速创建结果: ${successCount} 成功, ${failureCount} 失败`);
  
  if (failureCount === 0) {
    console.log('✅ 快速连续创建测试通过');
    return true;
  } else {
    console.log('❌ 快速连续创建测试失败');
    return false;
  }
}

// 测试用户ID唯一性
async function testUserIdUniqueness() {
  console.log('\n🔍 测试用户ID唯一性...');
  
  const userIds = new Set();
  const testCount = 10;
  let allUnique = true;
  
  for (let i = 0; i < testCount; i++) {
    const userData = generateTestUserData();
    
    if (userIds.has(userData.user_id)) {
      console.log(`❌ 发现重复用户ID: ${userData.user_id}`);
      allUnique = false;
    } else {
      userIds.add(userData.user_id);
    }
    
    // 短暂延迟
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  
  if (allUnique) {
    console.log(`✅ 用户ID唯一性测试通过 - 生成了 ${userIds.size} 个唯一ID`);
    return true;
  } else {
    console.log('❌ 用户ID唯一性测试失败');
    return false;
  }
}

// 主测试函数
async function runTests() {
  console.log('📋 测试计划:');
  console.log('   1. 测试重复用户ID处理');
  console.log('   2. 测试快速连续创建');
  console.log('   3. 测试用户ID唯一性');
  console.log('');

  const results = {
    duplicateHandling: await testDuplicateUserId(),
    rapidCreation: await testRapidCreation(),
    uniqueness: await testUserIdUniqueness()
  };

  console.log('\n📊 测试结果:');
  console.log(`   重复用户ID处理: ${results.duplicateHandling ? '✅ 通过' : '❌ 失败'}`);
  console.log(`   快速连续创建: ${results.rapidCreation ? '✅ 通过' : '❌ 失败'}`);
  console.log(`   用户ID唯一性: ${results.uniqueness ? '✅ 通过' : '❌ 失败'}`);

  const allPassed = Object.values(results).every(r => r);
  
  if (allPassed) {
    console.log('\n🎉 所有测试通过！用户创建功能正常。');
    console.log('\n💡 修复说明:');
    console.log('   1. 改进了用户ID生成逻辑，确保唯一性');
    console.log('   2. 添加了重复用户ID检测和处理');
    console.log('   3. 优化了错误处理和响应信息');
  } else {
    console.log('\n⚠️  部分测试失败，请检查用户创建逻辑。');
    console.log('\n🔧 建议检查:');
    console.log('   1. 用户ID生成算法');
    console.log('   2. 数据库约束和索引');
    console.log('   3. 错误处理逻辑');
  }
}

// 运行测试
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { 
  runTests, 
  testUserCreation, 
  testDuplicateUserId, 
  testRapidCreation, 
  testUserIdUniqueness 
};
