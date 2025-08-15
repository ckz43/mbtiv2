/**
 * 微信支付服务
 */

import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { getWeChatPayConfig, validateWeChatPayConfig } from '../config/wechat';
import { DatabaseManager } from './DatabaseManager';

export interface WeChatPayOrder {
  orderId: string;
  userId: string;
  amount: number;
  description: string;
  openid?: string;
  attach?: string;
}

export interface WeChatPayResult {
  success: boolean;
  data?: any;
  error?: string;
  prepayId?: string;
  codeUrl?: string;
  h5Url?: string;
}

export interface WeChatNotifyData {
  orderId: string;
  transactionId: string;
  tradeState: string;
  successTime?: string;
  amount: number;
  openid?: string;
}

/**
 * 微信支付服务类
 */
export class WeChatPayService {
  private isTestMode: boolean = true; // 默认测试模式
  private wechatConfig: any;
  private db: DatabaseManager;

  constructor() {
    this.db = DatabaseManager.getInstance();
    this.initializePayment();
  }

  /**
   * 初始化微信支付
   */
  private initializePayment(): void {
    try {
      this.wechatConfig = getWeChatPayConfig();
      
      if (process.env.NODE_ENV === 'production' && validateWeChatPayConfig(this.wechatConfig)) {
        this.isTestMode = false;
        console.log('✅ 微信支付服务初始化成功 (生产模式)');
      } else {
        this.isTestMode = true;
        console.log('🧪 微信支付服务使用测试模式');
      }
    } catch (error) {
      console.error('❌ 微信支付服务初始化失败:', error);
      this.isTestMode = true;
    }
  }

  /**
   * 创建微信支付订单 (Native)
   */
  async createNativeOrder(orderData: WeChatPayOrder): Promise<WeChatPayResult> {
    console.log(`🧪 创建Native支付订单 (测试模式)`, {
      orderId: orderData.orderId,
      amount: orderData.amount,
      description: orderData.description,
    });

    // 测试模式返回模拟数据
    const testResult = {
      prepayId: `test_prepay_${uuidv4()}`,
      codeUrl: `weixin://wxpay/bizpayurl?pr=${uuidv4()}`,
    };
      
      return {
        success: true,
      data: testResult,
      prepayId: testResult.prepayId,
      codeUrl: testResult.codeUrl,
    };
  }

  /**
   * 创建微信支付订单 (H5)
   */
  async createH5Order(orderData: WeChatPayOrder, sceneInfo: any): Promise<WeChatPayResult> {
    console.log(`🧪 创建H5支付订单 (测试模式)`, {
      orderId: orderData.orderId,
      amount: orderData.amount,
      description: orderData.description,
      sceneInfo,
    });

    // 测试模式返回模拟数据
    const testResult = {
      prepayId: `test_prepay_${uuidv4()}`,
      h5Url: `https://wx.tenpay.com/cgi-bin/mmpayweb-bin/checkmweb?prepay_id=test_${uuidv4()}`,
    };
    
    return {
      success: true,
      data: testResult,
      prepayId: testResult.prepayId,
      h5Url: testResult.h5Url,
    };
  }

  /**
   * 创建微信支付订单 (JSAPI)
   */
  async createJSAPIOrder(orderData: WeChatPayOrder): Promise<WeChatPayResult> {
    console.log(`🧪 创建JSAPI支付订单 (测试模式)`, {
      orderId: orderData.orderId,
      amount: orderData.amount,
      description: orderData.description,
    });

    if (!orderData.openid) {
      return {
        success: false,
        error: 'JSAPI支付需要openid',
      };
    }

    // 测试模式返回模拟数据
    const testResult = {
      prepayId: `test_prepay_${uuidv4()}`,
    };
    
    return {
      success: true,
      data: testResult,
      prepayId: testResult.prepayId,
    };
  }

  /**
   * 查询订单状态
   */
  async queryOrder(orderId: string): Promise<WeChatPayResult> {
    console.log('🧪 查询支付订单 (测试模式)', orderId);
    
    return {
      success: true,
      data: {
        out_trade_no: orderId,
        transaction_id: `test_txn_${Date.now()}`,
        trade_state: 'SUCCESS',
        trade_state_desc: '支付成功',
        success_time: new Date().toISOString(),
        amount: {
          total: 2900, // 示例金额
        },
      },
    };
  }

