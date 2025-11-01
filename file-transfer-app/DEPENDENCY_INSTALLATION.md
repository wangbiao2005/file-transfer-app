# 依赖安装指南

由于你的系统上存在执行策略限制，我们需要先解决这个问题才能正常安装依赖。

## 第一步：解决 PowerShell 执行策略问题

1. 以管理员身份打开 PowerShell（右键点击开始菜单，选择"Windows PowerShell (管理员)"）

2. 执行以下命令来查看当前执行策略：
   ```powershell
   Get-ExecutionPolicy
   ```

3. 执行以下命令来设置执行策略为 RemoteSigned：
   ```powershell
   Set-ExecutionPolicy RemoteSigned
   ```

4. 当提示确认时，输入 `Y` 并按回车

5. 再次执行以下命令确认更改：
   ```powershell
   Get-ExecutionPolicy
   ```
   
   应该会显示 `RemoteSigned`

## 第二步：验证 Node.js 和 npm 安装

1. 打开一个新的 PowerShell 窗口（普通权限即可）

2. 执行以下命令验证 Node.js 安装：
   ```powershell
   node --version
   ```

3. 执行以下命令验证 npm 安装：
   ```powershell
   npm --version
   ```

## 第三步：安装后端依赖

1. 进入后端目录：
   ```powershell
   cd c:\Users\wangbiao\Desktop\123\file-transfer-app\backend
   ```

2. 安装后端依赖：
   ```powershell
   npm install
   ```

   这将安装以下依赖：
   - express: Web 应用框架
   - cors: 解决跨域问题
   - multer: 处理文件上传
   - nodemon: 开发环境下的自动重启工具

## 第四步：安装前端依赖

1. 进入前端目录：
   ```powershell
   cd c:\Users\wangbiao\Desktop\123\file-transfer-app\frontend
   ```

2. 安装前端依赖：
   ```powershell
   npm install
   ```

   这将安装以下依赖：
   - react: React 核心库
   - react-dom: React DOM 渲染库
   - @vitejs/plugin-react: Vite 的 React 插件
   - vite: 前端构建工具

## 第五步：运行完整版本

### 运行后端服务：
```powershell
cd c:\Users\wangbiao\Desktop\123\file-transfer-app\backend
npm run dev
```

这将启动后端服务在 http://localhost:3001，并且会在代码更改时自动重启。

### 运行前端应用：
```powershell
cd c:\Users\wangbiao\Desktop\123\file-transfer-app\frontend
npm run dev
```

这将启动前端开发服务器在 http://localhost:3000，并且具备热重载功能。

## 故障排除

如果在安装过程中遇到问题，可以尝试以下解决方案：

1. 清除 npm 缓存：
   ```powershell
   npm cache clean --force
   ```

2. 删除 node_modules 目录和 package-lock.json 文件后重新安装：
   ```powershell
   rm -rf node_modules package-lock.json
   npm install
   ```

3. 如果仍然有问题，可以尝试使用 yarn 作为替代方案：
   ```powershell
   npm install -g yarn
   yarn install
   ```

完成以上步骤后，你就可以使用完整的文件传输网站功能了，包括文件上传和下载。