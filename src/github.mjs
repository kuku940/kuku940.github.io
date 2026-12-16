export const repo='/repos/kuku940/kuku940.github.io';
export function github(token){
  return async (path,method='GET',payload)=>{
    if(!path.startsWith('/') || path.startsWith('//')) throw new Error('无效的 API 地址');
    const response=await fetch('https://api.github.com'+path,{
      method,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      body:payload===undefined?undefined:JSON.stringify(payload),
      signal:AbortSignal.timeout(30000)
    });
    if(!response.ok){
      const reason=({401:'授权已失效',403:'权限不足或请求过于频繁',404:'资源不存在或权限不足',409:'远程内容已更新，请重新载入',422:'分支已更新或提交内容无效'})[response.status];
      throw new Error('GitHub '+response.status+' · '+(reason || '请求失败'));
    }
    return response.status===204 ? null : response.json();
  };
}

export function bytes64(bytes){
  let text='';
  for(let i=0;i<bytes.length;i+=8192) text+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(text);
}
export const un64=text=>Uint8Array.from(atob(text),char=>char.charCodeAt(0));
