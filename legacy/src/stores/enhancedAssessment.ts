// 增强的评估状态管理 - 集成数据库保存功能
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { apiService } from '@/services/apiService';
import { 
  generateSessionId, 
  getDeviceInfo, 
  getBrowserInfo,
  type User,
  type TestSession,
  type AnswerRecord,
  type UserBehaviorLog
} from '@/services/database';
import { questions103 } from '@/data/questions-93';
import { mapping103, type Dimension } from '@/data/mapping-93';
import { getOrCreateUserId, getCurrentUserId } from '@/utils/userIdManager';

// 答案选项映射
const answerOptions = [
  { text: '非常符合', score: 1.5 },
  { text: '比较符合', score: 0.5 },
  { text: '不太符合', score: -0.5 },
  { text: '完全不符合', score: -1.5 }
];

// 设备类型检测
const getDeviceType = (): string => {
  const userAgent = navigator.userAgent;
  if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(userAgent)) {
    return 'mobile';
  }
  return 'desktop';
};

export const useEnhancedAssessmentStore = defineStore('enhancedAssessment', () => {
  // 测试配置
  const totalQuestions = ref(103);
  
  // 基础状态
  const answers = ref<number[]>(new Array(totalQuestions.value).fill(-1));
  const isCompleted = ref(false);
  const isPaid = ref(false);
  const overrideType = ref<string | null>(null);
  const currentQuestionIndex = ref(0);
  const startTime = ref<Date | null>(null);
  const questionStartTime = ref<Date | null>(null);
  const questionTimes = ref<number[]>([]);
  
  // 用户和会话信息 - 使用新的用户ID管理器
  const userId = ref<string>(getOrCreateUserId());
  const sessionId = ref<string>(generateSessionId());
  const userInfo = ref<User | null>(null);
  const sessionInfo = ref<TestSession | null>(null);
  
  // 异步保存状态管理
  const isSaving = ref(false);
  const isSessionInitializing = ref(false);
  
  // 错误处理和用户反馈
  const lastError = ref<string | null>(null);
  const saveErrorCount = ref(0);
  const maxSaveRetries = 3;
  
  // 计算属性
  const dimensionScores = computed(() => {
    const scores: Record<Dimension, number> = { EI: 0, NS: 0, TF: 0, JP: 0 };
    
    answers.value.forEach((answer, index) => {
      if (answer !== -1) {
        const mapping = mapping103[index];
        const score = answerOptions[answer].score * mapping.direction;
        scores[mapping.dimension] += score;
      }
    });
    
    return scores;
  });
  
  const mbtiType = computed(() => {
    if (overrideType.value) return overrideType.value;
    
    const scores = dimensionScores.value;
    return (
      (scores.EI > 0 ? 'E' : 'I') +
      (scores.NS > 0 ? 'N' : 'S') +
      (scores.TF > 0 ? 'T' : 'F') +
      (scores.JP > 0 ? 'J' : 'P')
    );
  });
  
  const shadowType = computed(() => {
    const type = mbtiType.value;
    if (!type || type.length !== 4) return '';
    
    return type.split('').map(char => {
      switch (char) {
        case 'E': return 'I';
        case 'I': return 'E';
        case 'N': return 'S';
        case 'S': return 'N';
        case 'T': return 'F';
        case 'F': return 'T';
        case 'J': return 'P';
        case 'P': return 'J';
        default: return char;
      }
    }).join('');
  });
  
  const percentages = computed(() => {
    const scores = dimensionScores.value;
    const maxScore = answers.value.filter(a => a !== -1).length * 1.5;
    
    if (maxScore === 0) {
      return { EI: 50, NS: 50, TF: 50, JP: 50 };
    }
    
    return {
      EI: Math.round(((scores.EI / maxScore) + 1) * 50),
      NS: Math.round(((scores.NS / maxScore) + 1) * 50),
      TF: Math.round(((scores.TF / maxScore) + 1) * 50),
      JP: Math.round(((scores.JP / maxScore) + 1) * 50)
    };
  });
  
  const progress = computed(() => {
    const answeredCount = answers.value.filter(a => a !== -1).length;
    return Math.round((answeredCount / totalQuestions.value) * 100);
  });
  
  const confidenceScore = computed(() => {
    const answeredCount = answers.value.filter(a => a !== -1).length;
    if (answeredCount === 0) return 0;
    
    // 基于答题完整度和答案分布计算置信度
    const completeness = answeredCount / totalQuestions.value;
    const extremeAnswers = answers.value.filter(a => a === 0 || a === 3).length;
    const extremeRatio = extremeAnswers / answeredCount;
    
    return Math.round((completeness * 0.7 + (1 - extremeRatio) * 0.3) * 100) / 100;
  });
  
  // 初始化用户和会话
  const initializeSession = async (userOverrides: Partial<User> = {}) => {
    if (isSessionInitializing.value) return;
    
    isSessionInitializing.value = true;
    lastError.value = null;
    
    try {
      const deviceInfo = getDeviceInfo();
      const browserInfo = getBrowserInfo();
      
      // 创建用户记录
      const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
        user_id: userId.value,
        registration_source: 'direct',
        device_info: deviceInfo,
        ip_address: '', // 需要从后端获取
        user_agent: navigator.userAgent,
        status: 1,
        ...userOverrides
      };
      
      userInfo.value = await apiService.createUser(newUser);
      
      // 创建测试会话
      const newSession: Omit<TestSession, 'id' | 'created_at' | 'updated_at'> = {
        session_id: sessionId.value,
        user_id: userId.value,
        test_type: 'mbti_93',
        test_version: '1.0',
        status: 0, // 进行中
        total_questions: totalQuestions.value,
        answered_questions: 0,
        current_question_index: 0,
        device_type: getDeviceType(),
        browser_info: `${browserInfo.name} ${browserInfo.version}`,
        source_page: window.location.href,
        utm_source: new URLSearchParams(window.location.search).get('utm_source') || undefined,
        utm_medium: new URLSearchParams(window.location.search).get('utm_medium') || undefined,
        utm_campaign: new URLSearchParams(window.location.search).get('utm_campaign') || undefined
      };
      
      sessionInfo.value = await apiService.createTestSession(newSession);
      startTime.value = new Date();
      
      // 记录开始测试行为
      await logBehavior('test_start', 'test', 'start_test', 'MBTI测试开始');
      
      console.log('✅ 会话初始化成功:', { userId: userId.value, sessionId: sessionId.value });
    } catch (error) {
      console.error('❌ 会话初始化失败:', error);
      lastError.value = '初始化失败，请刷新页面重试';
      throw error; // 抛出错误，让调用方处理
    } finally {
      isSessionInitializing.value = false;
    }
  };
  
  // 记录用户行为
  const logBehavior = async (
    eventType: string,
    category?: string,
    action?: string,
    label?: string,
    customData?: any
  ) => {
    try {
      const log: Omit<UserBehaviorLog, 'id' | 'created_at'> = {
        user_id: userId.value,
        session_id: sessionId.value,
        event_type: eventType,
        event_category: category,
        event_action: action,
        event_label: label,
        page_url: window.location.href,
        page_title: document.title,
        referrer_url: document.referrer,
        custom_data: customData,
        viewport_width: window.innerWidth,
        viewport_height: window.innerHeight,
        device_type: getDeviceType(),
        ...getBrowserInfo(),
        user_agent: navigator.userAgent
      };
      
      await apiService.logUserBehavior(log);
    } catch (error) {
      console.warn('行为日志记录失败:', error);
    }
  };
  


  // 保存单个答案（直接保存到数据库）
  const saveAnswer = async (answerRecord: Omit<AnswerRecord, 'id' | 'answer_time'>): Promise<boolean> => {
    if (isSaving.value) {
      return false;
    }
    
    isSaving.value = true;
    lastError.value = null;
    
    try {
      await apiService.saveAnswer(answerRecord);
      
      // 更新会话进度
      if (sessionInfo.value) {
        const answeredCount = answers.value.filter(a => a !== -1).length;
        const timeSpent = startTime.value ? Math.floor((Date.now() - startTime.value.getTime()) / 1000) : 0;
        const avgTime = answeredCount > 0 ? timeSpent / answeredCount : 0;
        
        await apiService.updateTestSession(sessionId.value, {
          answered_questions: answeredCount,
          current_question_index: currentQuestionIndex.value,
          time_spent_seconds: timeSpent,
          avg_time_per_question: Math.round(avgTime * 100) / 100
        });
      }
      
      saveErrorCount.value = 0;
      return true;
      
    } catch (error) {
      console.error('保存答案失败:', error);
      saveErrorCount.value++;
      
      if (saveErrorCount.value >= maxSaveRetries) {
        lastError.value = '答案保存失败，请检查网络连接后重试';
      }
      
      throw error; // 抛出错误让调用方处理
    } finally {
      isSaving.value = false;
    }
  };
  
  // 记录答案（异步保存，必须成功后才允许继续）
  const recordAnswer = async (questionIndex: number, answerIndex: number): Promise<boolean> => {
    // 防止重复保存
    if (isSaving.value) {
      return false;
    }
    
    const previousAnswer = answers.value[questionIndex];
    
    // 记录答题时间
    if (questionStartTime.value) {
      const timeSpent = Math.floor((Date.now() - questionStartTime.value.getTime()) / 1000);
      questionTimes.value[questionIndex] = timeSpent;
    }
    
    // 准备答案记录
    const mapping = mapping93[questionIndex];
    const answerOption = answerOptions[answerIndex];
    
    const answerRecord: Omit<AnswerRecord, 'id' | 'answer_time'> = {
      session_id: sessionId.value,
      user_id: userId.value,
      question_index: questionIndex,
              question_text: questions103[questionIndex],
      dimension: mapping.dimension,
      direction: mapping.direction,
      answer_index: answerIndex,
      answer_text: answerOption.text,
      answer_score: answerOption.score * mapping.direction,
      time_spent_seconds: questionTimes.value[questionIndex] || 0,
      is_changed: previousAnswer !== -1,
      change_count: previousAnswer !== -1 ? 1 : 0,
      previous_answer_index: previousAnswer !== -1 ? previousAnswer : undefined
    };
    
    try {
      // 先保存到数据库，成功后才更新本地状态
      await saveAnswer(answerRecord);
      
      // 数据库保存成功，更新本地状态
      answers.value[questionIndex] = answerIndex;
      
      // 记录答题行为
      await logBehavior('answer_question', 'test', 'answer', `问题${questionIndex + 1}`, {
        questionIndex,
        answerIndex,
        answerText: answerOption.text,
        dimension: mapping.dimension,
        timeSpent: questionTimes.value[questionIndex] || 0
      });
      
      // 更新当前题目索引
      if (questionIndex === currentQuestionIndex.value) {
        currentQuestionIndex.value = Math.min(questionIndex + 1, 92);
      }
      
      // 开始下一题计时
      questionStartTime.value = new Date();
      
      return true;
      
    } catch (error) {
      console.error('记录答案失败:', error);
      // 不更新本地状态，让用户重试
      return false;
    }
  };
  
  // 完成测试
  const completeTest = async (): Promise<boolean> => {
    if (isCompleted.value || isSaving.value) return false;
    
    isSaving.value = true;
    lastError.value = null;
    
    try {
      const completeTime = new Date();
      const totalTimeSpent = startTime.value ? Math.floor((completeTime.getTime() - startTime.value.getTime()) / 1000) : 0;
      
      // 更新会话状态
      const scores = dimensionScores.value;
      const percentageScores = percentages.value;
      
      await apiService.updateTestSession(sessionId.value, {
        status: 1, // 已完成
        complete_time: completeTime,
        answered_questions: totalQuestions.value,
        time_spent_seconds: totalTimeSpent,
                  avg_time_per_question: Math.round((totalTimeSpent / totalQuestions.value) * 100) / 100,
        mbti_type: mbtiType.value,
        ei_score: scores.EI,
        ns_score: scores.NS,
        tf_score: scores.TF,
        jp_score: scores.JP,
        ei_percentage: percentageScores.EI,
        ns_percentage: percentageScores.NS,
        tf_percentage: percentageScores.TF,
        jp_percentage: percentageScores.JP,
        confidence_score: confidenceScore.value
      });
      
      // 记录完成行为
      await logBehavior('test_complete', 'test', 'complete', 'MBTI测试完成', {
        mbtiType: mbtiType.value,
        totalTime: totalTimeSpent,
        confidenceScore: confidenceScore.value
      });
      
      // 成功完成后更新状态
      isCompleted.value = true;
      
      console.log('✅ 测试完成，结果已保存:', {
        mbtiType: mbtiType.value,
        scores: scores,
        percentages: percentageScores
      });
      
      return true;
      
    } catch (error) {
      console.error('❌ 完成测试时保存失败:', error);
      lastError.value = '结果保存失败，请稍后重试';
      return false;
    } finally {
      isSaving.value = false;
    }
  };
  
  // 重置测试
  const reset = () => {
    answers.value = new Array(totalQuestions.value).fill(-1);
    isCompleted.value = false;
    isPaid.value = false;
    overrideType.value = null;
    currentQuestionIndex.value = 0;
    startTime.value = null;
    questionStartTime.value = null;
    questionTimes.value = [];
    lastError.value = null;
    saveErrorCount.value = 0;
    isSaving.value = false;
    isSessionInitializing.value = false;
    
    // 生成新的会话ID
    sessionId.value = generateSessionId();
  };
  
  // 设置付费状态
  const setPaid = async (paid: boolean) => {
    isPaid.value = paid;
    
    if (paid) {
      await logBehavior('payment_success', 'payment', 'success', '支付成功');
    }
  };
  
  // 设置覆盖类型
  const setOverrideType = (type: string | null) => {
    overrideType.value = type;
  };
  
  // 开始答题计时
  const startQuestionTimer = () => {
    questionStartTime.value = new Date();
  };
  

  
  return {
    // 状态
    answers,
    isCompleted,
    isPaid,
    overrideType,
    currentQuestionIndex,
    userId,
    sessionId,
    userInfo,
    sessionInfo,
    isSaving,
    isSessionInitializing,
    lastError,
    saveErrorCount,
    
    // 计算属性
    dimensionScores,
    mbtiType,
    shadowType,
    percentages,
    progress,
    confidenceScore,
    
    // 方法
    initializeSession,
    recordAnswer,
    completeTest,
    reset,
    setPaid,
    setOverrideType,
    startQuestionTimer,
    logBehavior
  };
});