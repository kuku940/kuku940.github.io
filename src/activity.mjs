import {destination,kinds} from './kinds.mjs';
import {releaseTime} from './publication.mjs';

export function activity(posts,games,site,cutoff){
  const events=site.map(item=>({...item,kind:'网站更新'}));
  const latest=posts.map(post=>{
    const game=post.kind==='game';
    const href=destination(post);
    const debut={href,title:post.title,description:post.description,date:post.date,kind:kinds[post.kind][0]+'发布'};
    const changes=game ? games[post.href]??[] : post.revisions??[];
    const notes=changes.filter((entry,i)=>{
      // The oldest game release may describe the launch itself.
      if(game && i===changes.length-1 && entry.date===post.date.slice(0,10))return false;
      return releaseTime(entry)<=cutoff && entry.date.slice(0,10)>=post.date.slice(0,10);
    }).map(entry=>({...entry,href,title:post.title,summary:entry.title,kind:game?'游戏更新':'文章修订'}));
    notes.sort(newest);
    events.push(...notes,debut);
    return {...post,update:notes[0]};
  });
  latest.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||newest(a.update??a,b.update??b));
  return {events:events.filter(e=>releaseTime(e)<=cutoff).sort(newest),latest};
}

function newest(a,b){
  return releaseTime(b)-releaseTime(a);
}
