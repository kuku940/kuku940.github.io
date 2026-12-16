import { execFileSync } from 'node:child_process';
import { globSync, readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { load } from 'cheerio';
import { kindOf } from './kinds.mjs';

export const htmlFiles = globSync('public/articles/**/*.html').sort();
export const htmlUrl = file => '/' + file.slice('public/'.length).split('/').map(encodeURIComponent).join('/');

function firstPublished(file) {
  try {
    const dates = execFileSync('git', ['log', '--diff-filter=A', '--format=%aI', '--', file],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (dates) return dates.split('\n').at(-1);
  } catch { /* Also support local previews outside a Git checkout. */ }
  return statSync(file).mtime.toISOString();
}

// Parse only a copy for the catalogue and search. Astro publishes the original file.
export function readHtmlPost(file) {
  const $ = load(readFileSync(file, 'utf8'));
  const meta = key => $('meta[name="' + key + '"],meta[property="' + key + '"]').first().attr('content')?.trim();
  const date = meta('date') || meta('article:published_time') || $('time[datetime]').first().attr('datetime') || firstPublished(file);
  const title = $('title').first().text().trim() || meta('og:title') || $('h1').first().text().trim() || basename(file, '.html');
  const category = meta('category') || meta('article:section') || '未分类';
  const flag = key => {
    const value = meta(key)?.toLowerCase();
    if (value && value !== 'true' && value !== 'false') throw new Error(file + ': invalid ' + key);
    return value === 'true';
  };
  const cover = meta('cover') || meta('og:image');
  const tags = [...new Set((meta('tags') || meta('keywords') || '').split(/[,，]/).map(t=>t.trim()).filter(Boolean))];
  $('script,style,template,noscript,nav,footer,[hidden],[data-pagefind-ignore]').remove();
  const body = $('article,main').first().length ? $('article,main').first() : $('body');
  body.find('p,li,br,div,section,h1,h2,h3,h4,td').after(' ');
  const text = body.text().replace(/\s+/g, ' ').trim();
  const description = meta('description') || meta('og:description') || (body.find('p').first().text().trim() || text).slice(0, 120);
  const href = htmlUrl(file);
  return {
    title, category, tags, date, description, text, href, kind:kindOf({kind:meta('kind'),category,tags},true),
    draft: flag('draft'), pinned: flag('pinned'), publishAt: meta('publishAt') || meta('publish-at') || undefined,
    cover: cover && cover !== 'stack' && !cover.startsWith('/') && !cover.startsWith('https://')
      ? new URL(cover, 'https://kuku940.github.io' + href).pathname : cover,
  };
}
