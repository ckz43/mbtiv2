#!/usr/bin/env ts-node

import { DatabaseManager } from '../src/services/DatabaseManager'
import { ConfigLoader } from '../src/config/ConfigLoader'

// MBTI 93题专业题库 - 从前端数据同步
const questions93Data = [
  // E-I 维度题目 (外向-内向)
  { text: "我倾向于关注现实和具体的事实", dimension: "S_N", direction: "negative" },
  { text: "我喜欢与人交往和社交活动", dimension: "E_I", direction: "positive" },
  { text: "我更注重逻辑和客观分析", dimension: "T_F", direction: "negative" },
  { text: "我喜欢有计划和条理的生活", dimension: "J_P", direction: "negative" },
  { text: "我经常关注细节和具体信息", dimension: "S_N", direction: "negative" },
  { text: "我在群体中感到精力充沛", dimension: "E_I", direction: "positive" },
  { text: "我倾向于用理性思考问题", dimension: "T_F", direction: "negative" },
  { text: "我喜欢提前做好计划", dimension: "J_P", direction: "negative" },
  { text: "我更相信经验和传统方法", dimension: "S_N", direction: "negative" },
  { text: "我喜欢表达自己的想法", dimension: "E_I", direction: "positive" },
  
  { text: "我重视公平和客观标准", dimension: "T_F", direction: "negative" },
  { text: "我喜欢按时完成任务", dimension: "J_P", direction: "negative" },
  { text: "我关注当下和现实情况", dimension: "S_N", direction: "negative" },
  { text: "我容易与陌生人交谈", dimension: "E_I", direction: "positive" },
  { text: "我喜欢分析和解决问题", dimension: "T_F", direction: "negative" },
  { text: "我倾向于做决定后坚持执行", dimension: "J_P", direction: "negative" },
  { text: "我更注重实用性和效果", dimension: "S_N", direction: "negative" },
  { text: "我在社交场合表现活跃", dimension: "E_I", direction: "positive" },
  { text: "我重视逻辑一致性", dimension: "T_F", direction: "negative" },
  { text: "我喜欢有序和稳定的环境", dimension: "J_P", direction: "negative" },
  
  { text: "我倾向于关注可观察的事实", dimension: "S_N", direction: "negative" },
  { text: "我喜欢与多人一起工作", dimension: "E_I", direction: "positive" },
  { text: "我更看重客观的判断标准", dimension: "T_F", direction: "negative" },
  { text: "我喜欢按部就班地完成工作", dimension: "J_P", direction: "negative" },
  { text: "我相信实践经验的价值", dimension: "S_N", direction: "negative" },
  { text: "我容易在聚会中结识新朋友", dimension: "E_I", direction: "positive" },
  { text: "我倾向于批判性思考", dimension: "T_F", direction: "negative" },
  { text: "我喜欢制定详细的计划", dimension: "J_P", direction: "negative" },
  { text: "我注重事实和数据", dimension: "S_N", direction: "negative" },
  { text: "我享受热闹的环境", dimension: "E_I", direction: "positive" },
  
  { text: "我重视效率和结果", dimension: "T_F", direction: "negative" },
  { text: "我喜欢有明确的截止日期", dimension: "J_P", direction: "negative" },
  { text: "我更关注具体的操作步骤", dimension: "S_N", direction: "negative" },
  { text: "我乐于分享个人经历", dimension: "E_I", direction: "positive" },
  { text: "我相信逻辑推理的力量", dimension: "T_F", direction: "negative" },
  { text: "我倾向于避免临时改变计划", dimension: "J_P", direction: "negative" },
  { text: "我专注于现有的资源和条件", dimension: "S_N", direction: "negative" },
  { text: "我喜欢团队协作", dimension: "E_I", direction: "positive" },
  { text: "我更重视事实而非感受", dimension: "T_F", direction: "negative" },
  { text: "我喜欢有结构的工作环境", dimension: "J_P", direction: "negative" },
  
  { text: "我倾向于相信已验证的方法", dimension: "S_N", direction: "negative" },
  { text: "我在社交活动中感到自在", dimension: "E_I", direction: "positive" },
  { text: "我喜欢用数据支持观点", dimension: "T_F", direction: "negative" },
  { text: "我倾向于提前规划未来", dimension: "J_P", direction: "negative" },
  { text: "我更关注可衡量的结果", dimension: "S_N", direction: "negative" },
  { text: "我喜欢与人面对面交流", dimension: "E_I", direction: "positive" },
  { text: "我重视客观的评价标准", dimension: "T_F", direction: "negative" },
  { text: "我喜欢按既定程序工作", dimension: "J_P", direction: "negative" },
  
  // N-S 维度题目 (直觉-感觉)
  { text: "我喜欢探索新的可能性", dimension: "S_N", direction: "positive" },
  { text: "我更喜欢独处和思考", dimension: "E_I", direction: "negative" },
  { text: "我重视个人价值和情感", dimension: "T_F", direction: "positive" },
  { text: "我喜欢保持灵活性", dimension: "J_P", direction: "positive" },
  { text: "我经常思考抽象概念", dimension: "S_N", direction: "positive" },
  { text: "我需要安静的环境来集中注意力", dimension: "E_I", direction: "negative" },
  { text: "我更关注人际关系和谐", dimension: "T_F", direction: "positive" },
  { text: "我喜欢即兴发挥", dimension: "J_P", direction: "positive" },
  { text: "我倾向于关注未来趋势", dimension: "S_N", direction: "positive" },
  { text: "我喜欢深入思考问题", dimension: "E_I", direction: "negative" },
  
  { text: "我重视同理心和理解他人", dimension: "T_F", direction: "positive" },
  { text: "我倾向于适应变化", dimension: "J_P", direction: "positive" },
  { text: "我经常进行想象和联想", dimension: "S_N", direction: "positive" },
  { text: "我更喜欢一对一的深度交流", dimension: "E_I", direction: "negative" },
  { text: "我关注他人的感受", dimension: "T_F", direction: "positive" },
  { text: "我喜欢探索不同的选择", dimension: "J_P", direction: "positive" },
  { text: "我倾向于看到事物的潜在意义", dimension: "S_N", direction: "positive" },
  { text: "我喜欢独立工作", dimension: "E_I", direction: "negative" },
  { text: "我重视和谐的人际关系", dimension: "T_F", direction: "positive" },
  { text: "我倾向于推迟做决定", dimension: "J_P", direction: "positive" },
  
  { text: "我经常思考理论和概念", dimension: "S_N", direction: "positive" },
  { text: "我更喜欢书面交流", dimension: "E_I", direction: "negative" },
  { text: "我倾向于从他人角度考虑问题", dimension: "T_F", direction: "positive" },
  { text: "我喜欢保持选择的开放性", dimension: "J_P", direction: "positive" },
  { text: "我关注事物之间的联系", dimension: "S_N", direction: "positive" },
  { text: "我在小群体中更自在", dimension: "E_I", direction: "negative" },
  { text: "我重视团队合作和共识", dimension: "T_F", direction: "positive" },
  { text: "我喜欢灵活调整计划", dimension: "J_P", direction: "positive" },
  { text: "我倾向于寻找创新解决方案", dimension: "S_N", direction: "positive" },
  { text: "我喜欢反思和内省", dimension: "E_I", direction: "negative" },
  
  { text: "我更关注价值观和意义", dimension: "T_F", direction: "positive" },
  { text: "我倾向于随机应变", dimension: "J_P", direction: "positive" },
  { text: "我喜欢头脑风暴和创意思考", dimension: "S_N", direction: "positive" },
  { text: "我更喜欢少数深度友谊", dimension: "E_I", direction: "negative" },
  { text: "我倾向于考虑决策对他人的影响", dimension: "T_F", direction: "positive" },
  { text: "我喜欢保持工作的多样性", dimension: "J_P", direction: "positive" },
  { text: "我经常思考可能性和潜力", dimension: "S_N", direction: "positive" },
  { text: "我需要时间独自处理信息", dimension: "E_I", direction: "negative" },
  { text: "我重视个人成长和发展", dimension: "T_F", direction: "positive" },
  { text: "我倾向于保持计划的弹性", dimension: "J_P", direction: "positive" },
  
  { text: "我喜欢探索新的想法和概念", dimension: "S_N", direction: "positive" },
  { text: "我倾向于先思考再行动", dimension: "E_I", direction: "negative" },
  { text: "我更注重人文关怀", dimension: "T_F", direction: "positive" },
  { text: "我喜欢在最后期限前完成任务", dimension: "J_P", direction: "positive" },
  { text: "我倾向于从整体角度思考问题", dimension: "S_N", direction: "positive" },
  { text: "我喜欢有充足的时间思考", dimension: "E_I", direction: "negative" },
  { text: "我重视情感表达和理解", dimension: "T_F", direction: "positive" },
  { text: "我倾向于保持多个选择", dimension: "J_P", direction: "positive" },
  { text: "我喜欢思考未来的可能性", dimension: "S_N", direction: "positive" }
] as const

