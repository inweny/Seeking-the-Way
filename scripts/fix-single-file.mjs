// 修复单文件产物，使其能通过 file:// 协议双击直接运行：
// 1. 把 <script type="module"> 降级为普通 <script>
//    （Chrome/Edge 禁止 file:// 下执行 ES Module，会白屏；产物是 iife 无 import，转普通脚本兼容）
// 2. 把脚本移动到 </body> 前（#root 容器之后）
//    （普通脚本在 <head> 中会同步执行，此时 #root 尚未解析，导致 React #299 白屏）
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'dist-single/index.html';

let html = readFileSync(FILE, 'utf8');

// ---- 1. module → 普通 script ----
html = html.replace(/<script type="module" crossorigin>/g, '<script>');
html = html.replace(/<script type="module">/g, '<script>');

// ---- 2. 把第一个（主）脚本块移动到 </body> 前 ----
const scriptMatch = html.match(/<script>[\s\S]*?<\/script>/);
if (scriptMatch) {
  html = html.replace(scriptMatch[0], '');
  if (html.includes('</body>')) {
    html = html.replace('</body>', `${scriptMatch[0]}\n</body>`);
  } else {
    html += scriptMatch[0];
  }
}

writeFileSync(FILE, html, 'utf8');

// ---- 验证 ----
const rootPos = html.indexOf('id="root"');
const scriptPos = html.indexOf('<script>');
console.log(`[fix-single-file] 完成：root 位于 ${rootPos}，script 位于 ${scriptPos}`);
console.log(`[fix-single-file] 脚本在 root 之后: ${scriptPos > rootPos}`);
