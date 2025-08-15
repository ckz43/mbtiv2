<template>
  <div class="settings-page">
    <el-card>
      <template #header>
        <span class="card-title">系统设置</span>
      </template>

      <el-tabs v-model="activeTab" class="settings-tabs">
        <!-- 基础设置 -->
        <el-tab-pane label="基础设置" name="basic">
          <el-form :model="basicSettings" label-width="120px">
            <el-form-item label="系统名称">
              <el-input v-model="basicSettings.systemName" />
            </el-form-item>
            <el-form-item label="系统描述">
              <el-input v-model="basicSettings.systemDescription" type="textarea" rows="3" />
            </el-form-item>
            <el-form-item label="联系邮箱">
              <el-input v-model="basicSettings.contactEmail" />
            </el-form-item>
            <el-form-item label="客服电话">
              <el-input v-model="basicSettings.servicePhone" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveBasicSettings">保存基础设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 支付设置 -->
        <el-tab-pane label="支付设置" name="payment">
          <el-form :model="paymentSettings" label-width="120px">
            <el-form-item label="测试模式">
              <el-switch v-model="paymentSettings.testMode" />
              <div class="form-tip">开启后将使用模拟支付，不会产生真实交易</div>
            </el-form-item>
            <el-form-item label="报告价格">
              <el-input-number v-model="paymentSettings.reportPrice" :min="0" :step="0.01" />
              <span class="unit">元</span>
            </el-form-item>
            <el-form-item label="微信支付">
              <el-switch v-model="paymentSettings.wechatEnabled" />
            </el-form-item>
            <el-form-item v-if="paymentSettings.wechatEnabled" label="微信APPID">
              <el-input v-model="paymentSettings.wechatAppId" />
            </el-form-item>
            <el-form-item v-if="paymentSettings.wechatEnabled" label="微信商户号">
              <el-input v-model="paymentSettings.wechatMchId" />
            </el-form-item>
            <el-form-item label="支付宝">
              <el-switch v-model="paymentSettings.alipayEnabled" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="savePaymentSettings">保存支付设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 邮件设置 -->
        <el-tab-pane label="邮件设置" name="email">
          <el-form :model="emailSettings" label-width="120px">
            <el-form-item label="SMTP服务器">
              <el-input v-model="emailSettings.smtpHost" />
            </el-form-item>
            <el-form-item label="SMTP端口">
              <el-input-number v-model="emailSettings.smtpPort" :min="1" :max="65535" />
            </el-form-item>
            <el-form-item label="发送邮箱">
              <el-input v-model="emailSettings.fromEmail" />
            </el-form-item>
            <el-form-item label="邮箱密码">
              <el-input v-model="emailSettings.emailPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="启用SSL">
              <el-switch v-model="emailSettings.sslEnabled" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveEmailSettings">保存邮件设置</el-button>
              <el-button @click="testEmail">发送测试邮件</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 安全设置 -->
        <el-tab-pane label="安全设置" name="security">
          <el-form :model="securitySettings" label-width="120px">
            <el-form-item label="密码复杂度">
              <el-radio-group v-model="securitySettings.passwordComplexity">
                <el-radio label="low">低（6位以上）</el-radio>
                <el-radio label="medium">中（8位以上，包含数字和字母）</el-radio>
                <el-radio label="high">高（12位以上，包含大小写字母、数字和特殊字符）</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="会话超时">
              <el-input-number v-model="securitySettings.sessionTimeout" :min="1" :max="1440" />
              <span class="unit">分钟</span>
            </el-form-item>
            <el-form-item label="登录失败限制">
              <el-input-number v-model="securitySettings.loginFailLimit" :min="3" :max="10" />
              <span class="unit">次</span>
            </el-form-item>
            <el-form-item label="IP白名单">
              <el-input v-model="securitySettings.ipWhitelist" type="textarea" rows="3" placeholder="每行一个IP地址或IP段，例如：192.168.1.1 或 192.168.1.0/24" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveSecuritySettings">保存安全设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 系统监控 -->
        <el-tab-pane label="系统监控" name="monitor">
          <div class="system-info">
            <h3>系统信息</h3>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="系统版本">{{ systemInfo.version }}</el-descriptions-item>
              <el-descriptions-item label="运行时间">{{ systemInfo.uptime }}</el-descriptions-item>
              <el-descriptions-item label="Node.js版本">{{ systemInfo.nodeVersion }}</el-descriptions-item>
              <el-descriptions-item label="数据库版本">{{ systemInfo.dbVersion }}</el-descriptions-item>
              <el-descriptions-item label="CPU使用率">
                <el-progress :percentage="systemInfo.cpuUsage" />
              </el-descriptions-item>
              <el-descriptions-item label="内存使用率">
                <el-progress :percentage="systemInfo.memoryUsage" />
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="system-logs">
            <h3>系统日志</h3>
            <el-table :data="systemLogs" stripe style="width: 100%">
              <el-table-column prop="timestamp" label="时间" width="180" />
              <el-table-column prop="level" label="级别" width="100">
                <template #default="{ row }">
                  <el-tag :type="getLogLevelType(row.level)">{{ row.level }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="message" label="消息" />
            </el-table>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const activeTab = ref('basic')

// 基础设置
const basicSettings = reactive({
  systemName: 'MBTI性格测试系统',
  systemDescription: '专业的心理测评平台，帮助用户了解自己的性格特点',
  contactEmail: 'support@mbti-test.com',
  servicePhone: '400-123-4567'
})

// 支付设置
const paymentSettings = reactive({
  testMode: true,
  reportPrice: 19.90,
  wechatEnabled: true,
  wechatAppId: 'wx1234567890abcdef',
  wechatMchId: '1234567890',
  alipayEnabled: false
})

// 邮件设置
const emailSettings = reactive({
  smtpHost: 'smtp.qq.com',
  smtpPort: 587,
  fromEmail: 'noreply@mbti-test.com',
  emailPassword: '',
  sslEnabled: true
})

// 安全设置
const securitySettings = reactive({
  passwordComplexity: 'medium',
  sessionTimeout: 60,
  loginFailLimit: 5,
  ipWhitelist: ''
})

// 系统信息
const systemInfo = reactive({
  version: '2.0.0',
  uptime: '15天 8小时 32分钟',
  nodeVersion: 'v18.17.0',
  dbVersion: 'MySQL 8.0.33',
  cpuUsage: 45,
  memoryUsage: 62
})

// 系统日志
const systemLogs = ref([
  {
    timestamp: '2024-01-20 15:30:25',
    level: 'INFO',
    message: '用户登录成功: admin'
  },
  {
    timestamp: '2024-01-20 15:28:10',
    level: 'WARN',
    message: '数据库连接池使用率超过80%'
  },
  {
    timestamp: '2024-01-20 15:25:45',
    level: 'ERROR',
    message: '支付回调处理失败: 订单号 pay_123456789'
  },
  {
    timestamp: '2024-01-20 15:20:15',
    level: 'INFO',
    message: '系统定时任务执行完成'
  }
])

// 方法
const saveBasicSettings = () => {
  // TODO: 保存基础设置到后端
  ElMessage.success('基础设置保存成功')
}

const savePaymentSettings = () => {
  // TODO: 保存支付设置到后端
  ElMessage.success('支付设置保存成功')
}

const saveEmailSettings = () => {
  // TODO: 保存邮件设置到后端
  ElMessage.success('邮件设置保存成功')
}

const saveSecuritySettings = () => {
  // TODO: 保存安全设置到后端
  ElMessage.success('安全设置保存成功')
}

const testEmail = () => {
  // TODO: 发送测试邮件
  ElMessage.info('测试邮件发送中...')
  setTimeout(() => {
    ElMessage.success('测试邮件发送成功')
  }, 2000)
}

const getLogLevelType = (level: string) => {
  const typeMap: Record<string, string> = {
    'INFO': 'success',
    'WARN': 'warning',
    'ERROR': 'danger',
    'DEBUG': 'info'
  }
  return typeMap[level] || 'info'
}

onMounted(() => {
  // 加载设置数据
  console.log('Settings page mounted')
})
</script>

<style scoped>
.settings-page {
  padding: 0;
}

.settings-tabs {
  margin-top: 20px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.unit {
  margin-left: 8px;
  color: #909399;
  font-size: 14px;
}

.system-info, .system-logs {
  margin-bottom: 30px;
}

.system-info h3, .system-logs h3 {
  margin: 0 0 16px 0;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}

.system-logs .el-table {
  margin-top: 16px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .settings-tabs .el-form {
    padding: 0 10px;
  }
  
  .el-form-item {
    margin-bottom: 16px;
  }
}
</style>