interface QuestionData {
  text: string
  dimension: 'E_I' | 'S_N' | 'T_F' | 'J_P'
  direction: 'positive' | 'negative'
}

class QuestionImporter {
  private dbManager: DatabaseManager

  constructor() {
    this.dbManager = DatabaseManager.getInstance()
  }

  async importQuestions(): Promise<void> {
    console.log('🚀 开始导入93道MBTI测试题目...')

    try {
      // 0. 确保数据库和表已初始化
      console.log('🔧 初始化数据库表结构...')
      await this.dbManager.initialize()
      
      // 清空现有题目
      await this.clearExistingQuestions()

      // 批量插入题目
      await this.insertQuestions(questions93Data)

      console.log('✅ 题目导入完成！')
      console.log(`📊 总共导入 ${questions93Data.length} 道题目`)
      
      // 验证导入结果
      await this.validateImport()

    } catch (error) {
      console.error('❌ 题目导入失败:', error)
      throw error
    }
  }

  private async clearExistingQuestions(): Promise<void> {
    console.log('🧹 清空现有题目...')
    const query = 'DELETE FROM questions WHERE question_type = ?'
    await this.dbManager.query(query, ['mbti-93'])
  }

  private async insertQuestions(questions: readonly QuestionData[]): Promise<void> {
    console.log('📝 批量插入题目...')
    
    const insertQuery = `
      INSERT INTO questions (
        question_text, question_type, dimension, direction, 
        category, order_index, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `

    const batchData = questions.map((q, index) => [
      q.text,
      'mbti-93',
      q.dimension,
      q.direction,
      this.getCategoryName(index),
      index + 1,
      true
    ])

    // 批量插入
    for (let i = 0; i < batchData.length; i += 10) {
      const batch = batchData.slice(i, i + 10)
      const promises = batch.map(data => 
        this.dbManager.query(insertQuery, data)
      )
      await Promise.all(promises)
      console.log(`⏳ 已插入 ${Math.min(i + 10, batchData.length)}/${batchData.length} 道题目`)
    }
  }

