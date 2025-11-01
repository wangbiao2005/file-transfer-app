// 简化的后端启动脚本
// 这个脚本可以直接运行，无需 npm install

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3001;

// 简单的文件服务器实现
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  
  // 处理 CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // 处理预检请求
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  // 文件上传接口 (简化版)
  if (pathname === '/api/upload' && req.method === 'POST') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: '文件上传功能在简化版本中不可用，请使用完整版本' }));
    return;
  }
  
  // 获取文件列表接口
  if (pathname === '/api/files' && req.method === 'GET') {
    const uploadsDir = path.join(__dirname, 'backend', 'uploads');
    
    // 检查 uploads 目录是否存在
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    fs.readdir(uploadsDir, (err, files) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: '读取文件列表失败' }));
        return;
      }
      
      // 获取每个文件的信息
      const fileInfoPromises = files.map(filename => {
        return new Promise((resolve, reject) => {
          const filePath = path.join(uploadsDir, filename);
          fs.stat(filePath, (err, stats) => {
            if (err) {
              reject(err);
            } else {
              resolve({
                name: filename,
                size: stats.size,
                uploadDate: stats.mtime
              });
            }
          });
        });
      });
      
      Promise.all(fileInfoPromises)
        .then(filesInfo => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ files: filesInfo }));
        })
        .catch(error => {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: '获取文件信息失败' }));
        });
    });
    return;
  }
  
  // 文件下载接口
  if (pathname.startsWith('/api/download/') && req.method === 'GET') {
    const filename = pathname.split('/').pop();
    const filePath = path.join(__dirname, 'backend', 'uploads', filename);
    
    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '文件不存在' }));
      return;
    }
    
    // 设置下载响应头
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    
    // 创建可读流并管道到响应
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
    
    fileStream.on('error', () => {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '文件读取失败' }));
    });
    
    return;
  }
  
  // 默认响应
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: '接口不存在' }));
});

server.listen(PORT, () => {
  console.log(`简化版文件传输服务器运行在 http://localhost:${PORT}`);
  console.log('注意：此版本仅支持文件下载，不支持文件上传');
  console.log('如需完整的上传功能，请解决 npm 执行策略问题后使用完整版本');
});