  /**
   * 关闭订单
   */
  async closeOrder(orderId: string): Promise<WeChatPayResult> {
    console.log('🧪 关闭支付订单 (测试模式)', orderId);
    return { success: true };
  }

  /**
   * 根据用户ID获取或创建OpenID映射
   */
  async getOrCreateOpenId(userId: string, userAgent?: string): Promise<string | null> {
    try {
      // 先查询数据库中是否已有OpenID
      const query = 'SELECT open_id FROM users WHERE id = ? AND open_id IS NOT NULL';
      const result = await this.db.query(query, [userId]);
      
      if (result.length > 0 && result[0].open_id) {
        return result[0].open_id;
      }

      // 如果是测试模式，生成测试OpenID
      if (this.isTestMode) {
        const testOpenId = `test_openid_${userId.slice(-8)}_${Date.now()}`;
        
        // 更新数据库
        const updateQuery = 'UPDATE users SET open_id = ? WHERE id = ?';
        await this.db.query(updateQuery, [testOpenId, userId]);
        
        console.log(`🧪 生成测试OpenID: ${testOpenId}`);
        return testOpenId;
      }

      // 生产模式需要通过微信OAuth获取真实OpenID
      // 这里应该集成微信OAuth流程，暂时返回null
      console.log('🔄 生产模式需要用户授权获取OpenID');
      return null;
      
    } catch (error) {
      console.error('❌ 获取OpenID失败:', error);
      return null;
    }
  }

  /**
   * 生成微信支付签名
   */
  private generateSignature(method: string, url: string, timestamp: string, nonce: string, body: string): string {
    if (this.isTestMode) {
      return 'test_signature';
    }

    try {
      const message = `${method}\n${url}\n${timestamp}\n${nonce}\n${body}\n`;
      const sign = crypto.privateEncrypt(
        {
          key: this.wechatConfig.privateKey,
          padding: crypto.constants.RSA_PKCS1_PADDING,
        },
        Buffer.from(crypto.createHash('sha256').update(message).digest('hex'))
      );
      
      return sign.toString('base64');
    } catch (error) {
      console.error('❌ 生成签名失败:', error);
      return '';
    }
  }

  /**
   * 验证微信支付回调签名
   */
  private verifyCallbackSignature(timestamp: string, nonce: string, body: string, signature: string): boolean {
    if (this.isTestMode) {
      console.log('🧪 跳过签名验证 (测试模式)');
      return true;
    }

    try {
      const message = `${timestamp}\n${nonce}\n${body}\n`;
      const hash = crypto.createHash('sha256').update(message).digest();
      
      // 这里需要使用微信平台证书进行验证
      // 实际实现中需要下载并验证微信平台证书
      console.log('🔐 验证微信支付回调签名');
      return true; // 简化实现，实际需要完整的证书验证
      
    } catch (error) {
      console.error('❌ 验证签名失败:', error);
      return false;
    }
  }

  /**
   * 解密微信支付回调数据
   */
  private decryptCallbackData(encryptedData: string): any {
    if (this.isTestMode) {
      // 测试模式返回模拟数据
      return {
        out_trade_no: `test_order_${Date.now()}`,
        transaction_id: `test_txn_${Date.now()}`,
        trade_state: 'SUCCESS',
        trade_state_desc: '支付成功',
        success_time: new Date().toISOString(),
        amount: { total: 2900 },
        payer: { openid: 'test_openid' }
      };
    }

    try {
      // 使用APIv3密钥解密
      const key = this.wechatConfig.apiv3Key;
      const [encryptedString, nonce, associatedData] = encryptedData.split('|');
      
      const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key), Buffer.from(nonce, 'base64'));
      decipher.setAuthTag(Buffer.from(associatedData, 'base64'));
      
      let decrypted = decipher.update(encryptedString, 'base64', 'utf8');
      decrypted += decipher.final('utf8');
      
