const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

const app = express();
// 使用环境变量或默认值
const PORT = process.env.BACKEND_PORT || 3003;

// 配置 S3 客户端连接到 Sealos 对象存储
const s3Client = new S3Client({
  endpoint: process.env.S3_ENDPOINT || 'https://objectstorageapi.hzh.sealos.run',
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '4f82ff45',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'dmdrf7v4cr6969f9'
  },
  forcePathStyle: true
});

// 存储桶名称
const BUCKET_NAME = process.env.S3_BUCKET_NAME || '4f82ff45-test';

// 更全面的文件类型分类映射
const fileTypeCategories = {
  'images': ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp', '.tiff', '.ico'],
  'documents': ['.pdf', '.doc', '.docx', '.txt', '.rtf', '.odt', '.md', '.markdown'],
  'spreadsheets': ['.xls', '.xlsx', '.csv', '.ods'],
  'presentations': ['.ppt', '.pptx', '.odp'],
  'videos': ['.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv', '.webm', '.m4v'],
  'audio': ['.mp3', '.wav', '.flac', '.aac', '.ogg', '.wma', '.m4a'],
  'archives': ['.zip', '.rar', '.7z', '.tar', '.gz', '.bz2', '.xz'],
  'code': ['.js', '.ts', '.html', '.css', '.py', '.java', '.cpp', '.c', '.php', '.rb', '.go', '.json', '.xml', '.sql', '.sh', '.bat'],
  'executables': ['.exe', '.msi', '.app', '.apk', '.deb', '.rpm'],
  'fonts': ['.ttf', '.otf', '.woff', '.woff2', '.eot'],
  'others': [] // 其他文件类型
};

// 确保临时目录存在
const tempDir = path.join(__dirname, '../temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// 自定义文件名处理函数，解决中文文件名乱码问题
function handleChineseFilename(originalname) {
  let filename = originalname;
  
  console.log('原始文件名:', originalname);
  console.log('原始文件名编码:', Buffer.from(originalname).toString('hex'));
  
  // 方法1: 尝试解码（如果前端已编码）
  try {
    const decoded = decodeURIComponent(originalname);
    if (decoded !== originalname) {
      console.log('URL解码成功:', decoded);
      filename = decoded;
    }
  } catch (error) {
    console.log('URL解码失败:', error.message);
  }
  
  // 方法2: 检查是否是乱码（包含特殊字符模式）
  if (filename.includes('æ') || filename.includes('å') || filename.includes('ä') || filename.includes('³')) {
    console.log('检测到可能的乱码，尝试Buffer转换');
    try {
      const buffer = Buffer.from(originalname, 'latin1');
      const utf8Filename = buffer.toString('utf8');
      console.log('Buffer转换结果:', utf8Filename);
      filename = utf8Filename;
    } catch (e) {
      console.log('Buffer转换失败:', e.message);
    }
  }
  
  // 方法3: 如果还是乱码，使用原始名称+时间戳
  if (filename.includes('æ') || filename.includes('å') || filename.includes('ä') || filename.includes('³')) {
    console.log('仍然存在乱码，使用备用方案');
    try {
      const ext = path.extname(originalname);
      const name = path.basename(originalname, ext);
      filename = `${name}_${Date.now()}${ext}`;
    } catch (e) {
      console.log('备用方案失败:', e.message);
      filename = `file_${Date.now()}${path.extname(originalname)}`;
    }
  }
  
  // 清理文件名中的非法字符
  filename = filename.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
  
  console.log('最终文件名:', filename);
  return filename;
}

// 根据文件扩展名获取分类
function getFileCategory(filename) {
  const ext = path.extname(filename).toLowerCase();
  
  // 遍历所有分类查找匹配的扩展名
  for (const [category, extensions] of Object.entries(fileTypeCategories)) {
    if (extensions.includes(ext)) {
      return category;
    }
  }
  
  // 如果没有找到匹配的分类，根据扩展名长度决定分类方式
  if (ext) {
    // 使用扩展名作为分类（去除点号）
    return ext.substring(1);
  }
  
  return 'others'; // 默认分类
}

// 生成带分类前缀的文件路径
function generateFilePathWithCategory(filename) {
  const category = getFileCategory(filename);
  return `${category}/${filename}`;
}

// 中间件配置
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.json({ limit: '50mb' }));
app.use(cors());
app.use('/temp', express.static(tempDir));

// 配置 multer 用于处理文件上传到内存
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB限制
  }
});

