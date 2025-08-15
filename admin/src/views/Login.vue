<template>
  <div class="login-container">
    <div class="login-form">
      <div class="login-header">
        <h1 class="title">MBTI管理后台</h1>
        <p class="subtitle">欢迎登录系统管理平台</p>
      </div>
      
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="form"
        size="large"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            prefix-icon="User"
            clearable
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        
        <el-form-item>
          <el-checkbox v-model="loginForm.remember">记住我</el-checkbox>
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            @click="handleLogin"
            class="login-button"
          >
            {{ loading ? '登录中...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="login-tips">
        <p>测试账号：admin / 123456</p>
        <p>操作员：operator / 123456</p>
      </div>
    </div>
    
    <div class="login-bg">
      <div class="bg-content">
        <h2>MBTI性格测试系统</h2>
        <p>专业的心理测评平台</p>
        <div class="features">
          <div class="feature-item">
            <el-icon><TrendCharts /></el-icon>
            <span>数据分析</span>
          </div>
          <div class="feature-item">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </div>
          <div class="feature-item">
            <el-icon><Money /></el-icon>
            <span>支付管理</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'
import type { FormInstance } from 'element-plus'

const router = useRouter()
const authStore = useAuthStore()

// 响应式状态
const loading = ref(false)
const loginFormRef = ref<FormInstance>()

// 表单数据
const loginForm = reactive({
  username: 'admin',
  password: '123456',
  remember: false
})

// 表单验证规则
const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 20, message: '用户名长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' }
  ]
}

// 登录处理
const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  try {
    await loginFormRef.value.validate()
    loading.value = true
    
    const result = await authStore.login(loginForm.username, loginForm.password)
    
    if (result.success) {
      ElMessage.success('登录成功！')
      router.push('/dashboard')
    } else {
      ElMessage.error(result.error || '登录失败')
    }
  } catch (error) {
    console.error('登录错误:', error)
    ElMessage.error('登录失败，请重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-form {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 40px;
  background: white;
  max-width: 500px;
}

.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.title {
  font-size: 28px;
  color: #303133;
  margin-bottom: 8px;
  font-weight: 700;
}

.subtitle {
  color: #909399;
  font-size: 16px;
}

.form {
  width: 100%;
  max-width: 360px;
}

.login-button {
  width: 100%;
  height: 48px;
  font-size: 16px;
  font-weight: 600;
}

.login-tips {
  margin-top: 20px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}

.login-tips p {
  margin: 4px 0;
}

.login-bg {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  position: relative;
  overflow: hidden;
}

.bg-content {
  text-align: center;
  z-index: 2;
}

.bg-content h2 {
  font-size: 36px;
  margin-bottom: 16px;
  font-weight: 700;
}

.bg-content p {
  font-size: 18px;
  margin-bottom: 40px;
  opacity: 0.9;
}

.features {
  display: flex;
  gap: 40px;
  justify-content: center;
}

.feature-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  opacity: 0.8;
}

.feature-item .el-icon {
  font-size: 32px;
}

.feature-item span {
  font-size: 14px;
}

/* 背景装饰 */
.login-bg::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px);
  background-size: 50px 50px;
  animation: float 20s infinite linear;
}

@keyframes float {
  0% { transform: translateY(0px) rotate(0deg); }
  100% { transform: translateY(-100px) rotate(360deg); }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .login-container {
    flex-direction: column;
  }
  
  .login-form {
    max-width: none;
    padding: 20px;
  }
  
  .login-bg {
    min-height: 200px;
  }
  
  .bg-content h2 {
    font-size: 24px;
  }
  
  .features {
    gap: 20px;
  }
  
  .feature-item .el-icon {
    font-size: 24px;
  }
}

@media (max-width: 480px) {
  .features {
    flex-direction: column;
    gap: 16px;
  }
}
</style>
