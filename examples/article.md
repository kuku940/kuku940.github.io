---
title: 从写作到发布
description: 用流程图、公式和图片记录发布过程。
date: "2026-12-11T08:00:00+08:00"
path: notes/publishing
category: 工程实践
tags: [Astro, 写作]
cover: /favicon.svg
pinned: true
draft: false
---

## 发布流程

```mermaid
flowchart LR
  A[写文章] --> B[生成静态页面]
  B --> C[发布]
```

## 传输时间

文件大小为 $S$ 字节、带宽为 $B$ 比特每秒，则理想传输时间为：

$$
t=\frac{8S}{B}
$$

## 图集

<div class="gallery">
  <img src="/favicon.svg" alt="小星球图标" />
  <img src="/favicon.svg" alt="第二张示意图" />
</div>
