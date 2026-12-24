# 不卜

主站：https://kuku940.github.io/ 。`master` 保存 Astro 工程，`v0.1` 保留旧版 Hexo 静态站及其历史。

## V2.8 太空猫

### V2.8.4 太空猫来打招呼

- 首页的太空猫在敲键盘时会眨眼，偶尔挥爪。点它的头也能触发挥爪。动作跟随原视频播放进度，停播、省流量或关闭动态效果时不额外播放。
- 初次访问默认使用「自动昼夜」。按浏览器当地时间，07:00 至 19:00 使用晴空漫游，其余时间使用深空巡航。以前手动选择的主题会保留，调色盘中可以随时重新启用自动模式。
- 阅读航线上的菱形对应二级标题。火箭随正文滚动，终点是分类星球。继续阅读沿用本机的 `bubu:reading:v1` 记录，读完或点击关闭按钮会清除该条记录。
- 分类和标签星球在 `src/components/Planet.astro` 中绘制。新标签按名称生成稳定外观，可指定配色、轨道倾角、行星环和图案。
- 平板上的文章列表采用横向图文布局，宽屏保留网格和列表选择。手机上的架构实验卡片保留完整说明，支持键盘聚焦和悬停反馈。

### V2.8.3 深空夜读

从调色盘选择「深空巡航」，首页入口、栏目横幅和实验插画会随之切换配色。实验插画通过 SVG 内的媒体查询继承页面的 `color-scheme`，三套主题共用同一份文件。

文章在宽度小于 1050px 时把目录收在标题下方，宽屏保留侧栏。阅读字号同时控制正文和表格。带实验的文章可以从标题上方直接打开对应实验。

### V2.8.2 阅读与导航

手机首页优先展示文章，点「更多入口」可以打开电台、工具、航行日志和探索星图。返回列表会恢复本次浏览的筛选和加载数量。窄屏的文章目录在标题下，展开后可跳到章节。站内搜索同时匹配栏目名、别名和正文。

首页先展示 `public/orbits/takeoff.webp`，页面载入且横幅可见时再播放 6 秒无声循环 `public/orbits/typing.mp4`。关闭动态效果、系统要求减少动态、开启省流量或网络为 2G 时保留静态插画。「关于我」与 404 页只用原图。

### 主题与插画

首页默认展示插画和三个作品入口。点击「飞行模式」进入原有航线，点击「太空猫」返回插画，浏览器记住选择。旧版手动开启 3D 的访客保留飞行视图。插画模式不加载 WebGL 场景。站标和导航头像沿用 GitHub 的第一版太空猫。

栏目横幅在 `src/Banner.astro` 中选择插画。实验插画在 `src/components/posters.ts` 中定义，构建时输出为 `/orbits/<主题>.svg`。文章使用 `/articles/<主题>.png` 封面时，列表和实验目录优先展示同名插画，分享预览保留原图。

## V2.0 太空航线

首页 X-01 穿梭机支持晴空漫游、赤星远征和深空巡航。点击航天器或加速按钮触发飞越，右下角切换航线、暂停或进入沉浸模式。沉浸模式中可以导出不带界面的 PNG，Esc 退出。低性能设备会优先显示静态渲染，顶部调色板可调整立体场景、动态效果、星点密度和阅读字号。桌面首页可切换网格或列表，偏好保存在本机。Ctrl / Cmd + K 打开搜索和快速导航。

轨道背景与模型静帧位于 `public/orbits/`，正常构建无需 Chrome 或 GPU。修改背景时运行 `node scripts/orbits.mjs`；更新 Three.js 模型后运行 `node scripts/flight-stills.mjs`（本机 Chrome 或设置 `BROWSER_CHANNEL`）。

3D 模块只在首页开启立体场景时加载。页面不可见或场景离开视口时暂停，系统减弱动态效果时保持静态，WebGL 不可用时保留插画。

### V2.0.1 性能与稳定性

首屏先显示等高插画，首页可见且加载完成后在空闲时加载场景。未指定偏好时，省流量、2G、内存不超过 2 GB 或逻辑处理器不超过 2 个的设备默认使用插画。连续 24 个绘制间隔超过 100 ms 也会回退。手动开启立体场景可覆盖自动选择；关闭或离开页面会释放 WebGL 资源。初始化失败或丢失上下文后可从调色板重试。

运行 `npm run test:browser` 构建并启动临时预览，使用 Playwright 和本机 Chrome 检查首页；也可指定 `BROWSER_CHANNEL=chromium` 使用已安装的 Playwright Chromium。

## 本地预览

