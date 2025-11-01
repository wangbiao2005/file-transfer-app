# 文件传输网站

这是一个简单的文件传输网站，允许用户上传文件并让其他人下载。

## 项目结构

```
file-transfer-app/
├── frontend/          # 前端 React 应用
├── backend/           # 后端 Express 服务
├── start-frontend.js  # 简化版前端启动脚本
├── start-backend.js   # 简化版后端启动脚本
└── README.md          # 说明文档
```

## 功能特性

- 文件上传（支持拖拽和点击选择）
- 文件列表展示
- 文件下载
- 支持任何格式的文件

## 运行项目

由于你的系统上有执行策略限制，我们提供了两种运行方式：

### 方式一：使用简化版本（推荐）

简化版本无需安装任何依赖，可以直接运行：

1. 启动后端服务：
   ```
   node start-backend.js
   ```

2. 启动前端应用（新终端窗口）：
   ```
   node start-frontend.js
   ```

3. 访问 http://localhost:3000

注意：简化版后端仅支持文件下载，不支持文件上传。如需完整的上传功能，请使用方式二。

### 方式二：使用完整版本

如果能够解决 npm 执行策略问题，可以使用完整版本以获得更好的开发体验。

#### 后端服务

1. 进入后端目录：
   ```
   cd backend
   ```

2. 安装依赖（如果 npm 可用）：
   ```
   npm install
   ```

3. 如果 npm 不可用，你需要手动下载以下依赖包并放到 node_modules 目录中：
   - express
   - cors
   - multer

4. 启动后端服务：
   ```
   node src/server.js
   ```

#### 前端应用

1. 进入前端目录：
   ```
   cd frontend
   ```

2. 安装依赖（如果 npm 可用）：
   ```
   npm install
   ```

3. 如果 npm 不可用，你需要手动下载以下依赖包并放到 node_modules 目录中：
   - react
   - react-dom
   - @vitejs/plugin-react
   - vite

4. 启动前端开发服务器：
   ```
   npx vite
   ```

   或者如果 npx 不可用：
   ```
   node node_modules/vite/bin/vite.js
   ```

## 使用说明

1. 启动后端服务（端口 3001）
2. 启动前端应用（端口 3000）
3. 访问 http://localhost:3000
4. 上传文件后，其他用户可以访问同一地址下载文件

## 注意事项

- 上传的文件存储在 `backend/uploads` 目录中
- 请确保 uploads 目录有写入权限
- 在生产环境中，建议添加文件类型检查和大小限制
- 简化版本不具备热重载等开发功能