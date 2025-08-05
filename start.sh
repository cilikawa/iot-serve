#!/bin/bash

# IoT数据服务器快速启动脚本

echo "🚀 启动IoT数据服务器..."

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 请先安装Node.js"
    exit 1
fi

# 检查MongoDB是否运行
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️ 警告: MongoDB未运行，尝试启动..."
    if command -v systemctl &> /dev/null; then
        sudo systemctl start mongod
    elif command -v brew &> /dev/null; then
        brew services start mongodb-community
    else
        echo "❌ 错误: 无法启动MongoDB，请手动启动"
        exit 1
    fi
fi

# 检查配置文件
if [ ! -f config.env ]; then
    echo "❌ 错误: 请先创建config.env文件"
    echo "请复制config.env.example并填入你的阿里云IoT配置"
    exit 1
fi

# 安装依赖
echo "📦 安装依赖..."
npm install

# 启动服务器
echo "🚀 启动服务器..."
npm start 