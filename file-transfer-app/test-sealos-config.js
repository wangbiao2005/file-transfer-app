// 测试 Sealos 配置的脚本
const { S3Client, ListObjectsCommand } = require('@aws-sdk/client-s3');

// 配置 S3 客户端连接到 Sealos 对象存储
const s3Client = new S3Client({
  endpoint: 'https://objectstorageapi.hzh.sealos.run', // 外部访问端点
  region: 'us-east-1', // 默认区域
  credentials: {
    accessKeyId: 'ccdbd0f1bb5bbb38', // 访问密钥
    secretAccessKey: '8jzk8n5jz8bj2tm7' // 秘密密钥
  },
  forcePathStyle: true // 必须设置为 true
});

// 存储桶名称
const BUCKET_NAME = '4f82ff45-test';

async function testConnection() {
  console.log('测试 Sealos 对象存储连接...');
  console.log('端点:', 'https://objectstorageapi.hzh.sealos.run');
  console.log('存储桶:', BUCKET_NAME);
  
  try {
    const params = {
      Bucket: BUCKET_NAME
    };
    
    const command = new ListObjectsCommand(params);
    const response = await s3Client.send(command);
    
    console.log('✓ 连接成功!');
    console.log('文件数量:', (response.Contents || []).length);
    
    if (response.Contents && response.Contents.length > 0) {
      console.log('\n文件列表:');
      response.Contents.forEach(obj => {
        console.log(`  - ${obj.Key} (${obj.Size} bytes)`);
      });
    }
  } catch (error) {
    console.error('✗ 连接失败:', error.message);
    console.error('错误代码:', error.name);
  }
}

testConnection();