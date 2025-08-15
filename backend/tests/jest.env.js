// 设置测试环境变量
process.env.NODE_ENV = 'test';
process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '3306';
process.env.DB_NAME = 'mbti_test';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = '';

// 支付配置 - 测试模式
process.env.PAYMENT_ENABLED = 'true';
process.env.PAYMENT_TEST_MODE = 'true';
process.env.PAYMENT_TEST_DELAY = '100';
process.env.PAYMENT_TEST_SUCCESS_RATE = '100';
