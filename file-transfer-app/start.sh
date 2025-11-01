#!/bin/bash

# 启动后端服务
echo "启动后端服务..."
cd backend
node src/sealos-server.js &
BACKEND_PID=$!
cd ..

# 等待后端服务启动
sleep 5

# 启动前端服务
echo "启动前端服务..."
cd frontend
node node_modules/vite/bin/vite.js &
FRONTEND_PID=$!
cd ..

echo "服务已启动:"
echo "后端服务 PID: $BACKEND_PID"
echo "前端服务 PID: $FRONTEND_PID"
echo "按 Ctrl+C 停止服务"

# 等待任意一个进程结束
wait -n

# 终止所有后台进程
kill $BACKEND_PID $FRONTEND_PID