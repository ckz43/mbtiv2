import { Router } from 'express'
import { ConfigLoader } from '../config/ConfigLoader'

const router = Router()

// API文档首页
router.get('/', (req, res) => {
  const config = ConfigLoader.load()
  const baseUrl = `${req.protocol}://${req.get('host')}`
  
  const apiDocs = {
    name: 'MBTI 性格测试系统 API',
    version: '2.0.0',
    description: '完整的MBTI性格测试系统后端API，支持用户管理、测试流程、支付处理和管理后台',
    baseUrl,
    environment: process.env.NODE_ENV || 'development',
    documentation: {
      swagger: `${baseUrl}/api/v1/docs/swagger`,
      postman: `${baseUrl}/api/v1/docs/postman`,
      endpoints: `${baseUrl}/api/v1/docs/endpoints`
    },
    endpoints: {
      // 用户管理
      users: {
        'POST /api/v1/users': {
          description: '创建新用户',
          parameters: {
            displayName: 'string (optional)',
            avatar: 'string (optional)', 
            deviceInfo: 'object (optional)',
            preferences: 'object (optional)'
          },
          response: {
            success: 'boolean',
            data: {
              userId: 'string',
              displayName: 'string',
              createdAt: 'datetime'
            }
          }
        },
        'GET /api/v1/users/:userId': {
          description: '获取用户信息',
          parameters: {
            userId: 'string (path)'
          },
          response: {
            success: 'boolean',
            data: 'User object'
          }
        },
        'PUT /api/v1/users/:userId': {
          description: '更新用户信息',
          parameters: {
            userId: 'string (path)',
            displayName: 'string (optional)',
            avatar: 'string (optional)',
            preferences: 'object (optional)'
          }
        },
        'GET /api/v1/users/:userId/history': {
          description: '获取用户活动历史',
          parameters: {
            userId: 'string (path)',
            page: 'number (optional, default: 1)',
            limit: 'number (optional, default: 20)'
          }
        }
      },

      // 测试管理
      tests: {
        'GET /api/v1/tests/questions': {
          description: '获取测试题目',
          parameters: {
            testType: 'string (optional, default: mbti-93)',
            shuffle: 'boolean (optional, default: false)'
          },
          response: {
            success: 'boolean',
            data: {
              questions: 'Array<Question>',
              totalQuestions: 'number',
              testType: 'string'
            }
          }
        },
        'POST /api/v1/tests/start': {
          description: '开始测试',
          parameters: {
            userId: 'string',
            testType: 'string (optional, default: mbti-93)',
            resumeSession: 'boolean (optional)'
          },
          response: {
            success: 'boolean',
            data: {
              sessionId: 'string',
              userId: 'string',
              status: 'string',
              totalQuestions: 'number',
              progress: 'number'
            }
          }
        },
        'PUT /api/v1/tests/sessions/:sessionId/answers': {
          description: '保存测试答案',
          parameters: {
            sessionId: 'string (path)',
            answers: 'Array<{questionId: number, value: number}>',
            questionTimes: 'Array<number> (optional)',
            currentProgress: 'object (optional)'
          }
        },
        'POST /api/v1/tests/sessions/:sessionId/complete': {
          description: '完成测试并计算结果',
          parameters: {
            sessionId: 'string (path)',
            finalAnswers: 'Array<Answer> (optional)',
            forceComplete: 'boolean (optional)'
          },
          response: {
            success: 'boolean',
            data: {
              sessionId: 'string',
              status: 'string',
              result: 'MBTI Result object'
            }
          }
        },
        'GET /api/v1/tests/sessions/:sessionId': {
          description: '获取测试会话详情',
          parameters: {
            sessionId: 'string (path)',
            includeAnswers: 'boolean (optional)'
          }
        }
      },

      // 支付管理
      payments: {
        'POST /api/v1/payments/orders': {
          description: '创建支付订单',
          parameters: {
            userId: 'string',
            sessionId: 'string (optional)',
            amount: 'number (optional)',
            paymentMethod: 'string (optional, default: wechat_pay)',
            testScenario: 'string (optional)',
            deviceInfo: 'object (optional)'
          },
          response: {
            success: 'boolean',
            data: {
              orderId: 'string',
              amount: 'number',
              paymentMethod: 'string',
              paymentParams: 'object (for WeChat Pay)'
            }
          }
        },
        'GET /api/v1/payments/orders/:orderId': {
          description: '查询订单状态',
          parameters: {
            orderId: 'string (path)'
          },
          response: {
            success: 'boolean',
            data: 'Payment Order object'
          }
        },
        'POST /api/v1/payments/orders/:orderId/cancel': {
          description: '取消订单',
          parameters: {
            orderId: 'string (path)',
            reason: 'string (optional)'
          }
        },
        'GET /api/v1/payments/users/:userId/orders': {
          description: '获取用户支付历史',
          parameters: {
            userId: 'string (path)',
            page: 'number (optional)',
            limit: 'number (optional)',
            status: 'string (optional)'
          }
        },
        'POST /api/v1/payments/orders/:orderId/test-complete': {
          description: '测试模式手动完成支付',
          parameters: {
            orderId: 'string (path)',
            success: 'boolean (optional, default: true)'
          },
          note: '仅在测试模式下可用'
        }
      },

      // 管理后台
      admin: {
        'POST /api/v1/admin/login': {
          description: '管理员登录',
          parameters: {
            username: 'string',
            password: 'string'
          },
          response: {
            success: 'boolean',
            data: {
              token: 'string',
              admin: 'Admin object'
            }
          }
        },
        'GET /api/v1/admin/stats': {
          description: '获取系统统计信息',
          headers: {
            Authorization: 'Bearer <admin_token>'
          },
          parameters: {
            timeRange: 'string (optional, 24h/7d/30d)'
          },
          response: {
            success: 'boolean',
            data: {
              overview: 'Statistics object',
              recentActivity: 'Array<Activity>'
            }
          }
        },
        'GET /api/v1/admin/users': {
          description: '获取用户列表',
          headers: {
            Authorization: 'Bearer <admin_token>'
          },
          parameters: {
            page: 'number (optional)',
            limit: 'number (optional)',
            search: 'string (optional)',
            status: 'string (optional)',
            sortBy: 'string (optional)',
            sortOrder: 'string (optional, ASC/DESC)'
          }
        },
        'GET /api/v1/admin/users/:userId': {
          description: '获取用户详情',
          headers: {
            Authorization: 'Bearer <admin_token>'
          },
          parameters: {
            userId: 'string (path)'
          }
        },
        'PUT /api/v1/admin/users/:userId/status': {
          description: '更新用户状态',
          headers: {
            Authorization: 'Bearer <admin_token>'
          },
          parameters: {
            userId: 'string (path)',
            status: 'string (active/inactive/banned)',
            reason: 'string (optional)'
          }
        },
        'GET /api/v1/admin/payments': {
          description: '获取支付订单列表',
          headers: {
            Authorization: 'Bearer <admin_token>'
          },
          parameters: {
            page: 'number (optional)',
            limit: 'number (optional)',
            status: 'string (optional)',
            paymentMethod: 'string (optional)',
            dateFrom: 'string (optional)',
            dateTo: 'string (optional)'
          }
        },
        'GET /api/v1/admin/tests': {
          description: '获取测试会话列表',
          headers: {
            Authorization: 'Bearer <admin_token>'
          }
        },
        'GET /api/v1/admin/export/:dataType': {
          description: '导出数据',
          headers: {
            Authorization: 'Bearer <admin_token>'
          },
          parameters: {
            dataType: 'string (path, users/tests/payments)',
            format: 'string (optional, json/csv)',
            dateFrom: 'string (optional)',
            dateTo: 'string (optional)'
          }
        }
      },

      // 数据分析
      analytics: {
        'POST /api/v1/analytics/events': {
          description: '记录用户行为事件',
          parameters: {
            event_type: 'string',
            event_data: 'object (optional)',
            page_url: 'string (optional)',
            user_id: 'string (optional)',
            session_id: 'string (optional)'
          }
        },
        'POST /api/v1/analytics/events/batch': {
          description: '批量记录用户行为事件',
          parameters: {
            events: 'Array<Event> (max 100)'
          }
        },
        'GET /api/v1/analytics/user-behavior': {
          description: '获取用户行为统计',
          headers: {
            Authorization: 'Bearer <admin_token>'
          },
          parameters: {
            start_date: 'string (optional)',
            end_date: 'string (optional)',
            event_type: 'string (optional)'
          }
        },
        'GET /api/v1/analytics/test-statistics': {
          description: '获取测试数据分析',
          headers: {
            Authorization: 'Bearer <admin_token>'
          }
        },
        'GET /api/v1/analytics/payment-stats': {
          description: '获取支付数据统计',
          headers: {
            Authorization: 'Bearer <admin_token>'
          }
        },
        'GET /api/v1/analytics/reports': {
          description: '获取综合分析报表',
          headers: {
            Authorization: 'Bearer <admin_token>'
          }
        }
      }
    },

    // 数据模型
    models: {
      User: {
        id: 'string (UUID)',
        displayName: 'string',
        avatar: 'string (URL)',
        status: 'string (active/inactive/banned)',
        deviceInfo: 'object',
        preferences: 'object',
        openId: 'string (WeChat)',
        createdAt: 'datetime',
        updatedAt: 'datetime',
        lastActiveAt: 'datetime'
      },
      TestSession: {
        id: 'string (UUID)',
        userId: 'string',
        testType: 'string',
        status: 'string (started/in_progress/completed/expired)',
        startedAt: 'datetime',
        completedAt: 'datetime',
        answers: 'Array<Answer>',
        result: 'MBTI Result',
        progressData: 'object'
      },
      PaymentOrder: {
        id: 'string (UUID)',
        userId: 'string',
        sessionId: 'string',
        amount: 'number (decimal)',
        currency: 'string (CNY)',
        status: 'string (pending/paid/failed/cancelled/expired)',
        paymentMethod: 'string',
        transactionId: 'string',
        outTradeNo: 'string',
        isTestMode: 'boolean',
        createdAt: 'datetime',
        paidAt: 'datetime',
        timeExpire: 'datetime'
      },
      MBTIResult: {
        type: 'string (4 letters, e.g., INTJ)',
        scores: {
          EI: 'number (-100 to 100)',
          SN: 'number (-100 to 100)', 
          TF: 'number (-100 to 100)',
          JP: 'number (-100 to 100)'
        },
        dimensions: 'Array<Dimension>',
        description: 'string',
        traits: 'Array<string>',
        careers: 'Array<string>',
        relationships: 'object'
      }
    },

    // 错误代码
    errorCodes: {
      VALIDATION_ERROR: '输入数据验证失败',
      DATABASE_ERROR: '数据库操作失败',
      INVALID_TOKEN: '无效的认证令牌',
      TOKEN_EXPIRED: '认证令牌已过期',
      NOT_FOUND: '请求的资源不存在',
      FORBIDDEN: '权限不足',
      UNAUTHORIZED: '未授权访问',
      INTERNAL_ERROR: '服务器内部错误',
      INVALID_JSON: '请求体格式错误',
      INVALID_FORMAT: '无效的数据格式'
    },

    // 环境配置
    config: {
      server: {
        port: config.server.port,
        host: config.server.host,
        cors: config.frontend.url
      },
      database: {
        host: config.database.host,
        port: config.database.port,
        name: config.database.name
      },
      payment: {
        enabled: ConfigLoader.getPaymentConfig().enabled,
        testMode: ConfigLoader.getPaymentConfig().testMode,
        defaultAmount: ConfigLoader.getPaymentConfig().defaultAmount
      }
    },

    // 使用说明
    usage: {
      authentication: {
        description: '管理员API需要JWT认证',
        format: 'Authorization: Bearer <token>',
        login: 'POST /api/v1/admin/login',
        tokenExpiry: '24小时'
      },
      pagination: {
        description: '列表接口支持分页',
        parameters: {
          page: '页码，从1开始',
          limit: '每页数量，默认20，最大100'
        },
        response: {
          data: '数据数组',
          pagination: {
            page: '当前页码',
            limit: '每页数量',
            total: '总记录数',
            totalPages: '总页数'
          }
        }
      },
      errorHandling: {
        description: '统一的错误响应格式',
        format: {
          success: false,
          error: '错误信息',
          errorCode: '错误代码',
          timestamp: 'ISO时间戳',
          path: '请求路径',
          method: '请求方法'
        }
      },
      testMode: {
        description: '支付系统测试模式',
        enabled: ConfigLoader.getPaymentConfig().testMode,
        features: [
          '模拟支付流程',
          '可配置成功率',
          '自动完成支付',
          '测试场景支持'
        ]
      }
    }
  }

  res.json(apiDocs)
})

