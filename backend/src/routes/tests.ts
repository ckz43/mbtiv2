import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { DatabaseManager } from '../services/DatabaseManager'

const router = Router()

// MBTI测试题目数据（93题专业版）
const questions93 = [
  "我倾向于关注现实和具体的事实",
  "我喜欢与人交往和社交活动", 
  "我更注重逻辑和客观分析",
  "我喜欢有计划和条理的生活",
  "我经常关注细节和具体信息",
  "我在群体中感到精力充沛",
  "我倾向于用理性思考问题",
  "我喜欢提前做好计划",
  "我更相信经验和传统方法",
  "我喜欢表达自己的想法",
  "我重视公平和客观标准",
  "我喜欢按时完成任务",
  "我关注当下和现实情况",
  "我容易与陌生人交谈",
  "我喜欢分析和解决问题",
  "我倾向于做决定后坚持执行",
  "我更注重实用性和效果",
  "我在社交场合表现活跃",
  "我重视逻辑一致性",
  "我喜欢有序和稳定的环境",
  "我倾向于关注可观察的事实",
  "我喜欢与多人一起工作",
  "我更看重客观的判断标准",
  "我喜欢按部就班地完成工作",
  "我相信实践经验的价值",
  "我容易在聚会中结识新朋友",
  "我倾向于批判性思考",
  "我喜欢制定详细的计划",
  "我注重事实和数据",
  "我享受热闹的环境",
  "我重视效率和结果",
  "我喜欢有明确的截止日期",
  "我更关注具体的操作步骤",
  "我乐于分享个人经历",
  "我相信逻辑推理的力量",
  "我倾向于避免临时改变计划",
  "我专注于现有的资源和条件",
  "我喜欢团队协作",
  "我更重视事实而非感受",
  "我喜欢有结构的工作环境",
  "我倾向于相信已验证的方法",
  "我在社交活动中感到自在",
  "我喜欢用数据支持观点",
  "我倾向于提前规划未来",
  "我更关注可衡量的结果",
  "我喜欢与人面对面交流",
  "我重视客观的评价标准",
  "我喜欢按既定程序工作",
  "我更信任具体的证据",
  "我在人群中表现得更有活力",
  "我倾向于理性分析情况",
  "我喜欢有明确的目标和期限",
  "我关注实际应用价值",
  "我喜欢参与集体讨论",
  "我更看重公正性",
  "我倾向于坚持既定计划",
  "我注重实际效果",
  "我享受与他人的互动",
  "我重视客观性和公平性",
  "我喜欢有条理的安排",
  "我更相信经过验证的做法",
  "我在社交场合感到轻松",
  "我倾向于用逻辑解决问题",
  "我喜欢有组织的生活方式",
  "我关注现实可行性",
  "我喜欢表达和交流想法",
  "我重视一致性和标准化",
  "我倾向于按部就班执行任务",
  "我更注重实用价值",
  "我在团队环境中表现积极",
  "我喜欢基于事实做决定",
  "我倾向于提前安排活动",
  "我关注具体的实施细节",
  "我享受社交聚会",
  "我重视理性和逻辑",
  "我喜欢稳定和可预测的环境",
  "我更信任经验和实践",
  "我乐于与不同的人交往",
  "我倾向于客观评估情况",
  "我喜欢有秩序的工作流程",
  "我注重当前的实际情况",
  "我在社交互动中感到充实",
  "我重视分析和推理",
  "我倾向于制定和遵循计划",
  "我更关注可观测的现象",
  "我喜欢群体活动和合作",
  "我重视公正和客观的判断",
  "我倾向于有条不紊地完成工作",
  "我更注重实际操作",
  "我在社交网络中很活跃",
  "我喜欢用理性思维解决问题",
  "我倾向于按时间表行事",
  "我关注具体和实在的东西",
  "我享受与人群在一起的时光",
  "我重视逻辑性和系统性",
  "我喜欢有规律的生活节奏"
]

// MBTI维度映射（E-I, S-N, T-F, J-P）
const questionMappings = [
  // 前25题：S-N维度
  { dimension: 'SN', direction: -1 }, { dimension: 'EI', direction: 1 }, { dimension: 'TF', direction: -1 }, { dimension: 'JP', direction: 1 },
  { dimension: 'SN', direction: -1 }, { dimension: 'EI', direction: 1 }, { dimension: 'TF', direction: -1 }, { dimension: 'JP', direction: 1 },
  { dimension: 'SN', direction: -1 }, { dimension: 'EI', direction: 1 }, { dimension: 'TF', direction: -1 }, { dimension: 'JP', direction: 1 },
  { dimension: 'SN', direction: -1 }, { dimension: 'EI', direction: 1 }, { dimension: 'TF', direction: -1 }, { dimension: 'JP', direction: 1 },
  { dimension: 'SN', direction: -1 }, { dimension: 'EI', direction: 1 }, { dimension: 'TF', direction: -1 }, { dimension: 'JP', direction: 1 },
  { dimension: 'SN', direction: -1 }, { dimension: 'EI', direction: 1 }, { dimension: 'TF', direction: -1 }, { dimension: 'JP', direction: 1 },
  { dimension: 'SN', direction: -1 },
  // 继续循环模式...
  ...Array.from({ length: 68 }, (_, i) => {
    const patterns = [
      { dimension: 'EI', direction: 1 }, { dimension: 'TF', direction: -1 }, { dimension: 'JP', direction: 1 }, { dimension: 'SN', direction: -1 }
    ]
    return patterns[i % 4]
  })
]

