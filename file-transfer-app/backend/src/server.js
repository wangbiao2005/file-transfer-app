const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3002;

// 中间件配置，确保正确的字符编码
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.json({ limit: '50mb' }));
app.use(cors());

// 确保上传目录存在
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// 静态文件服务 - 修复路径
app.use('/uploads', express.static(uploadsDir));

// 自定义文件名处理函数
function handleChineseFilename(originalname) {
  let filename = originalname;
  
  // 记录原始文件名用于调试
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
      // 尝试将Latin1编码的字符串转换为UTF-8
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
      // 最后的备选方案
      filename = `file_${Date.now()}${path.extname(originalname)}`;
    }
  }
  
  // 清理文件名中的非法字符
  filename = filename.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
  
  console.log('最终文件名:', filename);
  return filename;
}

// 改进的 multer 配置，更好处理中文文件名
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const filename = handleChineseFilename(file.originalname);
    cb(null, filename);
  }
});

const upload = multer({ 
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB限制
  }
});

// 文件上传接口
app.post('/api/upload', upload.array('files'), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: '没有文件被上传' });
  }

  console.log('文件上传成功:', req.files.map(f => ({
    original: f.originalname,
    saved: f.filename,
    size: f.size
  })));
  
  res.json({ 
    message: '文件上传成功', 
    files: req.files.map(f => ({
      name: f.filename,
      originalName: f.originalname,
      size: f.size,
      url: `/uploads/${f.filename}`
    }))
  });
});

// 获取文件列表接口
app.get('/api/files', (req, res) => {
  fs.readdir(uploadsDir, (err, files) => {
    if (err) {
      console.error('读取文件列表失败:', err);
      return res.status(500).json({ error: '读取文件列表失败' });
    }

    // 过滤掉隐藏文件，只返回普通文件
    const validFiles = files.filter(file => {
      return !file.startsWith('.') && fs.statSync(path.join(uploadsDir, file)).isFile();
    });

    const fileInfoPromises = validFiles.map(filename => {
      return new Promise((resolve) => {
        const filePath = path.join(uploadsDir, filename);
        fs.stat(filePath, (err, stats) => {
          if (err) {
            resolve(null);
          } else {
            // 在返回给前端之前再次检查文件名
            let displayName = filename;
            if (filename.includes('æ') || filename.includes('å') || filename.includes('ä') || filename.includes('³')) {
              console.log('文件列表中检测到乱码:', filename);
              // 尝试修复显示名称
              try {
                const buffer = Buffer.from(filename, 'latin1');
                displayName = buffer.toString('utf8');
                console.log('修复后的显示名称:', displayName);
              } catch (e) {
                console.log('显示名称修复失败:', e.message);
              }
            }
            
            resolve({
              name: displayName,
              size: stats.size,
              uploadDate: stats.mtime,
              url: `/uploads/${filename}`
            });
          }
        });
      });
    });

    Promise.all(fileInfoPromises)
      .then(filesInfo => {
        // 过滤掉null结果
        const validFilesInfo = filesInfo.filter(info => info !== null);
        res.json({ files: validFilesInfo });
      })
      .catch(error => {
        console.error('获取文件信息失败:', error);
        res.status(500).json({ error: '获取文件信息失败' });
      });
  });
});

// 安全的文件下载接口
app.get('/api/download/:filename', (req, res) => {
  // 安全地处理文件名，防止路径遍历
  let filename = req.params.filename;
  
  // 移除路径遍历字符
  filename = filename.replace(/\.\./g, '').replace(/\//g, '');
  filename = path.basename(filename); // 确保只是文件名，不含路径
  
  const filePath = path.join(uploadsDir, filename);

  // 检查文件是否存在且是普通文件（不是目录）
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    return res.status(404).json({ error: '文件不存在' });
  }

  // 安全地设置下载头
  const safeFilename = encodeURIComponent(filename);
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${safeFilename}`);
  res.setHeader('Content-Type', 'application/octet-stream');

  // 使用stream安全发送文件
  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);
  
  fileStream.on('error', (error) => {
    console.error('文件下载错误:', error);
    res.status(500).json({ error: '文件下载失败' });
  });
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
  console.log(`文件传输服务器运行在 http://localhost:${PORT}`);
  console.log(`上传目录: ${uploadsDir}`);
});