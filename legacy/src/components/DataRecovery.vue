<template>
  <div v-if="showRecoveryDialog" class="recovery-overlay">
    <div class="recovery-dialog">
      <div class="recovery-header">
        <h3>发现未完成的测试</h3>
      </div>
      
      <div class="recovery-content">
        <p>我们发现您之前有一个未完成的MBTI测试：</p>
        
        <div class="recovery-details">
          <div class="detail-item">
            <span class="label">已答题数：</span>
            <span class="value">{{ recoveryData.answeredCount }} / 93</span>
          </div>
          <div class="detail-item">
            <span class="label">进度：</span>
            <span class="value">{{ Math.round((recoveryData.answeredCount / 93) * 100) }}%</span>
          </div>
          <div class="detail-item">
            <span class="label">上次保存：</span>
            <span class="value">{{ formatTime(recoveryData.lastSaved) }}</span>
          </div>
        </div>
        
        <p class="recovery-tip">
          您是否希望继续之前的测试？选择"继续测试"将恢复您的答题进度。
        </p>
      </div>
      
      <div class="recovery-actions">
        <button @click="continueTest" class="btn-continue">
          继续测试
        </button>
        <button @click="startNewTest" class="btn-new">
          重新开始
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useEnhancedAssessmentStore } from '@/stores/enhancedAssessment';

interface RecoveryData {
  answeredCount: number;
  lastSaved: string;
  sessionId: string;
}

const emit = defineEmits<{
  recovered: [boolean];
}>();

const showRecoveryDialog = ref(false);
const recoveryData = ref<RecoveryData>({
  answeredCount: 0,
  lastSaved: '',
  sessionId: ''
});

const assessmentStore = useEnhancedAssessmentStore();

const checkForRecoveryData = () => {
  try {
    const savedState = localStorage.getItem('mbti_test_state');
    const backupAnswers = localStorage.getItem('mbti_answers_backup');
    
    if (savedState && backupAnswers) {
      const state = JSON.parse(savedState);
      const answers = JSON.parse(backupAnswers);
      
      // 检查是否有有效的测试数据
      const answeredCount = answers.filter((a: number) => a !== -1).length;
      
      if (answeredCount > 0 && !state.isCompleted) {
        // 检查数据是否不超过24小时
        const lastSaved = new Date(state.lastSaved);
        const now = new Date();
        const hoursDiff = (now.getTime() - lastSaved.getTime()) / (1000 * 60 * 60);
        
        if (hoursDiff < 24) {
          recoveryData.value = {
            answeredCount,
            lastSaved: state.lastSaved,
            sessionId: state.sessionId
          };
          showRecoveryDialog.value = true;
          return;
        }
      }
    }
    
    // 没有可恢复的数据，正常初始化
    emit('recovered', false);
  } catch (error) {
    console.error('检查恢复数据时出错:', error);
    emit('recovered', false);
  }
};

const continueTest = () => {
  const success = assessmentStore.restoreFromLocalStorage();
  showRecoveryDialog.value = false;
  emit('recovered', success);
  
  if (success) {
    console.log('✅ 测试数据恢复成功');
  }
};

const startNewTest = () => {
  // 清除旧数据
  localStorage.removeItem('mbti_test_state');
  localStorage.removeItem('mbti_answers_backup');
  
  showRecoveryDialog.value = false;
  emit('recovered', false);
  
  console.log('🆕 开始新的测试');
};

const formatTime = (timeString: string) => {
  try {
    const date = new Date(timeString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes}分钟前`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}小时前`;
    } else {
      return date.toLocaleDateString();
    }
  } catch {
    return '未知时间';
  }
};

onMounted(() => {
  checkForRecoveryData();
});
</script>

<style scoped>
.recovery-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease-out;
}

.recovery-dialog {
  background: white;
  border-radius: 12px;
  padding: 24px;
  max-width: 500px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  animation: slideUp 0.3s ease-out;
}

.recovery-header {
  text-align: center;
  margin-bottom: 20px;
}

.recovery-header h3 {
  color: #333;
  font-size: 20px;
  font-weight: 600;
  margin: 0;
}

.recovery-content {
  margin-bottom: 24px;
}

.recovery-content p {
  color: #666;
  line-height: 1.6;
  margin-bottom: 16px;
}

.recovery-details {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin: 16px 0;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.label {
  color: #666;
  font-size: 14px;
}

.value {
  color: #333;
  font-weight: 500;
  font-size: 14px;
}

.recovery-tip {
  background: #e3f2fd;
  border-left: 4px solid #2196f3;
  padding: 12px 16px;
  border-radius: 4px;
  font-size: 14px;
  color: #1565c0;
}

.recovery-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.btn-continue,
.btn-new {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  min-width: 120px;
}

.btn-continue {
  background: #4CAF50;
  color: white;
}

.btn-continue:hover {
  background: #45a049;
  transform: translateY(-1px);
}

.btn-new {
  background: #f5f5f5;
  color: #666;
  border: 1px solid #ddd;
}

.btn-new:hover {
  background: #e8e8e8;
  transform: translateY(-1px);
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 768px) {
  .recovery-dialog {
    margin: 20px;
    padding: 20px;
  }
  
  .recovery-actions {
    flex-direction: column;
  }
  
  .btn-continue,
  .btn-new {
    width: 100%;
  }
}
</style>
