// 单文件构建配置：把整个应用打包成一个 self-contained HTML，
// 双击即可在浏览器打开使用（无需 npm、无需服务器）。
// 用法：npm run build:single  →  产物在 dist-single/index.html
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: {
    outDir: 'dist-single',
  },
});
