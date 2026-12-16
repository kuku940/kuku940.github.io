import { unified } from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import math from 'remark-math';
import rehype from 'remark-rehype';
import katex from 'rehype-katex';
import stringify from 'rehype-stringify';
import DOMPurify from 'dompurify';
import {imagePreviews} from './center.mjs';
import {previewAsset} from './sandbox.mjs';

const pipeline = unified().use(parse).use(gfm).use(math)
  .use(rehype, {allowDangerousHtml:true}).use(katex).use(stringify, {allowDangerousHtml:true});

let revision = 0;
let timer = 0;
export function preview(output: HTMLElement, source: string, assets?:{path:string,base64:string}[]) {
  const version = ++revision;
  clearTimeout(timer);
  timer = window.setTimeout(async () => {
    try {
      const html = String(pipeline.processSync(source));
      const safe = DOMPurify.sanitize(html, {
        RETURN_DOM_FRAGMENT: true, SANITIZE_NAMED_PROPS:true,
        FORBID_TAGS:['style','form','iframe','button','audio','video','object','embed','template'],
        FORBID_ATTR:['autofocus','srcset','formaction','name','id'],
      });
      for (const node of safe.querySelectorAll('[style]')) {
        if (!node.closest('.katex')) node.removeAttribute('style');
      }
      safe.querySelectorAll('input').forEach(input=>input.disabled=true);
      safe.querySelectorAll('img').forEach(img=>{
        const src=previewAsset(assets,img.getAttribute('src'))||imagePreviews.get(img.getAttribute('src'));
        if(src)img.src=src;
      });
      safe.querySelectorAll('a').forEach(a=>{ a.target='_blank'; a.rel='noopener noreferrer' });
      output.replaceChildren(safe);
      const blocks = output.querySelectorAll('pre > code.language-mermaid');
      if (!blocks.length) return;
      const { default: mermaid } = await import('mermaid');
      mermaid.initialize({ startOnLoad:false, securityLevel:'strict', suppressErrorRendering:true });
      for (const [n,code] of blocks.entries()) {
        if (version !== revision) return;
        try {
          const { svg } = await mermaid.render('preview-'+version+'-'+n,code.textContent || '');
          if(version !== revision) return;
          const diagram = document.createElement('figure');
          diagram.className='diagram';
          diagram.innerHTML=svg;
          code.closest('pre')!.replaceWith(diagram);
        } catch { /* Keep incomplete diagrams as source while typing. */ }
      }
    } catch {
      if (version === revision) output.textContent = source;
    }
  }, 180);
}
