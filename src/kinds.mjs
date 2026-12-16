export const kinds = {
  article: ['文章','阅读全文'], game: ['游戏','立即游玩'], tool: ['工具','打开工具'],
  report: ['报告','查看报告'], note: ['随笔','阅读随笔'], lab: ['实验','进入实验']
};

export function kindOf(meta, html=false) {
  if(meta.kind) {
    if(!Object.hasOwn(kinds,meta.kind) || typeof meta.kind!=='string') throw new Error('不支持的内容类型');
    if(meta.kind==='game'&&!html) throw new Error('游戏需要独立 HTML 文件');
    return meta.kind;
  }
  const label=[meta.category,...(meta.tags||[])].join(' ');
  if(html && /游戏|game/i.test(label))return 'game';
  if(/报告|报表|report/i.test(label))return 'report';
  if(/工具|tool/i.test(label))return 'tool';
  if(/实验|WebGL/i.test(label))return 'lab';
  return /随笔/.test(label)?'note':'article';
}
export const destination = p => p.kind==='game' ? p.href.replace(/^\/articles\//,'/games/').replace(/\.html$/,'/') : p.href;
