-- 微信支付扩展字段迁移
-- 执行时间: 2024-08-13

-- 添加微信支付相关字段到 payment_orders 表
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS h5_url TEXT COMMENT '微信H5支付链接';
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS wechat_openid VARCHAR(50) COMMENT '微信用户openid';
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS wechat_appid VARCHAR(50) COMMENT '微信APPID';
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS wechat_mch_id VARCHAR(50) COMMENT '微信商户号';
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS trade_state VARCHAR(20) COMMENT '微信支付交易状态';
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS bank_type VARCHAR(50) COMMENT '付款银行';
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS success_time DATETIME COMMENT '微信支付成功时间';

-- 创建微信支付配置表
CREATE TABLE IF NOT EXISTS wechat_pay_config (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '配置ID',
  appid VARCHAR(50) NOT NULL COMMENT '微信APPID',
  mch_id VARCHAR(50) NOT NULL COMMENT '商户号',
  api_key_hash VARCHAR(255) COMMENT 'API密钥哈希值',
  cert_serial_no VARCHAR(100) COMMENT '证书序列号',
  notify_url TEXT COMMENT '回调地址',
  is_active BOOLEAN DEFAULT FALSE COMMENT '是否启用',
  environment ENUM('development', 'production') DEFAULT 'development' COMMENT '环境',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY uk_appid_env (appid, environment)
) COMMENT='微信支付配置表';

-- 创建微信支付交易记录表
CREATE TABLE IF NOT EXISTS wechat_pay_transactions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '交易记录ID',
  order_id VARCHAR(36) NOT NULL COMMENT '订单ID',
  out_trade_no VARCHAR(100) NOT NULL COMMENT '商户订单号',
  transaction_id VARCHAR(100) COMMENT '微信支付交易号',
  trade_type ENUM('JSAPI', 'NATIVE', 'APP', 'H5', 'MWEB') COMMENT '交易类型',
  trade_state ENUM('SUCCESS', 'REFUND', 'NOTPAY', 'CLOSED', 'REVOKED', 'USERPAYING', 'PAYERROR') COMMENT '交易状态',
  trade_state_desc VARCHAR(255) COMMENT '交易状态描述',
  bank_type VARCHAR(50) COMMENT '付款银行',
  total_fee INT COMMENT '订单金额(分)',
  settlement_total_fee INT COMMENT '应结订单金额(分)',
  fee_type VARCHAR(10) DEFAULT 'CNY' COMMENT '货币种类',
  cash_fee INT COMMENT '现金支付金额(分)',
  openid VARCHAR(50) COMMENT '用户在商户appid下的唯一标识',
  attach_data TEXT COMMENT '商家数据包',
  time_start DATETIME COMMENT '交易开始时间',
  time_expire DATETIME COMMENT '交易结束时间',
  success_time DATETIME COMMENT '支付完成时间',
  notify_time DATETIME COMMENT '通知时间',
  raw_notify_data JSON COMMENT '原始通知数据',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY uk_out_trade_no (out_trade_no),
  KEY idx_order_id (order_id),
  KEY idx_transaction_id (transaction_id),
  KEY idx_trade_state (trade_state),
  KEY idx_success_time (success_time)
) COMMENT='微信支付交易记录表';

-- 创建微信支付退款记录表
CREATE TABLE IF NOT EXISTS wechat_pay_refunds (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '退款记录ID',
  order_id VARCHAR(36) NOT NULL COMMENT '订单ID',
  out_trade_no VARCHAR(100) NOT NULL COMMENT '原商户订单号',
  out_refund_no VARCHAR(100) NOT NULL COMMENT '商户退款单号',
  refund_id VARCHAR(100) COMMENT '微信退款单号',
  transaction_id VARCHAR(100) COMMENT '微信支付交易号',
  refund_status ENUM('SUCCESS', 'CLOSED', 'PROCESSING', 'ABNORMAL') COMMENT '退款状态',
  refund_account VARCHAR(50) COMMENT '退款资金来源',
  refund_recv_accout VARCHAR(100) COMMENT '退款入账账户',
  total_fee INT COMMENT '订单金额(分)',
  refund_fee INT COMMENT '退款金额(分)',
  settlement_refund_fee INT COMMENT '应结退款金额(分)',
  settlement_total_fee INT COMMENT '应结订单金额(分)',
  fee_type VARCHAR(10) DEFAULT 'CNY' COMMENT '货币种类',
  cash_fee INT COMMENT '现金支付金额(分)',
  cash_refund_fee INT COMMENT '现金退款金额(分)',
  refund_reason VARCHAR(255) COMMENT '退款原因',
  refund_desc VARCHAR(500) COMMENT '退款描述',
  success_time DATETIME COMMENT '退款成功时间',
  notify_time DATETIME COMMENT '通知时间',
  raw_notify_data JSON COMMENT '原始通知数据',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY uk_out_refund_no (out_refund_no),
  KEY idx_order_id (order_id),
  KEY idx_out_trade_no (out_trade_no),
  KEY idx_refund_id (refund_id),
  KEY idx_refund_status (refund_status)
) COMMENT='微信支付退款记录表';

-- 插入默认配置（测试环境）
INSERT IGNORE INTO wechat_pay_config 
(appid, mch_id, notify_url, is_active, environment) 
VALUES 
('test_appid', 'test_mchid', 'http://localhost:3002/api/v1/payments/callback/wechat', TRUE, 'development');

-- 创建微信支付状态更新触发器
DELIMITER $$

CREATE TRIGGER IF NOT EXISTS tr_wechat_pay_status_update
AFTER UPDATE ON wechat_pay_transactions
FOR EACH ROW
BEGIN
  -- 当微信支付状态更新为成功时，同步更新 payment_orders 表
  IF NEW.trade_state = 'SUCCESS' AND OLD.trade_state != 'SUCCESS' THEN
    UPDATE payment_orders 
    SET 
      status = 'paid',
      transaction_id = NEW.transaction_id,
      paid_at = NEW.success_time,
      trade_state = NEW.trade_state,
      bank_type = NEW.bank_type,
      success_time = NEW.success_time
    WHERE id = NEW.order_id;
  END IF;
END$$

DELIMITER ;

-- 添加索引优化查询性能
ALTER TABLE payment_orders ADD INDEX IF NOT EXISTS idx_out_trade_no (out_trade_no);
ALTER TABLE payment_orders ADD INDEX IF NOT EXISTS idx_transaction_id (transaction_id);
ALTER TABLE payment_orders ADD INDEX IF NOT EXISTS idx_status_paid_at (status, paid_at);
ALTER TABLE payment_orders ADD INDEX IF NOT EXISTS idx_user_status (user_id, status);

-- 更新注释
ALTER TABLE payment_orders 
MODIFY COLUMN h5_url TEXT COMMENT '微信H5支付链接',
MODIFY COLUMN wechat_openid VARCHAR(50) COMMENT '微信用户openid',
MODIFY COLUMN prepay_id VARCHAR(100) COMMENT '微信预支付交易会话标识',
MODIFY COLUMN code_url TEXT COMMENT '微信Native支付二维码链接';

COMMIT;
