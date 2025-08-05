const IoTData = require('../models/IoTData');
const AliyunIoTService = require('./aliyunIoTService');

class DataService {
  constructor() {
    this.aliyunIoTService = new AliyunIoTService();
    this.isRunning = false;
  }

  // 获取并存储IoT数据
  async fetchAndStoreData() {
    if (this.isRunning) {
      console.log('数据获取任务正在运行中，跳过本次执行');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      console.log('开始获取IoT数据...');
      
      // 获取IoT数据
      const result = await this.aliyunIoTService.queryDevicePropertyStatus();
      
      if (result.data && result.data.length > 0) {
        // 准备批量插入的数据
        const dataToInsert = result.data.map(item => {
          // 确定数据类型
          let dataType = 'string';
          let value = item.Value;
          
          // 尝试解析为数字
          const numValue = parseFloat(item.Value);
          if (!isNaN(numValue) && item.Value.toString() === numValue.toString()) {
            dataType = 'number';
            value = numValue;
          } else if (item.Value.toLowerCase() === 'true' || item.Value.toLowerCase() === 'false') {
            dataType = 'boolean';
            value = item.Value.toLowerCase() === 'true';
          }

          return {
            identifier: item.Identifier,
            value: value,
            dataType: dataType,
            deviceName: process.env.ALIYUN_DEVICE_NAME,
            productKey: process.env.ALIYUN_PRODUCT_KEY,
            timestamp: new Date(),
            source: 'aliyun_iot'
          };
        });

        // 批量插入数据
        if (dataToInsert.length > 0) {
          await IoTData.bulkInsert(dataToInsert);
          console.log(`成功存储 ${dataToInsert.length} 条IoT数据`);
        }

        // 记录执行时间
        const executionTime = Date.now() - startTime;
        console.log(`数据获取完成，耗时: ${executionTime}ms`);
        
        return {
          success: true,
          dataCount: dataToInsert.length,
          executionTime: executionTime
        };
      } else {
        console.log('未获取到IoT数据');
        return {
          success: false,
          message: '未获取到IoT数据'
        };
      }
    } catch (error) {
      console.error('获取IoT数据时发生错误:', error);
      return {
        success: false,
        error: error.message
      };
    } finally {
      this.isRunning = false;
    }
  }

  // 获取最新数据
  async getLatestData(deviceName = null) {
    try {
      const latestData = await IoTData.getLatestData(deviceName);
      return {
        success: true,
        data: latestData,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('获取最新数据时发生错误:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 获取历史数据
  async getHistoryData(identifier, deviceName = null, limit = 100) {
    try {
      const historyData = await IoTData.getHistoryData(identifier, deviceName, limit);
      return {
        success: true,
        data: historyData,
        identifier: identifier,
        limit: limit
      };
    } catch (error) {
      console.error('获取历史数据时发生错误:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 获取特定药品的剂量数据
  async getMedicineDose(medicineIndex, deviceName = null) {
    try {
      const keyName = `k${medicineIndex}`;
      const latestData = await IoTData.getLatestData(deviceName);
      
      const medicineData = latestData.find(item => item.identifier === keyName);
      
      if (medicineData) {
        return {
          success: true,
          medicineIndex: medicineIndex,
          dose: medicineData.value,
          timestamp: medicineData.timestamp
        };
      } else {
        return {
          success: false,
          message: `未找到药品 ${medicineIndex} 的剂量数据`
        };
      }
    } catch (error) {
      console.error('获取药品剂量时发生错误:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 获取数据统计信息
  async getDataStats(deviceName = null) {
    try {
      const match = deviceName ? { deviceName } : {};
      
      const totalCount = await IoTData.countDocuments(match);
      const todayCount = await IoTData.countDocuments({
        ...match,
        timestamp: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
      });
      
      const latestRecord = await IoTData.findOne(match).sort({ timestamp: -1 });
      
      return {
        success: true,
        stats: {
          totalRecords: totalCount,
          todayRecords: todayCount,
          lastUpdate: latestRecord ? latestRecord.timestamp : null
        }
      };
    } catch (error) {
      console.error('获取数据统计时发生错误:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = DataService; 