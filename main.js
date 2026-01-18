// main.js
const { app, BrowserWindow } = require('electron');
const path = require('path');
const startServer = require('./server'); // 引入你的服务启动函数

let mainWindow;
let server;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      sandbox: false, // 如果需要 Node.js 能力可设为 false（默认 true 更安全）
    },
    autoHideMenuBar: true, // 隐藏顶部菜单栏（更干净）
    resizable: true,       // 允许调整窗口大小
  });

  // 加载本地服务的首页
  mainWindow.loadURL('http://localhost:3000');

  // 可选：开发时打开调试工具
  // mainWindow.webContents.openDevTools();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 启动 Express 服务，然后创建窗口
async function startApp() {
  try {
    server = await startServer(); // 启动服务（无日志）
    createWindow();
  } catch (err) {
    console.error('Failed to start server:', err);
    app.quit();
  }
}

app.whenReady().then(startApp);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// 应用退出时关闭服务器
app.on('before-quit', () => {
  if (server) {
    server.close();
  }
});