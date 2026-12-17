// Half-millisecond ticks keep arrivals at exactly 2,000/s. In a tie, release
// resources and dispatch waiting jobs before admitting the next request.
export const scenarios = [
  {name:'原配置',core:16,max:200,queue:10000,hold:40},
  {name:'只加上限',core:16,max:400,queue:10000,hold:40},
  {name:'缩短队列',core:16,max:200,queue:100,hold:40},
  {name:'缩短持有',core:16,max:200,queue:100,hold:20},
  {name:'留出余量',core:220,max:220,queue:100,hold:20}
];

export function simulate({core,max,queue,hold},seconds=12){
  const ticks=2000, connections=50, frames=[];
  const onTimeByArrival=[];
  const waiting=[],db=[],releases=new Map(),finishes=new Map();
  let head=0,active=0,workers=0,rejected=0,done=0,late=0;
  let latencies=[];
  function schedule(events,at,job){
    if(!events.has(at))events.set(at,[]);
    events.get(at).push(job);
  }
  function start(now,arrival){
    active++;
    // Moving work out of the transaction changes hold time, not total service time.
    if(db.length<connections)schedule(releases,now+hold*2,arrival);
    db.push(arrival);
  }
  for(let t=0;t<ticks*seconds;t++){
    for(const job of releases.get(t)??[]){
      db.shift();
      schedule(finishes,t+(100-hold)*2,job);
      if(db.length>=connections)schedule(releases,t+hold*2,db[connections-1]);
    }
    releases.delete(t);
    for(const job of finishes.get(t)??[]){
      active--; done++;
      const latency=(t-job)/2;
      latencies.push(latency);
      if(latency>1000)late++;
      else {
        const cohort=Math.floor(job/ticks);
        onTimeByArrival[cohort]=(onTimeByArrival[cohort]??0)+1;
      }
      if(head<waiting.length)start(t,waiting[head++]);
    }
    finishes.delete(t);
    if(workers<core){workers++; start(t,t)}
    else if(active<workers)start(t,t);
    else if(waiting.length-head<queue)waiting.push(t);
    else if(workers<max){workers++; start(t,t)}
    else rejected++;
    if((t+1)%ticks===0){
      // The previous second's last arrival has now had the full 1 s deadline.
      const second=(t+1)/ticks;
      latencies.sort((a,b)=>a-b);
      frames.push({
        second,active,queued:waiting.length-head,
        cohort:second===1?null:{second:second-1,onTime:onTimeByArrival[second-2]??0,total:ticks},
        borrowed:Math.min(db.length,connections),pending:Math.max(0,db.length-connections),
        throughput:latencies.length,p99:latencies[Math.ceil(latencies.length*.99)-1]??0,
        late,rejected,done
      });
      latencies=[];
    }
  }
  return frames;
}
