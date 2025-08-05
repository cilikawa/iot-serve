const crypto = require('crypto');
const axios = require('axios');
require('dotenv').config({ path: './config.env' });

class AliyunIoTService {
  constructor() {
    this.accessKeyId = process.env.ALIYUN_ACCESS_KEY_ID;
    this.accessKeySecret = process.env.ALIYUN_ACCESS_KEY_SECRET;
    this.endpoint = process.env.ALIYUN_ENDPOINT;
    this.version = process.env.ALIYUN_VERSION;
    this.productKey = process.env.ALIYUN_PRODUCT_KEY;
    this.deviceName = process.env.ALIYUN_DEVICE_NAME;
  }

  // 生成随机字符串
  _generateNonce() {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 30; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // 获取当前UTC时间
  _getTimestamp() {
    const now = new Date();
    return now.toISOString().replace('.000Z', 'Z');
  }

  // URL编码
  _percentEncode(str) {
    return encodeURIComponent(str)
      .replace(/\+/g, '%20')
      .replace(/\*/g, '%2A')
      .replace(/%7E/g, '~');
  }

  // 计算签名
  _calculateSignature(stringToSign) {
    const key = Buffer.from(this.accessKeySecret + '&', 'utf8');
    const bytes = Buffer.from(stringToSign, 'utf8');
    const hmac = crypto.createHmac('sha1', key);
    hmac.update(bytes);
    return hmac.digest('base64');
  }

  // 查询设备属性
  async queryDevicePropertyStatus(onProgress = null) {
    const allIdValueList = [];
    let nextPageToken = '';
    let page = 0;
    let totalPage = null;

    do {
      page++;
      if (onProgress) {
        onProgress(page, totalPage);
      }

      const params = {
        'Action': 'QueryDevicePropertyStatus',
        'Version': this.version,
        'Format': 'JSON',
        'AccessKeyId': this.accessKeyId,
        'SignatureNonce': this._generateNonce(),
        'Timestamp': this._getTimestamp(),
        'ProductKey': this.productKey,
        'DeviceName': this.deviceName,
        'Asc': '1',
        'PageSize': '10',
        'SignatureMethod': 'HMAC-SHA1',
        'SignatureVersion': '1.0',
      };

      if (nextPageToken) {
        params['NextPageToken'] = nextPageToken;
      }

      const sortedParams = Object.fromEntries(
        Object.entries(params).sort(([a], [b]) => a.localeCompare(b))
      );

      const canonicalizedQueryString = Object.entries(sortedParams)
        .map(([key, value]) => `${this._percentEncode(key)}=${this._percentEncode(value)}`)
        .join('&');

      const stringToSign = `GET&${this._percentEncode('/')}&${this._percentEncode(canonicalizedQueryString)}`;
      const signature = this._calculateSignature(stringToSign);
      sortedParams['Signature'] = signature;

      const queryString = Object.entries(sortedParams)
        .map(([key, value]) => `${this._percentEncode(key)}=${this._percentEncode(value)}`)
        .join('&');

      const url = `http://${this.endpoint}/?${queryString}`;

      try {
        const response = await axios.get(url);
        
        if (response.status === 200) {
          const jsonMap = response.data;
          const list = jsonMap?.Data?.List?.PropertyStatusInfo || [];
          
          const currentPageIdValueList = list.map(item => ({
            Identifier: item.Identifier,
            Value: item.Value.toString(),
          }));

          allIdValueList.push(...currentPageIdValueList);
          nextPageToken = jsonMap?.Data?.NextPageToken || '';
        }
      } catch (error) {
        console.error('请求发生错误:', error.message);
        break;
      }
    } while (nextPageToken);

    return {
      raw: JSON.stringify({ Data: { List: { PropertyStatusInfo: allIdValueList } } }),
      data: allIdValueList
    };
  }

  // 设置设备属性
  async setDeviceProperty(key, value) {
    const params = {
      'Action': 'SetDeviceProperty',
      'Version': this.version,
      'Format': 'JSON',
      'AccessKeyId': this.accessKeyId,
      'SignatureNonce': this._generateNonce(),
      'Timestamp': this._getTimestamp(),
      'ProductKey': this.productKey,
      'DeviceName': this.deviceName,
      'Qos': '1',
      'Items': JSON.stringify({ [key]: value }),
      'SignatureMethod': 'HMAC-SHA1',
      'SignatureVersion': '1.0',
    };

    const sortedParams = Object.fromEntries(
      Object.entries(params).sort(([a], [b]) => a.localeCompare(b))
    );

    const canonicalizedQueryString = Object.entries(sortedParams)
      .map(([key, value]) => `${this._percentEncode(key)}=${this._percentEncode(value)}`)
      .join('&');

    const stringToSign = `GET&${this._percentEncode('/')}&${this._percentEncode(canonicalizedQueryString)}`;
    const signature = this._calculateSignature(stringToSign);
    sortedParams['Signature'] = signature;

    const queryString = Object.entries(sortedParams)
      .map(([key, value]) => `${this._percentEncode(key)}=${this._percentEncode(value)}`)
      .join('&');

    const url = `http://${this.endpoint}/?${queryString}`;

    try {
      const response = await axios.get(url);
      return response.status === 200;
    } catch (error) {
      console.error('设置设备属性发生错误:', error.message);
      return false;
    }
  }

  // 查询药品剂量
  async queryMedicineDose(medicineIndex) {
    const keyName = `k${medicineIndex}`;
    const result = await this.queryDevicePropertyStatus();
    
    if (result.data) {
      for (const item of result.data) {
        if (item.Identifier === keyName) {
          const value = parseInt(item.Value);
          return isNaN(value) ? null : value;
        }
      }
    }
    return null;
  }

  // 上传药品剂量
  async uploadMedicineDose(dose, medicineIndex) {
    const keyName = `k${medicineIndex}`;
    return await this.setDeviceProperty(keyName, dose);
  }
}

module.exports = AliyunIoTService; 