  private getCategoryName(index: number): string {
    // 每31题为一个分类
    const categoryIndex = Math.floor(index / 31)
    const categories = ['基础性格', '深度分析', '行为倾向']
    return categories[categoryIndex] || '扩展分析'
  }

  private async validateImport(): Promise<void> {
    console.log('🔍 验证导入结果...')
    
    const countQuery = 'SELECT COUNT(*) as total FROM questions WHERE question_type = ?'
    const result = await this.dbManager.query(countQuery, ['mbti-93'])
    const total = result[0]?.total || 0

    console.log(`📊 数据库中共有 ${total} 道题目`)

    // 按维度统计
    const dimensionQuery = `
      SELECT dimension, direction, COUNT(*) as count 
      FROM questions 
      WHERE question_type = ? 
      GROUP BY dimension, direction 
      ORDER BY dimension, direction
    `
    const dimensionStats = await this.dbManager.query(dimensionQuery, ['mbti-93'])
    
    console.log('📈 维度分布:')
    dimensionStats.forEach((stat: any) => {
      console.log(`   ${stat.dimension} (${stat.direction}): ${stat.count} 题`)
    })

    // 按分类统计
    const categoryQuery = `
      SELECT category, COUNT(*) as count 
      FROM questions 
      WHERE question_type = ? 
      GROUP BY category 
      ORDER BY category
    `
    const categoryStats = await this.dbManager.query(categoryQuery, ['mbti-93'])
    
    console.log('📈 分类分布:')
    categoryStats.forEach((stat: any) => {
      console.log(`   ${stat.category}: ${stat.count} 题`)
    })
  }
}

async function main() {
  try {
    // 初始化配置
    ConfigLoader.load()
    
    const importer = new QuestionImporter()
    await importer.importQuestions()
    
    console.log('🎉 题目导入脚本执行完成！')
    process.exit(0)
  } catch (error) {
    console.error('💥 脚本执行失败:', error)
    process.exit(1)
  }
}

// 执行脚本
if (require.main === module) {
  main()
}

export { QuestionImporter }
