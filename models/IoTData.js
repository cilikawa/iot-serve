const mongoose = require('mongoose');

// IoT数据模型
const ioTDataSchema = new mongoose.Schema({
  // 设备标识符
  identifier: {
    type: String,
    required: true,
    index: true
  },
  // 数据值
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  // 数据类型（数值、字符串等）
  dataType: {
    type: String,
    enum: ['number', 'string', 'boolean'],
    default: 'string'
  },
  // 时间戳
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  // 设备名称
  deviceName: {
    type: String,
    required: true,
    index: true
  },
  // 产品密钥
  productKey: {
    type: String,
    required: true
  },
  // 数据来源
  source: {
    type: String,
    default: 'aliyun_iot'
  }
}, {
  timestamps: true
});

// 创建复合索引以提高查询性能
ioTDataSchema.index({ identifier: 1, timestamp: -1 });
ioTDataSchema.index({ deviceName: 1, timestamp: -1 });

// 获取最新数据的静态方法
ioTDataSchema.statics.getLatestData = function(deviceName = null) {
  const match = deviceName ? { deviceName } : {};
  
  return this.aggregate([
    { $match: match },
    { $sort: { timestamp: -1 } },
    {
      $group: {
        _id: '$identifier',
        latestValue: { $first: '$value' },
        latestTimestamp: { $first: '$timestamp' },
        dataType: { $first: '$dataType' },
        deviceName: { $first: '$deviceName' },
        productKey: { $first: '$productKey' }
      }
    },
    {
      $project: {
        identifier: '$_id',
        value: '$latestValue',
        timestamp: '$latestTimestamp',
        dataType: '$dataType',
        deviceName: '$deviceName',
        productKey: '$productKey'
      }
    }
  ]);
};

// 获取历史数据的静态方法
ioTDataSchema.statics.getHistoryData = function(identifier, deviceName = null, limit = 100) {
  const match = { identifier };
  if (deviceName) {
    match.deviceName = deviceName;
  }
  
  return this.find(match)
    .sort({ timestamp: -1 })
    .limit(limit)
    .select('value timestamp dataType');
};

// 批量插入数据的静态方法
ioTDataSchema.statics.bulkInsert = function(dataArray) {
  return this.insertMany(dataArray, { ordered: false });
};

module.exports = mongoose.model('IoTData', ioTDataSchema); 