// MBTI类型计算函数
function calculateMBTIType(answers: number[]): {
  type: string
  scores: { EI: number, SN: number, TF: number, JP: number }
  percentages: { E: number, I: number, S: number, N: number, T: number, F: number, J: number, P: number }
} {
  const scores = { EI: 0, SN: 0, TF: 0, JP: 0 }
  
  answers.forEach((answer, index) => {
    if (index < questionMappings.length && answer >= 1 && answer <= 4) {
      const mapping = questionMappings[index]
      const score = (answer - 2.5) * mapping.direction
      scores[mapping.dimension as keyof typeof scores] += score
    }
  })
  
  // 计算百分比
  const total = answers.length
  const percentages = {
    E: Math.max(0, Math.min(100, 50 + (scores.EI / total) * 20)),
    I: Math.max(0, Math.min(100, 50 - (scores.EI / total) * 20)),
    S: Math.max(0, Math.min(100, 50 + (scores.SN / total) * 20)),
    N: Math.max(0, Math.min(100, 50 - (scores.SN / total) * 20)),
    T: Math.max(0, Math.min(100, 50 + (scores.TF / total) * 20)),
    F: Math.max(0, Math.min(100, 50 - (scores.TF / total) * 20)),
    J: Math.max(0, Math.min(100, 50 + (scores.JP / total) * 20)),
    P: Math.max(0, Math.min(100, 50 - (scores.JP / total) * 20))
  }
  
  // 确定MBTI类型
  const type = [
    scores.EI > 0 ? 'E' : 'I',
    scores.SN > 0 ? 'S' : 'N', 
    scores.TF > 0 ? 'T' : 'F',
    scores.JP > 0 ? 'J' : 'P'
  ].join('')
  
  return { type, scores, percentages }
}

// 输入验证中间件
const validateTestInput = (req: any, res: any, next: any) => {
  const { userId } = req.body
  
  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Valid userId is required'
    })
  }
  
  next()
}

const validateSessionId = (req: any, res: any, next: any) => {
  const { sessionId } = req.params
  
  if (!sessionId || typeof sessionId !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Valid sessionId is required'
    })
  }
  
  next()
}

// 辅助函数：安全解析JSON字段
function parseJSONField(field: any, defaultValue: any = null) {
  if (!field) return defaultValue
  if (typeof field === 'object') return field
  if (typeof field === 'string') {
    try {
      return JSON.parse(field)
    } catch (error) {
      console.warn('JSON解析失败:', field, error)
      return defaultValue
    }
  }
  return defaultValue
}

// 获取测试问题 - 从数据库读取
router.get('/questions', async (req, res, next) => {
  try {
    const { shuffle, offset, limit, category } = req.query
    const db = DatabaseManager.getInstance()
    
    // 构建查询条件
    let query = `
      SELECT id, question_text, dimension, direction, category, order_index 
      FROM questions 
      WHERE question_type = ? AND is_active = TRUE
    `
    const params: any[] = ['mbti-93']
    
    // 可选的分类筛选
    if (category) {
      query += ' AND category = ?'
      params.push(category as string)
    }
    
    // 排序
    if (shuffle === 'true') {
      query += ' ORDER BY RAND()'
    } else {
      query += ' ORDER BY order_index ASC'
    }
    
    // 分页支持
    if (offset || limit) {
      const startIndex = parseInt(offset as string) || 0
      const count = parseInt(limit as string) || 93
      query += ' LIMIT ? OFFSET ?'
      params.push(count, startIndex)
    }
    
    const dbQuestions = await db.query(query, params)
    
    // 转换为前端格式
    const questionsData = dbQuestions.map((q: any) => ({
      id: q.id,
      text: q.question_text,
      dimension: q.dimension,
      direction: q.direction,
      category: q.category,
      order_index: q.order_index,
      options: [
        { value: 1, text: '完全不符合' },
        { value: 2, text: '基本不符合' },
        { value: 3, text: '基本符合' },
        { value: 4, text: '完全符合' }
      ]
    }))
    
    // 获取总题目数
    const countQuery = 'SELECT COUNT(*) as total FROM questions WHERE question_type = ? AND is_active = TRUE'
    const countResult = await db.query(countQuery, ['mbti-93'])
    const totalQuestions = countResult[0]?.total || 93

    res.json({
      success: true,
      data: {
        questions: questionsData,
        totalQuestions,
        estimatedTime: '12-15分钟',
        description: '基于荣格心理学理论的MBTI性格测试，通过93道专业问题深度解析您的性格特征。',
        instructions: '请根据您的真实想法和行为倾向选择最符合的选项，没有正确或错误的答案。',
        categories: ['基础性格', '深度分析', '行为倾向'],
        scale: {
          1: '完全不符合 - 这完全不像我',
          2: '基本不符合 - 这不太像我',
          3: '基本符合 - 这比较像我',
          4: '完全符合 - 这非常像我'
        },
        metadata: {
          questionsPerCategory: 31,
          totalCategories: Math.ceil(totalQuestions / 31),
          supportsBatchSaving: true
        }
      }
    })
  } catch (error) {
    console.error('获取测试题目失败:', error)
    
    // 从请求参数中提取查询参数
    const { shuffle, offset, limit } = req.query
    
    // 如果数据库查询失败，回退到硬编码题目
    console.warn('回退到硬编码题目...')
    let questionsData = questions93.map((text, index) => ({
      id: index + 1,
      text,
      options: [
        { value: 1, text: '完全不符合' },
        { value: 2, text: '基本不符合' },
        { value: 3, text: '基本符合' },
        { value: 4, text: '完全符合' }
      ]
    }))
    
    if (shuffle === 'true') {
      questionsData = questionsData.sort(() => Math.random() - 0.5)
    }
    
    if (offset || limit) {
      const startIndex = parseInt(offset as string) || 0
      const count = parseInt(limit as string) || questionsData.length
      questionsData = questionsData.slice(startIndex, startIndex + count)
    }

    res.json({
      success: true,
      data: {
        questions: questionsData,
        totalQuestions: 93,
        estimatedTime: '12-15分钟',
        description: '基于荣格心理学理论的MBTI性格测试，通过93道专业问题深度解析您的性格特征。',
        instructions: '请根据您的真实想法和行为倾向选择最符合的选项，没有正确或错误的答案。',
        scale: {
          1: '完全不符合 - 这完全不像我',
          2: '基本不符合 - 这不太像我',
          3: '基本符合 - 这比较像我',
          4: '完全符合 - 这非常像我'
        }
      }
    })
  }
})

