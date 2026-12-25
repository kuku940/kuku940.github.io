import { existsSync, globSync, readFileSync } from 'node:fs';
import * as pagefind from 'pagefind';
import { htmlFiles, readHtmlPost } from '../src/html-posts.mjs';
import { destination, kinds } from '../src/kinds.mjs';
import { isUnlisted } from '../src/publication.mjs';
import { catalog } from '../src/lab/catalog.mjs';

function checked(result) {
  if (result.errors.length) throw new Error(result.errors.join('\n'));
  return result;
}

try {
  const { index } = checked(await pagefind.createIndex());
  let count = 0, pages = 0;
  for (const path of globSync('**/index.html', { cwd: 'dist' })) {
    if (path.startsWith('articles/') || isUnlisted('/' + path.slice(0, -'index.html'.length))) continue;
    const content = readFileSync('dist/' + path, 'utf8');
    if (!content.includes('data-pagefind-body')) continue;
    checked(await index.addHTMLFile({ sourcePath: path, content }));
    if(path.startsWith('labs/') || path.startsWith('log/'))pages++;
    else count++;
  }
  // Standalone documents need neither Pagefind attributes nor a matching html lang.
  for (const file of htmlFiles) {
    if (!existsSync('dist/' + file.slice('public/'.length))) continue;
    const post = readHtmlPost(file);
    const { title, text, description, tags, category } = post;
    checked(await index.addCustomRecord({
      language: 'zh-cn', url: destination(post), meta: { title },
      content: [title, description, kinds[post.kind][0], category, ...tags, text].join(' '),
    }));
    count++;
  }
  for(const [key,tool] of Object.entries(catalog)){
    checked(await index.addCustomRecord({
      language:'zh-cn', url:'/tools/#'+key, meta:{title:tool.name+' · 轨道实验室'},
      content:['轨道实验室 工具',key,tool.name,tool.keywords,...tool.modes].join(' ')
    }));
  }
  checked(await index.addCustomRecord({language:'zh-cn',url:'/radio/',meta:{title:'星际电台 · Orbit FM'},content:'星际电台 音乐 旋律 音序器 作曲 Orbit FM radio'}));
  checked(await index.addCustomRecord({language:'zh-cn',url:'/binary/',meta:{title:'引力之间 · 双星系统'},content:'引力之间 双星系统 双星 纪念日 星愿 许愿 星空 纪念卡 Binary Stars'}));
  checked(await index.writeFiles({ outputPath: 'dist/pagefind' }));
  console.log('Pagefind indexed ' + count + ' articles and ' + pages + ' additional pages');
} finally {
  await pagefind.close();
}
