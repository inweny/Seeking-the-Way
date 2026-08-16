// Sci-Hub 下载辅助：通过 DOI 自动定位到 Sci-Hub 镜像的论文下载页。
// 镜像域名经常变动，按顺序尝试；也可在此自行增删。
// ⚠️ 注意：Sci-Hub 在部分国家/地区存在版权争议，请仅用于个人学习研究，
//    并遵守所在地区的法律法规与出版商版权规定。

export const SCIHUB_MIRRORS = [
  'https://sci-hub.se',
  'https://sci-hub.st',
  'https://sci-hub.ru',
  'https://sci-hub.ren',
];

/** 生成 Sci-Hub 下载页地址（自动带上 DOI） */
export function scihubUrl(doi, mirror = SCIHUB_MIRRORS[0]) {
  return `${mirror.replace(/\/$/, '')}/${encodeURIComponent(doi)}`;
}
