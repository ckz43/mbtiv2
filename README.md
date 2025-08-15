# MBTI 性格测试系统 V2

基于荣格心理学理论的专业MBTI性格测试系统，提供全面的性格分析和个人发展建议。

## 🌟 项目特色

- **科学准确**：基于荣格心理学理论和MBTI理论框架
- **全面分析**：16种性格类型详细解析
- **个性化报告**：定制化的性格分析报告
- **现代化界面**：响应式设计，支持多端访问
- **完整生态**：包含前端、后端、管理后台的完整解决方案

## 🏗️ 项目架构

```
MBTI-System-V2/
├── frontend/          # Vue3 前端应用
├── backend/           # Node.js 后端服务
├── admin/             # Vue3 管理后台
├── static-pages/      # 静态页面
├── deployment/        # 部署配置
├── docs/              # 项目文档
└── legacy/            # 历史版本代码
```

## 🚀 核心功能

### 用户端功能
- ✅ **性格测试**：专业的MBTI测试题目和流程
- ✅ **结果分析**：详细的性格类型解析
- ✅ **个人报告**：定制化的PDF报告生成
- ✅ **历史记录**：测试历史和结果追踪
- ✅ **社交分享**：多平台分享功能
- ✅ **支付系统**：多种报告类型和付费选项

### 管理端功能
- ✅ **用户管理**：用户信息和权限管理
- ✅ **测试管理**：题目库和测试流程管理
- ✅ **数据分析**：用户行为和测试数据统计
- ✅ **内容管理**：性格类型内容和报告模板管理
- ✅ **订单管理**：支付订单和财务数据管理

## 🛠️ 技术栈

### 前端技术
- **Vue 3** - 渐进式JavaScript框架
- **TypeScript** - 类型安全的JavaScript超集
- **Vite** - 快速的前端构建工具
- **Pinia** - Vue状态管理库
- **Vue Router** - Vue官方路由管理器
- **Element Plus** - Vue 3组件库
- **Tailwind CSS** - 实用优先的CSS框架
- **VueUse** - Vue组合式API工具集

### 后端技术
- **Node.js** - JavaScript运行时环境
- **Express** - Web应用框架
- **TypeScript** - 类型安全开发
- **MySQL** - 关系型数据库
- **JWT** - 身份验证
- **bcrypt** - 密码加密
- **微信支付** - 支付集成

### 开发工具
- **ESLint** - 代码质量检查
- **Jest** - 单元测试框架
- **Vitest** - Vite原生测试框架
- **Docker** - 容器化部署
- **GitHub Actions** - CI/CD自动化

## 📦 快速开始

### 环境要求
- Node.js >= 20.19.0
- MySQL >= 8.0
- npm 或 yarn

### 安装依赖

```bash
# 克隆项目
git clone https://github.com/your-username/MBTI-System-V2.git
cd MBTI-System-V2

# 安装前端依赖
cd frontend
npm install

# 安装后端依赖
cd ../backend
npm install

# 安装管理后台依赖
cd ../admin
npm install
```

### 配置环境变量

```bash
# 后端环境配置
cd backend
cp env.example .env
# 编辑 .env 文件，配置数据库和其他服务

# 前端环境配置
cd ../frontend
cp .env.development .env.local
# 根据需要修改API地址等配置
```

### 启动开发服务

```bash
# 启动后端服务
cd backend
npm run dev

# 启动前端服务
cd ../frontend
npm run dev

# 启动管理后台
cd ../admin
npm run dev
```

## 🧪 测试

### 运行测试

```bash
# 前端测试
cd frontend
npm run test              # 运行单元测试
npm run test:coverage     # 生成覆盖率报告
npm run test:ui          # 可视化测试界面

# 后端测试
cd backend
npm run test              # 运行所有测试
npm run test:unit         # 单元测试
npm run test:integration  # 集成测试
```

## 📚 项目文档

- [API接口文档](./API_INTEGRATION_GUIDE.md)
- [移动端优化指南](./MOBILE_OPTIMIZATION_GUIDE.md)
- [部署指南](./deployment/README.md)
- [开发规范](./docs/CONSENSUS_实施共识.md)

## 🎯 MBTI 16种性格类型

### 分析师 (NT)
- **INTJ** - 建筑师：独立思考的战略家
- **INTP** - 思想家：创新的思考者
- **ENTJ** - 指挥官：大胆的领导者
- **ENTP** - 辩论家：聪明的魔鬼代言人

### 外交官 (NF)
- **INFJ** - 提倡者：安静的神秘主义者
- **INFP** - 调停者：诗意的理想主义者
- **ENFJ** - 主人公：魅力四射的领导者
- **ENFP** - 竞选者：热情洋溢的自由精神

### 守护者 (SJ)
- **ISTJ** - 物流师：实用的现实主义者
- **ISFJ** - 守护者：非常专注的保护者
- **ESTJ** - 总经理：出色的管理者
- **ESFJ** - 执政官：非常关心他人的人

### 探险家 (SP)
- **ISTP** - 鉴赏家：大胆而实际的实验者
- **ISFP** - 探险家：灵活有魅力的艺术家
- **ESTP** - 企业家：聪明、精力充沛的感知者
- **ESFP** - 娱乐家：自发的、精力充沛的表演者

## 🤝 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开一个 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙏 致谢

- 感谢荣格心理学理论为MBTI提供的理论基础
- 感谢所有开源项目和社区的贡献
- 感谢测试用户提供的宝贵反馈

## 📞 联系方式

如有问题或建议，请通过以下方式联系：

- 提交 Issue
- 发送邮件
- 加入讨论群

---

**基于荣格心理学理论，发现真正的自己！** 🧠✨