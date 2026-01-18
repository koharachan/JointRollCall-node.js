// server.js
const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3000;

// 允许跨域（方便前端开发）
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// API: 获取远程配置
app.get('/api/config', async (req, res) => {
  try {
    const response = await axios.get('https://pan.qzyun.net/f/aNpDhA/config.json', {
      timeout: 5000,
    });
    res.json(response.data);
  } catch (error) {
    console.error('Failed to fetch config:', error.message);
    res.status(500).json({ error: '无法加载名单配置' });
  }
});

// 静态文件服务（Vue 构建后）
app.use(express.static(path.join(__dirname, 'dist')));

// 所有路由 fallback 到 index.html（支持 SPA）
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// 👇 关键：不再直接 listen，而是导出一个启动函数
module.exports = function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(PORT, () => {
      // 注意：这里不再 console.log！避免 Electron 启动时弹出日志
      resolve(server);
    });
  });
};