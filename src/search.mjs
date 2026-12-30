// A single result must explain every word. Preserve the menu order for ties.
const fold=text=>text.normalize('NFKC').toLowerCase();
const words=text=>fold(text).match(/[\p{L}\p{N}]+/gu)??[];

/** @template {{title:string,aliases:string}} T
 * @param {T[]} items
 * @param {string} query
 * @returns {T[]}
 */
export function rankDestinations(items,query){
  const parts=words(query);
  if(!parts.length)return [];
  const phrase=parts.join('');
  function score({title,aliases}){
    const name=words(title).join('');
    const terms=words(aliases);
    if(name===phrase)return 5;
    if(terms.includes(phrase))return 4;
    if(name.includes(phrase))return 3;
    if(terms.some(term=>term.includes(phrase)))return 2;
    return parts.length>1&&parts.every(word=>name.includes(word)||terms.some(term=>term.includes(word)))?1:0;
  }
  return items.map(item=>({item,rank:score(item)}))
    .filter(hit=>hit.rank>0).sort((a,b)=>b.rank-a.rank).map(hit=>hit.item);
}