// 开始测试
router.post('/start', validateTestInput, async (req, res, next) => {
  try {
    const { userId, testType = 'mbti-93', resumeSession } = req.body
    
    // 检查是否有未完成的测试会话
    if (resumeSession) {
      const existingQuery = `
        SELECT * FROM test_sessions 
        WHERE user_id = ? AND status IN ('started', 'in_progress')
        ORDER BY started_at DESC LIMIT 1
      `
      const existingSessions = await DatabaseManager.getInstance().query(existingQuery, [userId])
      
      if (existingSessions.length > 0) {
        const session = existingSessions[0]
        return res.json({
          success: true,
          data: {
            sessionId: session.id,
            userId: session.user_id,
            status: session.status,
            startedAt: session.started_at,
            progress: parseJSONField(session.answers, []).length,
            totalQuestions: 93,
            isResumed: true
          }
        })
      }
    }
    
    const sessionId = uuidv4()
    const sessionData = {
      id: sessionId,
      user_id: userId,
      status: 'started',
      answers: JSON.stringify([])
    }
    
    await DatabaseManager.getInstance().saveImmediate('test_sessions', sessionData)
    
    // 记录测试开始事件
    await DatabaseManager.getInstance().saveEvent(userId, 'test_started', {
      sessionId,
      testType,
      startedAt: new Date()
    })
    
    res.json({
      success: true,
      data: {
        sessionId,
        userId,
        status: 'started',
        testType,
        startedAt: new Date(),
        totalQuestions: 93,
        progress: 0,
        isResumed: false
      }
    })
  } catch (error) {
    next(error)
  }
})

// 保存答案（支持单个和批量）
// 批量保存答案到测试会话 - 移动端优化
router.put('/sessions/:sessionId/batch-answers', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    const { answers, batchInfo } = req.body
    
    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        success: false,
        error: '答案数据不能为空'
      })
    }

    // 验证答案格式
    const validAnswers = answers.every(answer => 
      typeof answer === 'object' && 
      typeof answer.questionId === 'number' &&
      typeof answer.value === 'number' &&
      answer.value >= 1 && answer.value <= 4
    )
    
    if (!validAnswers) {
      return res.status(400).json({
        success: false,
        error: 'Invalid answer format. Each answer must have questionId and value (1-4)'
      })
    }

    const db = DatabaseManager.getInstance()

    // 检查会话是否存在
    const sessionQuery = 'SELECT * FROM test_sessions WHERE id = ?'
    const sessions = await db.query(sessionQuery, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在'
      })
    }

    const session = sessions[0]
    const existingAnswers = parseJSONField(session.answers, [])
    const progressData = parseJSONField(session.progress_data, {})

    // 合并批量答案
    const answerMap = new Map()
    existingAnswers.forEach((answer: any) => {
      answerMap.set(answer.questionId, answer)
    })

    answers.forEach((answer: any) => {
      answerMap.set(answer.questionId, {
        questionId: answer.questionId,
        value: answer.value,
        timestamp: new Date().toISOString()
      })
    })

    const mergedAnswers = Array.from(answerMap.values()).sort((a, b) => a.questionId - b.questionId)

    // 更新进度数据
    const updatedProgress = {
      ...progressData,
      totalAnswered: mergedAnswers.length,
      lastBatchInfo: batchInfo,
      lastBatchSavedAt: new Date().toISOString(),
      batchHistory: [
        ...(progressData.batchHistory || []),
        {
          ...batchInfo,
          savedAt: new Date().toISOString(),
          questionsRange: batchInfo?.startQuestionIndex !== undefined && batchInfo?.endQuestionIndex !== undefined 
            ? `${batchInfo.startQuestionIndex + 1}-${batchInfo.endQuestionIndex + 1}`
            : `批次${batchInfo?.batchNumber || 1}`
        }
      ]
    }

    // 更新数据库
    const updateQuery = `
      UPDATE test_sessions 
      SET answers = ?, progress_data = ?, updated_at = NOW(), status = ?
      WHERE id = ?
    `
    
    const newStatus = mergedAnswers.length >= 93 ? 'completed' : 'in_progress'
    
    await db.query(updateQuery, [
      JSON.stringify(mergedAnswers),
      JSON.stringify(updatedProgress),
      newStatus,
      sessionId
    ])

    // 记录批量保存事件
    await db.saveEvent(session.user_id, 'batch_save', {
      sessionId,
      batchInfo,
      questionsInBatch: answers.length,
      totalAnswered: mergedAnswers.length,
      progress: Math.round((mergedAnswers.length / 93) * 100)
    })

    console.log(`📱 批量保存成功: 会话 ${sessionId}, 批次 ${batchInfo?.batchNumber}/${batchInfo?.totalBatches}, 题目 ${answers.length} 道`)

    res.json({
      success: true,
      data: {
        sessionId,
        totalAnswered: mergedAnswers.length,
        batchInfo: batchInfo,
        progress: Math.round((mergedAnswers.length / 93) * 100),
        status: newStatus,
        nextBatchExpected: mergedAnswers.length < 93,
        isComplete: mergedAnswers.length >= 93
      }
    })
  } catch (error) {
    console.error('批量保存答案失败:', error)
    next(error)
  }
})