使用 Node.js 26，依次运行 `npm ci`、`npm run build`、`npm run preview`，按终端提示访问本机地址。开发模式 `npm run dev` 不生成 Pagefind 索引，完整搜索请以构建后预览为准。

## 星际电台

[Orbit FM](https://kuku940.github.io/radio/) 用 16 步五声音阶编曲。点击星点编辑，播放后可实时修改。普通页面自动保存一份本机旋律，分享链接的片段编码包含音符、音色和速度，打开分享副本再编辑不会覆盖本机曲子。切换至后台会暂停播放。

## 探索星图

归档首页 `/archives/` 默认按年份展示已发布内容，搜索覆盖归档与内置工具。星际日志、像素星港、轨道实验室可分别通过 `#logs`、`#games`、`#tools` 分享。选择星区后仅在其中筛选。随机跃迁默认从全站内容及内置工具中选择，筛选后仅从匹配项中选择。关闭 JavaScript 仍可访问时间归档、分类和标签。

## 轨道实验室

[在线工具](https://kuku940.github.io/tools/) 内置 JSON、YAML、文本对比、Base64、URL、哈希、时间戳、UUID 和二维码。工具链接例如 `/tools/#json`，可从全站搜索访问。切换工具时输入只保留在本页内存，刷新后清空；仅置顶选择写入本机。输入按 UTF-8 文本处理，单栏上限 128 K 个 UTF-16 代码单元。时间戳按北京时间（UTC+8）换算，二维码可导出 PNG。

新发布的 `kind: tool` 内容自动出现在独立工具分组。内置工具的名称、模式、搜索词与示例在 `src/lab/catalog.mjs`，对应的转换逻辑在 `src/lab/convert.mjs`。

## 写文章

| 格式 | 文章位置 | 打开方式 |
| --- | --- | --- |
| Markdown | `src/posts/*.md` | 博客阅读页 |
| MDX | `src/posts/*.mdx` | 博客阅读页，可引入 Astro 组件 |
| HTML | `public/articles/**/*.html` | 原样打开独立页面，保留样式和脚本 |

三种格式都进入首页、归档、分类、标签、搜索、RSS 和站点地图。只提交可信内容，特别是能执行代码的 HTML 和 MDX。示例放在 `examples/`，不会自动发布。

### 内容中心与像素星港

首页只展示已有内容的筛选项。「探索」整合归档、分类和标签。可在 Markdown/MDX 文件头写 `kind: report`，在独立 HTML 的 head 写 `<meta name="kind" content="game">`。支持 article（文章）、note（随笔）、tool（工具）、report（报告）、lab（实验）以及仅限 HTML 的 game（游戏）。未指定类型时会根据分类和标签推断。

[像素星港](https://kuku940.github.io/games/) 自动收录已公开的游戏。游戏详情地址为 `/games/文件名/`，独立版仍在 `/articles/文件名.html`，收藏和讨论继续使用原始地址。最近游玩记录保存在本机。《霓虹超车》使用已有的本地战绩，暂停菜单提供战绩导出、导入；离线 HTML 和网页的浏览器存储可能不同。

### 在线创作中心

[创作中心](https://kuku940.github.io/editor/) 支持拖入 MD、MDX、HTML、ZIP。新稿默认勾选「仅草稿」。草稿箱只保存在当前浏览器的本站存储中，不会自动提交或跨设备同步。清理浏览器数据前请导出备份。

在「文章设置」中确认类型、路径、分类、封面等信息。独立 HTML 需显式 head 标签，路径为 `articles/文件名.html`。已有内容更新请登录编辑器的创作中心，将同格式文件拖到原记录上，或点该行的「导入更新版本」，锁定原地址并保留发布日期。导入后仍要确认发布。历史版本可对比或恢复。

ZIP 仅支持一个 UTF-8 入口文件和同级或下级的静态资源，最多 64 个文件，压缩前后均不超过 2 MB。HTML 通过 base 引用包内资源，请勿自行设置 base；Markdown/MDX 支持常规相对路径图片语法。发布时每包写入独立的 `public/bundles/` 子目录，与正文同一次提交，旧资源保留供历史恢复。预览与实际构建不同：HTML 预览隔离存储、限制网络访问，MDX 不执行组件；复杂依赖请本地构建验证。导出未发布的包会包含资源，已发布的资源仍需从仓库备份。

### V1.1 写作模板

- [Markdown](examples/article.md)：封面、置顶、流程图、行内公式、独立公式和图集。
- [MDX](examples/chart.mdx)：交互图表、时序图和数学公式。
- [HTML](examples/report.html)：独立页面、自定义脚本与文章元数据。

### MD 与 MDX

两个格式共用以下文件头：

```md
---
title: 第一篇新文章
description: 显示在文章列表的摘要。
date: "2026-12-14T12:00:00+08:00"
path: notes/first-post
category: 随笔
tags: [写作, 技术]
cover: /favicon.svg
pinned: false
draft: true
---

这里是正文。
```

日期用带时区的字符串。path 不加首尾斜线，在全站保持唯一。同目录图片可用相对路径引用。

用 `mermaid` 围栏代码块绘制流程、时序和架构图。Mermaid 按需在浏览器加载，脚本不可用时显示图表源码。KaTeX 在构建时排版：行内写 `$x^2$`，单独公式用两行 `$$` 包围。

阅读页支持图片放大、缩放、左右方向键切换和 Esc 关闭。多图可放进 `<div class="gallery">`（MDX 用 `className`）；带链接的图片和标注 `data-no-zoom` 的元素不进入预览。相邻文章按时间排序，相关文章按共同标签和分类推荐，最多三篇。

MDX 示例见 [chart.mdx](examples/chart.mdx)。放到 `src/posts/` 后，以下写法会加载仓库中的交互图表：

```mdx
import Transfer from '../components/Transfer.astro';

<Transfer megabytes={10} />
```

交互由组件自身的浏览器脚本提供，无需服务端。React、Vue 等组件需要另配对应集成。

### 独立 HTML

将 UTF-8 HTML 放在 `public/articles/` 下即可。比如 `public/articles/demo/index.html` 的地址是 `/articles/demo/index.html`，同目录可放 CSS、图片和 JS。示例见 [report.html](examples/report.html)。想指定文章信息时，在 `<head>` 中写入：

```html
<title>一周构建报告</title>
<meta name="date" content="2026-12-14">
<meta name="description" content="本周构建耗时和成功率。">
<meta name="category" content="工程实践">
<meta name="keywords" content="构建, HTML">
<meta name="cover" content="/favicon.svg">
<meta name="pinned" content="false">
<meta name="draft" content="true">
<meta name="publish-at" content="2027-01-01T09:00:00+08:00">
```

缺省时标题取第一个 h1 或文件名，日期取该路径首次加入 Git 的提交时间（未提交时用文件修改时间），摘要取首段或正文前 120 字，分类为“未分类”。也支持 `meta name="tags"`。建议手动标注日期，避免重命名后日期改变。

独立 HTML 不注入博客导航与主题。搜索索引只读取静态文本，图表或脚本生成的内容请用摘要说明。新增 HTML 后如开发模式列表未更新，请重启开发服务器。

### 发布选项

三种格式共用以下选项。MD 和 MDX 写在文件头，独立 HTML 写在 meta 中，布尔值为 true 或 false。

| 字段 | 用途 |
| --- | --- |
| `cover` | 列表封面，推荐 16:9。使用 `public/` 下的站内地址（如 `/images/demo.webp`）或 HTTPS 链接。也可用 `stack` 显示随主题调色的太空猫封面。 |
| `pinned` | 置顶到首页，归档和 RSS 仍按日期排列。 |
| `draft` | 为 true 时始终不发布。用 `npm run dev` 在本机预览，发布前改为 false。 |
| `date` | 显示日期，默认也是发布时间。仅写日期时按北京时间零点发布。 |
| `publishAt` | 可选，另设发布时间，例如 `publishAt: "2027-01-01T09:00:00+08:00"`。HTML 用 `publish-at`。 |

**公开仓库不是私密草稿箱。** 草稿和未来文章的页面不会进入正式站点，但推送后 GitHub 仍公开源码，独立附件和封面也可能已发布。私密内容请仅放本地。开发服务器能看到草稿，请勿暴露到公网。

## 创作中心

在 [写文章](https://kuku940.github.io/editor/) 打开创作中心。站主使用 [GitHub 细粒度令牌](https://github.com/settings/personal-access-tokens/new)，限定为 `kuku940.github.io` 一个仓库，Contents 读写，Actions 只读。不要提供账号密码、SSH 密钥或经典令牌。连接只在当前页面的内存中保持，可随时断开。不向任何人发送令牌。

- 在文章列表搜索并打开 MD、MDX 或独立 HTML。新建文章为 Markdown；MDX 仅编辑源码，不在浏览器里执行组件。独立 HTML 的标题和发布元数据以标题栏和文章设置为准，导出和发布时写入 head。单篇远程文件限制 2 MB。
- 发布将取消仅草稿并提交到公开的 master。定时和下架只影响站点展示，仓库及 Git 历史可见。历史恢复新建提交，不改写历史。每次发布前检查文章路径、远端版本、分支头；并发修改请保留草稿、重新载入后合并。页面底部可查看部署进度。
- 定时列表可以编辑时间或下架；分类和标签支持批量重命名、合并。创建新分类和标签可从文章设置操作。
- 粘贴、拖入或在图片库选择 PNG/JPEG/WebP，最多 8 张、每张 15 MB。确认后公开上传到 public/uploads/，最长边 2048，自动插入。请勿上传私密资料。
- 草稿箱和收藏页提供手动同步。另建仅 Gists 读写的细粒度令牌，选用独立长口令；本机加密后写入 Secret Gist。两台设备使用同一账号、同一口令，依次同步。同步保留冲突副本；本机删除草稿不删除云备份，收藏按操作时间合并。单份加密后上限 900 KB。忘记口令无法恢复，请另存重要原稿。

### V1.6.3 稳定性

- 提交后读取本次提交版本。另一台设备更新同一篇文章时，下一次发布会要求重新载入。历史版本按同一提交分页，每次最多 100 条。
- 2 MB 上限以最终文件的 UTF-8 字节数计算，包含文件头。超过限制的远程文章在列表中单独标记；如果有无法读取的 Markdown 或 MDX，仍可改原文，但核实路径前不能新增或改址。
- 图片回收站只更新仓库里的 `src/archived-images.json`，不会删除原图，其他设备和未同步草稿中的链接仍然有效。移入回收站不撤销公开访问权限。
- 云同步兼容已有加密备份。每次写入新文件，只清理本次已读取的旧快照；并发版本会在再次同步时合并。单端修改更新原稿，双端冲突保留副本。升级前已打开的页面请先刷新。

## V1.6 读者互动

- 收藏默认仅存于本机，入口为 [我的收藏](https://kuku940.github.io/favorites/)。
- 正式站模板页面向不蒜子发送不含查询参数和片段的页面地址，显示浏览次数，不代表独立读者数。开启 Do Not Track 时跳过统计。编辑器和独立 HTML 不计数。[访问统计](https://kuku940.github.io/stats/) 按累计阅读量排序。
- 站内评论和点赞：在仓库 Settings 开启 Discussions，保留 Announcements 或 General 分类，仅对此仓库安装 [giscus](https://github.com/apps/giscus)。下次发布或定时检查自动识别。新互动使用 Discussions；原 Issue 评论、点赞和快照独立保留。未授权时保留 GitHub 原帖入口。
- 发布任务用内置 GitHub Token 为可见文章创建或复用公开 Issue，按路径关联。重命名标题不影响讨论，修改文章路径会新建讨论。仓库需启用 Issues，并允许工作流写入 Issues。
- 读者登录 GitHub 留言或给首帖添加 +1。发布时在 `threads.json` 保存点赞数和最近 10 条公开评论的纯文本摘要，每条最多 1200 个字符。每小时检查变化，更新或删除评论后，下一次成功同步才会反映在站内。手动刷新直连 GitHub，限流时保留当前内容。本地构建不创建讨论。同步异常时查看 Actions 的 Sync published article discussions 步骤。

## 部署

GitHub Pages 的 Source 使用 GitHub Actions。推送到 `master` 或在该分支手动触发 Publish blog，工作流构建后仅发布 `dist/`。

工作流每小时第 17 分钟检查 `/next-release.json`。该文件仅包含下一次发布时间戳或 null。到期后重新构建并发布，不保证准点；也可以手动触发。上线前可用 `npm run build` 和 `npm run preview` 检查正式版。

执行 `npm test` 在临时副本里构建并检查三种格式，不会将示例发布到正式站。

### 航行日志与架构实验室

- 首页按最近更新排序，置顶优先。归档、上下篇和 RSS 保留首发日期。游戏记录来自 `src/game-releases.json`，每款游戏的新记录放在最前。
- Markdown 和 MDX 可在文件头添加 `revisions` 列表，每条包含 `date`（字符串 YYYY-MM-DD）和 `description`。创作中心发布已上线文章的正文改动时，自动按北京时间合并当天的修订记录。直接提交文章时请在文件头补充说明。
- 网站版本说明维护在 `src/site-releases.json`。日志在构建时汇总，入口为 `/log/`。实验目录在 `src/components/labs/topics.ts`，按文章路径末段关联到「看得见的架构」系列。
- 「继续阅读」仅在本机浏览器存储最近一篇文章的路径和阅读比例。读完、点击清除或清空站点数据后移除。
