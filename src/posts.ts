import type { MDXInstance } from 'astro';
import { htmlFiles, readHtmlPost } from './html-posts.mjs';
import { buildTime, releaseTime } from './publication.mjs';
import { validPath } from './path.mjs';
import {activity} from './activity.mjs';
import games from './game-releases.json';
import site from './site-releases.json';
import { kindOf } from './kinds.mjs';

type Post = {
  path: string; title: string; date: string; category: string; tags: string[];
  description: string; cover?: string;
  revisions?: {date:string,description:string}[]; draft?: boolean; pinned?: boolean; publishAt?: string;
};
export const link = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path;
const minutes = (text: string) => Math.max(1, Math.ceil(text.replace(/\s/g, '').length / 400));
const files = import.meta.glob<MDXInstance<Post>>('./posts/*.{md,mdx}', { eager: true });
const sources = import.meta.glob<string>('./posts/*.{md,mdx}', { query: '?raw', import: 'default', eager: true });
const paths = new Set<string>();
const articles = Object.entries(files).map(([file, { frontmatter, Content, getHeadings }]) => {
  const { path } = frontmatter;
  if (!validPath(path) || paths.has(path)) {
    throw new Error(file + ': 重复、保留或无效的文章路径 ' + path);
  }
  paths.add(path);
  return {
    ...frontmatter, Content, getHeadings, href: link(path+'/'),
    category: frontmatter.category || '未分类', tags: frontmatter.tags ?? [],
    kind:kindOf(frontmatter), minutes: minutes(sources[file]),
  };
});
const standalone = htmlFiles.map(file => {
  const { text, ...metadata } = readHtmlPost(file);
  return { ...metadata, minutes: minutes(text) };
});
const all = [...articles, ...standalone];
const scheduled = all.map(releaseTime).filter(t => Number.isFinite(t) && t > buildTime);
export const nextRelease = scheduled.length ? Math.min(...scheduled) : null;
const visible = (post: typeof all[number]) => import.meta.env.DEV || releaseTime(post) <= buildTime;
export const readerPosts = articles.filter(visible);
export const posts = all.filter(visible);
for (const post of posts) {
  if (!post.title || typeof post.date !== 'string' || !/^\d{4}-\d\d-\d\d/.test(post.date)
      || !Number.isFinite(Date.parse(post.date)) || !Array.isArray(post.tags)) {
    throw new Error(post.href + ': 请检查标题、日期和标签');
  }
  if (post.cover && post.cover !== 'stack' && !/^(?:\/(?!\/)|https:\/\/)/.test(post.cover)) {
    throw new Error(post.href + ': 封面请使用站内绝对路径或 HTTPS 地址');
  }
}
posts.sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
export const {latest,events}=activity(posts,games,site,buildTime);
export const categories = [...new Set(posts.map(p=>p.category))];
export const tags = [...new Set(posts.flatMap(p=>p.tags))];