router.put('/sessions/:sessionId/answers', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    const { answers, questionTimes, currentProgress } = req.body
    
    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        error: 'Valid answers array is required'
      })
    }
    
    // 验证答案格式
    const validAnswers = answers.every(answer => 
      typeof answer === 'object' && 
      typeof answer.questionId === 'number' &&
      typeof answer.value === 'number' &&
      answer.value >= 1 && answer.value <= 4
    )
    
    if (!validAnswers) {
      return res.status(400).json({
        success: false,
        error: 'Invalid answer format. Each answer must have questionId and value (1-4)'
      })
    }
    
    // 获取当前会话
    const sessionQuery = 'SELECT * FROM test_sessions WHERE id = ?'
    const sessions = await DatabaseManager.getInstance().query(sessionQuery, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在'
      })
    }
    
    const session = sessions[0]
    const existingAnswers = parseJSONField(session.answers, [])
    const existingProgress = parseJSONField(session.progress_data, {})
    
    // 合并答案（避免重复）
    const answerMap = new Map()
    existingAnswers.forEach((ans: any) => answerMap.set(ans.questionId, ans))
    answers.forEach((ans: any) => answerMap.set(ans.questionId, ans))
    
    const mergedAnswers = Array.from(answerMap.values()).sort((a, b) => a.questionId - b.questionId)
    
    // 更新进度数据
    const newProgressData = {
      ...existingProgress,
      currentQuestion: currentProgress?.currentQuestion || mergedAnswers.length + 1,
      timeSpent: (existingProgress.timeSpent || 0) + (currentProgress?.timeSpent || 0),
      questionTimes: [...(existingProgress.questionTimes || []), ...(questionTimes || [])],
      lastUpdated: new Date()
    }
    
    // 判断测试状态
    const isComplete = mergedAnswers.length >= 93
    const newStatus = isComplete ? 'completed' : (mergedAnswers.length > 0 ? 'in_progress' : 'started')
    
    // 更新数据库
    const updateQuery = `
      UPDATE test_sessions 
      SET answers = ?, progress_data = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
    
    await DatabaseManager.getInstance().query(updateQuery, [
      JSON.stringify(mergedAnswers),
      JSON.stringify(newProgressData),
      newStatus,
      sessionId
    ])
    
    // 记录进度事件
    await DatabaseManager.getInstance().saveEvent(session.user_id, 'test_progress', {
      sessionId,
      progress: mergedAnswers.length,
      totalQuestions: 93,
      newAnswers: answers.length,
      status: newStatus
    })
    
    res.json({
      success: true,
      data: {
        sessionId,
        status: newStatus,
        progress: mergedAnswers.length,
        totalQuestions: 93,
        isComplete,
        answersCount: mergedAnswers.length,
        newAnswersCount: answers.length
      }
    })
  } catch (error) {
    next(error)
  }
})

// 完成测试并计算结果
router.post('/sessions/:sessionId/complete', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    const { finalAnswers, forceComplete } = req.body
    
    // 获取当前会话
    const sessionQuery = 'SELECT * FROM test_sessions WHERE id = ?'
    const sessions = await DatabaseManager.getInstance().query(sessionQuery, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在'
      })
    }
    
    const session = sessions[0]
    if (session.status === 'completed') {
      // 已完成的测试直接返回结果
      return res.json({
        success: true,
        data: {
          sessionId,
          status: 'completed',
          completedAt: session.completed_at,
          result: parseJSONField(session.result, null),
          alreadyCompleted: true
        }
      })
    }
    
    // 获取最终答案
    const currentAnswers = parseJSONField(session.answers, [])
    const answers = finalAnswers && finalAnswers.length >= 93 ? finalAnswers : currentAnswers
    
    // 验证答案完整性
    if (answers.length < 93 && !forceComplete) {
      return res.status(400).json({
        success: false,
        error: `测试未完成，当前只有 ${answers.length}/93 题答案`,
        progress: answers.length,
        totalQuestions: 93
      })
    }
    
    // 提取答案值用于计算
    const answerValues = answers.map((ans: any) => ans.value || 3) // 默认中性值
    
    // 计算MBTI结果
    const mbtiResult = calculateMBTIType(answerValues)
    
    // 构建完整结果数据
    const resultData = {
      ...mbtiResult,
      answersCount: answers.length,
      completedAt: new Date(),
      testVersion: 'mbti-93-v1.0',
      calculationMethod: '四维度评分系统',
      reliability: answers.length >= 93 ? 'high' : 'medium',
      dimensionScores: {
        EI: { 
          score: mbtiResult.scores.EI, 
          preference: mbtiResult.scores.EI > 0 ? 'E' : 'I',
          strength: Math.abs(mbtiResult.scores.EI)
        },
        SN: { 
          score: mbtiResult.scores.SN, 
          preference: mbtiResult.scores.SN > 0 ? 'S' : 'N',
          strength: Math.abs(mbtiResult.scores.SN)
        },
        TF: { 
          score: mbtiResult.scores.TF, 
          preference: mbtiResult.scores.TF > 0 ? 'T' : 'F',
          strength: Math.abs(mbtiResult.scores.TF)
        },
        JP: { 
          score: mbtiResult.scores.JP, 
          preference: mbtiResult.scores.JP > 0 ? 'J' : 'P',
          strength: Math.abs(mbtiResult.scores.JP)
        }
      }
    }
    
    // 更新数据库
    const updateQuery = `
      UPDATE test_sessions 
      SET answers = ?, result = ?, status = ?, completed_at = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
    
    await DatabaseManager.getInstance().query(updateQuery, [
      JSON.stringify(answers),
      JSON.stringify(resultData),
      'completed',
      new Date(),
      sessionId
    ])
    
    // 记录测试完成事件
    await DatabaseManager.getInstance().saveEvent(session.user_id, 'test_completed', {
      sessionId,
      mbtiType: mbtiResult.type,
      completedAt: new Date(),
      answersCount: answers.length,
      timeSpent: parseJSONField(session.progress_data, {}).timeSpent || 0
    })
    
    res.json({
      success: true,
      data: {
        sessionId,
        status: 'completed',
        completedAt: new Date(),
        result: resultData,
        alreadyCompleted: false
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取测试会话详情
router.get('/sessions/:sessionId', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    const { includeAnswers } = req.query
    
    const query = 'SELECT * FROM test_sessions WHERE id = ?'
    const sessions = await DatabaseManager.getInstance().query(query, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在'
      })
    }
    
    const session = sessions[0]
    const answers = parseJSONField(session.answers, [])
    const progressData = parseJSONField(session.progress_data, {})
    const result = parseJSONField(session.result, null)
    
    const responseData = {
      id: session.id,
      userId: session.user_id,
      testType: session.test_type || 'mbti-93',
      status: session.status,
      startedAt: session.started_at,
      updatedAt: session.updated_at,
      completedAt: session.completed_at,
      progress: {
        answeredQuestions: answers.length,
        totalQuestions: 93,
        percentage: Math.round((answers.length / 93) * 100),
        currentQuestion: progressData.currentQuestion || answers.length + 1,
        timeSpent: progressData.timeSpent || 0
      },
      result: result,
      // 只在明确请求时返回答案详情（隐私保护）
      ...(includeAnswers === 'true' && { answers })
    }
    
    res.json({
      success: true,
      data: responseData
    })
  } catch (error) {
    next(error)
  }
})

