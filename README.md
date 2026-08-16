# 🥤 PaperFinder — 论文检索小工具

聚合 OpenAlex、Semantic Scholar、Crossref、PubMed、arXiv、IEEE 六个免费检索通道，在线检索可免费下载的学术论文，多源并行、谁先到先显示。纯前端、无后端，支持本地双击即用，并内置 Sci-Hub DOI 一键下载。

> 我chovy! 怎么老师只叫我们查文献但是没教我们怎么查呀，没关系，网站很简陋，以后有什么想法我会继续跟进

## ✨ 功能

- 🔍 全领域论文搜索（关键词即可），六通道并行、跨源自动去重
- 🎯 **IEEE 专属通道**：数据源下拉选「IEEE」，只检索 IEEE 期刊/会议论文
- 📥 **Sci-Hub 下载**：论文卡片一键跳转 Sci-Hub 自动带入 DOI，多镜像可切换
- ⚡ 谁先加载出来就先显示谁：结果按到达顺序增量渲染，最快的源 1~3 秒出结果，单个源失败不影响其他源
- 🆓 「只看免费全文」开关（只显示开放获取 OA 论文）
- 📑 排序：相关度 / 最新发布 / 被引最多（源内生效）
- 📋 引用导出：BibTeX / **GB/T 7714（中文论文标准）** / RIS 三种格式一键复制
- 📦 收藏夹批量导出：一键下载全部收藏为 `.bib` / `.txt` / `.ris` 文件
- 🔢 编号直达：直接粘贴 **DOI / PMID / arXiv 编号** 精确定位单篇论文
- 🕘 搜索体验：最近搜索历史（可单个删除/清空）、热门关键词、可选「输入即搜」（防抖自动搜索）
- 💡 中英关键词提示：输入中文自动建议对应英文检索词
- ⚡ 结果缓存：10 分钟内重复搜索直接命中本地缓存秒开，减少 API 调用与限流风险
- 🌙 深色模式：跟随系统自动切换，也可手动切换（记忆偏好）
- 🕒 所有请求带超时保护（最坏约 8 秒出结果，绝不无限转圈）
- 📱 响应式设计，手机可用

## 🧰 技术栈

