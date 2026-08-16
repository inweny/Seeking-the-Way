// 修复单文件产物：把 <script type="module"> 降级为普通 <script>
// 原因：Chrome/Edge 禁止 file:// 协议下执行 ES Module（双击 HTML 会白屏）。
// 我们的产物是 iife 格式（无 import/export 语法），转成普通脚本完全兼容。
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'dist-single/index.html';

let html = readFileSync(FILE, 'utf8');
const before = (html.match(/<script/g) || []).length;
html = html.replace(/<script type="module" crossorigin>/g, '<script>');
html = html.replace(/<script type="module">/g, '<script>');
writeFileSync(FILE, html, 'utf8');

const after = (html.match(/<script/g) || []).length;
console.log(`[fix-single-file] script 标签：${before} 个 → ${after} 个（均已转为普通脚本）`);
