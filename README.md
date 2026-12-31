<p align="center">
  <a href="https://kuku940.github.io/"><img width="640" src="public/orbits/cloud-whale-small.webp" alt="白鲸背着帐篷、篝火和小邮筒游过云海，点击前往不卜的宇宙游乐园"></a>
</p>

<h1 align="center">不卜的宇宙游乐园</h1>

<p align="center">
  <a href="https://kuku940.github.io/">首页</a> ·
  <a href="https://kuku940.github.io/games/">游乐场</a> ·
  <a href="https://kuku940.github.io/radio/">星际电台</a> ·
  <a href="https://kuku940.github.io/journal/">随笔</a> ·
  <a href="https://kuku940.github.io/about/">关于我</a>
</p>

2015 年，我搭了一个小博客，给下次遇到同一个问题的自己留张字条。后来我在里面修了一条霓虹高架，又开了家邮局。如今，连月球背面都有一台卖黄昏的贩卖机了。

## 今天玩点什么

摊开[游园地图](https://kuku940.github.io/map/)，让太空猫带路。点一个站点看介绍，再点一次出发。地图会读这台设备的游玩记录，点「印纪念票」能把去过的地方盖在一张票上，名字只印在保存的图片里。

先到[月背末班车](https://kuku940.github.io/play/vending/)的贩卖机投一枚免费星币。推荐选「猫咪罐头」，下一班车的乘客有点多。

想在星球上住一晚，就去[把月亮钓回家](https://kuku940.github.io/play/moon/)。拍下云鲸、营火或晚霞，用那束光当鱼饵。回家以后，把钓到的月亮放进池塘试试。

在[首页右下角](https://kuku940.github.io/#backstage)把星灯拖到云鲸胸前，拉动红杆。再去[捏一个星球](https://kuku940.github.io/play/whale/)，让小火车穿过你造的山谷。车站会随地形变化，捏山去极光岭，挖湖去镜湖湾，种树去萤火林，放雨云去雨后桥。看见熟悉的橙色帐篷时，试着连拉三下汽笛。点「取车票」带走重逢的那一刻，点相机拍下眼前的风景。

**来点刺激**

- [月港防线](https://kuku940.github.io/games/lunar-watch/)　和太空猫一起守住六波尸潮。第六波留一发潮汐炮，在首领蓄力时打断它。
- [霓虹超车](https://kuku940.github.io/games/neon-overpass/)　开上落日大桥。第三段开始，试试先打掉领队，看看另一列的重装车会怎样。
- [黑洞吞噬](https://kuku940.github.io/play/black-hole/)　拖着黑洞吞掉星星，再倒带一次。换个顺序，星系还会一样吗？

**随心创造**

- [创造星系](https://kuku940.github.io/play/galaxy/)　松手发射一颗彗星，给喜欢的星星取个名字。
- [粒子沙盒](https://kuku940.github.io/play/particles/)　在湖边放一场写着名字的烟花。长按后松手，还有一只猫。

**治愈一下**

- [双星邮局](https://kuku940.github.io/binary/?play)　借两颗恒星的引力，让纸飞机拐个弯，落进远处的信箱。
- [星际电台](https://kuku940.github.io/radio/)　在两个频道之间慢慢转动旋钮，听听杂音里藏着谁。

### 给明天留一封信

打开[我的小宇宙](https://kuku940.github.io/#haven)，给星球改个名字，寄出一片云、一束晚霞或一滴星雨。明天用同一个浏览器回来拆信，回礼会出现在星球上。转到喜欢的角度，就能把它存成明信片。

小猫也有自己的作息。中午它会抱着枕头打盹，凌晨两点再来看，也许能逮到它偷偷打游戏。想知道它的方向感有多好，去翻翻[宇航员证](https://kuku940.github.io/about/)的背面。

<details>
<summary>想提前看一场宇宙奇遇？</summary>

[鲸落星河](https://kuku940.github.io/?event=whales) · [宇宙停电](https://kuku940.github.io/?event=blackout) · [失重事件](https://kuku940.github.io/?event=gravity) · [飞碟偷字](https://kuku940.github.io/?event=ufo) · [宇宙初雪](https://kuku940.github.io/?event=snow)

在[奇遇放映室](https://kuku940.github.io/map/#cinema)点一格胶片就能选片。关掉动效时可以翻阅图文版，读完后点一下收下纪念物。

平时，奇遇会在你闲逛时偶尔出现。用上面的链接预览，不影响下次随机遇见的机会。看完一场，星球上就会多一件对应的纪念物。按 Esc 或滚动页面可以提前退出。关闭站内动态效果或启用系统的「减少动态效果」后，预览也不会播放。

星球、回信、纪念物和最近玩过的记录都保存在当前浏览器。清除站点数据前，记得先保存喜欢的明信片。

</details>

## 在本地运行

当前的 Astro 工程在 `master` 分支。[旧版 Hexo 站点](https://github.com/kuku940/kuku940.github.io/tree/v0.1)和历史记录保留在 `v0.1` 分支。

使用 Node.js 26。在仓库根目录运行以下命令，打开终端显示的本地地址。

```sh
npm ci
npm run dev
```

开发模式会显示草稿，完整搜索需要构建 Pagefind 索引。要检查发布后的效果，依次运行 `npm run build` 和 `npm run preview`。

| 想检查什么 | 在仓库根目录运行 |
| --- | --- |
| 内容发布、小游戏逻辑、星球与天象等自动化测试 | `npm test` |
| 构建正式站，再用 Playwright 和本机 Chrome 检查主要页面与交互 | `npm run test:browser` |
| 单独检查贩卖机的七种商品和卡货恢复 | 构建后运行 `node --test tests/browser/vending.test.mjs` |

浏览器测试默认使用本机 Chrome。也可以设置环境变量 `BROWSER_CHANNEL=chromium`，使用已安装的 Playwright Chromium。

## 想改哪一块

| 功能 | 入口 |
| --- | --- |
| 首页云鲸、太空猫与营地 | [横幅](src/Banner.astro)、[太空猫作息](src/components/Dream.astro)、[昼夜与天象](src/sky/calendar.mjs)、[页脚营地](src/components/Camp.astro) |
| 首页推荐与游乐场 | [首页卡片](src/Launchpad.astro)、[玩法目录](src/play/catalog.ts)、[游乐场](src/pages/games/index.astro) |
| 月背末班车 | [车站](src/pages/play/vending.astro)、[商品](src/vending/products.ts)、[演出](src/vending/effects.ts) |
| 云鲸出逃记 | [幕后机关](src/whale/Backstage.astro)、[地形与水路](src/whale/world.mjs)、[车厢与相机](src/whale/scene.js)、[触控与存档](src/whale/game.js) |
| 我的小宇宙 | [明信片与回礼](src/haven/world.mjs)、[星球绘制](src/haven/paint.ts)、[浏览器存档](src/haven/visit.ts) |
| 宇宙奇遇 | [概率和冷却时间](src/surprises/chance.mjs)、[触发与退出](src/surprises/visit.ts)、[五场动画](src/surprises/scenes.ts)、[奇遇放映室](src/surprises/Screening.astro) |
| 关于我 | [航行轨迹](src/pages/about.astro)、[宇航员证](src/components/CrewCard.astro) |
| 更新记录 | [游戏版本](src/game-releases.json)和[小站更新](src/site-releases.json)汇入[航行日志](https://kuku940.github.io/log/) |

首页的「随便玩玩」会避开同一标签页里上次随机选中的目的地。游乐场按「来点刺激」「随心创造」「治愈一下」分组，也可以按最近玩过或收藏筛选。旧的 `/play/` 入口会转到 `/games/`，各个玩具的独立地址保持不变。

### 更新霓虹超车

游戏本体在 [neon-overpass.html](public/articles/neon-overpass.html)，封面在 [neon-overpass.png](public/articles/neon-overpass.png)。更新时把新记录放在 `src/game-releases.json` 对应数组的最前面。检查普通开局、每日挑战、手机全屏和旧战绩读取。存档沿用 `neon-overpass-1`，备份使用 `neon-overpass-1-backup`。

[游戏详情页](https://kuku940.github.io/games/neon-overpass/)提供战绩、每日挑战和离线下载。暂停菜单可以导出、导入战绩。离线文件和在线版本可能使用不同的浏览器存储。

## 写文章

| 格式 | 文章位置 | 打开方式 |
| --- | --- | --- |
| Markdown | `src/posts/*.md` | 博客阅读页 |
| MDX | `src/posts/*.mdx` | 博客阅读页，可引入 Astro 组件 |
| HTML | `public/articles/**/*.html` | 原样打开独立页面，保留样式和脚本 |

公开内容按类型进入相应栏目。独立 HTML 和 MDX 能执行代码，请只提交可信内容。模板放在 `examples/`，不会自动发布。

### 内容会出现在哪里

- Markdown 和 MDX 在文件头设置 `kind`，独立 HTML 在 head 里设置 `<meta name="kind" content="game">`。支持 `article`、`note`、`report`、`lab` 和仅限 HTML 的 `game`。省略时按分类和标签推断。
- [随笔](https://kuku940.github.io/journal/)提供筛选、收藏和续读。[探索星图](https://kuku940.github.io/archives/)按年份归档，整合分类和标签。按 Ctrl / Cmd + K 打开站内搜索。
- 游乐场会收录已公开的独立 HTML 游戏。详情页使用 `/games/文件名/`，独立版保留 `/articles/文件名.html`。收藏和讨论沿用原始地址。
- 十篇架构文章已删除，原文链接不再生成。配套实验仍可通过 `/labs/` 访问，公开列表、搜索、RSS 和站点地图不收录实验页。实验页的可见性由 [publication.mjs](src/publication.mjs) 控制。

### 导入与导出

[创作中心](https://kuku940.github.io/editor/) 支持拖入 MD、MDX、HTML、ZIP。新稿默认勾选「仅草稿」。草稿箱只保存在当前浏览器的本站存储中，不会自动提交或跨设备同步。清理浏览器数据前请导出备份。

在「文章设置」中确认类型、路径、分类、封面等信息。独立 HTML 需显式 head 标签，路径为 `articles/文件名.html`。已有内容更新请登录编辑器的创作中心，将同格式文件拖到原记录上，或点该行的「导入更新版本」，锁定原地址并保留发布日期。导入后仍要确认发布。历史版本可对比或恢复。

ZIP 仅支持一个 UTF-8 入口文件和同级或下级的静态资源，最多 64 个文件，压缩前后均不超过 2 MB。HTML 通过 base 引用包内资源，请勿自行设置 base。Markdown/MDX 支持常规相对路径图片语法。发布时每包写入独立的 `public/bundles/` 子目录，与正文同一次提交，旧资源保留供历史恢复。HTML 预览隔离存储、限制网络访问，MDX 不执行组件。复杂依赖请本地构建验证。导出未发布的包会包含资源，已发布的资源仍需从仓库备份。

### 写作模板

- [Markdown](examples/article.md) 示例包含封面、置顶、流程图、行内公式、独立公式和图集。
- [MDX](examples/chart.mdx) 示例包含交互图表、时序图和数学公式。
- [HTML](examples/report.html) 示例包含独立页面、自定义脚本与文章元数据。

### MD 与 MDX

下面的文件头适用于两种格式。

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

用 `mermaid` 围栏代码块绘制流程、时序和架构图。Mermaid 按需在浏览器加载，脚本不可用时显示图表源码。KaTeX 在构建时排版。行内写 `$x^2$`，单独公式用两行 `$$` 包围。

阅读页支持图片放大、缩放、左右方向键切换和 Esc 关闭。多图可放进 `<div class="gallery">`（MDX 用 `className`）。带链接的图片和标注 `data-no-zoom` 的元素不进入预览。相邻文章按时间排序，相关文章按共同标签和分类推荐，最多三篇。

MDX 示例见 [chart.mdx](examples/chart.mdx)。放到 `src/posts/` 后，可以用下面的写法加载仓库中的交互图表。

```mdx
import Transfer from '../components/Transfer.astro';

<Transfer megabytes={10} />
```

交互由组件自身的浏览器脚本提供，无需服务端。React、Vue 等组件需要另配对应集成。

### 独立 HTML

将 UTF-8 HTML 放在 `public/articles/` 下即可。比如 `public/articles/demo/index.html` 的地址是 `/articles/demo/index.html`，同目录可放 CSS、图片和 JS。示例见 [report.html](examples/report.html)。想指定文章信息时，在 `<head>` 中加入以下字段。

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
| `pinned` | 在近文排序中优先显示，归档和 RSS 仍按日期排列。 |
| `draft` | 为 true 时始终不发布。用 `npm run dev` 在本机预览，发布前改为 false。 |
| `date` | 显示日期，默认也是发布时间。仅写日期时按北京时间零点发布。 |
| `publishAt` | 可选，另设发布时间，例如 `publishAt: "2027-01-01T09:00:00+08:00"`。HTML 用 `publish-at`。 |

**请把私密草稿留在本地。**  草稿和未来文章的页面不会进入正式站点，但推送后 GitHub 仍公开源码，独立附件和封面也可能已发布。开发服务器能看到草稿，请勿暴露到公网。

## 用创作中心发布与同步

在 [写文章](https://kuku940.github.io/editor/) 打开创作中心。站主使用 [GitHub 细粒度令牌](https://github.com/settings/personal-access-tokens/new)，限定为 `kuku940.github.io` 一个仓库，Contents 读写，Actions 只读。不要提供账号密码、SSH 密钥或经典令牌。连接只在当前页面的内存中保持，可随时断开。不向任何人发送令牌。

- 在文章列表搜索并打开 MD、MDX 或独立 HTML。新建文章为 Markdown。MDX 仅编辑源码，不在浏览器里执行组件。独立 HTML 的标题和发布元数据以标题栏和文章设置为准，导出和发布时写入 head。单篇远程文件限制 2 MB。
- 发布将取消仅草稿并提交到公开的 master。定时和下架只影响站点展示，仓库及 Git 历史可见。历史恢复新建提交，不改写历史。每次发布前检查文章路径、远端版本、分支头。并发修改请保留草稿、重新载入后合并。页面底部可查看部署进度。
- 定时列表可以编辑时间或下架。分类和标签支持批量重命名、合并。创建新分类和标签可从文章设置操作。
- 粘贴、拖入或在图片库选择 PNG/JPEG/WebP，最多 8 张、每张 15 MB。确认后公开上传到 public/uploads/，最长边 2048，自动插入。请勿上传私密资料。
- 草稿箱和收藏页提供手动同步。另建仅 Gists 读写的细粒度令牌，选用独立长口令。本机加密后写入 Secret Gist。两台设备使用同一账号、同一口令，依次同步。同步保留冲突副本。本机删除草稿不删除云备份，收藏按操作时间合并。单份加密后上限 900 KB。忘记口令无法恢复，请另存重要原稿。

### 版本与备份

- 提交后读取本次提交版本。另一台设备更新同一篇文章时，下一次发布会要求重新载入。历史版本按同一提交分页，每次最多 100 条。
- 2 MB 上限以最终文件的 UTF-8 字节数计算，包含文件头。超过限制的远程文章在列表中单独标记。如果有无法读取的 Markdown 或 MDX，仍可改原文，但核实路径前不能新增或改址。
- 图片回收站只更新仓库里的 `src/archived-images.json`，不会删除原图，其他设备和未同步草稿中的链接仍然有效。移入回收站不撤销公开访问权限。
- 云同步兼容已有加密备份。每次写入新文件，只清理本次已读取的旧快照。并发版本会在再次同步时合并。单端修改更新原稿，双端冲突保留副本。升级前已打开的页面请先刷新。

## 读者互动

- 收藏默认仅存于本机，入口为 [我的收藏](https://kuku940.github.io/favorites/)。
- 正式站模板页面向不蒜子发送不含查询参数和片段的页面地址，显示浏览次数，不代表独立读者数。开启 Do Not Track 时跳过统计。编辑器和独立 HTML 不计数。[访问统计](https://kuku940.github.io/stats/) 按累计阅读量排序。
- 站内评论和点赞需要在仓库 Settings 开启 Discussions，保留 Announcements 或 General 分类，仅对此仓库安装 [giscus](https://github.com/apps/giscus)。下次发布或定时检查自动识别。新互动使用 Discussions。原 Issue 评论、点赞和快照独立保留。未授权时保留 GitHub 原帖入口。
- 发布任务用内置 GitHub Token 为可见文章创建或复用公开 Issue，按路径关联。重命名标题不影响讨论，修改文章路径会新建讨论。仓库需启用 Issues，并允许工作流写入 Issues。
- 读者登录 GitHub 留言或给首帖添加 +1。发布时在 `threads.json` 保存点赞数和最近 10 条公开评论的纯文本摘要，每条最多 1200 个字符。每小时检查变化，更新或删除评论后，下一次成功同步才会反映在站内。手动刷新直连 GitHub，限流时保留当前内容。本地构建不创建讨论。同步异常时查看 Actions 的 Sync published article discussions 步骤。

## 航行日志与文章修订

- 首页最多展示三篇近文，优先展示置顶内容，其余按更新时间排列。随笔页将游戏排在文章之后。归档、上下篇和 RSS 保留首发日期。游戏记录来自 `src/game-releases.json`，每款游戏的新记录放在最前。
- Markdown 和 MDX 可在文件头添加 `revisions` 列表，每条包含 `date`（字符串 YYYY-MM-DD）和 `description`。创作中心发布已上线文章的正文改动时，自动按北京时间合并当天的修订记录。直接提交文章时请在文件头补充说明。
- 网站版本说明维护在 `src/site-releases.json`。日志在构建时汇总，入口为 `/log/`。
- 「继续阅读」仅在本机浏览器存储最近一篇文章的路径和阅读比例。读完、点击清除或清空站点数据后移除。

## 部署

GitHub Pages 的 Source 使用 GitHub Actions。推送到 `master` 或在该分支手动触发 Publish blog，[发布工作流](.github/workflows/pages.yml)运行测试、构建和浏览器检查，成功后发布 `dist/`。

工作流每小时第 17 分钟检查 `/next-release.json`。该文件仅包含下一次发布时间戳或 null。到期后重新构建并发布，不保证准点。也可以手动触发。上线前可用 `npm run build` 和 `npm run preview` 检查正式版。

执行 `npm test` 在临时副本里构建并检查三种格式，不会将示例发布到正式站。
