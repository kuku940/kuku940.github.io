import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { load } from 'cheerio';
import { readHtmlPost } from '../src/html-posts.mjs';
import { releaseTime } from '../src/publication.mjs';
import { openFile, exportFile } from '../src/editor/document.mjs';

test('Shanghai midnight is consistent across time zones and drafts never release', () => {
  const date = '2026-12-14';
  assert.equal(releaseTime({ date }), Date.parse('2026-12-13T16:00:00Z'));
  assert.equal(releaseTime({ date, draft: true }), Infinity);
  assert.throws(() => releaseTime({ date, draft: 'false' }));
  assert.throws(() => releaseTime({ date: '2026-12-14T19:00:00' }));
});

test('HTML metadata excludes scripts and hidden text', () => {
  const page = readHtmlPost('examples/report.html');
  assert.equal(page.date, '2026-12-14');
  assert.deepEqual(page.tags, ['构建', 'HTML']);
  assert.match(page.text, /增量编译/);
  assert.doesNotMatch(page.text, /querySelector|平均耗时/);
});

test('a mixed build preserves standalone HTML and lists all formats', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'bubu-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const entry of ['src', 'public', 'scripts', 'examples', 'astro.config.mjs', 'package.json']) {
    // Keep the Dec 15 release fixture independent of newer posts on the real site.
    cpSync(entry, join(cwd, entry), { recursive: true,
      filter: file => {
        const path=resolve(file);
        if(path.startsWith(resolve('src/posts') + '/'))return path===resolve('src/posts/relaunch.md');
        if(path.startsWith(resolve('public/articles') + '/')&&path.endsWith('.html'))return path===resolve('public/articles/neon-overpass.html');
        return true;
      }
    });
  }
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'dir');
  cpSync('examples/chart.mdx', join(cwd, 'src/posts/test.mdx'));
  const article = openFile(readFileSync('examples/article.md', 'utf8'), 'article.md');
  writeFileSync(join(cwd, 'src/posts/example.md'), exportFile(article));
  cpSync('examples/report.html', join(cwd, 'public/articles/测试 报告.html'));
  const release = '2026-12-15T10:00:00+08:00';
  for (const [slug, flag] of [['delayed', 'publishAt: "' + release + '"'], ['draft', 'draft: true']]) {
    const html = '<meta name="date" content="2026-12-10"><title>' + slug + '</title>';
    const meta = slug === 'draft' ? '<meta name="draft" content="true">' : '<meta name="publishAt" content="' + release + '">';
    writeFileSync(join(cwd, 'public/articles/' + slug + '.html'), html + meta);
    for (const ext of ['md', 'mdx']) {
      const path = slug + '-' + ext;
      writeFileSync(join(cwd, 'src/posts/' + path + '.' + ext),
        ['---','title: '+path,'date: "2026-12-10"','path: '+path,flag,'---',path].join('\n'));
    }
  }
  const build = time => execFileSync('npm', ['run','build'], {
    cwd, encoding:'utf8', env: { ...process.env, BLOG_BUILD_TIME: String(time) }
  });
  const log = build(Date.parse(release)-1);
  const read = path => readFileSync(join(cwd, 'dist', path), 'utf8');
  const exists = path => existsSync(join(cwd,'dist',path));
  assert.equal(load(read('editor/index.html'))('#studio #code').length, 1);
  const home=load(read('index.html'));
  assert.equal(home('.home .scene-art img').attr('src'),'/orbits/takeoff.webp');
  assert.equal(home('.flight, #change-scene, [data-route], #choices [data-value]').length,0);
  assert.deepEqual(home('#choices input').toArray().map(n=>n.attribs.id),['motion','reading']);
  for(const route of ['editor','archives','notes/publishing']){
    assert.equal(load(read(route+'/index.html'))('.flight, #choices [data-value], #art, #density').length,0);
  }
  const legacy=load(read('play/index.html'));
  assert.equal(legacy('link[rel=canonical]').attr('href'),'https://kuku940.github.io/games/');
  assert.equal(legacy('meta[name=robots]').attr('content'),'noindex');
  const map=read('sitemap-0.xml');
  assert.ok(!map.includes('/play/</loc>') && map.includes('/games/</loc>') && map.includes('/play/galaxy/</loc>'));
  const threads=JSON.parse(read('threads.json'));
  assert.ok(threads.some(p=>p.href==='/notes/publishing/'));
  assert.ok(threads.every(p=>!p.href.includes('draft') && !p.href.includes('delayed')));
  assert.ok(load(read('favorites/index.html'))('[data-bookmark]').length>=3);
  assert.equal(load(read('notes/publishing/index.html'))('#discussion').attr('data-post'),'/notes/publishing/');
  assert.equal(JSON.parse(read('next-release.json')), Date.parse(release));
  assert.equal(load(read('index.html'))('.row h3').first().text(), '从写作到发布');
  assert.match(read('notes/publishing/index.html'), /class="katex-display"/);
  assert.match(read('notes/bandwidth/index.html'), /class="language-mermaid"/);
  assert.match(read('notes/bandwidth/index.html'), /rel="prev"/);
  assert.match(read('notes/bandwidth/index.html'), /rel="next"/);
  assert.match(read('notes/bandwidth/index.html'), /相关文章/);
  for (const name of ['draft','delayed']) {
    assert.ok(!exists('articles/'+name+'.html') && !exists(name+'-md/index.html') && !exists(name+'-mdx/index.html'));
    for (const file of ['rss.xml','index.html','archives/index.html','sitemap-0.xml']) {
      assert.ok(!read(file).includes(name+'-md') && !read(file).includes('articles/'+name+'.html'));
    }
  }
  const html = 'articles/测试 报告.html';
  assert.equal(read(html), readFileSync('examples/report.html', 'utf8'));
  assert.match(read('notes/bandwidth/index.html'), /<transfer-estimate/);
  assert.match(read('tags/HTML/index.html'), /站点构建报告/);
  assert.match(read('tags/MDX/index.html'), /带宽与传输时间/);
  const rss = load(read('rss.xml'), { xml: true });
  const urls = rss('item link').map((_,el) => decodeURI(rss(el).text())).get();
  assert.ok(urls.some(url => url.endsWith('/' + html)));
  assert.ok(urls.some(url => url.endsWith('/notes/bandwidth/')));
  assert.ok(urls.some(url => url.endsWith('/2026/12/12/relaunch/')));
  assert.ok(decodeURI(read('sitemap-0.xml')).includes('/' + html + '<'));
  assert.ok(log.includes('Pagefind indexed ' + urls.length + ' articles'));
  build(Date.parse(release));
  for (const suffix of ['-md/index.html', '-mdx/index.html']) {
    assert.ok(exists('delayed'+suffix) && !exists('draft'+suffix));
  }
  assert.ok(exists('articles/delayed.html') && !exists('articles/draft.html'));
  assert.equal(load(read('rss.xml'), {xml:true})('item').length, urls.length+3);
  assert.equal(JSON.parse(read('next-release.json')), null);
});
