#!/usr/bin/env ts-node

import { DatabaseRebuildService } from './src/services/DatabaseRebuildService'

async function main() {
  console.log('🚀 开始数据库重建进程...')
  
  const rebuildService = new DatabaseRebuildService()
  
  try {
    // 执行数据库重建
    await rebuildService.rebuildDatabase()
    
    // 健康检查
    const health = await rebuildService.healthCheck()
    
    console.log('\n📊 数据库重建结果:')
    console.log(`✅ 连接状态: ${health.connected ? '正常' : '失败'}`)
    console.log(`📋 表数量: ${health.tables.length}`)
    console.log(`🚀 索引数量: ${health.indexes.length}`)
    
    if (health.tables.length > 0) {
      console.log('\n📋 创建的表:')
      health.tables.forEach(table => console.log(`  - ${table}`))
    }
    
    if (health.indexes.length > 0) {
      console.log('\n🚀 创建的索引:')
      health.indexes.forEach(index => console.log(`  - ${index}`))
    }
    
    if (health.errors.length > 0) {
      console.log('\n❌ 错误信息:')
      health.errors.forEach(error => console.log(`  - ${error}`))
    }
    
    console.log('\n✅ 数据库重建完成!')
    
  } catch (error) {
    console.error('\n❌ 数据库重建失败:', error)
    process.exit(1)
  } finally {
    await rebuildService.close()
  }
}

// 运行主函数
main().catch(error => {
  console.error('💥 程序执行失败:', error)
  process.exit(1)
})