// 普通文件上传接口（带自动分类）
app.post('/api/upload', upload.array('files'), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: '没有文件被上传' });
  }

  try {
    const uploadResults = [];
    
    for (const file of req.files) {
      const filename = handleChineseFilename(file.originalname);
      // 生成带分类前缀的文件路径
      const filePathWithCategory = generateFilePathWithCategory(filename);
      
      const params = {
        Bucket: BUCKET_NAME,
        Key: filePathWithCategory,
        Body: file.buffer,
        ContentType: file.mimetype
      };
      
      try {
        const command = new PutObjectCommand(params);
        await s3Client.send(command);
        
        uploadResults.push({
          name: filename,
          originalName: file.originalname,
          size: file.size,
          category: getFileCategory(filename),
          path: filePathWithCategory,
          message: '上传成功'
        });
        
        console.log(`文件上传成功: ${filePathWithCategory}`);
      } catch (error) {
        console.error(`文件上传失败 ${filePathWithCategory}:`, error);
        uploadResults.push({
          name: filename,
          originalName: file.originalname,
          size: file.size,
          category: getFileCategory(filename),
          message: '上传失败',
          error: error.message
        });
      }
    }
    
    res.json({ 
      message: '文件上传完成', 
      files: uploadResults
    });
  } catch (error) {
    console.error('上传过程中发生错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 分块上传初始化接口
app.post('/api/chunked-upload/init', (req, res) => {
  const { filename, totalChunks, fileSize } = req.body;
  const processedFilename = handleChineseFilename(filename);
  const category = getFileCategory(processedFilename);
  const uploadId = `${category}_${processedFilename}_${Date.now()}`;
  const uploadDir = path.join(tempDir, uploadId);
  
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  res.json({ 
    uploadId, 
    message: '上传初始化成功',
    processedFilename,
    category
  });
});

// 分块上传接口
app.post('/api/chunked-upload/chunk', upload.single('chunk'), (req, res) => {
  const { uploadId, chunkIndex } = req.body;
  const chunk = req.file;
  
  if (!chunk) {
    return res.status(400).json({ error: '没有接收到文件块' });
  }
  
  const chunkPath = path.join(tempDir, uploadId, `chunk_${chunkIndex}`);
  
  try {
    fs.writeFileSync(chunkPath, chunk.buffer);
    res.json({ message: `文件块 ${chunkIndex} 上传成功` });
  } catch (error) {
    console.error('保存文件块失败:', error);
    res.status(500).json({ error: '保存文件块失败' });
  }
});

// 分块上传完成接口
app.post('/api/chunked-upload/complete', async (req, res) => {
  const { uploadId, filename, totalChunks, category } = req.body;
  const uploadDir = path.join(tempDir, uploadId);
  const finalFilePath = path.join(tempDir, uploadId, 'final_file');
  
  try {
    // 合并所有文件块
    const writeStream = fs.createWriteStream(finalFilePath);
    
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(uploadDir, `chunk_${i}`);
      const chunkData = fs.readFileSync(chunkPath);
      writeStream.write(chunkData);
    }
    
    writeStream.end();
    
    // 等待文件写入完成
    writeStream.on('finish', async () => {
      // 读取合并后的文件
      const fileBuffer = fs.readFileSync(finalFilePath);
      
      // 生成带分类前缀的文件路径
      const filePathWithCategory = `${category}/${filename}`;
      
      // 上传到 Sealos 对象存储
      const params = {
        Bucket: BUCKET_NAME,
        Key: filePathWithCategory,
        Body: fileBuffer,
        ContentType: 'application/octet-stream'
      };
      
      try {
        const command = new PutObjectCommand(params);
        await s3Client.send(command);
        
        // 清理临时文件
        fs.rmSync(uploadDir, { recursive: true, force: true });
        
        res.json({ 
          message: '分块上传完成', 
          filename,
          category,
          path: filePathWithCategory,
          size: fileBuffer.length
        });
      } catch (error) {
        console.error('上传到对象存储失败:', error);
        res.status(500).json({ error: '上传到对象存储失败' });
      }
    });
    
    writeStream.on('error', (error) => {
      console.error('文件合并失败:', error);
      res.status(500).json({ error: '文件合并失败' });
    });
  } catch (error) {
    console.error('分块上传完成处理失败:', error);
    res.status(500).json({ error: '分块上传完成处理失败' });
  }
});

// 获取文件列表接口（支持分类）
app.get('/api/files', async (req, res) => {
  try {
    const params = {
      Bucket: BUCKET_NAME
    };
    
    const command = new ListObjectsCommand(params);
    const response = await s3Client.send(command);
    
    const files = (response.Contents || []).map(obj => {
      let displayName = obj.Key;
      if (obj.Key.includes('æ') || obj.Key.includes('å') || obj.Key.includes('ä') || obj.Key.includes('³')) {
        console.log('文件列表中检测到乱码:', obj.Key);
        try {
          const buffer = Buffer.from(obj.Key, 'latin1');
          displayName = buffer.toString('utf8');
          console.log('修复后的显示名称:', displayName);
        } catch (e) {
          console.log('显示名称修复失败:', e.message);
        }
      }
      
      // 从路径中提取文件名和分类
      const pathParts = displayName.split('/');
      const category = pathParts[0];
      const filename = pathParts.slice(1).join('/');
      
      return {
        name: filename || displayName,
        category: category,
        path: displayName,
        size: obj.Size,
        uploadDate: obj.LastModified
      };
    });
    
    res.json({ files });
  } catch (error) {
    console.error('获取文件列表失败:', error);
    res.status(500).json({ error: '获取文件列表失败' });
  }
});

// 获取分类列表接口
app.get('/api/categories', async (req, res) => {
  try {
    // 从对象存储中动态获取所有分类
    const params = {
      Bucket: BUCKET_NAME,
      Delimiter: '/'
    };
    
    const command = new ListObjectsCommand(params);
    const response = await s3Client.send(command);
    
    // 获取所有前缀（即分类）
    const categories = (response.CommonPrefixes || []).map(prefix => {
      // 去除末尾的斜杠
      return prefix.Prefix.replace(/\/$/, '');
    });
    
    res.json({ categories });
  } catch (error) {
    console.error('获取分类列表失败:', error);
    // 如果获取失败，返回预定义的分类
    res.json({ categories: ['images', 'documents', 'spreadsheets', 'presentations', 'videos', 'audio', 'archives', 'code', 'executables', 'fonts', 'others'] });
  }
});

// 获取指定分类的文件列表接口
app.get('/api/files/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    
    const params = {
      Bucket: BUCKET_NAME,
      Prefix: `${category}/`
    };
    
    const command = new ListObjectsCommand(params);
    const response = await s3Client.send(command);
    
    const files = (response.Contents || []).map(obj => {
      let displayName = obj.Key;
      if (obj.Key.includes('æ') || obj.Key.includes('å') || obj.Key.includes('ä') || obj.Key.includes('³')) {
        console.log('文件列表中检测到乱码:', obj.Key);
        try {
          const buffer = Buffer.from(obj.Key, 'latin1');
          displayName = buffer.toString('utf8');
          console.log('修复后的显示名称:', displayName);
        } catch (e) {
          console.log('显示名称修复失败:', e.message);
        }
      }
      
      // 从路径中提取文件名
      const filename = displayName.split('/').slice(1).join('/');
      
      return {
        name: filename,
        category: category,
        path: displayName,
        size: obj.Size,
        uploadDate: obj.LastModified
      };
    });
    
    res.json({ files });
  } catch (error) {
    console.error('获取分类文件列表失败:', error);
    res.status(500).json({ error: '获取分类文件列表失败' });
  }
});

