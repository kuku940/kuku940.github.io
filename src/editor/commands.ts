import { EditorView, keymap, placeholder } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap, undo, redo } from '@codemirror/commands';
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { markdown } from '@codemirror/lang-markdown';
import { tags as t } from '@lezer/highlight';

const colors = HighlightStyle.define([
  {tag:t.heading, color:'var(--accent)', fontWeight:'bold', fontSize:'1.12em'},
  {tag:t.strong, fontWeight:'bold'}, {tag:t.emphasis, fontStyle:'italic'},
  {tag:[t.url,t.link], color:'var(--accent)'}, {tag:t.monospace, color:'var(--syntax)'},
  {tag:[t.processingInstruction,t.quote,t.meta], color:'var(--muted)'},
]);

export function editorState(doc:string, change:(text:string)=>void) {
  return EditorState.create({doc,extensions:[
    history(), markdown(), syntaxHighlighting(colors), EditorView.lineWrapping,
    placeholder('开始写作…'), EditorView.contentAttributes.of({'aria-label':'Markdown 正文',tabindex:'0'}),
    keymap.of([
      {key:'Mod-b',run:view=>format(view,'bold')},
      {key:'Mod-i',run:view=>format(view,'italic')},
      ...defaultKeymap, ...historyKeymap,
    ]),
    EditorView.updateListener.of(update=>{
      if(update.docChanged) change(update.state.doc.toString());
    }),
  ]});
}

const marks:Record<string,string> = {bold:'**',italic:'*',strike:'~~',code:'`'};
const prefixes:Record<string,string> = {h2:'## ',h3:'### ',list:'- ',ordered:'1. ',quote:'> ',task:'- [ ] '};
const blocks:Record<string,string> = {
  block:'```js\n代码\n```',
  table:'| 项目 | 数值 |\n| --- | --- |\n| A | 1 |',
  math:'$$\nx^2 + y^2 = z^2\n$$',
  diagram:'```mermaid\nflowchart LR\n  A[开始] --> B[完成]\n```',
  line:'---',
};

export function insert(view:EditorView, text:string, start=text.length, end=start) {
  const {from,to}=view.state.selection.main;
  view.dispatch({changes:{from,to,insert:text},selection:{anchor:from+start,head:from+end},scrollIntoView:true,userEvent:'input'});
  view.focus();
}

export function format(view:EditorView, command:string) {
  const {state}=view;
  const {from,to}=state.selection.main;
  const selected=state.sliceDoc(from,to);
  const mark=marks[command];
  if(command==='undo'||command==='redo') {
    (command==='undo'?undo:redo)(view);
  } else if(mark) {
    const n=mark.length;
    if(from>=n && state.sliceDoc(from-n,from)===mark && state.sliceDoc(to,to+n)===mark) {
      view.dispatch({changes:{from:from-n,to:to+n,insert:selected},selection:{anchor:from-n,head:to-n}});
    } else {
      const value=selected || '文本';
      insert(view,mark+value+mark,n,n+value.length);
    }
  } else if(prefixes[command]){
    const first=state.doc.lineAt(from);
    const last=state.doc.lineAt(Math.max(from,to-1));
    const lines=state.sliceDoc(first.from,last.to).split('\n');
    const remove=lines.every(line=>command==='ordered'?/^\d+\. /.test(line):line.startsWith(prefixes[command]));
    const text=lines.map((line,i)=>{
      const raw=line.replace(/^(?:#{1,6} |[-*] \[[ x]\] |[-*>] |\d+\. )/,'');
      return remove ? raw : (command==='ordered'?(i+1)+'. ':prefixes[command])+raw;
    }).join('\n');
    view.dispatch({changes:{from:first.from,to:last.to,insert:text},selection:{anchor:first.from+text.length},scrollIntoView:true});
  } else if(blocks[command]){
    const block=blocks[command].replace('代码',()=>selected||'代码').replace('x^2 + y^2 = z^2',()=>selected||'x^2 + y^2 = z^2');
    const pad=from ? '\n\n':'';
    insert(view,pad+block+'\n\n');
  }
  view.focus();
  return true;
}
