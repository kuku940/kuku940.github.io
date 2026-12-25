import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { unlinkSync } from 'node:fs';
import { htmlFiles, readHtmlPost } from './src/html-posts.mjs';
import { buildTime, releaseTime, isUnlisted } from './src/publication.mjs';

const site = 'https://kuku940.github.io';
process.env.BLOG_BUILD_TIME = String(buildTime);
const html = htmlFiles.map(readHtmlPost);
const visible = html.filter(post => releaseTime(post) <= buildTime);

export default defineConfig({
  site,
  output: 'static',
  // Inline small page-specific styles while caching the shared layout separately.
  vite: {build: {assetsInlineLimit: (path, bytes) => path.endsWith('.css') ? bytes.length < 20 * 1024 : undefined}},
  trailingSlash: 'always',
  markdown: {
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math', 'mermaid'] },
  },
  integrations: [
    mdx(),
    sitemap({
      customPages: visible.map(post => site + post.href),
      filter: url => !isUnlisted(new URL(url).pathname),
    }),
    {
      name: 'filter-standalone-articles',
      hooks: {
        // Astro copies public/ verbatim, so hiding a listing alone is insufficient.
        'astro:build:done': ({ dir }) => {
          for (const post of html) {
            if (releaseTime(post) > buildTime) unlinkSync(new URL(post.href.slice(1), dir));
          }
        },
      },
    },
  ],
});
