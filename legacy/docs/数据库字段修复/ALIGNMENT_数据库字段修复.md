# 对齐文档 - 数据库字段修复任务

## 📋 项目上下文分析

### 1. 项目架构特性
- **主项目**: Vue 3 + TypeScript 前端 (端口5175/5176)
- **API后端V2**: Node.js + Express + TypeScript (端口3002)
- **数据库**: MySQL (mbti_dev)
- **支付集成**: 微信支付SDK已集成
- **项目状态**: 第一阶段微信支付集成完成，但存在数据库字段不一致问题

### 2. 技术栈详情
- **前端**: Vue 3, Vite, Pinia, TailwindCSS
- **后端**: Express 5, TypeScript, MySQL2, UUID
- **数据库**: MySQL (development/production分离)
- **工具链**: ESLint, Prettier, ts-node, nodemon

### 3. 现有代码模式
- 统一使用TypeScript类型定义
- 环境配置分离 (base.env + development.env)
- API版本化路由 (/api/v1/*)
- 数据库管理器模式 (DatabaseManager类)
- 错误处理中间件

### 4. 业务域和数据模型
- **用户系统**: users表，支持设备信息、偏好设置
- **MBTI测试**: 93题测试系统，完整评估流程
- **支付系统**: 微信支付集成，订单管理
- **管理后台**: 已有基础架构

## 🎯 原始需求分析

### 发现的问题
基于terminal日志，发现以下关键错误：

1. **数据库字段错误**:
   ```
   Unknown column 'open_id' in 'field list'
   ```

2. **错误日志表缺失**:
   ```
   Table 'mbti_dev.error_logs' doesn't exist
   ```

3. **前端API调用版本不匹配**:
   ```
   前端: POST /api/users -> 后端: POST /api/v1/users (404错误)
   ```

4. **数据库索引语法错误**:
   ```
   You have an error in your SQL syntax... near 'IF NOT EXISTS idx_status_created'
   ```

### 业务影响
- 用户无法创建和管理
- 支付功能无法测试
- 错误日志无法记录
- 前后端API不匹配

## 🔍 边界确认

### 任务范围 (包含)
- ✅ 修复users表open_id字段缺失
- ✅ 创建error_logs表
- ✅ 修复数据库索引语法错误  
- ✅ 统一前后端API路由版本
- ✅ 验证数据库连接和基础功能

### 任务边界 (不包含)
- ❌ 新功能开发
- ❌ 用户界面优化
- ❌ 性能调优
- ❌ 安全加固

## 🤔 需求理解确认

### 对现有项目的理解
1. **MBTI-System-V2** 是新版本后端架构
2. **微信支付已集成** 但无法测试由于数据库问题
3. **前端仍使用旧版API路径** 需要更新
4. **数据库迁移不完整** 缺少关键字段和表

### 技术实现约束
- 必须保持与现有API契约兼容
- 不能影响已有用户数据
- 必须支持开发/生产环境分离
- 遵循现有错误处理模式

### 数据库迁移策略
- 使用ALTER TABLE添加缺失字段
- CREATE TABLE IF NOT EXISTS创建缺失表
- 修复索引创建语法
- 保证向前兼容性

## ❓ 疑问澄清

### 自动决策的问题
基于现有项目分析，以下问题可以自动决策：

1. **open_id字段类型**: VARCHAR(50) NULL (支持微信支付openid)
2. **error_logs表结构**: 基于现有错误处理代码推断
3. **索引语法修复**: 使用标准MySQL语法
4. **API版本统一**: 前端更新到v1版本

### 需要确认的问题
🔴 **关键决策点 - 需要用户确认**:

1. **数据库迁移方式**:
   - 选项A: 自动迁移脚本 (推荐)
   - 选项B: 手动SQL执行
   - 选项C: 数据库重建

2. **现有用户数据处理**:
   - 是否需要保留现有users表数据？
   - 是否需要数据备份？

3. **前端API路由更新**:
   - 是否同时更新所有前端API调用？
   - 是否需要保持向后兼容？

## 📊 技术方案概览

### 数据库修复方案
```sql
-- 1. 添加缺失字段
ALTER TABLE users ADD COLUMN open_id VARCHAR(50) NULL;

-- 2. 创建错误日志表
CREATE TABLE IF NOT EXISTS error_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  error_type VARCHAR(100),
  error_message TEXT,
  error_stack TEXT,
  request_url VARCHAR(255),
  request_method VARCHAR(10),
  request_ip VARCHAR(45),
  request_headers JSON,
  user_agent TEXT,
  status_code INT,
  user_id VARCHAR(36),
  admin_id VARCHAR(36),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. 修复索引语法
CREATE INDEX idx_status_created ON payment_orders (status, created_at);
```

### 前端API更新方案
- 更新所有API调用添加 `/v1` 前缀
- 更新Vite代理配置
- 验证API端点兼容性

## ✅ 验收标准

### 功能验收
1. ✅ 用户创建API正常工作
2. ✅ 错误日志正常记录
3. ✅ 前后端API调用成功
4. ✅ 微信支付测试流程正常

### 技术验收
1. ✅ 数据库表结构完整
2. ✅ 所有索引创建成功
3. ✅ API路由版本统一
4. ✅ 错误处理机制正常

### 集成验收
1. ✅ 前端5175/5176端口正常
2. ✅ 后端3002端口正常响应
3. ✅ 数据库连接稳定
4. ✅ 日志记录完整

---

## 🚨 需要立即确认的问题

请确认以下关键决策点，以便继续执行：

1. **数据迁移方式**: 自动脚本 vs 手动执行？
2. **数据保留**: 是否需要备份现有数据？ 
3. **API更新范围**: 是否更新所有前端API调用？

确认后将立即进入Architect阶段！
