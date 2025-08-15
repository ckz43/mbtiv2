#!/usr/bin/env node

/**
 * 测试Vite代理配置的脚本
 * 用于验证前端是否能正确通过代理调用后端API
 */

const http = require('http');

// 配置
const BACKEND_PORT = process.env.SERVER_PORT || 3002;
const FRONTEND_PORT = process.env.FRONTEND_PORT || 5175;

console.log('🧪 开始测试Vite代理配置...\n');

// 测试后端服务
async function testBackend() {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: BACKEND_PORT,
      path: '/health',
      method: 'GET',
      timeout: 5000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log(`✅ 后端服务正常 (端口: ${BACKEND_PORT})`);
          resolve(true);
        } else {
          console.log(`❌ 后端服务响应异常 (状态码: ${res.statusCode})`);
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.log(`❌ 后端服务连接失败 (端口: ${BACKEND_PORT}): ${err.message}`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`⏰ 后端服务连接超时 (端口: ${BACKEND_PORT})`);
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

// 测试前端服务
async function testFrontend() {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: FRONTEND_PORT,
      path: '/',
      method: 'GET',
      timeout: 5000
    }, (res) => {
      if (res.statusCode === 200) {
        console.log(`✅ 前端服务正常 (端口: ${FRONTEND_PORT})`);
        resolve(true);
      } else {
        console.log(`❌ 前端服务响应异常 (状态码: ${res.statusCode})`);
        resolve(false);
      }
    });

    req.on('error', (err) => {
      console.log(`❌ 前端服务连接失败 (端口: ${FRONTEND_PORT}): ${err.message}`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`⏰ 前端服务连接超时 (端口: ${FRONTEND_PORT})`);
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

// 测试代理功能
async function testProxy() {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: FRONTEND_PORT,
      path: '/api/health',
      method: 'GET',
      timeout: 5000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log(`✅ 代理功能正常 - 前端 /api/health -> 后端 /health`);
          resolve(true);
        } else {
          console.log(`❌ 代理功能异常 (状态码: ${res.statusCode})`);
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.log(`❌ 代理测试失败: ${err.message}`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`⏰ 代理测试超时`);
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

// 主测试函数
async function runTests() {
  console.log('📋 测试计划:');
  console.log(`   1. 测试后端服务 (端口: ${BACKEND_PORT})`);
  console.log(`   2. 测试前端服务 (端口: ${FRONTEND_PORT})`);
  console.log(`   3. 测试代理功能 (前端 /api/* -> 后端 /*)`);
  console.log('');

  const results = {
    backend: await testBackend(),
    frontend: await testFrontend(),
    proxy: false
  };

  // 只有当前端和后端都正常时，才测试代理
  if (results.backend && results.frontend) {
    results.proxy = await testProxy();
  } else {
    console.log('⏭️  跳过代理测试 (前端或后端服务异常)');
  }

  console.log('\n📊 测试结果:');
  console.log(`   后端服务: ${results.backend ? '✅ 正常' : '❌ 异常'}`);
  console.log(`   前端服务: ${results.frontend ? '✅ 正常' : '❌ 异常'}`);
  console.log(`   代理功能: ${results.proxy ? '✅ 正常' : '❌ 异常'}`);

  if (results.backend && results.frontend && results.proxy) {
    console.log('\n🎉 所有测试通过！Vite代理配置正常。');
    console.log('\n💡 使用说明:');
    console.log('   1. 前端代码中使用相对路径调用API (如: /api/users)');
    console.log('   2. Vite会自动将请求代理到后端 (http://localhost:3002)');
    console.log('   3. 无需担心端口不一致问题');
  } else {
    console.log('\n⚠️  部分测试失败，请检查服务配置。');
    if (!results.backend) {
      console.log('   建议: 确保后端服务在端口 3002 启动');
    }
    if (!results.frontend) {
      console.log('   建议: 确保前端服务在端口 5175 启动');
    }
    if (!results.proxy && results.backend && results.frontend) {
      console.log('   建议: 检查 vite.config.ts 中的代理配置');
    }
  }
}

// 运行测试
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests, testBackend, testFrontend, testProxy };
