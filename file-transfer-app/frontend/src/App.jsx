import React, { useState, useRef, useEffect } from 'react';
import './index.css';

function App() {
  const [files, setFiles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState([]);
  const [chunkedUploading, setChunkedUploading] = useState(false);
  const [chunkedUploadProgress, setChunkedUploadProgress] = useState(0);
  const fileInputRef = useRef(null);
  const filesSectionRef = useRef(null);

  // 获取文件列表
  const fetchFiles = async () => {
    try {
      let response;
      if (selectedCategory === 'all') {
        response = await fetch('/api/files');
      } else {
        response = await fetch(`/api/files/category/${selectedCategory}`);
      }
      
      const data = await response.json();
      setFiles(data.files || []);
    } catch (error) {
      console.error('获取文件列表失败:', error);
    }
  };

  // 获取分类列表
  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();
      setCategories(['all', ...data.categories]);
    } catch (error) {
      console.error('获取分类列表失败:', error);
    }
  };

  // 组件加载时获取文件列表和分类列表
  useEffect(() => {
    fetchCategories();
    fetchFiles();
  }, [selectedCategory]);

  // 处理文件选择
  const handleFileSelect = (event) => {
    const selectedFiles = Array.from(event.target.files);
    // 对于大文件使用分块上传
    selectedFiles.forEach(file => {
      if (file.size > 10 * 1024 * 1024) { // 大于10MB的文件使用分块上传
        uploadFileInChunks(file);
      } else {
        uploadFiles([file]);
      }
    });
  };

  // 处理拖拽事件
  const handleDragOver = (event) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(event.dataTransfer.files);
    // 对于大文件使用分块上传
    droppedFiles.forEach(file => {
      if (file.size > 10 * 1024 * 1024) { // 大于10MB的文件使用分块上传
        uploadFileInChunks(file);
      } else {
        uploadFiles([file]);
      }
    });
  };

  // 普通文件上传
  const uploadFiles = async (filesToUpload) => {
    setUploading(true);
    setUploadResults([]);
    const formData = new FormData();
    
    filesToUpload.forEach(file => {
      formData.append('files', file);
    });

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      
      if (response.ok) {
        setUploadResults(result.files || []);
        await fetchFiles();
        setTimeout(() => {
          if (filesSectionRef.current) {
            filesSectionRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      } else {
        console.error('上传失败:', result.error);
        setUploadResults([{ name: '上传失败', message: result.error }]);
      }
    } catch (error) {
      console.error('上传出错:', error);
      setUploadResults([{ name: '网络错误', message: '无法连接到服务器' }]);
    } finally {
      setUploading(false);
    }
  };

  // 分块上传文件
  const uploadFileInChunks = async (file) => {
    setChunkedUploading(true);
    setChunkedUploadProgress(0);
    setUploadResults([]);

    try {
      const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB per chunk
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      
      // 初始化分块上传
      const initResponse = await fetch('/api/chunked-upload/init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filename: file.name,
          totalChunks,
          fileSize: file.size
        })
      });

      const initResult = await initResponse.json();
      if (!initResponse.ok) {
        throw new Error(initResult.error || '初始化上传失败');
      }

      const { uploadId, processedFilename, category } = initResult;

      // 逐个上传文件块
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('chunk', chunk);
        formData.append('uploadId', uploadId);
        formData.append('chunkIndex', i);

        const chunkResponse = await fetch('/api/chunked-upload/chunk', {
          method: 'POST',
          body: formData
        });

        if (!chunkResponse.ok) {
          const errorResult = await chunkResponse.json();
          throw new Error(errorResult.error || `上传文件块 ${i} 失败`);
        }

        // 更新进度
        const progress = Math.round(((i + 1) / totalChunks) * 100);
        setChunkedUploadProgress(progress);
      }

      // 完成分块上传
      const completeResponse = await fetch('/api/chunked-upload/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uploadId,
          filename: processedFilename,
          totalChunks,
          category
        })
      });

      const completeResult = await completeResponse.json();
      if (!completeResponse.ok) {
        throw new Error(completeResult.error || '完成上传失败');
      }

      // 显示上传结果
      setUploadResults([{
        name: processedFilename,
        size: file.size,
        category: completeResult.category,
        message: '分块上传成功'
      }]);

      // 刷新文件列表
      await fetchFiles();
      setTimeout(() => {
        if (filesSectionRef.current) {
          filesSectionRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);

    } catch (error) {
      console.error('分块上传出错:', error);
      setUploadResults([{ name: '分块上传失败', message: error.message }]);
    } finally {
      setChunkedUploading(false);
      setChunkedUploadProgress(0);
    }
  };

  // 下载文件
  const downloadFile = (category, filename) => {
    const encodedFilename = encodeURIComponent(filename);
    window.location.href = `/api/download/${category}/${encodedFilename}`;
  };

  // 删除文件
  const deleteFile = async (category, filename) => {
    if (window.confirm(`确定要删除文件 "${filename}" 吗？`)) {
      try {
        const response = await fetch(`/api/delete/${category}/${encodeURIComponent(filename)}`, {
          method: 'DELETE'
        });
        
        if (response.ok) {
          await fetchFiles();
        } else {
          const result = await response.json();
          alert(`删除失败: ${result.error}`);
        }
      } catch (error) {
        console.error('删除出错:', error);
        alert('删除失败，请稍后重试');
      }
    }
  };

  // 触发文件选择
  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  // 格式化文件大小
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 格式化日期
  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
  };

  // 获取分类显示名称
  const getCategoryDisplayName = (category) => {
    const categoryNames = {
      'all': '全部文件',
      'images': '图片',
      'documents': '文档',
      'spreadsheets': '电子表格',
      'presentations': '演示文稿',
      'videos': '视频',
      'audio': '音频',
      'archives': '压缩包',
      'code': '代码',
      'executables': '可执行文件',
      'fonts': '字体',
      'others': '其他'
    };
    
    // 如果是预定义的分类，返回对应的中文名称
    if (categoryNames[category]) {
      return categoryNames[category];
    }
    
    // 对于动态创建的分类（如 apk、mp3 等），返回更友好的显示名称
    if (category) {
      // 首字母大写
      return category.charAt(0).toUpperCase() + category.slice(1);
    }
    
    return '未知分类';
  };

  return (
    <div className="container">
      <h1 className="header">Sealos 文件传输网站</h1>
      
      <section className="upload-section">
        <h2>上传文件</h2>
        <div 
          className={`upload-area ${isDragging ? 'drag-over' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerFileSelect}
        >
          <p>拖拽文件到这里或点击选择文件</p>
          <p>支持所有格式的文件</p>
          <p>大于10MB的文件将自动使用分块上传</p>
          <button className="upload-button" type="button" disabled={uploading || chunkedUploading}>
            {uploading ? '上传中...' : chunkedUploading ? `分块上传中... ${chunkedUploadProgress}%` : '选择文件'}
          </button>
          <input
            ref={fileInputRef}
            className="file-input"
            type="file"
            multiple
            onChange={handleFileSelect}
          />
        </div>
        
        {/* 上传结果展示 */}
        {uploadResults.length > 0 && (
          <div className="upload-results">
            <h3>上传结果</h3>
            <ul>
              {uploadResults.map((result, index) => (
                <li key={index} className={result.message.includes('成功') ? 'success' : 'error'}>
                  <span>{result.name}: {result.message}</span>
                  {result.size && <span> ({formatFileSize(result.size)})</span>}
                  {result.category && <span> [{getCategoryDisplayName(result.category)}]</span>}
                  {result.error && <span className="error-detail"> ({result.error})</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {/* 分块上传进度条 */}
        {chunkedUploading && (
          <div className="chunked-upload-progress">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${chunkedUploadProgress}%` }}
              ></div>
            </div>
            <p>分块上传进度: {chunkedUploadProgress}%</p>
          </div>
        )}
      </section>

      <section className="files-section" ref={filesSectionRef}>
        <div className="files-header">
          <h2>文件列表</h2>
          <div className="category-filter">
            <label>分类筛选: </label>
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {getCategoryDisplayName(category)}
                </option>
              ))}
            </select>
          </div>
        </div>
        
        {files.length === 0 ? (
          <p>暂无文件</p>
        ) : (
          <ul className="file-list">
            {files.map((file, index) => (
              <li key={`${file.path}-${file.size}`} className="file-item">
                <div className="file-info">
                  <span className="file-icon">📄</span>
                  <span className="file-name" title={file.name}>{file.name}</span>
                  <span className="file-category">[{getCategoryDisplayName(file.category)}]</span>
                  <span className="file-size">({formatFileSize(file.size)})</span>
                  {file.uploadDate && (
                    <span className="file-date">{formatDateTime(file.uploadDate)}</span>
                  )}
                </div>
                <div className="file-actions">
                  <button 
                    className="download-button" 
                    onClick={() => downloadFile(file.category, file.name)}
                  >
                    下载
                  </button>
                  <button 
                    className="delete-button" 
                    onClick={() => deleteFile(file.category, file.name)}
                  >
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default App;