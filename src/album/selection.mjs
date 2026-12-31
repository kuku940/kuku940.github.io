// Keep the editor's order stable if a new photo is taken in another tab.
// Only the displayed shot starts selected. Additional pictures are opt-in.
export function selection(visible,current,pageSize=8){
  if(!visible.length||!Number.isSafeInteger(pageSize)||pageSize<1)return null;
  const rows=visible.slice(),total=Math.ceil(rows.length/pageSize);
  const index=rows.findIndex(row=>row.id===current);
  if(index<0)return null;
  let page=Math.floor(index/pageSize);
  const marked=[rows[index]];
  return {
    get sheets(){return total},
    get page(){return page},
    get picked(){return marked.slice()},
    get visible(){return rows.slice(page*pageSize,(page+1)*pageSize)},
    go(by){page=(page+(by<0?-1:1)+total)%total},
    rank(id){return marked.findIndex(row=>row.id===id)+1},
    toggle(slot){
      if(!Number.isInteger(slot)||slot<0||slot>=pageSize)return false;
      const row=rows[page*pageSize+slot];
      if(!row)return false;
      const i=marked.indexOf(row);
      if(i>=0)marked.splice(i,1);
      else if(marked.length<4)marked.push(row);
      else return false;
      return true;
    },
    reverse(){marked.reverse()},
    validIn(records){
      return marked.every(row=>records.some(r=>row.id===r.id&&row.token===r.token));
    }
  };
}
