export async function counters(path,record=false){
  const response=await fetch('https://bsz.iirose.cn/api',{
    method:record?'POST':'GET',credentials:'omit',referrerPolicy:'origin',
    headers:{'x-bsz-referer':'https://kuku940.github.io'+path},
    signal:AbortSignal.timeout(7000)
  });
  if(!response.ok)throw new Error();
  const {success,data}=await response.json();
  if(!success || !Number.isSafeInteger(data?.page_pv) || data.page_pv<0)throw new Error();
  return data;
}
