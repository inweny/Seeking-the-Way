// 生成像素可乐瓶 ICO（32×32, 32bpp，Windows 桌面快捷方式图标）
// 从 12×15 字符网格放大 2 倍并居中到 32×32，输出 BMP 格式内嵌的 ICO。
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dir, '..', 'assets', 'cola.ico');

const COLORS = {
  C: [0x4e, 0x4e, 0x4e], // 瓶盖
  c: [0x3a, 0x3a, 0x3a], // 瓶盖环
  R: [0x2d, 0x31, 0xd0], // 可乐红 #d0312d → BGR
  r: [0x26, 0x2b, 0xc0], // 深红 #c02b26
  d: [0x20, 0x26, 0xa0], // 底部 #a02620
  W: [0xff, 0xff, 0xff], // 白标签
  K: [0x28, 0x28, 0xc6], // 字块 #c62828
  H: [0x80, 0x8a, 0xff], // 高光 #ff8a80
};

const GRID = [
  '....CCCC....',
  '....CCCC....',
  '...cccccc...',
  '....RRRR....',
  '...RRRRRR...',
  '..RRRRRRRR..',
  '.HHRRRRRRRR.',
  '.H.RRRRRRRR.',
  '..WWWWWWWW..',
  '..WWKKKKWW..',
  '.H.RRRRRRRR.',
  '.H.RRRRRRRR.',
  '.H.rrrrrrrr.',
  '..rrrrrrrr..',
  '..dddddddd..',
];

const SIZE = 32;
const SCALE = 2; // 12*2=24, 15*2=30 → 居中偏移 (32-24)/2=4, (32-30)/2=1
const OX = 4;
const OY = 1;

// 32×32 BGRA 像素，初始全透明
const px = new Uint8Array(SIZE * SIZE * 4); // 默认 0 = 全透明

GRID.forEach((row, y) => {
  [...row].forEach((ch, x) => {
    const rgb = COLORS[ch];
    if (!rgb) return;
    for (let dy = 0; dy < SCALE; dy += 1) {
      for (let dx = 0; dx < SCALE; dx += 1) {
        const pxX = OX + x * SCALE + dx;
        const pxY = OY + y * SCALE + dy;
        const i = (pxY * SIZE + pxX) * 4;
        px[i] = rgb[0]; // B
        px[i + 1] = rgb[1]; // G
        px[i + 2] = rgb[2]; // R
        px[i + 3] = 255; // A
      }
    }
  });
});

// ---- 组装 ICO（ICONDIR + ICONDIRENTRY + BITMAPINFOHEADER + 像素，自下而上）----
const headerSize = 40;
const imageSize = SIZE * SIZE * 4;
const buf = Buffer.alloc(6 + 16 + headerSize + imageSize);

// ICONDIR
buf.writeUInt16LE(0, 0); // reserved
buf.writeUInt16LE(1, 2); // type: icon
buf.writeUInt16LE(1, 4); // count

// ICONDIRENTRY
buf.writeUInt8(SIZE, 6); // width
buf.writeUInt8(SIZE, 7); // height
buf.writeUInt8(0, 8); // color count
buf.writeUInt8(0, 9); // reserved
buf.writeUInt16LE(1, 10); // planes
buf.writeUInt16LE(32, 12); // bit count
buf.writeUInt32LE(headerSize + imageSize, 14); // bytes in resource
buf.writeUInt32LE(6 + 16, 18); // image offset

// BITMAPINFOHEADER
buf.writeUInt32LE(headerSize, 22); // biSize
buf.writeInt32LE(SIZE, 26); // biWidth
buf.writeInt32LE(SIZE * 2, 30); // biHeight（XOR+AND）
buf.writeUInt16LE(1, 34); // biPlanes
buf.writeUInt16LE(32, 36); // biBitCount
buf.writeUInt32LE(0, 38); // biCompression
buf.writeUInt32LE(imageSize, 42); // biSizeImage

// 像素：自下而上
let off = 22 + headerSize;
for (let row = SIZE - 1; row >= 0; row -= 1) {
  const src = row * SIZE * 4;
  px.subarray(src, src + SIZE * 4).forEach((b, i) => {
    buf[off + i] = b;
  });
  off += SIZE * 4;
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, buf);
console.log(`[gen-ico] 已生成 ${OUT} (${buf.length} 字节)`);
