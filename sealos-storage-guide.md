# 使用 Sealos 对象存储的指南

## 什么是 Sealos 对象存储？

Sealos 对象存储是基于 Kubernetes 构建的对象存储服务，提供类似 S3 的 API 接口，可以用来存储和管理文件。

## 配置对象存储桶

你已经创建了对象存储桶：
```yaml
apiVersion: objectstorage.sealos.io/v1
kind: ObjectStorageBucket
metadata:
  name: test
  namespace: ns-4f82ff45
spec:
  policy: private
```

## 修改后端代码使用 Sealos 对象存储

要将文件上传到 Sealos 对象存储而不是本地文件夹，你需要：

1. 安装对象存储客户端库：
```bash
npm install @aws-sdk/client-s3
```

2. 修改后端代码：
```javascript
const { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsCommand } = require('@aws-sdk/client-s3');

// 配置 S3 客户端连接到 Sealos 对象存储
const s3Client = new S3Client({
  endpoint: process.env.S3_ENDPOINT, // Sealos 提供的 S3 兼容端点
  region: 'us-east-1', // 默认区域
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY
  },
  forcePathStyle: true
});

// 上传文件到对象存储
async function uploadFileToS3(fileBuffer, filename, mimetype) {
  const params = {
    Bucket: 'test', // 你的存储桶名称
    Key: filename,
    Body: fileBuffer,
    ContentType: mimetype
  };
  
  try {
    const command = new PutObjectCommand(params);
    const response = await s3Client.send(command);
    return { success: true, key: filename };
  } catch (error) {
    console.error('上传文件到 S3 失败:', error);
    return { success: false, error: error.message };
  }
}

// 从对象存储获取文件列表
async function listFilesFromS3() {
  const params = {
    Bucket: 'test'
  };
  
  try {
    const command = new ListObjectsCommand(params);
    const response = await s3Client.send(command);
    return response.Contents || [];
  } catch (error) {
    console.error('获取文件列表失败:', error);
    return [];
  }
}

// 从对象存储下载文件
async function downloadFileFromS3(filename) {
  const params = {
    Bucket: 'test',
    Key: filename
  };
  
  try {
    const command = new GetObjectCommand(params);
    const response = await s3Client.send(command);
    return response.Body;
  } catch (error) {
    console.error('下载文件失败:', error);
    return null;
  }
}
```

## 环境变量配置

你需要设置以下环境变量：
```bash
S3_ENDPOINT=your-sealos-s3-endpoint
S3_ACCESS_KEY_ID=your-access-key
S3_SECRET_ACCESS_KEY=your-secret-key
```

## 注意事项

1. Sealos 会为每个应用提供 S3 兼容的端点和凭证
2. 你需要根据实际的 Sealos 环境配置正确的端点和凭证
3. 对象存储的 API 与 AWS S3 兼容，可以使用 AWS SDK 进行操作