// Swagger格式的API文档
router.get('/swagger', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`
  
  const swaggerDoc = {
    openapi: '3.0.0',
    info: {
      title: 'MBTI 性格测试系统 API',
      version: '2.0.0',
      description: '完整的MBTI性格测试系统后端API文档',
      contact: {
        name: 'API Support',
        email: 'support@mbti-system.com'
      }
    },
    servers: [
      {
        url: `${baseUrl}/api/v1`,
        description: 'API v1'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            displayName: { type: 'string' },
            avatar: { type: 'string', format: 'uri' },
            status: { type: 'string', enum: ['active', 'inactive', 'banned'] },
            deviceInfo: { type: 'object' },
            preferences: { type: 'object' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        TestSession: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            testType: { type: 'string', default: 'mbti-93' },
            status: { type: 'string', enum: ['started', 'in_progress', 'completed', 'expired'] },
            startedAt: { type: 'string', format: 'date-time' },
            completedAt: { type: 'string', format: 'date-time' },
            progress: { type: 'number', minimum: 0, maximum: 93 }
          }
        },
        PaymentOrder: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            amount: { type: 'number', format: 'decimal' },
            currency: { type: 'string', default: 'CNY' },
            status: { type: 'string', enum: ['pending', 'paid', 'failed', 'cancelled', 'expired'] },
            paymentMethod: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            paidAt: { type: 'string', format: 'date-time' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', default: false },
            error: { type: 'string' },
            errorCode: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
            path: { type: 'string' },
            method: { type: 'string' }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  }

  res.json(swaggerDoc)
})

// 测试用的Postman集合
router.get('/postman', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`
  
  const postmanCollection = {
    info: {
      name: 'MBTI API Collection',
      description: 'MBTI性格测试系统API测试集合',
      version: '2.0.0',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
    },
    auth: {
      type: 'bearer',
      bearer: [
        {
          key: 'token',
          value: '{{admin_token}}',
          type: 'string'
        }
      ]
    },
    variable: [
      {
        key: 'baseUrl',
        value: `${baseUrl}/api/v1`
      },
      {
        key: 'admin_token',
        value: '',
        type: 'string'
      },
      {
        key: 'user_id',
        value: '',
        type: 'string'
      },
      {
        key: 'session_id',
        value: '',
        type: 'string'
      },
      {
        key: 'order_id',
        value: '',
        type: 'string'
      }
    ],
    item: [
      {
        name: '用户管理',
        item: [
          {
            name: '创建用户',
            request: {
              method: 'POST',
              header: [
                {
                  key: 'Content-Type',
                  value: 'application/json'
                }
              ],
              body: {
                mode: 'raw',
                raw: JSON.stringify({
                  displayName: '测试用户',
                  avatar: 'https://example.com/avatar.jpg',
                  preferences: {
                    language: 'zh-CN',
                    theme: 'light'
                  }
                }, null, 2)
              },
              url: {
                raw: '{{baseUrl}}/users',
                host: ['{{baseUrl}}'],
                path: ['users']
              }
            }
          },
          {
            name: '获取用户信息',
            request: {
              method: 'GET',
              url: {
                raw: '{{baseUrl}}/users/{{user_id}}',
                host: ['{{baseUrl}}'],
                path: ['users', '{{user_id}}']
              }
            }
          }
        ]
      },
      {
        name: '测试管理',
        item: [
          {
            name: '获取题目',
            request: {
              method: 'GET',
              url: {
                raw: '{{baseUrl}}/tests/questions?testType=mbti-93&shuffle=false',
                host: ['{{baseUrl}}'],
                path: ['tests', 'questions'],
                query: [
                  {
                    key: 'testType',
                    value: 'mbti-93'
                  },
                  {
                    key: 'shuffle',
                    value: 'false'
                  }
                ]
              }
            }
          },
          {
            name: '开始测试',
            request: {
              method: 'POST',
              header: [
                {
                  key: 'Content-Type',
                  value: 'application/json'
                }
              ],
              body: {
                mode: 'raw',
                raw: JSON.stringify({
                  userId: '{{user_id}}',
                  testType: 'mbti-93'
                }, null, 2)
              },
              url: {
                raw: '{{baseUrl}}/tests/start',
                host: ['{{baseUrl}}'],
                path: ['tests', 'start']
              }
            }
          }
        ]
      },
      {
        name: '管理后台',
        item: [
          {
            name: '管理员登录',
            request: {
              method: 'POST',
              header: [
                {
                  key: 'Content-Type',
                  value: 'application/json'
                }
              ],
              body: {
                mode: 'raw',
                raw: JSON.stringify({
                  username: 'admin',
                  password: 'admin123'
                }, null, 2)
              },
              url: {
                raw: '{{baseUrl}}/admin/login',
                host: ['{{baseUrl}}'],
                path: ['admin', 'login']
              }
            }
          },
          {
            name: '获取系统统计',
            request: {
              method: 'GET',
              header: [
                {
                  key: 'Authorization',
                  value: 'Bearer {{admin_token}}'
                }
              ],
              url: {
                raw: '{{baseUrl}}/admin/stats?timeRange=7d',
                host: ['{{baseUrl}}'],
                path: ['admin', 'stats'],
                query: [
                  {
                    key: 'timeRange',
                    value: '7d'
                  }
                ]
              }
            }
          }
        ]
      }
    ]
  }

  res.json(postmanCollection)
})

