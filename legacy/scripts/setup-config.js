#!/usr/bin/env node

/**
 * MBTI测试系统 - 配置设置脚本
 * 帮助用户快速配置环境变量
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import readline from 'readline'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 配置模板
const configTemplate = {
  // 服务器配置
  SERVER_PORT: '3002',
  HOST: 'localhost',
  NODE_ENV: 'development',
  FRONTEND_URL: 'http://localhost:5175',
  
  // 前端配置
  FRONTEND_PORT: '5175',
  FRONTEND_HOST: 'localhost',
  BACKEND_HOST: 'localhost',
  BACKEND_PORT: '3002',
  
  // 数据库配置
  DB_HOST: 'localhost',
  DB_PORT: '3306',
  DB_USER: 'root',
  DB_PASSWORD: '',
  DB_NAME: 'mbti_test',
  
  // 安全配置
  JWT_SECRET: '',
  JWT_EXPIRES_IN: '24h',
  BCRYPT_ROUNDS: '10',
  CORS_ORIGIN: 'http://localhost:5173,http://localhost:5174,http://localhost:5175',
  
  // 支付配置
  PAYMENT_ENABLED: 'false',
  PAYMENT_TEST_MODE: 'true',
  
  // 前端Vite环境变量
  VITE_API_BASE_URL: '/api',
  VITE_APP_NAME: 'MBTI专业性格测试',
  VITE_APP_VERSION: '1.0.0',
  VITE_ENABLE_DEBUG: 'false',
  VITE_PAYMENT_ENABLED: 'false'
}

// 创建readline接口
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

// 询问用户输入
const question = (query) => {
  return new Promise((resolve) => {
    rl.question(query, resolve)
  })
}

// 生成环境变量文件内容
const generateEnvContent = (config) => {
  let content = '# MBTI测试系统 - 环境变量配置\n'
  content += '# 此文件由配置脚本自动生成\n\n'
  
  // 按分类组织配置
  const categories = {
    '服务器配置': ['SERVER_PORT', 'HOST', 'NODE_ENV', 'FRONTEND_URL'],
    '前端配置': ['FRONTEND_PORT', 'FRONTEND_HOST', 'BACKEND_HOST', 'BACKEND_PORT'],
    '数据库配置': ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'],
    '安全配置': ['JWT_SECRET', 'JWT_EXPIRES_IN', 'BCRYPT_ROUNDS', 'CORS_ORIGIN'],
    '支付配置': ['PAYMENT_ENABLED', 'PAYMENT_TEST_MODE'],
    '前端Vite环境变量': ['VITE_API_BASE_URL', 'VITE_APP_NAME', 'VITE_APP_VERSION', 'VITE_ENABLE_DEBUG', 'VITE_PAYMENT_ENABLED']
  }
  
  for (const [category, keys] of Object.entries(categories)) {
    content += `# ==================== ${category} ====================\n`
    for (const key of keys) {
      const value = config[key] || ''
      content += `${key}=${value}\n`
    }
    content += '\n'
  }
  
  return content
}

// 主函数
const main = async () => {
  console.log('🚀 MBTI测试系统 - 配置设置向导')
  console.log('=' * 50)
  console.log('')
  
  const config = { ...configTemplate }
  
  try {
    // 询问基本配置
    console.log('📋 基本配置')
    console.log('-' * 30)
    
    const serverPort = await question(`后端服务器端口 (默认: ${config.SERVER_PORT}): `)
    if (serverPort.trim()) {
      config.SERVER_PORT = serverPort.trim()
      config.BACKEND_PORT = serverPort.trim()
    }
    
    const frontendPort = await question(`前端开发服务器端口 (默认: ${config.FRONTEND_PORT}): `)
    if (frontendPort.trim()) {
      config.FRONTEND_PORT = frontendPort.trim()
    }
    
    const dbPassword = await question('数据库密码 (留空跳过): ')
    if (dbPassword.trim()) {
      config.DB_PASSWORD = dbPassword.trim()
    }
    
    const jwtSecret = await question('JWT密钥 (留空使用默认值): ')
    if (jwtSecret.trim()) {
      config.JWT_SECRET = jwtSecret.trim()
    } else {
      config.JWT_SECRET = `mbti_jwt_secret_${Date.now()}`
    }
    
    // 询问支付配置
    console.log('\n💳 支付配置')
    console.log('-' * 30)
    
    const paymentEnabled = await question('启用支付功能? (y/N): ')
    if (paymentEnabled.toLowerCase() === 'y' || paymentEnabled.toLowerCase() === 'yes') {
      config.PAYMENT_ENABLED = 'true'
      config.VITE_PAYMENT_ENABLED = 'true'
    }
    
    // 询问调试配置
    console.log('\n🐛 调试配置')
    console.log('-' * 30)
    
    const enableDebug = await question('启用调试模式? (y/N): ')
    if (enableDebug.toLowerCase() === 'y' || enableDebug.toLowerCase() === 'yes') {
      config.VITE_ENABLE_DEBUG = 'true'
    }
    
    // 生成配置文件
    const envContent = generateEnvContent(config)
    const envPath = path.join(__dirname, '..', '.env')
    
    fs.writeFileSync(envPath, envContent, 'utf8')
    
    console.log('\n✅ 配置完成!')
    console.log(`📁 配置文件已保存到: ${envPath}`)
    console.log('')
    console.log('🔧 下一步操作:')
    console.log('1. 检查 .env 文件中的配置')
    console.log('2. 运行 npm run dev:full 启动完整开发环境')
    console.log('3. 或分别运行 npm run server:dev 和 npm run dev')
    
  } catch (error) {
    console.error('❌ 配置过程中出现错误:', error.message)
  } finally {
    rl.close()
  }
}

// 运行脚本
main().catch(error => {
  console.error('❌ 脚本执行失败:', error.message)
  process.exit(1)
})