- React 18 + Vite 5
- 纯前端，**无后端、无数据库、无 API Key**
- 数据接口（均为免费公开接口，浏览器直连）：
  - **OpenAlex**（[API](https://developers.openalex.org)）：开放学术元数据，`open_access.is_oa` 标记 OA
  - **Semantic Scholar**（[API](https://www.semanticscholar.org/product/api)）：AI 学术搜索，收录 arXiv 预印本与各大出版社论文，`openAccessPdf` 提供免费全文，国内访问稳定
  - **Crossref**（[API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)）：全球期刊元数据注册库
  - **PubMed**（[E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/)）：生物医学文献库，有 PMC 号即全文免费开放
  - **arXiv**（[API](https://info.arxiv.org/help/api/index.html)）：预印本库，全部免费下载
- **IEEE**（双模式）：已填官方 API Key 时直连 IEEE Xplore Metadata API；未填时自动用 OpenAlex（来源名过滤）+ Semantic Scholar（venue 过滤）组合通道
- 下载辅助：**Sci-Hub**（`src/utils/scihub.js` 可配置镜像列表，仅建议个人学习研究使用）

### 🔑 可选：接入 IEEE Xplore 官方 API（直连）

默认 IEEE 通道使用公开元数据组合（无需任何 Key）。若想直连 IEEE Xplore 官方数据库：

1. 打开 **https://developer.ieee.org** 注册账号，申请一个 **API Key**（免费，需简单说明用途，通常 1~2 个工作日审批）
2. 在网站中：数据源选择 **「IEEE」** → 下方出现 Key 输入框 → 粘贴 Key → **「💾 保存 Key」**
3. Key 仅保存在**你的浏览器本地**（localStorage），不会上传或写入代码仓库
4. 配置后搜索将直连 `ieeexploreapi.ieee.org`；若官方 API 不可用（网络/CORS/Key 失效），会自动回退到公开元数据通道并在状态条提示

---

## 🚀 本地运行

### 方式一：双击即用（像软件一样）

- **桌面快捷方式「PaperFinder 论文检索」**：双击即打开网站（快捷方式指向单文件版）
- 或直接双击 **`dist-single/index.html`**：整个网站已打包进这一个文件（177 KB），无需命令行、无需 Node.js，浏览器直接打开即用
- 重新构建单文件版：`npm run build:single`

### 方式二：一键启动脚本

- 双击 **`start.bat`**：自动启动本地服务器并打开浏览器（首次会自动安装依赖，需要已装 Node.js 18+）
- 关闭弹出的黑色命令行窗口即可停止

### 方式三：本地部署（电脑当服务器）

- 双击 **`start-server.bat`**：自动构建并在局域网开放服务，**同一 WiFi 下的手机/平板/其他电脑**可通过 `http://本机IP:4173` 访问（脚本会打印本机 IP）
- ⚠️ 首次启动若弹出 Windows 防火墙提示，请点「允许访问」
- 局限：电脑关机/休眠时网站不可用；仅限局域网（公网访问需内网穿透，见下）

### 方式四：命令行（开发调试用）

需要先安装 **Node.js 18+**（[下载地址](https://nodejs.org/zh-cn)）。

```bash
# 1. 进入项目目录
cd paper-finder

# 2. 安装依赖（首次运行）
npm install

# 3. 启动本地开发服务器
npm run dev
# 浏览器打开终端里显示的地址（通常是 http://localhost:5173）
```

---

## 🌐 线上部署（可选，无需 GitHub）

把网站发布到公网，任何联网设备都能访问：

1. 打包好的静态文件在 **`E:\DShLibrary\paper-finder-dist.zip`**（或重新构建后手动压缩 `dist/` 文件夹）
2. 浏览器打开 **https://app.netlify.com/drop**（免费，无需注册 GitHub）
3. 把 `dist` 文件夹（或解压 zip 后的 `index.html` + `assets/`）**拖进页面**
4. 几十秒后获得一个 `https://xxx.netlify.app` 公网网址 ✅

> 说明：部署后是「有网址、可访问」；要让百度/Google 能「搜到」还需在搜索平台提交收录（通常数天~数周生效）。国内用户访问 Netlify 海外节点速度一般，后续可考虑绑定国内域名/CDN。

## 🏗️ 构建生产版本

```bash
npm run build
```

产物在 `dist/` 目录，是纯静态文件（HTML/CSS/JS），可以放到任何静态服务器上。

---

## ⚙️ 使用与配置提示

- **多源并行、先到先显示**：搜索时五个数据源同时发起请求，谁先返回结果就先显示谁，顶部状态条实时显示每个源的状态（检索中 / 完成 N 篇 / 失败原因）。每个源都带独立超时，最坏约 8 秒内必有结果，绝不会一直转圈。
- **国内访问加速**：OpenAlex 与 Semantic Scholar 国内访问较稳定，且都收录了 arXiv 预印本；直连 arXiv（export.arxiv.org）国内经常超时，属于正常现象——arXiv 挂了只会显示在状态条里，不影响其他源的结果。
- **自定义 arXiv 镜像**：如果你有验证过可用的国内 arXiv 镜像（**必须提供 `/api/query` 检索接口**，只镜像 PDF 的不行），把它填进 `src/api/arxiv.js` 顶部的 `MIRRORS` 数组即可，会与官方端点并行抢答、谁快用谁。
- **Crossref / PubMed 的「只看免费全文」**：Crossref 依赖其登记的 link/license 字段判断 OA（部分期刊未登记会被过滤，属正常）；PubMed 用服务端 `free full text[sb]` 过滤，有 PMC 号即视为免费全文。
- **Semantic Scholar 限流**：未注册约 100 次请求/5 分钟，个人使用足够；若提示 429 稍等即可。注册免费 Key 后填进 `src/api/semanticscholar.js` 的 `API_KEY` 可提升到 1000 次/5 分钟。
- **OpenAlex 建议配置真实邮箱**：把 `src/api/openalex.js` 里的 `MAILTO` 改成你自己的邮箱，可进入更高优先级的请求池，检索更快。
- **收藏夹是浏览器本地的**：换设备/清缓存会丢失。若以后想云同步收藏（多设备共享），需要加后端，最简单的是接入 [Supabase](https://supabase.com)（免费额度足够个人使用）。

---

## 📂 项目结构

```
paper-finder/
├── index.html              # 页面入口
├── vite.config.js          # Vite 配置（已设置相对路径 base）
├── src/
│   ├── main.jsx            # React 挂载入口
│   ├── App.jsx             # 主界面（搜索/筛选/收藏夹）
│   ├── styles.css          # 全局样式
│   ├── api/
│   │   ├── fetch.js        # 带超时的 fetch（防挂起）
│   │   ├── cache.js        # 搜索结果本地缓存（10 分钟 TTL，近似 LRU）
│   │   ├── identifier.js   # DOI/PMID/arXiv 编号识别与直达查询
│   │   ├── openalex.js     # OpenAlex 数据源
│   │   ├── semanticscholar.js # Semantic Scholar 数据源（国内友好）
│   │   ├── crossref.js     # Crossref 数据源
│   │   ├── pubmed.js       # PubMed 数据源（NCBI E-utilities）
│   │   ├── arxiv.js        # arXiv 数据源（多端点并行抢答 + 可配置镜像）
│   │   ├── ieee.js         # IEEE 专属通道（OpenAlex + Semantic Scholar 组合）
│   │   └── index.js        # 单源调度 runSource + 跨源去重 mergeAppend
│   ├── components/
│   │   └── ResultCard.jsx  # 结果卡片（收藏/多格式引用/全文链接）
│   ├── hooks/
│   │   ├── useFavorites.js     # localStorage 收藏夹
│   │   ├── useSearchHistory.js # 搜索历史
│   │   └── useTheme.js         # 深色模式（跟随系统+手动）
│   ├── data/
│   │   └── keywords.js     # 中英关键词词典 + 热门词
│   └── utils/
│       ├── cite.js         # BibTeX / GB/T 7714 / RIS + 批量导出文件
│       └── scihub.js       # Sci-Hub 镜像列表 + DOI 下载地址生成
```

## 📜 数据来源与版权

- [OpenAlex API](https://developers.openalex.org)：开放学术元数据，`open_access.is_oa` 标记论文是否开放获取
- [Semantic Scholar API](https://www.semanticscholar.org/product/api)：AI 学术搜索引擎，收录 arXiv 预印本与各大出版社论文，`openAccessPdf` 提供免费全文
- [Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)：全球期刊元数据注册库，含 DOI 与 OA 链接信息
- [PubMed E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/)：生物医学文献库，PMC 全文免费开放
- [arXiv API](https://info.arxiv.org/help/api/index.html)：预印本库，全部免费下载
- **IEEE 通道**：通过 OpenAlex / Semantic Scholar 的公开元数据过滤实现，不直接访问 IEEE Xplore 站内内容
- 「免费全文」指数据源标记为开放获取（OA）的论文；实际能否下载以目标网站为准，请遵守各出版商版权规定

### ⚠️ Sci-Hub 版权与合规说明

- **Sci-Hub 在多数国家/地区存在版权争议**，本工具仅提供跳转链接，不存储、不传播任何论文文件；
- 请**仅用于个人学习与研究**，并在下载前确认：
  1. 优先使用合法渠道：作者主页、机构订阅、arXiv 预印本、OA 仓储（本工具的「免费全文」按钮即为此设计）；
  2. 论文用于个人学习、研究、课堂教学等合理使用场景；
  3. 遵守你所在国家/地区的法律法规与出版商的版权政策；
- 若你所在地区不允许使用 Sci-Hub，请勿使用该功能；开发者也建议在部署公开版本时**考虑移除该按钮**（删除 `src/components/ResultCard.jsx` 中的 Sci-Hub 相关代码即可）。
