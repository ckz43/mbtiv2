# MBTI测试系统 - 配置管理

## 概述

本系统采用统一的配置管理方式，支持前端和后端的配置统一管理，避免硬编码和配置分散的问题。

## 配置文件结构

```
config/
├── index.js          # 后端配置管理
├── env.example       # 环境变量示例
└── README.md         # 本文件
```

```
src/config/
└── index.ts          # 前端配置管理
```

## 快速开始

### 1. 初始配置设置

```bash
# 运行配置向导，创建 .env 文件
npm run setup:config

# 或使用别名
npm run config:setup
```

### 2. 验证配置

```bash
# 验证配置文件完整性
npm run validate:config

# 或使用别名
npm run config:check
```

### 3. 启动系统

```bash
# 启动完整开发环境（前端+后端）
npm run dev:full

# 或分别启动
npm run server:dev  # 后端
npm run dev         # 前端
```

## 配置项说明

### 服务器配置

| 配置项 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `SERVER_PORT` | 后端服务器端口 | 3002 | ✅ |
| `HOST` | 服务器主机地址 | localhost | ✅ |
| `NODE_ENV` | 运行环境 | development | ✅ |
| `FRONTEND_URL` | 前端访问地址 | http://localhost:5175 | ✅ |

### 数据库配置

| 配置项 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `DB_HOST` | 数据库主机 | localhost | ✅ |
| `DB_PORT` | 数据库端口 | 3306 | ✅ |
| `DB_USER` | 数据库用户名 | root | ✅ |
| `DB_PASSWORD` | 数据库密码 | - | ✅ |
| `DB_NAME` | 数据库名称 | mbti_test | ✅ |

### 前端配置

| 配置项 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `FRONTEND_PORT` | 前端开发服务器端口 | 5175 | ✅ |
| `BACKEND_HOST` | 后端服务主机 | localhost | ✅ |
| `BACKEND_PORT` | 后端服务端口 | 3002 | ✅ |

### 安全配置

| 配置项 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `JWT_SECRET` | JWT签名密钥 | - | ✅ |
| `JWT_EXPIRES_IN` | JWT过期时间 | 24h | ✅ |
| `BCRYPT_ROUNDS` | 密码加密轮数 | 10 | ✅ |
| `CORS_ORIGIN` | 跨域允许来源 | http://localhost:5173,http://localhost:5174,http://localhost:5175 | ✅ |

### 支付配置

| 配置项 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `PAYMENT_ENABLED` | 启用支付功能 | false | ❌ |
| `PAYMENT_TEST_MODE` | 测试模式 | true | ❌ |
| `WECHAT_APP_ID` | 微信应用ID | - | ❌ |
| `ALIPAY_APP_ID` | 支付宝应用ID | - | ❌ |

### 前端Vite环境变量

| 配置项 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `VITE_API_BASE_URL` | API基础路径 | /api | ✅ |
| `VITE_APP_NAME` | 应用名称 | MBTI专业性格测试 | ✅ |
| `VITE_APP_VERSION` | 应用版本 | 1.0.0 | ✅ |
| `VITE_BACKEND_HOST` | 后端主机 | localhost | ✅ |
| `VITE_BACKEND_PORT` | 后端端口 | 3002 | ✅ |

## 配置管理特性

### 1. 统一配置源

- 前端和后端配置统一管理
- 避免硬编码URL和端口
- 支持环境变量覆盖

### 2. 配置验证

- 自动检查必需配置项
- 验证配置值格式和范围
- 检查端口冲突
- 生成详细验证报告

### 3. 智能默认值

- 为常用配置提供合理默认值
- 支持开发和生产环境不同配置
- 自动生成安全的JWT密钥

### 4. 配置向导

- 交互式配置设置
- 引导用户完成必要配置
- 支持配置模板和示例

## 最佳实践

### 1. 环境隔离

```bash
# 开发环境
NODE_ENV=development
SERVER_PORT=3002
FRONTEND_PORT=5175

# 生产环境
NODE_ENV=production
SERVER_PORT=80
FRONTEND_PORT=443
```

### 2. 安全配置

```bash
# 使用强密钥
JWT_SECRET=your_very_long_and_random_secret_key_here
BCRYPT_ROUNDS=12

# 限制跨域访问
CORS_ORIGIN=https://yourdomain.com
```

### 3. 数据库配置

```bash
# 生产环境使用连接池
DB_CONNECTION_LIMIT=20
DB_ACQUIRE_TIMEOUT=60000
DB_TIMEOUT=60000
```

## 故障排除

### 常见问题

1. **端口冲突**
   ```bash
   npm run validate:config
   # 检查端口配置是否冲突
   ```

2. **配置缺失**
   ```bash
   npm run setup:config
   # 重新运行配置向导
   ```

3. **环境变量未生效**
   - 确保.env文件在项目根目录
   - 重启开发服务器
   - 检查环境变量名称是否正确

### 获取帮助

```bash
# 查看配置验证报告
npm run validate:config

# 重新设置配置
npm run setup:config

# 检查当前配置状态
npm run config:check
```

## 更新日志

- **v1.0.0** - 初始版本，支持基本配置管理
- **v1.1.0** - 添加配置验证和向导功能
- **v1.2.0** - 统一前后端配置管理
