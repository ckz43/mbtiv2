#!/usr/bin/env node

/**
 * MBTI测试系统 - 开发环境启动脚本
 * 集成配置验证和自动启动
 */

import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import path from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
}

const log = (color, message) => {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

// 检查配置文件
const checkConfig = async () => {
  log('cyan', '🔍 检查配置文件...')
  
  try {
    const { execSync } = await import('child_process')
    execSync('npm run validate:config', { stdio: 'inherit' })
    log('green', '✅ 配置验证通过')
    return true
  } catch (error) {
    log('red', '❌ 配置验证失败')
    log('yellow', '💡 请运行 npm run setup:config 修复配置问题')
    return false
  }
}

// 启动后端服务
const startBackend = () => {
  log('blue', '🚀 启动后端服务...')
  
  const backend = spawn('npm', ['run', 'server:dev'], {
    stdio: 'inherit',
    shell: true,
    cwd: path.join(__dirname, '..')
  })
  
  backend.on('error', (error) => {
    log('red', `❌ 后端启动失败: ${error.message}`)
  })
  
  backend.on('exit', (code) => {
    if (code !== 0) {
      log('red', `❌ 后端服务异常退出，退出码: ${code}`)
    }
  })
  
  return backend
}

// 启动前端服务
const startFrontend = () => {
  log('blue', '🚀 启动前端服务...')
  
  const frontend = spawn('npm', ['run', 'dev'], {
    stdio: 'inherit',
    shell: true,
    cwd: path.join(__dirname, '..')
  })
  
  frontend.on('error', (error) => {
    log('red', `❌ 前端启动失败: ${error.message}`)
  })
  
  frontend.on('exit', (code) => {
    if (code !== 0) {
      log('red', `❌ 前端服务异常退出，退出码: ${code}`)
    }
  })
  
  return frontend
}

// 等待服务启动
const waitForService = (url, serviceName, maxAttempts = 30) => {
  return new Promise((resolve, reject) => {
    let attempts = 0
    
    const checkService = async () => {
      attempts++
      
      try {
        const response = await fetch(url)
        if (response.ok) {
          log('green', `✅ ${serviceName} 服务已就绪`)
          resolve()
        } else {
          throw new Error(`HTTP ${response.status}`)
        }
      } catch (error) {
        if (attempts >= maxAttempts) {
          log('red', `❌ ${serviceName} 服务启动超时`)
          reject(new Error(`${serviceName} 启动超时`))
          return
        }
        
        log('yellow', `⏳ 等待 ${serviceName} 服务启动... (${attempts}/${maxAttempts})`)
        setTimeout(checkService, 2000)
      }
    }
    
    checkService()
  })
}

// 主函数
const main = async () => {
  log('bright', '🚀 MBTI测试系统 - 开发环境启动')
  log('bright', '=' * 50)
  
  try {
    // 检查配置
    const configOk = await checkConfig()
    if (!configOk) {
      process.exit(1)
    }
    
    log('green', '\n✅ 配置检查完成，开始启动服务...\n')
    
    // 启动后端服务
    const backend = startBackend()
    
    // 等待后端服务启动
    try {
      await waitForService('http://localhost:3002/health', '后端')
    } catch (error) {
      log('red', '❌ 后端服务启动失败')
      backend.kill()
      process.exit(1)
    }
    
    // 启动前端服务
    const frontend = startFrontend()
    
    // 等待前端服务启动
    try {
      await waitForService('http://localhost:5175', '前端')
    } catch (error) {
      log('red', '❌ 前端服务启动失败')
      frontend.kill()
      backend.kill()
      process.exit(1)
    }
    
    log('green', '\n🎉 所有服务启动成功!')
    log('cyan', '\n📱 前端地址: http://localhost:5175')
    log('cyan', '🔧 后端地址: http://localhost:3002')
    log('cyan', '📊 健康检查: http://localhost:3002/health')
    log('yellow', '\n💡 按 Ctrl+C 停止所有服务')
    
    // 处理退出信号
    const cleanup = () => {
      log('yellow', '\n🛑 正在停止服务...')
      backend.kill()
      frontend.kill()
      process.exit(0)
    }
    
    process.on('SIGINT', cleanup)
    process.on('SIGTERM', cleanup)
    
  } catch (error) {
    log('red', `❌ 启动过程中出现错误: ${error.message}`)
    process.exit(1)
  }
}

// 运行脚本
if (import.meta.url === `file://${process.argv[1]}`) {
  main()
}
