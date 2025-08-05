#!/bin/bash

# IoT数据服务器部署脚本
# 适用于Ubuntu/Debian系统

set -e

echo "🚀 开始部署IoT数据服务器..."

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查是否为root用户
if [[ $EUID -eq 0 ]]; then
   echo -e "${RED}错误: 请不要使用root用户运行此脚本${NC}"
   exit 1
fi

# 更新系统
echo -e "${YELLOW}📦 更新系统包...${NC}"
sudo apt-get update
sudo apt-get upgrade -y

# 安装Node.js
echo -e "${YELLOW}📦 安装Node.js...${NC}"
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    echo -e "${GREEN}✅ Node.js安装完成${NC}"
else
    echo -e "${GREEN}✅ Node.js已安装${NC}"
fi

# 安装MongoDB
echo -e "${YELLOW}📦 安装MongoDB...${NC}"
if ! command -v mongod &> /dev/null; then
    wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
    echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
    sudo apt-get update
    sudo apt-get install -y mongodb-org
    sudo systemctl start mongod
    sudo systemctl enable mongod
    echo -e "${GREEN}✅ MongoDB安装完成${NC}"
else
    echo -e "${GREEN}✅ MongoDB已安装${NC}"
fi

# 安装PM2
echo -e "${YELLOW}📦 安装PM2...${NC}"
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
    echo -e "${GREEN}✅ PM2安装完成${NC}"
else
    echo -e "${GREEN}✅ PM2已安装${NC}"
fi

# 创建应用目录
APP_DIR="/opt/iot-server"
echo -e "${YELLOW}📁 创建应用目录: $APP_DIR${NC}"
sudo mkdir -p $APP_DIR
sudo chown $USER:$USER $APP_DIR

# 复制项目文件
echo -e "${YELLOW}📋 复制项目文件...${NC}"
cp -r . $APP_DIR/
cd $APP_DIR

# 安装依赖
echo -e "${YELLOW}📦 安装项目依赖...${NC}"
npm install --production

# 配置环境变量
echo -e "${YELLOW}⚙️ 配置环境变量...${NC}"
if [ ! -f config.env ]; then
    echo -e "${RED}错误: 请先创建config.env文件${NC}"
    exit 1
fi

# 创建systemd服务文件
echo -e "${YELLOW}🔧 创建systemd服务...${NC}"
sudo tee /etc/systemd/system/iot-server.service > /dev/null <<EOF
[Unit]
Description=IoT Data Server
After=network.target mongod.service

[Service]
Type=simple
User=$USER
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

# 重新加载systemd
sudo systemctl daemon-reload

# 启动服务
echo -e "${YELLOW}🚀 启动服务...${NC}"
sudo systemctl enable iot-server
sudo systemctl start iot-server

# 检查服务状态
echo -e "${YELLOW}🔍 检查服务状态...${NC}"
sleep 5
if sudo systemctl is-active --quiet iot-server; then
    echo -e "${GREEN}✅ 服务启动成功${NC}"
else
    echo -e "${RED}❌ 服务启动失败${NC}"
    sudo systemctl status iot-server
    exit 1
fi

# 配置防火墙
echo -e "${YELLOW}🔥 配置防火墙...${NC}"
if command -v ufw &> /dev/null; then
    sudo ufw allow 3000/tcp
    echo -e "${GREEN}✅ 防火墙配置完成${NC}"
fi

# 创建日志目录
echo -e "${YELLOW}📝 创建日志目录...${NC}"
sudo mkdir -p /var/log/iot-server
sudo chown $USER:$USER /var/log/iot-server

# 显示部署信息
echo -e "${GREEN}🎉 部署完成！${NC}"
echo -e "${GREEN}📍 服务地址: http://$(hostname -I | awk '{print $1}'):3000${NC}"
echo -e "${GREEN}🔍 健康检查: http://$(hostname -I | awk '{print $1}'):3000/api/health${NC}"
echo -e "${GREEN}📊 API文档: http://$(hostname -I | awk '{print $1}'):3000${NC}"

# 显示服务管理命令
echo -e "${YELLOW}📋 服务管理命令:${NC}"
echo -e "  启动服务: sudo systemctl start iot-server"
echo -e "  停止服务: sudo systemctl stop iot-server"
echo -e "  重启服务: sudo systemctl restart iot-server"
echo -e "  查看状态: sudo systemctl status iot-server"
echo -e "  查看日志: sudo journalctl -u iot-server -f"

# 显示API测试命令
echo -e "${YELLOW}🧪 API测试命令:${NC}"
echo -e "  健康检查: curl http://localhost:3000/api/health"
echo -e "  获取最新数据: curl http://localhost:3000/api/latest"
echo -e "  获取统计信息: curl http://localhost:3000/api/stats"

echo -e "${GREEN}✅ 部署脚本执行完成！${NC}" 