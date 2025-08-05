const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const cron = require('node-cron');
require('dotenv').config({ path: './config.env' });

const apiRoutes = require('./routes/api');
const DataService = require('./services/dataService');

const app = express();
const PORT = process.env.PORT || 3000;

// 创建数据服务实例
const dataService = new DataService();

// 中间件配置
app.use(helmet()); // 安全头
app.use(cors()); // CORS支持
app.use(express.json({ limit: '10mb' })); // JSON解析
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 请求日志中间件
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// 连接MongoDB
async function connectToDatabase() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/iot_data';
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB连接成功');
  } catch (error) {
    console.error('❌ MongoDB连接失败:', error);
    process.exit(1);
  }
}

// 启动定时任务
function startCronJobs() {
  const interval = parseInt(process.env.DATA_FETCH_INTERVAL) || 30;
  
  // 每30秒获取一次数据
  cron.schedule(`*/${interval} * * * * *`, async () => {
    console.log(`🔄 开始定时获取IoT数据 - ${new Date().toISOString()}`);
    try {
      const result = await dataService.fetchAndStoreData();
      if (result.success) {
        console.log(`✅ 定时任务完成 - 获取到 ${result.dataCount} 条数据，耗时 ${result.executionTime}ms`);
      } else {
        console.log(`⚠️ 定时任务完成 - ${result.message || result.error}`);
      }
    } catch (error) {
      console.error('❌ 定时任务执行失败:', error);
    }
  });
  
  console.log(`⏰ 定时任务已启动，每 ${interval} 秒获取一次数据`);
}

// API路由
app.use('/api', apiRoutes);

// 根路径
app.get('/', (req, res) => {
  res.json({
    message: 'IoT数据服务器运行中',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: 'GET /api/health',
      latest: 'GET /api/latest',
      history: 'GET /api/history/:identifier',
      medicine: 'GET /api/medicine/:index',
      stats: 'GET /api/stats',
      fetch: 'POST /api/fetch',
      identifiers: 'GET /api/identifiers'
    }
  });
});

// 全局错误处理
app.use((error, req, res, next) => {
  console.error('服务器错误:', error);
  res.status(500).json({
    success: false,
    error: '服务器内部错误',
    message: process.env.NODE_ENV === 'development' ? error.message : '请稍后重试'
  });
});

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: '接口不存在',
    message: '请检查API路径是否正确'
  });
});

// 优雅关闭
process.on('SIGTERM', async () => {
  console.log('收到SIGTERM信号，正在关闭服务器...');
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('收到SIGINT信号，正在关闭服务器...');
  await mongoose.connection.close();
  process.exit(0);
});

// 启动服务器
async function startServer() {
  try {
    // 连接数据库
    await connectToDatabase();
    
    // 启动定时任务
    startCronJobs();
    
    // 启动服务器
    app.listen(PORT, () => {
      console.log(`🚀 服务器启动成功`);
      console.log(`📍 服务地址: http://localhost:${PORT}`);
      console.log(`📊 API文档: http://localhost:${PORT}/api`);
      console.log(`🔍 健康检查: http://localhost:${PORT}/api/health`);
      console.log(`⏰ 数据获取间隔: ${process.env.DATA_FETCH_INTERVAL || 30} 秒`);
    });
    
    // 启动后立即执行一次数据获取
    setTimeout(async () => {
      console.log('🔄 启动后首次数据获取...');
      try {
        const result = await dataService.fetchAndStoreData();
        if (result.success) {
          console.log(`✅ 启动后首次数据获取完成 - 获取到 ${result.dataCount} 条数据`);
        } else {
          console.log(`⚠️ 启动后首次数据获取完成 - ${result.message || result.error}`);
        }
      } catch (error) {
        console.error('❌ 启动后首次数据获取失败:', error);
      }
    }, 5000); // 5秒后执行
    
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
}

// 启动服务器
startServer(); 