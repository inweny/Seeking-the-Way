// 像素风格可乐瓶 logo（12×15 像素网格，放大渲染，锐利边缘）
const COLORS = {
  C: '#4e4e4e', // 瓶盖
  c: '#3a3a3a', // 瓶盖环
  R: '#d0312d', // 可乐红
  r: '#c02b26', // 深红
  d: '#a02620', // 底部
  W: '#ffffff', // 白色标签
  K: '#c62828', // 标签字块
  H: '#ff8a80', // 高光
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

export default function PixelCola({ size = 34 }) {
  return (
    <svg
      width={size}
      height={(size * 15) / 12}
      viewBox="0 0 12 15"
      shapeRendering="crispEdges"
      role="img"
      aria-label="可乐瓶"
      style={{ display: 'block' }}
    >
      {GRID.flatMap((row, y) =>
        [...row].map((ch, x) => {
          const fill = COLORS[ch];
          return fill ? (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />
          ) : null;
        }),
      )}
    </svg>
  );
}
