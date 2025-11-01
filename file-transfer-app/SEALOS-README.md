# Sealos 对象存储版本文件传输网站

这个版本的文件传输网站使用 Sealos 对象存储作为后端存储，而不是本地文件系统。

## 配置信息

根据你的 Sealos 环境，我们已经配置了以下信息：

```javascript
const s3Client = new S3Client({
  endpoint: 'https://objectstorageapi.hzh.sealos.run', // 外部访问端点
  region: 'us-east-1', // 默认区域
  credentials: {
    accessKeyId: 'ccdbd0f1bb5bbb38', // 访问密钥
    secretAccessKey: '8jzk8n5jz8bj2tm7' // 秘密密钥
  },
  forcePathStyle: true
});

const BUCKET_NAME = '4f82ff45-test'; // 存储桶名称
```

## 功能特性

1. **文件上传**：支持多文件上传到 Sealos 对象存储
2. **文件列表**：显示存储桶中的所有文件
3. **文件下载**：从对象存储下载文件到本地
4. **文件删除**：从对象存储删除文件
5. **拖拽上传**：支持拖拽文件上传
6. **上传结果反馈**：显示每个文件的上传状态

## 运行项目

### 安装依赖

```bash
# 后端
cd backend
npm install

# 前端
cd frontend
npm install
```

### 启动服务

```bash
# 启动后端服务
cd backend
node src/sealos-server.js

# 启动前端应用（新终端窗口）
cd frontend
npm run dev
```

## API 接口

- `POST /api/upload` - 上传文件
- `GET /api/files` - 获取文件列表
- `GET /api/download/:filename` - 下载文件
- `DELETE /api/delete/:filename` - 删除文件

## 注意事项

1. 确保网络可以访问 Sealos 对象存储端点
2. 文件直接存储在云端，不占用本地存储空间
3. 支持大文件上传（最大50MB）
4. 支持中文文件名
5. 提供完整的上传结果反馈