// Only a short code for each park location is stored. Links, labels and
// filenames are always derived from this table, never from visitor text.
export const places={
  clock:{title:'星光钟楼',href:'/clock/'},
  reef:{title:'星海水族馆',href:'/reef/'},
  lake:{title:'星湖观景台',href:'/lake/'},
  crystal:{title:'云鲸水晶球',href:'/crystal/'},
  voyage:{title:'云鲸夜航',href:'/voyage/'},
  lights:{title:'云鲸灯光秀',href:'/lights/'}
};
const positive=n=>Number.isSafeInteger(n)&&n>0;
export function valid(row){
  return !!row&&typeof row.place==='string'&&Object.hasOwn(places,row.place)
    &&positive(row.id)&&positive(row.added)&&row.added<253402214400000
    &&positive(row.width)&&row.width<=16384&&positive(row.height)&&row.height<=16384
    &&positive(row.size)&&typeof row.star==='boolean';
}

const pad=n=>String(n).padStart(2,'0');
export function dated(time){
  const local=new Date(time);
  return [local.getFullYear(),pad(local.getMonth()+1),pad(local.getDate())].join('-');
}

export function printName(row){
  return places[row.place].title+'-'+dated(row.added)+'-'+row.id+'.png';
}

export function choose(records,filter='all',oldest=false){
  const rows=records.filter(row=>valid(row)&&
    (filter==='all'||(filter==='star'?row.star:row.place===filter)));
  const sign=oldest?1:-1;
  return rows.sort((a,b)=>sign*(a.added-b.added||a.id-b.id));
}

// Keep the selected image in view as the number of slots changes. If that
// photo was removed, show its neighbour at the previous position.
export function book(rows,id,previous,slots){
  const found=rows.findIndex(row=>row.id===id);
  const index=found<0?Math.max(0,Math.min(previous,rows.length-1)):found;
  const page=Math.floor(index/slots);
  return {index,page,total:Math.ceil(rows.length/slots),selected:rows[index]??null,
    items:rows.slice(page*slots,(page+1)*slots)};
}