// 端点列表
router.get('/endpoints', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}/api/v1`
  
  const endpoints = [
    // 系统
    { method: 'GET', path: '/health', description: '健康检查', auth: false },
    { method: 'GET', path: '/api/v1/docs', description: 'API文档', auth: false },
    
    // 用户管理
    { method: 'POST', path: '/users', description: '创建用户', auth: false },
    { method: 'GET', path: '/users/:userId', description: '获取用户信息', auth: false },
    { method: 'PUT', path: '/users/:userId', description: '更新用户信息', auth: false },
    { method: 'GET', path: '/users/:userId/history', description: '获取用户历史', auth: false },
    { method: 'POST', path: '/users/:userId/events', description: '记录用户事件', auth: false },
    
    // 测试管理
    { method: 'GET', path: '/tests/questions', description: '获取测试题目', auth: false },
    { method: 'POST', path: '/tests/start', description: '开始测试', auth: false },
    { method: 'PUT', path: '/tests/sessions/:sessionId/answers', description: '保存答案', auth: false },
    { method: 'POST', path: '/tests/sessions/:sessionId/complete', description: '完成测试', auth: false },
    { method: 'GET', path: '/tests/sessions/:sessionId', description: '获取测试会话', auth: false },
    
    // 支付管理
    { method: 'POST', path: '/payments/orders', description: '创建支付订单', auth: false },
    { method: 'GET', path: '/payments/orders/:orderId', description: '查询订单状态', auth: false },
    { method: 'POST', path: '/payments/orders/:orderId/cancel', description: '取消订单', auth: false },
    { method: 'GET', path: '/payments/users/:userId/orders', description: '用户订单历史', auth: false },
    { method: 'POST', path: '/payments/orders/:orderId/test-complete', description: '测试支付完成', auth: false },
    { method: 'POST', path: '/payments/callback/wechat', description: '微信支付回调', auth: false },
    
    // 管理后台
    { method: 'POST', path: '/admin/login', description: '管理员登录', auth: false },
    { method: 'GET', path: '/admin/stats', description: '系统统计', auth: true },
    { method: 'GET', path: '/admin/users', description: '用户列表', auth: true },
    { method: 'GET', path: '/admin/users/:userId', description: '用户详情', auth: true },
    { method: 'PUT', path: '/admin/users/:userId/status', description: '更新用户状态', auth: true },
    { method: 'GET', path: '/admin/payments', description: '支付订单列表', auth: true },
    { method: 'GET', path: '/admin/tests', description: '测试会话列表', auth: true },
    { method: 'GET', path: '/admin/export/:dataType', description: '导出数据', auth: true },
    
    // 数据分析
    { method: 'POST', path: '/analytics/events', description: '记录行为事件', auth: false },
    { method: 'POST', path: '/analytics/events/batch', description: '批量记录事件', auth: false },
    { method: 'GET', path: '/analytics/user-behavior', description: '用户行为统计', auth: true },
    { method: 'GET', path: '/analytics/test-statistics', description: '测试数据分析', auth: true },
    { method: 'GET', path: '/analytics/payment-stats', description: '支付数据统计', auth: true },
    { method: 'GET', path: '/analytics/reports', description: '综合分析报表', auth: true }
  ]

  const response = {
    totalEndpoints: endpoints.length,
    publicEndpoints: endpoints.filter(ep => !ep.auth).length,
    protectedEndpoints: endpoints.filter(ep => ep.auth).length,
    baseUrl,
    endpoints: endpoints.map(ep => ({
      ...ep,
      fullUrl: `${baseUrl}${ep.path}`,
      authRequired: ep.auth
    }))
  }

  res.json(response)
})

export default router