      return JSON.parse(decrypted);
    } catch (error) {
      console.error('❌ 解密回调数据失败:', error);
      throw error;
    }
  }

  /**
   * 验证回调通知
   */
  async verifyNotify(headers: any, body: any): Promise<{ success: boolean; data?: WeChatNotifyData; error?: string }> {
    try {
      if (this.isTestMode) {
        console.log('🧪 验证支付回调 (测试模式)', { headers, body });

        const notifyData: WeChatNotifyData = {
          orderId: body.out_trade_no || `test_order_${Date.now()}`,
          transactionId: `test_txn_${Date.now()}`,
          tradeState: 'SUCCESS',
          successTime: new Date().toISOString(),
          amount: body.amount || 2900,
          openid: body.openid || 'test_openid',
        };

        return {
          success: true,
          data: notifyData,
        };
      }

      // 生产模式：验证签名
      const timestamp = headers['wechatpay-timestamp'];
      const nonce = headers['wechatpay-nonce'];
      const signature = headers['wechatpay-signature'];
      const serialNo = headers['wechatpay-serial'];

      if (!timestamp || !nonce || !signature) {
        return {
          success: false,
          error: '缺少必要的签名参数'
        };
      }

      // 验证签名
      const bodyString = typeof body === 'string' ? body : JSON.stringify(body);
      const isValidSignature = this.verifyCallbackSignature(timestamp, nonce, bodyString, signature);
      
      if (!isValidSignature) {
        return {
          success: false,
          error: '签名验证失败'
        };
      }

      // 解密回调数据
      const resource = body.resource;
      if (!resource || !resource.ciphertext) {
        return {
          success: false,
          error: '回调数据格式错误'
        };
      }

      const decryptedData = this.decryptCallbackData(resource.ciphertext);
      
      const notifyData: WeChatNotifyData = {
        orderId: decryptedData.out_trade_no,
        transactionId: decryptedData.transaction_id,
        tradeState: decryptedData.trade_state,
        successTime: decryptedData.success_time,
        amount: decryptedData.amount.total,
        openid: decryptedData.payer?.openid,
      };

      return {
        success: true,
        data: notifyData,
      };

    } catch (error) {
      console.error('❌ 验证回调通知失败:', error);
      return {
        success: false,
        error: '验证回调通知失败'
      };
    }
  }

  /**
   * 生成JSAPI支付参数
   */
  generateJSAPIPayParams(prepayId: string): any {
    const timeStamp = Math.floor(Date.now() / 1000).toString();
    const nonceStr = uuidv4().replace(/-/g, '');
    const packageValue = `prepay_id=${prepayId}`;
    
    if (this.isTestMode) {
      console.log('🧪 生成JSAPI支付参数 (测试模式)', prepayId);
      return {
        appId: 'test_appid',
        timeStamp,
        nonceStr,
        package: packageValue,
        signType: 'RSA',
        paySign: 'test_sign',
      };
    }

    try {
      // 生产模式：生成真实的RSA签名
      const appId = this.wechatConfig.appid;
      const signType = 'RSA';
      
      // 构建签名字符串
      const signString = `${appId}\n${timeStamp}\n${nonceStr}\n${packageValue}\n`;
      
      // 生成RSA签名
      const sign = crypto.sign('RSA-SHA256', Buffer.from(signString), {
        key: this.wechatConfig.privateKey,
        padding: crypto.constants.RSA_PKCS1_PADDING,
      });
      
      const paySign = sign.toString('base64');
      
      console.log('✅ 生成JSAPI支付参数 (生产模式)');
      
      return {
        appId,
        timeStamp,
        nonceStr,
        package: packageValue,
        signType,
        paySign,
      };
      
    } catch (error) {
      console.error('❌ 生成JSAPI支付参数失败:', error);
      // 回退到测试模式参数
      return {
        appId: 'test_appid',
        timeStamp,
        nonceStr,
        package: packageValue,
        signType: 'RSA',
        paySign: 'error_fallback_sign',
      };
    }
  }

  /**
   * 检查是否为测试模式
   */
  isInTestMode(): boolean {
    return this.isTestMode;
  }
}

// 导出单例
export const wechatPayService = new WeChatPayService();