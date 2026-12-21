import { parse, stringify } from 'yaml';
import { validPath } from '../path.mjs';

/** @returns {{id:string, body:string, meta:Record<string,any>, remote?:{path:string,sha:string}}} */
export function fresh() {
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0,10);
  const id = crypto.randomUUID();
  return { id, body: '', meta: {
    title:'', date:today, path:'notes/'+today+'-'+id.slice(0,6),
    description:'', category:'随笔', tags:[], pinned:false, draft:true,
  }};
}

function checkMeta(meta) {
  for (const key of ['title','path','category','cover','description']) {
    if (meta[key] !== undefined && typeof meta[key] !== 'string') throw new Error(key+' 必须是文本');
  }
  for (const key of ['draft','pinned']) {
    if (typeof meta[key] !== 'boolean') throw new Error(key+' 必须为 true 或 false');
  }
  if (meta.tags.some(tag=>typeof tag!=='string')) throw new Error('标签必须是文本');
  if (meta.revisions!==undefined && (!Array.isArray(meta.revisions) ||
      meta.revisions.some(r=>typeof r?.date!=='string' || !/^\d{4}-\d\d-\d\d$/.test(r.date) ||
        !Number.isFinite(Date.parse(r.date)) || typeof r.description!=='string')))throw new Error('请检查修订日期和说明');
  if (!meta.date) throw new Error('请填写文章日期');
  for (const value of [meta.date, meta.publishAt].filter(v=>v!==undefined && v!=='')) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:T.*(?:Z|[+-]\d\d:\d\d))?$/.test(value)
        || !Number.isFinite(Date.parse(value))) throw new Error('请检查日期和发布时间');
  }
}

export function openFile(source, filename, previousMeta) {
  const doc = fresh();
  if(previousMeta){
    doc.meta.category=previousMeta.category;
    doc.meta.tags=[...previousMeta.tags];
  }
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  doc.meta.title = filename.replace(/\.(mdx?|markdown)$/i, '');
  doc.body = text;
  if (/^---[ \t]*\n/.test(text)) {
    const match = /^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)/m.exec(text);
    if (!match) throw new Error('文件头缺少结束分隔线');
    const data = parse(match[1], { maxAliasCount: 0 });
    if (data != null && (typeof data !== 'object' || Array.isArray(data))) throw new Error('文件头格式不正确');
    doc.meta = { ...doc.meta, ...data };
    doc.body = text.slice(match[0].length).replace(/^\n/, '');
    if (!Array.isArray(doc.meta.tags)) doc.meta.tags = String(doc.meta.tags || '').split(/[,，]/).map(t=>t.trim()).filter(Boolean);
    if (data?.path && !('draft' in data)) doc.meta.draft = false;
    checkMeta(doc.meta);
  }
  return doc;
}

export function exportFile(doc) {
  checkMeta(doc.meta);
  const meta = {...doc.meta, title:doc.meta.title.trim(), path:doc.meta.path.trim()};
  if (!meta.title) throw new Error('请填写文章标题');
  if (!validPath(meta.path)) throw new Error('文章路径无效或与站点页面冲突');
  if (meta.cover && !/^(?:stack$|\/(?!\/)|https:\/\/)/.test(meta.cover)) throw new Error('封面需使用站内路径或 HTTPS 地址');
  if (!meta.publishAt) delete meta.publishAt;
  if (!meta.cover) delete meta.cover;
  if (!meta.description) meta.description = doc.body.split('\n').find(line=>line.trim() && !line.startsWith('#'))?.slice(0,120) || meta.title;
  return '---\n' + stringify(meta, { lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE', defaultKeyType:'PLAIN' }) + '---\n\n' + doc.body;
}