// 获取测试结果 (兼容新前端API)
router.get('/results/:sessionId', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    
    const query = 'SELECT * FROM test_sessions WHERE id = ? AND status = "completed"'
    const sessions = await DatabaseManager.getInstance().query(query, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试结果不存在或测试未完成'
      })
    }
    
    const session = sessions[0]
    const result = parseJSONField(session.result, null)
    
    if (!result) {
      return res.status(404).json({
        success: false,
        error: '测试结果数据不存在'
      })
    }
    
    res.json({
      success: true,
      data: {
        sessionId: session.id,
        userId: session.user_id,
        result: result,
        completedAt: session.completed_at,
        testType: session.test_type || 'mbti-93'
      }
    })
  } catch (error) {
    next(error)
  }
})

// 保存测试结果 (兼容新前端API)
router.post('/results', async (req, res, next) => {
  try {
    const { sessionId, result } = req.body
    
    if (!sessionId || !result) {
      return res.status(400).json({
        success: false,
        error: 'sessionId and result are required'
      })
    }
    
    // 更新现有会话的结果
    const updateQuery = `
      UPDATE test_sessions 
      SET result = ?, status = 'completed', completed_at = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
    
    await DatabaseManager.getInstance().query(updateQuery, [
      JSON.stringify(result),
      new Date(),
      sessionId
    ])
    
    res.json({
      success: true,
      data: { sessionId, result }
    })
  } catch (error) {
    next(error)
  }
})

// 获取用户的测试历史
router.get('/users/:userId/history', async (req, res, next) => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 10 } = req.query
    
    const offset = (Number(page) - 1) * Number(limit)
    
    // 使用字符串拼接而不是参数化查询，因为MySQL对LIMIT/OFFSET参数支持有限
    const safeLimit = Math.max(1, Math.min(100, Number(limit))) // 限制在1-100之间
    const safeOffset = Math.max(0, offset)
    
    const query = `
      SELECT id, started_at, completed_at, status
      FROM test_sessions 
      WHERE user_id = ?
      ORDER BY started_at DESC
      LIMIT ${safeLimit} OFFSET ${safeOffset}
    `
    
    const sessions = await DatabaseManager.getInstance().query(query, [userId])
    
    res.json({
      success: true,
      data: sessions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: sessions.length
      }
    })
  } catch (error) {
    next(error)
  }
})

// 获取完整报告（需要支付验证）
router.get('/sessions/:sessionId/report', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    
    // 获取测试会话
    const sessionQuery = 'SELECT * FROM test_sessions WHERE id = ? AND status = "completed"'
    const sessions = await DatabaseManager.getInstance().query(sessionQuery, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在或测试未完成'
      })
    }
    
    const session = sessions[0]
    
    // 检查是否已支付
    const paymentQuery = 'SELECT * FROM payment_orders WHERE session_id = ? AND status = "paid" LIMIT 1'
    const payments = await DatabaseManager.getInstance().query(paymentQuery, [sessionId])
    
    if (payments.length === 0) {
      return res.status(403).json({
        success: false,
        error: '需要支付后才能查看完整报告',
        requiresPayment: true
      })
    }
    
    const result = parseJSONField(session.result, null)
    
    if (!result) {
      return res.status(404).json({
        success: false,
        error: '测试结果数据不存在'
      })
    }
    
    // 生成完整报告内容
    const fullReport = generateFullReport(result)
    
    res.json({
      success: true,
      data: {
        sessionId: session.id,
        userId: session.user_id,
        result: {
          ...result,
          fullReport
        },
        paymentInfo: {
          paidAt: payments[0].paid_at,
          orderId: payments[0].id
        },
        completedAt: session.completed_at
      }
    })
  } catch (error) {
    next(error)
  }
})

// 检查支付状态
router.get('/sessions/:sessionId/payment-status', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    
    // 检查测试会话是否存在
    const sessionQuery = 'SELECT * FROM test_sessions WHERE id = ?'
    const sessions = await DatabaseManager.getInstance().query(sessionQuery, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在'
      })
    }
    
    // 检查支付订单
    const paymentQuery = `
      SELECT id, status, payment_method, created_at, paid_at 
      FROM payment_orders 
      WHERE session_id = ? 
      ORDER BY created_at DESC 
      LIMIT 1
    `
    const payments = await DatabaseManager.getInstance().query(paymentQuery, [sessionId])
    
    if (payments.length === 0) {
      return res.json({
        success: true,
        data: {
          isPaid: false,
          hasPaymentOrder: false
        }
      })
    }
    
    const payment = payments[0]
    const isPaid = payment.status === 'paid'
    
    res.json({
      success: true,
      data: {
        isPaid,
        hasPaymentOrder: true,
        orderId: payment.id,
        paymentStatus: payment.status,
        paymentMethod: payment.payment_method,
        createdAt: payment.created_at,
        paidAt: payment.paid_at
      }
    })
  } catch (error) {
    next(error)
  }
})

// 解锁报告（支付成功后调用）
router.post('/unlock/:orderId', async (req, res, next) => {
  try {
    const { orderId } = req.params
    
    // 验证支付订单
    const paymentQuery = 'SELECT * FROM payment_orders WHERE id = ? AND status = "paid"'
    const payments = await DatabaseManager.getInstance().query(paymentQuery, [orderId])
    
    if (payments.length === 0) {
      return res.status(404).json({
        success: false,
        error: '支付订单不存在或未支付'
      })
    }
    
    const payment = payments[0]
    
    // 验证对应的测试会话
    const sessionQuery = 'SELECT * FROM test_sessions WHERE id = ? AND status = "completed"'
    const sessions = await DatabaseManager.getInstance().query(sessionQuery, [payment.session_id])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '对应的测试会话不存在或未完成'
      })
    }
    
    const session = sessions[0]
    const result = parseJSONField(session.result, null)
    
    if (!result) {
      return res.status(500).json({
        success: false,
        error: '测试结果数据缺失'
      })
    }
    
    // 生成完整报告
    const fullReport = generateFullReport(result)
    
    // 记录解锁事件
    await DatabaseManager.getInstance().saveEvent(session.user_id, 'report_unlocked', {
      sessionId: session.id,
      orderId: payment.id,
      unlockedAt: new Date()
    })
    
    res.json({
      success: true,
      data: {
        sessionId: session.id,
        orderId: payment.id,
        fullReport,
        unlockedAt: new Date()
      }
    })
  } catch (error) {
    next(error)
  }
})

// 生成完整报告内容
function generateFullReport(result: any) {
  const personality = result.type || 'UNKN'
  
  // 根据MBTI类型生成个性化内容
  const reportTemplates = {
    careerSuggestions: {
      suitableFields: getCareerFields(personality),
      workEnvironment: getWorkEnvironment(personality)
    },
    relationships: {
      strengths: getRelationshipStrengths(personality),
      challenges: getRelationshipChallenges(personality)
    },
    growthPlan: {
      shortTerm: getShortTermGoals(personality),
      longTerm: getLongTermGoals(personality)
    },
    detailedAnalysis: {
      cognitiveFunctions: getCognitiveFunctions(personality),
      behaviorPatterns: getBehaviorPatterns(personality),
      decisionMaking: getDecisionMaking(personality)
    }
  }
  
  return reportTemplates
}

// 辅助函数：根据MBTI类型生成内容
function getCareerFields(type: string): string[] {
  const careerMap: Record<string, string[]> = {
    'ENFP': ['创意产业', '咨询行业', '教育培训', '市场营销', '人力资源'],
    'ENFJ': ['教育行业', '心理咨询', '社会工作', '人力资源', '公共事务'],
    'INFP': ['创意写作', '艺术设计', '心理咨询', '非营利组织', '独立工作'],
    'INFJ': ['心理咨询', '教育行业', '创意写作', '非营利组织', '研究工作'],
    'ENTP': ['创业', '咨询行业', '科技创新', '销售', '市场开发'],
    'ENTJ': ['管理层', '企业咨询', '金融投资', '战略规划', '项目管理'],
    'INTP': ['科研工作', '技术开发', '系统分析', '学术研究', '创新设计'],
    'INTJ': ['战略规划', '系统架构', '科研工作', '管理咨询', '技术领导']
  }
  
  return careerMap[type] || ['通用职业领域', '创意工作', '分析工作', '人际工作', '技术工作']
}

function getWorkEnvironment(type: string): string[] {
  const envMap: Record<string, string[]> = {
    'ENFP': ['创新鼓励的文化', '灵活的工作安排', '团队协作环境', '多样化的项目'],
    'ENFJ': ['以人为本的文化', '团队合作机会', '成长发展支持', '有意义的工作'],
    'INFP': ['独立工作空间', '价值观匹配', '创意自由度', '安静的环境'],
    'INFJ': ['深度工作环境', '有意义的使命', '小团队协作', '长期项目'],
    'ENTP': ['动态变化环境', '创新挑战', '自主决策权', '多样化任务'],
    'ENTJ': ['目标导向文化', '决策权威', '高效团队', '成长机会'],
    'INTP': ['独立研究环境', '理论探索自由', '技术资源丰富', '少干扰环境'],
    'INTJ': ['战略性工作', '独立决策权', '长期规划项目', '专业发展支持']
  }
  
  return envMap[type] || ['支持个人发展', '工作生活平衡', '专业成长机会', '团队协作']
}

function getRelationshipStrengths(type: string): string[] {
  const strengthsMap: Record<string, string[]> = {
    'ENFP': ['热情感染力强', '善于激励他人', '创造和谐氛围', '理解多样观点'],
    'ENFJ': ['关心他人需求', '善于沟通协调', '培养他人潜能', '建立深度联系'],
    'INFP': ['真诚表达情感', '深度理解他人', '维护和谐关系', '支持个人成长'],
    'INFJ': ['洞察他人需求', '提供情感支持', '建立信任关系', '长期友谊维护'],
    'ENTP': ['思维碰撞激发', '幽默风趣', '开放新体验', '智力交流'],
    'ENTJ': ['目标导向合作', '决策效率高', '推动团队前进', '提供清晰方向'],
    'INTP': ['逻辑思维清晰', '客观分析问题', '创新思路', '深度讨论'],
    'INTJ': ['战略思维强', '可靠可信', '长远规划', '独到见解']
  }
  
  return strengthsMap[type] || ['良好沟通能力', '理解他人', '团队合作', '情感支持']
}

function getRelationshipChallenges(type: string): string[] {
  const challengesMap: Record<string, string[]> = {
    'ENFP': ['可能过于理想化', '注意力容易分散', '避免冲突倾向', '需要学会说不'],
    'ENFJ': ['过度关注他人需求', '忽略自己感受', '避免令人失望', '承担过多责任'],
    'INFP': ['冲突回避倾向', '情绪敏感', '难以表达不满', '过于完美主义'],
    'INFJ': ['容易过度分析', '情感负担重', '社交能量消耗', '过高期望'],
    'ENTP': ['可能显得不够认真', '缺乏情感表达', '注意力易转移', '承诺执行困难'],
    'ENTJ': ['可能显得过于强势', '忽略他人感受', '急于推进', '缺乏耐心'],
    'INTP': ['情感表达不足', '社交技巧有限', '可能显得冷漠', '细节关注不够'],
    'INTJ': ['可能显得孤立', '高标准要求', '情感表达困难', '社交范围有限']
  }
  
  return challengesMap[type] || ['需要增强沟通', '学会表达情感', '平衡个人与他人', '处理冲突能力']
}

function getShortTermGoals(type: string): string[] {
  const shortTermMap: Record<string, string[]> = {
    'ENFP': ['专注力训练', '项目完成技能', '时间管理改善', '决策能力提升'],
    'ENFJ': ['个人边界设定', '自我关怀实践', '压力管理', '授权技能发展'],
    'INFP': ['自信心建设', '冲突处理能力', '目标设定实践', '社交技能提升'],
    'INFJ': ['能量管理', '社交舒适度', '实际执行力', '完美主义平衡'],
    'ENTP': ['项目完成率', '细节关注度', '承诺执行', '情感智商提升'],
    'ENTJ': ['倾听技能', '耐心培养', '团队情感关注', '工作生活平衡'],
    'INTP': ['社交技能', '情感表达', '项目管理', '实际应用关注'],
    'INTJ': ['团队协作', '灵活性提升', '沟通技巧', '开放性增强']
  }
  
  return shortTermMap[type] || ['时间管理提升', '沟通技能改善', '目标设定能力', '压力管理技巧']
}

function getLongTermGoals(type: string): string[] {
  const longTermMap: Record<string, string[]> = {
    'ENFP': ['专业深度发展', '领导力建设', '创新项目主导', '影响力扩大'],
    'ENFJ': ['组织发展专家', '团队领导能力', '社会影响力', '平衡生活艺术'],
    'INFP': ['专业权威建立', '价值观实现', '创意表达平台', '个人品牌'],
    'INFJ': ['深度专业发展', '思想领导力', '系统性影响', '智慧分享'],
    'ENTP': ['创新领域专家', '跨界整合能力', '战略思维', '影响力网络'],
    'ENTJ': ['行业领导地位', '战略决策专家', '组织变革推动', '传承发展'],
    'INTP': ['理论贡献建立', '创新突破实现', '知识体系构建', '专业声誉'],
    'INTJ': ['愿景实现能力', '系统性变革', '长期影响力', '智慧传承']
  }
  
  return longTermMap[type] || ['职业发展目标', '个人成长里程碑', '专业能力提升', '影响力建设']
}

function getCognitiveFunctions(type: string): string[] {
  const functionsMap: Record<string, string[]> = {
    'ENFP': ['外向直觉主导', '内向情感辅助', '外向思维第三', '内向感觉劣势'],
    'ENFJ': ['外向情感主导', '内向直觉辅助', '外向感觉第三', '内向思维劣势'],
    'INFP': ['内向情感主导', '外向直觉辅助', '内向感觉第三', '外向思维劣势'],
    'INFJ': ['内向直觉主导', '外向情感辅助', '内向思维第三', '外向感觉劣势'],
    'ENTP': ['外向直觉主导', '内向思维辅助', '外向情感第三', '内向感觉劣势'],
    'ENTJ': ['外向思维主导', '内向直觉辅助', '外向感觉第三', '内向情感劣势'],
    'INTP': ['内向思维主导', '外向直觉辅助', '内向感觉第三', '外向情感劣势'],
    'INTJ': ['内向直觉主导', '外向思维辅助', '内向情感第三', '外向感觉劣势']
  }
  
  return functionsMap[type] || ['认知功能分析', '主导功能特征', '辅助功能发展', '第三功能平衡']
}

function getBehaviorPatterns(type: string): string[] {
  const patternsMap: Record<string, string[]> = {
    'ENFP': ['探索新可能性', '激发他人潜能', '适应性强', '价值驱动行为'],
    'ENFJ': ['关注他人成长', '和谐环境营造', '目标导向', '情感敏感'],
    'INFP': ['内在价值坚持', '个人化表达', '深度关系', '创意追求'],
    'INFJ': ['长远愿景导向', '系统性思考', '完美主义', '独立工作偏好'],
    'ENTP': ['概念探索', '辩论式交流', '多任务处理', '创新推动'],
    'ENTJ': ['目标达成导向', '系统性规划', '决策迅速', '领导推进'],
    'INTP': ['逻辑分析', '理论探索', '独立思考', '精确追求'],
    'INTJ': ['战略性规划', '系统实施', '独立执行', '效率追求']
  }
  
  return patternsMap[type] || ['行为模式分析', '决策偏好', '工作风格', '社交模式']
}

function getDecisionMaking(type: string): string[] {
  const decisionMap: Record<string, string[]> = {
    'ENFP': ['价值观导向', '多选项考虑', '他人意见重视', '灵活调整'],
    'ENFJ': ['他人影响考虑', '和谐优先', '长远后果', '情感权衡'],
    'INFP': ['个人价值匹配', '内在一致性', '深度思考', '情感考量'],
    'INFJ': ['直觉洞察', '系统性分析', '长远影响', '完美解决方案'],
    'ENTP': ['逻辑分析', '多角度考虑', '创新方案', '灵活应变'],
    'ENTJ': ['效率优先', '目标导向', '果断执行', '结果关注'],
    'INTP': ['逻辑一致性', '理论框架', '全面分析', '客观评估'],
    'INTJ': ['战略考量', '系统性规划', '长远视角', '独立判断']
  }
  
  return decisionMap[type] || ['决策风格分析', '考虑因素', '决策过程', '执行特点']
}

// ==================== 测试会话管理路由 ====================

// 创建测试会话 - 支持两种路径：/sessions 和直接 /
router.post('/sessions', async (req, res, next) => {
  try {
    const { 
      session_id, 
      user_id, 
      test_type = 'mbti_93', 
      test_version = '1.0',
      status = 0,
      total_questions = 93,
      answered_questions = 0,
      current_question_index = 0,
      device_type,
      browser_info,
      source_page,
      utm_source,
      utm_medium,
      utm_campaign
    } = req.body

    if (!session_id || !user_id) {
      return res.status(400).json({
        success: false,
        error: 'session_id and user_id are required'
      })
    }

    // 检查用户是否存在
    const userQuery = 'SELECT id FROM users WHERE id = ?'
    const users = await DatabaseManager.getInstance().query(userQuery, [user_id])
    
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    // 创建测试会话（匹配实际数据库表结构）
    const sessionData = {
      id: session_id,
      user_id,
      status: 'started', // 使用枚举值
      answers: JSON.stringify([]),
      progress_data: JSON.stringify({
        test_type: test_type || 'mbti_93',
        test_version: test_version || '1.0',
        total_questions: total_questions || 93,
        answered_questions: answered_questions || 0,
        current_question_index: current_question_index || 0,
        device_type: device_type || null,
        browser_info: browser_info || null,
        source_page: source_page || null,
        utm_source: utm_source || null,
        utm_medium: utm_medium || null,
        utm_campaign: utm_campaign || null
      })
    }

    await DatabaseManager.getInstance().saveImmediate('test_sessions', sessionData)

    // 记录测试会话创建事件
    await DatabaseManager.getInstance().saveEvent(user_id, 'test_session_created', {
      sessionId: session_id,
      testType: test_type,
      createdAt: new Date()
    })

    // 返回创建的会话信息（包含progress_data中的信息）
    const progressData = {
      test_type: test_type || 'mbti_93',
      test_version: test_version || '1.0',
      total_questions: total_questions || 93,
      answered_questions: answered_questions || 0,
      current_question_index: current_question_index || 0,
      device_type: device_type || null,
      browser_info: browser_info || null,
      source_page: source_page || null,
      utm_source: utm_source || null,
      utm_medium: utm_medium || null,
      utm_campaign: utm_campaign || null
    }
    
    const createdSession = {
      id: session_id,
      user_id,
      status: 'started',
      answers: [],
      progress_data: progressData,
      created_at: new Date(),
      updated_at: new Date(),
      // 为了兼容前端，也返回扁平化的字段
      test_type: progressData.test_type,
      test_version: progressData.test_version,
      total_questions: progressData.total_questions,
      answered_questions: progressData.answered_questions,
      current_question_index: progressData.current_question_index,
      device_type: progressData.device_type,
      browser_info: progressData.browser_info
    }

    res.json({
      success: true,
      data: createdSession
    })
  } catch (error) {
    next(error)
  }
})

// 获取测试会话
router.get('/sessions/:sessionId', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    
    const query = 'SELECT * FROM test_sessions WHERE id = ?'
    const sessions = await DatabaseManager.getInstance().query(query, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在'
      })
    }
    
    const session = sessions[0]
    
    res.json({
      success: true,
      data: {
        id: session.id,
        user_id: session.user_id,
        test_type: session.test_type,
        test_version: session.test_version,
        status: session.status,
        total_questions: session.total_questions,
        answered_questions: session.answered_questions,
        current_question_index: session.current_question_index,
        device_type: session.device_type,
        browser_info: session.browser_info,
        source_page: session.source_page,
        utm_source: session.utm_source,
        utm_medium: session.utm_medium,
        utm_campaign: session.utm_campaign,
        answers: parseJSONField(session.answers, []),
        progress_data: parseJSONField(session.progress_data, {}),
        created_at: session.created_at,
        updated_at: session.updated_at
      }
    })
  } catch (error) {
    next(error)
  }
})

// 更新测试会话
router.put('/sessions/:sessionId', validateSessionId, async (req, res, next) => {
  try {
    const { sessionId } = req.params
    const updates = req.body
    
    // 检查会话是否存在
    const checkQuery = 'SELECT id FROM test_sessions WHERE id = ?'
    const sessions = await DatabaseManager.getInstance().query(checkQuery, [sessionId])
    
    if (sessions.length === 0) {
      return res.status(404).json({
        success: false,
        error: '测试会话不存在'
      })
    }
    
    // 构建更新查询
    const allowedFields = [
      'status', 'answered_questions', 'current_question_index', 
      'answers', 'progress_data', 'device_type', 'browser_info'
    ]
    
    const updateFields = []
    const updateValues = []
    
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateFields.push(`${field} = ?`)
        updateValues.push(typeof updates[field] === 'object' ? JSON.stringify(updates[field]) : updates[field])
      }
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      })
    }
    
    updateFields.push('updated_at = CURRENT_TIMESTAMP')
    updateValues.push(sessionId)
    
    const updateQuery = `UPDATE test_sessions SET ${updateFields.join(', ')} WHERE id = ?`
    await DatabaseManager.getInstance().query(updateQuery, updateValues)
    
    res.json({
      success: true,
      message: '测试会话更新成功'
    })
  } catch (error) {
    next(error)
  }
})

// 为了兼容前端API调用，添加根路径的POST处理器
router.post('/', async (req, res, next) => {
  try {
    const { 
      session_id, 
      user_id, 
      test_type = 'mbti_93', 
      test_version = '1.0',
      status = 0,
      total_questions = 93,
      answered_questions = 0,
      current_question_index = 0,
      device_type,
      browser_info,
      source_page,
      utm_source,
      utm_medium,
      utm_campaign
    } = req.body

    if (!session_id || !user_id) {
      return res.status(400).json({
        success: false,
        error: 'session_id and user_id are required'
      })
    }

    // 检查用户是否存在
    const userQuery = 'SELECT id FROM users WHERE id = ?'
    const users = await DatabaseManager.getInstance().query(userQuery, [user_id])
    
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    // 创建测试会话（匹配实际数据库表结构）
    const sessionData = {
      id: session_id,
      user_id,
      status: 'started', // 使用枚举值
      answers: JSON.stringify([]),
      progress_data: JSON.stringify({
        test_type: test_type || 'mbti_93',
        test_version: test_version || '1.0',
        total_questions: total_questions || 93,
        answered_questions: answered_questions || 0,
        current_question_index: current_question_index || 0,
        device_type: device_type || null,
        browser_info: browser_info || null,
        source_page: source_page || null,
        utm_source: utm_source || null,
        utm_medium: utm_medium || null,
        utm_campaign: utm_campaign || null
      })
    }

    await DatabaseManager.getInstance().saveImmediate('test_sessions', sessionData)

    // 记录测试会话创建事件
    await DatabaseManager.getInstance().saveEvent(user_id, 'test_session_created', {
      sessionId: session_id,
      testType: test_type || 'mbti_93',
      createdAt: new Date()
    })

    // 返回创建的会话信息（包含progress_data中的信息）
    const progressData = {
      test_type: test_type || 'mbti_93',
      test_version: test_version || '1.0',
      total_questions: total_questions || 93,
      answered_questions: answered_questions || 0,
      current_question_index: current_question_index || 0,
      device_type: device_type || null,
      browser_info: browser_info || null,
      source_page: source_page || null,
      utm_source: utm_source || null,
      utm_medium: utm_medium || null,
      utm_campaign: utm_campaign || null
    }
    
    const createdSession = {
      id: session_id,
      user_id,
      status: 'started',
      answers: [],
      progress_data: progressData,
      created_at: new Date(),
      updated_at: new Date(),
      // 为了兼容前端，也返回扁平化的字段
      test_type: progressData.test_type,
      test_version: progressData.test_version,
      total_questions: progressData.total_questions,
      answered_questions: progressData.answered_questions,
      current_question_index: progressData.current_question_index,
      device_type: progressData.device_type,
      browser_info: progressData.browser_info
    }

    res.json({
      success: true,
      data: createdSession
    })
  } catch (error) {
    next(error)
  }
})

export default router
