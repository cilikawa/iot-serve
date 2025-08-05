# 项目结构说明

```
iot-server/
├── 📁 models/                 # 数据模型
│   └── IoTData.js            # IoT数据MongoDB模型
├── 📁 routes/                 # API路由
│   └── api.js                # RESTful API路由
├── 📁 services/               # 业务逻辑服务
│   ├── aliyunIoTService.js   # 阿里云IoT服务
│   └── dataService.js        # 数据服务
├── 📄 server.js              # 主服务器文件
├── 📄 package.json           # 项目依赖配置
├── 📄 config.env             # 环境配置文件
├── 📄 config.env.example     # 配置文件示例
├── 📄 README.md              # 项目文档
├── 📄 deploy.sh              # 部署脚本
├── 📄 start.sh               # 快速启动脚本
├── 📄 test-api.js            # API测试脚本
├── 📄 Dockerfile             # Docker镜像配置
├── 📄 docker-compose.yml     # Docker Compose配置
├── 📄 nginx.conf             # Nginx反向代理配置
└── 📄 PROJECT_STRUCTURE.md   # 项目结构说明
```

## 核心文件说明

### 1. 服务器核心
- **`server.js`**: 主服务器文件，包含Express服务器、MongoDB连接、定时任务
- **`package.json`**: 项目依赖和脚本配置

### 2. 数据模型
- **`models/IoTData.js`**: MongoDB数据模型，定义了IoT数据的存储结构和方法

### 3. API路由
- **`routes/api.js`**: RESTful API路由，提供所有HTTP接口

### 4. 业务服务
- **`services/aliyunIoTService.js`**: 阿里云IoT API调用服务（从Dart代码转换）
- **`services/dataService.js`**: 数据处理和存储服务

### 5. 配置文件
- **`config.env`**: 环境配置文件（需要根据实际情况修改）
- **`config.env.example`**: 配置文件示例

### 6. 部署相关
- **`deploy.sh`**: 自动化部署脚本
- **`start.sh`**: 快速启动脚本
- **`Dockerfile`**: Docker容器配置
- **`docker-compose.yml`**: Docker Compose编排配置
- **`nginx.conf`**: Nginx反向代理配置

### 7. 测试和文档
- **`test-api.js`**: API功能测试脚本
- **`README.md`**: 详细的项目文档

## 技术栈

- **后端框架**: Node.js + Express
- **数据库**: MongoDB + Mongoose
- **定时任务**: node-cron
- **HTTP客户端**: axios
- **安全防护**: helmet, express-rate-limit
- **容器化**: Docker + Docker Compose
- **反向代理**: Nginx

## 主要功能模块

1. **数据获取模块**: 定时从阿里云IoT平台获取设备数据
2. **数据存储模块**: 将数据存储到MongoDB数据库
3. **API接口模块**: 提供RESTful API供外部调用
4. **监控模块**: 健康检查和日志记录
5. **安全模块**: 限流、CORS、安全头等防护措施

## 部署方式

1. **传统部署**: 使用 `deploy.sh` 脚本
2. **Docker部署**: 使用 `docker-compose.yml`
3. **手动部署**: 按照README文档步骤

## 开发流程

1. 配置环境变量 (`config.env`)
2. 安装依赖 (`npm install`)
3. 启动MongoDB
4. 启动服务器 (`npm start`)
5. 测试API (`node test-api.js`) 