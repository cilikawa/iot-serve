const express = require('express');
const rateLimit = require('express-rate-limit');
const DataService = require('../services/dataService');

const router = express.Router();
const dataService = new DataService();

// 创建限流器
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15分钟
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // 限制每个IP 15分钟内最多100次请求
  message: {
    error: '请求过于频繁，请稍后再试',
    retryAfter: Math.ceil((parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000) / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// 应用限流中间件
router.use(limiter);

// 健康检查接口
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'IoT Data Server',
    version: '1.0.0'
  });
});

// 获取最新数据
router.get('/latest', async (req, res) => {
  try {
    const { deviceName } = req.query;
    const result = await dataService.getLatestData(deviceName);
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data,
        timestamp: result.timestamp,
        message: '获取最新数据成功'
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.error || '获取最新数据失败'
      });
    }
  } catch (error) {
    console.error('API错误 - 获取最新数据:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 获取历史数据
router.get('/history/:identifier', async (req, res) => {
  try {
    const { identifier } = req.params;
    const { deviceName, limit = 100 } = req.query;
    
    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: '缺少必要的参数: identifier'
      });
    }

    const result = await dataService.getHistoryData(identifier, deviceName, parseInt(limit));
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data,
        identifier: result.identifier,
        limit: result.limit,
        message: '获取历史数据成功'
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.error || '获取历史数据失败'
      });
    }
  } catch (error) {
    console.error('API错误 - 获取历史数据:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 获取药品剂量数据
router.get('/medicine/:index', async (req, res) => {
  try {
    const { index } = req.params;
    const { deviceName } = req.query;
    
    if (!index || isNaN(parseInt(index))) {
      return res.status(400).json({
        success: false,
        error: '缺少必要的参数: index (必须是数字)'
      });
    }

    const result = await dataService.getMedicineDose(parseInt(index), deviceName);
    
    if (result.success) {
      res.json({
        success: true,
        medicineIndex: result.medicineIndex,
        dose: result.dose,
        timestamp: result.timestamp,
        message: '获取药品剂量数据成功'
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.error || result.message || '获取药品剂量数据失败'
      });
    }
  } catch (error) {
    console.error('API错误 - 获取药品剂量:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 获取数据统计信息
router.get('/stats', async (req, res) => {
  try {
    const { deviceName } = req.query;
    const result = await dataService.getDataStats(deviceName);
    
    if (result.success) {
      res.json({
        success: true,
        stats: result.stats,
        message: '获取统计信息成功'
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error || '获取统计信息失败'
      });
    }
  } catch (error) {
    console.error('API错误 - 获取统计信息:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 手动触发数据获取
router.post('/fetch', async (req, res) => {
  try {
    const result = await dataService.fetchAndStoreData();
    
    if (result.success) {
      res.json({
        success: true,
        dataCount: result.dataCount,
        executionTime: result.executionTime,
        message: '数据获取成功'
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error || result.message || '数据获取失败'
      });
    }
  } catch (error) {
    console.error('API错误 - 手动获取数据:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 获取所有可用的数据标识符
router.get('/identifiers', async (req, res) => {
  try {
    const { deviceName } = req.query;
    const result = await dataService.getLatestData(deviceName);
    
    if (result.success) {
      const identifiers = result.data.map(item => ({
        identifier: item.identifier,
        dataType: item.dataType,
        lastValue: item.value,
        lastUpdate: item.timestamp
      }));
      
      res.json({
        success: true,
        identifiers: identifiers,
        count: identifiers.length,
        message: '获取数据标识符成功'
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.error || '获取数据标识符失败'
      });
    }
  } catch (error) {
    console.error('API错误 - 获取数据标识符:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 404处理
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: '接口不存在',
    availableEndpoints: [
      'GET /api/health',
      'GET /api/latest',
      'GET /api/history/:identifier',
      'GET /api/medicine/:index',
      'GET /api/stats',
      'POST /api/fetch',
      'GET /api/identifiers'
    ]
  });
});

module.exports = router; 