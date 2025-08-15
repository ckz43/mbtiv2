/**
 * 微信支付配置
 */

export interface WeChatPayConfig {
  appid: string;
  mchid: string;
  privateKey: string;
  serialNo: string;
  apiv3Key: string;
  notifyUrl: string;
  refundNotifyUrl: string;
}

/**
 * 获取微信支付配置
 */
export function getWeChatPayConfig(): WeChatPayConfig {
  const config: WeChatPayConfig = {
    appid: process.env.WECHAT_APPID || '',
    mchid: process.env.WECHAT_MCHID || '',
    privateKey: process.env.WECHAT_PRIVATE_KEY || '',
    serialNo: process.env.WECHAT_SERIAL_NO || '',
    apiv3Key: process.env.WECHAT_APIV3_KEY || '',
    notifyUrl: process.env.WECHAT_NOTIFY_URL || 'http://localhost:3002/api/v1/payments/callback/wechat',
    refundNotifyUrl: process.env.WECHAT_REFUND_NOTIFY_URL || 'http://localhost:3002/api/v1/payments/callback/wechat/refund'
  };

  // 开发环境检查
  if (process.env.NODE_ENV === 'development') {
    console.log('📱 微信支付配置 (开发环境):');
    console.log(`  - APPID: ${config.appid ? '已配置' : '未配置'}`);
    console.log(`  - 商户号: ${config.mchid ? '已配置' : '未配置'}`);
    console.log(`  - 私钥: ${config.privateKey ? '已配置' : '未配置'}`);
    console.log(`  - 证书序列号: ${config.serialNo ? '已配置' : '未配置'}`);
    console.log(`  - APIv3密钥: ${config.apiv3Key ? '已配置' : '未配置'}`);
    console.log(`  - 回调地址: ${config.notifyUrl}`);
  }

  return config;
}

/**
 * 验证微信支付配置
 */
export function validateWeChatPayConfig(config: WeChatPayConfig): boolean {
  const required = ['appid', 'mchid', 'privateKey', 'serialNo', 'apiv3Key'];
  
  for (const field of required) {
    if (!config[field as keyof WeChatPayConfig]) {
      console.error(`❌ 微信支付配置缺失: ${field}`);
      return false;
    }
  }
  
  return true;
}

/**
 * 微信支付测试模式配置
 */
export function getTestModeConfig(): Partial<WeChatPayConfig> {
  return {
    appid: 'test_appid',
    mchid: 'test_mchid',
    notifyUrl: 'http://localhost:3002/api/v1/payments/callback/wechat',
    refundNotifyUrl: 'http://localhost:3002/api/v1/payments/callback/wechat/refund'
  };
}
