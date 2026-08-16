import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// 健壮挂载：等待 DOM 就绪后再挂载。
// 单文件版（dist-single）在 file:// 下脚本可能在 #root 解析前执行，
// 这里做兜底，确保无论脚本位置如何都能正常挂载。
function mount() {
  const el = document.getElementById('root');
  if (!el) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount);
    }
    return;
  }
  createRoot(el).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

mount();
