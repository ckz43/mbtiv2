#!/usr/bin/env node

/**
 * MBTI测试系统 - 配置验证脚本
 * 检查环境变量配置的完整性和正确性
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 必需的配置项
const requiredConfigs = {
  // 服务器配置
  server: ['SERVER_PORT', 'HOST', 'NODE_ENV'],
  // 数据库配置
  database: ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_NAME'],
  // 安全配置
  security: ['JWT_SECRET', 'BCRYPT_ROUNDS'],
  // 前端配置
  frontend: ['FRONTEND_URL', 'BACKEND_HOST', 'BACKEND_PORT']
}

// 配置验证规则
const validationRules = {
  SERVER_PORT: (value) => {
    const port = parseInt(value)
    return port >= 1024 && port <= 65535
  },
  DB_PORT: (value) => {
    const port = parseInt(value)
    return port >= 1024 && port <= 65535
  },
  JWT_SECRET: (value) => {
    return value.length >= 32
  },
  BCRYPT_ROUNDS: (value) => {
    const rounds = parseInt(value)
    return rounds >= 10 && rounds <= 20
  }
}

// 检查环境变量文件
const checkEnvFile = () => {
  const envPath = path.join(__dirname, '..', '.env')
  
  if (!fs.existsSync(envPath)) {
    console.log('❌ .env 文件不存在')
    console.log('💡 请运行 npm run setup:config 创建配置文件')
    return false
  }
  
  console.log('✅ .env 文件存在')
  return true
}

// 加载环境变量
const loadEnvVars = () => {
  const envPath = path.join(__dirname, '..', '.env')
  const envContent = fs.readFileSync(envPath, 'utf8')
  
  const envVars = {}
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim()
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=')
      if (key && valueParts.length > 0) {
        envVars[key] = valueParts.join('=')
      }
    }
  })
  
  return envVars
}

// 验证配置
const validateConfig = (envVars) => {
  let isValid = true
  const errors = []
  const warnings = []
  
  console.log('\n🔍 验证配置项...')
  
  // 检查必需配置
  for (const [category, keys] of Object.entries(requiredConfigs)) {
    console.log(`\n📋 ${category}配置:`)
    
    for (const key of keys) {
      const value = envVars[key]
      
      if (!value) {
        console.log(`  ❌ ${key}: 缺失`)
        errors.push(`${category}: ${key} 配置缺失`)
        isValid = false
      } else {
        // 应用验证规则
        if (validationRules[key]) {
          try {
            if (validationRules[key](value)) {
              console.log(`  ✅ ${key}: ${value}`)
            } else {
              console.log(`  ⚠️  ${key}: ${value} (值可能不正确)`)
              warnings.push(`${category}: ${key} 值可能不正确`)
            }
          } catch (error) {
            console.log(`  ❌ ${key}: ${value} (验证失败: ${error.message})`)
            errors.push(`${category}: ${key} 验证失败`)
            isValid = false
          }
        } else {
          console.log(`  ✅ ${key}: ${value}`)
        }
      }
    }
  }
  
  // 检查可选配置
  console.log('\n📋 可选配置:')
  const optionalKeys = ['PAYMENT_ENABLED', 'EMAIL_ENABLED', 'REDIS_ENABLED']
  
  for (const key of optionalKeys) {
    const value = envVars[key]
    if (value) {
      console.log(`  ✅ ${key}: ${value}`)
    } else {
      console.log(`  ⚪ ${key}: 未设置`)
    }
  }
  
  // 检查前端Vite配置
  console.log('\n📋 前端Vite配置:')
  const viteKeys = ['VITE_API_BASE_URL', 'VITE_APP_NAME', 'VITE_BACKEND_HOST', 'VITE_BACKEND_PORT']
  
  for (const key of viteKeys) {
    const value = envVars[key]
    if (value) {
      console.log(`  ✅ ${key}: ${value}`)
    } else {
      console.log(`  ⚪ ${key}: 未设置`)
    }
  }
  
  return { isValid, errors, warnings }
}

// 检查端口冲突
const checkPortConflicts = (envVars) => {
  console.log('\n🔍 检查端口配置...')
  
  const serverPort = parseInt(envVars.SERVER_PORT) || 3002
  const frontendPort = parseInt(envVars.FRONTEND_PORT) || 5175
  const backendPort = parseInt(envVars.BACKEND_PORT) || 3002
  
  if (serverPort === frontendPort) {
    console.log(`  ⚠️  服务器端口(${serverPort})与前端端口(${frontendPort})冲突`)
    return false
  }
  
  if (serverPort === backendPort) {
    console.log(`  ✅ 服务器端口(${serverPort})与后端端口(${backendPort})一致`)
  } else {
    console.log(`  ⚠️  服务器端口(${serverPort})与后端端口(${backendPort})不一致`)
  }
  
  return true
}

// 生成配置报告
const generateReport = (envVars, validationResult) => {
  const reportPath = path.join(__dirname, '..', 'config', 'validation-report.md')
  
  let report = `# MBTI测试系统 - 配置验证报告\n\n`
  report += `生成时间: ${new Date().toLocaleString()}\n\n`
  
  // 配置概览
  report += `## 配置概览\n\n`
  report += `- 服务器端口: ${envVars.SERVER_PORT || '未设置'}\n`
  report += `- 前端端口: ${envVars.FRONTEND_PORT || '未设置'}\n`
  report += `- 后端端口: ${envVars.BACKEND_PORT || '未设置'}\n`
  report += `- 数据库主机: ${envVars.DB_HOST || '未设置'}\n`
  report += `- 支付功能: ${envVars.PAYMENT_ENABLED || '未设置'}\n\n`
  
  // 验证结果
  report += `## 验证结果\n\n`
  report += `- 总体状态: ${validationResult.isValid ? '✅ 通过' : '❌ 失败'}\n\n`
  
  if (validationResult.errors.length > 0) {
    report += `### 错误项\n\n`
    validationResult.errors.forEach(error => {
      report += `- ❌ ${error}\n`
    })
    report += `\n`
  }
  
  if (validationResult.warnings.length > 0) {
    report += `### 警告项\n\n`
    validationResult.warnings.forEach(warning => {
      report += `- ⚠️  ${warning}\n`
    })
    report += `\n`
  }
  
  // 建议
  report += `## 建议\n\n`
  if (!validationResult.isValid) {
    report += `1. 修复上述错误项\n`
    report += `2. 重新运行验证脚本\n`
    report += `3. 确保所有必需配置都已设置\n`
  } else {
    report += `1. 配置验证通过，可以启动系统\n`
    report += `2. 建议定期运行验证脚本检查配置\n`
  }
  
  fs.writeFileSync(reportPath, report, 'utf8')
  console.log(`📄 验证报告已生成: ${reportPath}`)
}

// 主函数
const main = async () => {
  console.log('🔍 MBTI测试系统 - 配置验证')
  console.log('=' * 50)
  
  try {
    // 检查.env文件
    if (!checkEnvFile()) {
      process.exit(1)
    }
    
    // 加载环境变量
    const envVars = loadEnvVars()
    console.log(`✅ 加载了 ${Object.keys(envVars).length} 个环境变量`)
    
    // 验证配置
    const validationResult = validateConfig(envVars)
    
    // 检查端口冲突
    const portOk = checkPortConflicts(envVars)
    
    // 生成报告
    generateReport(envVars, validationResult)
    
    // 输出结果
    console.log('\n' + '=' * 50)
    if (validationResult.isValid && portOk) {
      console.log('✅ 配置验证通过! 系统可以正常启动')
      console.log('\n🚀 下一步操作:')
      console.log('1. 运行 npm run server:dev 启动后端服务')
      console.log('2. 运行 npm run dev 启动前端开发服务器')
      console.log('3. 或运行 npm run dev:full 启动完整开发环境')
    } else {
      console.log('❌ 配置验证失败! 请修复上述问题后重试')
      process.exit(1)
    }
    
  } catch (error) {
    console.error('❌ 验证过程中出现错误:', error.message)
    process.exit(1)
  }
}

// 运行脚本
main().catch(error => {
  console.error('❌ 脚本执行失败:', error.message)
  process.exit(1)
})
