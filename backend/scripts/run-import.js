#!/usr/bin/env node

// 运行题目导入脚本的JavaScript版本
const { execSync } = require('child_process')
const path = require('path')

console.log('🚀 开始导入MBTI测试题目到数据库...')

try {
  // 切换到backend目录
  process.chdir(path.join(__dirname, '..'))
  
  // 直接使用ts-node运行TypeScript文件
  console.log('🗄️ 执行题目导入...')
  execSync('npx ts-node scripts/importQuestions.ts', { stdio: 'inherit' })
  
  console.log('✅ 题目导入完成！')
} catch (error) {
  console.error('❌ 题目导入失败:', error.message)
  process.exit(1)
}
