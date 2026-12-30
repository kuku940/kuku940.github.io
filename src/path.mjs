const reserved = new Set([
  'map','films','lake','play','journal','log','labs','binary','radio','tools','games','articles','tags','categories','archives','about',
  'editor','favorites','stats','discussion','404','404.html','threads.json',
  'rss.xml','next-release.json','sitemap-index.xml','favicon.svg',
  'bundles','uploads','pagefind','orbits','_astro'
]);

export function validPath(path) {
  if(typeof path!=='string'||/[?#%\\\x00-\x1f]/.test(path))return false;
  const parts=path.split('/');
  const root=parts[0].toLowerCase();
  if(reserved.has(root)||/^sitemap-\d+\.xml$/.test(root))return false;
  return parts.every(part=>part && part===part.trim() && part!=='.' && part!=='..' && part.toLowerCase()!=='index.html');
}
