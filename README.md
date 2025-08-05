# IoT数据服务器

这是一个用于实时获取阿里云IoT平台数据的Node.js服务器，支持定时获取数据、存储到MongoDB数据库，并提供RESTful API接口。

## 功能特性

- 🔄 **定时数据获取**: 自动从阿里云IoT平台获取设备数据
- 💾 **数据存储**: 将历史数据存储到MongoDB数据库
- 🌐 **RESTful API**: 提供完整的API接口供外部调用
- 📊 **数据统计**: 支持数据统计和历史查询
- 🛡️ **安全防护**: 包含限流、CORS、安全头等防护措施
- ⚡ **高性能**: 支持批量数据插入和索引优化

## 系统要求

- Node.js 16+ 
- MongoDB 4.4+
- 阿里云IoT平台账号和配置

## 快速开始

### 1. 安装依赖

```bash
cd iot-server
npm install
```

### 2. 配置环境变量

复制并编辑配置文件：

```bash
cp config.env.example config.env
```

编辑 `config.env` 文件，填入你的阿里云IoT配置：

```env
# 阿里云IoT配置
ALIYUN_ACCESS_KEY_ID=你的AccessKeyId
ALIYUN_ACCESS_KEY_SECRET=你的AccessKeySecret
ALIYUN_ENDPOINT=iot.cn-shanghai.aliyuncs.com
ALIYUN_VERSION=2018-01-20
ALIYUN_PRODUCT_KEY=你的产品密钥
ALIYUN_DEVICE_NAME=你的设备名称

# 服务器配置
PORT=3000
NODE_ENV=production

# MongoDB配置
MONGODB_URI=mongodb://localhost:27017/iot_data

# 数据获取间隔（秒）
DATA_FETCH_INTERVAL=30
```

### 3. 启动MongoDB

确保MongoDB服务正在运行：

```bash
# Ubuntu/Debian
sudo systemctl start mongod

# macOS
brew services start mongodb-community

# Windows
net start MongoDB
```

### 4. 启动服务器

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

服务器将在 `http://localhost:3000` 启动。

## API接口文档

### 基础接口

#### 健康检查
```http
GET /api/health
```

#### 获取最新数据
```http
GET /api/latest?deviceName=smart
```

#### 获取历史数据
```http
GET /api/history/:identifier?deviceName=smart&limit=100
```

#### 获取药品剂量
```http
GET /api/medicine/:index?deviceName=smart
```

#### 获取数据统计
```http
GET /api/stats?deviceName=smart
```

#### 手动触发数据获取
```http
POST /api/fetch
```

#### 获取所有数据标识符
```http
GET /api/identifiers?deviceName=smart
```

### 响应格式

所有API都返回JSON格式的响应：

```json
{
  "success": true,
  "data": [...],
  "message": "操作成功"
}
```

## 部署到云服务器

### 1. 准备云服务器

推荐使用以下云服务器：
- 阿里云ECS
- 腾讯云CVM
- AWS EC2
- 华为云ECS

### 2. 安装Node.js和MongoDB

```bash
# 安装Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 3. 部署应用

```bash
# 克隆项目
git clone <your-repo-url>
cd iot-server

# 安装依赖
npm install

# 配置环境变量
cp config.env.example config.env
# 编辑config.env文件

# 启动服务
npm start
```

### 4. 使用PM2管理进程

```bash
# 安装PM2
npm install -g pm2

# 启动应用
pm2 start server.js --name "iot-server"

# 设置开机自启
pm2 startup
pm2 save
```

### 5. 配置Nginx反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 监控和维护

### 日志查看

```bash
# 查看应用日志
pm2 logs iot-server

# 查看MongoDB日志
sudo tail -f /var/log/mongodb/mongod.log
```

### 数据库维护

```bash
# 连接MongoDB
mongo iot_data

# 查看数据统计
db.iotdatas.aggregate([
  { $group: { _id: null, total: { $sum: 1 } } }
])

# 清理旧数据（保留最近30天）
db.iotdatas.deleteMany({
  timestamp: { $lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
})
```

### 性能优化

1. **数据库索引**: 已自动创建复合索引
2. **连接池**: MongoDB连接池已配置
3. **批量插入**: 使用批量插入提高性能
4. **限流保护**: API限流防止过载

## 故障排除

### 常见问题

1. **MongoDB连接失败**
   - 检查MongoDB服务是否运行
   - 确认连接字符串正确
   - 检查防火墙设置

2. **阿里云IoT API调用失败**
   - 验证AccessKey配置
   - 检查网络连接
   - 确认设备在线状态

3. **API响应慢**
   - 检查数据库索引
   - 优化查询条件
   - 考虑增加服务器资源

### 调试模式

```bash
# 启用调试日志
NODE_ENV=development npm start
```

## 安全建议

1. **环境变量**: 不要在代码中硬编码敏感信息
2. **防火墙**: 只开放必要的端口
3. **HTTPS**: 生产环境使用HTTPS
4. **定期备份**: 定期备份MongoDB数据
5. **监控告警**: 设置服务器监控和告警

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！ 