// 文件下载接口
app.get('/api/download/:category/:filename', async (req, res) => {
  try {
    const { category, filename } = req.params;
    let decodedFilename = decodeURIComponent(filename);
    
    if (decodedFilename.includes('æ') || decodedFilename.includes('å') || decodedFilename.includes('ä') || decodedFilename.includes('³')) {
      console.log('下载请求中检测到乱码:', decodedFilename);
      try {
        const buffer = Buffer.from(decodedFilename, 'latin1');
        decodedFilename = buffer.toString('utf8');
        console.log('修复后的文件名:', decodedFilename);
      } catch (e) {
        console.log('文件名修复失败:', e.message);
      }
    }
    
    const filePath = `${category}/${decodedFilename}`;
    
    const params = {
      Bucket: BUCKET_NAME,
      Key: filePath
    };
    
    const command = new GetObjectCommand(params);
    const response = await s3Client.send(command);
    
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(decodedFilename)}`);
    res.setHeader('Content-Type', response.ContentType || 'application/octet-stream');
    
    response.Body.pipe(res);
  } catch (error) {
    console.error('文件下载失败:', error);
    if (error.name === 'NoSuchKey') {
      res.status(404).json({ error: '文件不存在' });
    } else {
      res.status(500).json({ error: '文件下载失败' });
    }
  }
});

// 文件删除接口
app.delete('/api/delete/:category/:filename', async (req, res) => {
  try {
    const { category, filename } = req.params;
    let decodedFilename = decodeURIComponent(filename);
    
    if (decodedFilename.includes('æ') || decodedFilename.includes('å') || decodedFilename.includes('ä') || decodedFilename.includes('³')) {
      console.log('删除请求中检测到乱码:', decodedFilename);
      try {
        const buffer = Buffer.from(decodedFilename, 'latin1');
        decodedFilename = buffer.toString('utf8');
        console.log('修复后的文件名:', decodedFilename);
      } catch (e) {
        console.log('文件名修复失败:', e.message);
      }
    }
    
    const filePath = `${category}/${decodedFilename}`;
    
    const params = {
      Bucket: BUCKET_NAME,
      Key: filePath
    };
    
    const command = new DeleteObjectCommand(params);
    await s3Client.send(command);
    
    res.json({ message: '文件删除成功' });
  } catch (error) {
    console.error('文件删除失败:', error);
    res.status(500).json({ error: '文件删除失败' });
  }
});

// 错误处理中间件
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: '文件大小超过限制' });
    }
  }
  console.error('服务器错误:', error);
  res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`Sealos 文件传输服务器运行在 http://localhost:${PORT}`);
  console.log(`存储桶名称: ${BUCKET_NAME}`);
});