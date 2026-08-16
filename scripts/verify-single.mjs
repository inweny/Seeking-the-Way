import { readFileSync } from 'node:fs';

const h = readFileSync('dist-single/index.html', 'utf8');
const title = h.match(/<title>(.*?)<\/title>/)?.[1] ?? '未找到';
const descMatch = h.match(/content="([^"]*paper[^"]*)"/i);
console.log('TITLE:', title);
console.log('DESC :', descMatch ? descMatch[1].slice(0, 60) : '未找到');
console.log('root div 存在:', h.includes('id="root"'));
console.log('script 在 root 后:', h.indexOf('<script>') > h.indexOf('id="root"'));
console.log('type=module 残留:', h.includes('type="module"'));
console.log('文件总字符数:', h.length);
