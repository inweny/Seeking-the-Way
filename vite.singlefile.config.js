// 单文件构建配置：把整个应用打包成一个 self-contained HTML，
// 双击即可在浏览器打开使用（无需 npm、无需服务器）。
// 用法：npm run build:single  →  产物在 dist-single/index.html
//
// ⚠️ 关键点：输出格式用 iife（普通脚本）而非默认的 ESM。
// 因为 Chrome/Edge 禁止 file:// 协议下执行 <script type="module">（会白屏），
// iife 产物是普通 <script>，双击 HTML 文件即可正常运行。
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: {
    outDir: 'dist-single',
    rollupOptions: {
      output: {
        format: 'iife',
        name: 'PaperFinder',
        inlineDynamicImports: true,
      },
    },
  },
});
