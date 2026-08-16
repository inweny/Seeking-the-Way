import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' 让构建产物使用相对路径，
// 这样无论是部署到 Vercel/Netlify 的根路径，
// 还是 GitHub Pages 的子路径，都能直接工作。
export default defineConfig({
  plugins: [react()],
  base: './',
});
