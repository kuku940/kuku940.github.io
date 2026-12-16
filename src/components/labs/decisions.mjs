import {range,flag,choice,row,stat,fmt,blue,gold,red} from './lab-controls.mjs';
// The second experiment in each article tests a design decision under explicit assumptions.
const burst={
  id:'1B',title:'热点回源 · 100 ms 窗口',
  controls:[range('replicas','应用实例',10,1,30),range('keys','热点键',5,1,20),range('cold','长尾未命中',100,0,200,10),flag('merge','进程内合并',true)],
  run({replicas,keys,cold,merge}){
    const hot=merge?replicas*keys:800, load=hot+cold;
    return {stats:[stat('热点查询',hot),stat('总查询',load),stat('超出预算',Math.max(0,load-160))],
      rows:[row('热点',hot,hot/10,blue),row('长尾',cold,cold/10,gold),row('预算 160',load+' / 160',load/10,load>160?red:'mint')],
      note:'每个热点在每个实例上都有重叠请求。总尺度为 1,000 次查询。'};
  }
};
const headroom={
  id:'2B',title:'并发回收 · 空间预算',
  controls:[range('free','起始空闲 MiB',1024,512,3072,128),range('growth','净消耗 MiB/s',160,40,400,20),range('seconds','等待回收（秒）',6,1,12)],
  run({free,growth,seconds}){
    const left=free-256-growth*seconds;
    return {stats:[stat('可用秒数',((free-256)/growth).toFixed(2)),stat('净消耗',growth*seconds),stat('余量 MiB',left)],
      rows:[row('可用空间',free-256,(free-256)/48,blue),row('期间消耗',growth*seconds,growth*seconds/48,left<0?red:'mint')],
      note:'保留 256 MiB 不分配；可用秒数假设净消耗恒定。负余量表示预算缺口。'};
  }
};
const capacity={
  id:'3B',title:'线程、连接与 CPU 上界',
  controls:[range('workers','活跃工作线程',200,10,300,10),range('connections','连接数',50,10,100,5),range('hold','持有连接 ms',40,10,80,5),range('cpu','CPU 时间 ms',3,1,10)],
  run({workers,connections,hold,cpu}){
    const limits=[workers*10,Math.floor(connections*1000/hold),Math.floor(8000/cpu)];
    const bound=Math.min(...limits),names=['线程','连接','CPU'];
    return {stats:[stat('上限 QPS',bound),stat('首要约束',names[limits.indexOf(bound)]),stat('每秒缺口',Math.max(0,2000-bound))],
      rows:limits.map((v,i)=>row(names[i],fmt(v)+' QPS',v*100/Math.max(...limits),v===bound?gold:blue)),
      note:'8 核，每任务占线程 100 ms，目标 2,000 QPS。上界未留故障与抖动余量。'};
  }
};
const race={
  id:'4B',title:'库存终态 · 事件乱序',
  controls:[choice('order','先到事件',['超期释放','支付确认']),flag('duplicate','重复投递释放',true),flag('guard','条件更新',true)],
  run({order,duplicate,guard}){
    const messages=order?['确认','释放']:['释放','确认'];
    if(duplicate)messages.push('释放');
    let held=true,available=0,sold=0,refund=false;
    const rows=messages.map(msg=>{
      const apply=held||!guard;
      if(apply){
        held=false;
        if(msg==='确认')sold++;else available++;
      }else if(msg==='确认'&&!sold)refund=true;
      return row(msg,apply?'已执行':msg==='确认'?'转退款核对':'忽略',apply?100:0,available+sold>1?red:blue);
    });
    return {stats:[stat('可售',available),stat('成交',sold),stat('总量',available+sold)],rows,
      note:available+sold!==1?'库存守恒被破坏。':refund?'库存已释放，晚到扣款需要退款核对。':'已成交，禁止再次释放。'};
  }
};
const deadline={
  id:'5B',title:'一次重试的有效窗口',
  controls:[range('first','首次耗时 ms',500,100,850,50),range('delay','退避 ms',200,0,500,10),range('recover','恢复时刻 ms',600,0,1000,50),range('cost','重试耗时 ms',180,40,400,10)],
  run({first,delay,recover,cost}){
    const start=first+delay,remaining=850-start;
    const status=remaining<cost?'放弃':start<recover?'仍失败':'成功';
    return {stats:[stat('最早重试',start),stat('剩余 ms',Math.max(0,remaining)),stat('结果',status)],
      rows:[row('首次失败',first+' ms',first/10,red),row('退避',delay+' ms',delay/10,gold),row('所需窗口',cost+' ms',cost/10,blue)],
      note:'总时限 1,000 ms，固定开销 150 ms。重试需在恢复后发出，且完整执行时间必须放得下。'};
  }
};
const kv={
  id:'6B',title:'KV Cache · 逻辑字节数',
  controls:[range('length','每路上下文',8192,1024,32768,1024),range('batch','同时活跃序列',16,1,64),choice('heads','KV 头数',['8 · GQA','32 · MHA','1 · MQA'])],
  run({length,batch,heads}){
    const bytes=2*32*[8,32,1][heads]*128*2,per=bytes*length/2**30,total=batch*per;
    return {stats:[stat('KiB / token',bytes/1024),stat('合计 GiB',total),stat('最多序列',Math.floor(24/per))],
      rows:[row('缓存需求',total+' GiB',100*total/Math.max(total,24),total>24?red:blue),row('缓存预算','24 GiB',100*24/Math.max(total,24))],
      note:'32 层，头维度 128，元素占 2 字节。每路长度相同，不共享前缀，预算已扣除其他用途。'};
  }
};
const fusion={
  id:'7B',title:'两路召回 · 排名融合',
  controls:[range('k','每路截取 K',2,1,3),flag('filter','先过滤失效版本'),flag('vector','启用向量路',true)],
  run({k,filter,vector}){
    const titles=['旧版条款','现行总则','现行上海标准'];
    const lists=vector?[[0,2,1],[1,2,0]]:[[0,2,1]];
    const top=lists.map(list=>list.filter(id=>!filter||id!==0).slice(0,k));
    const scores=titles.map((label,id)=>({id,label,value:top.reduce((n,list)=>{
      const rank=list.indexOf(id)+1;
      return n+(rank?1/(60+rank):0);
    },0)})).sort((a,b)=>b.value-a.value);
    const rank=scores.findIndex(d=>d.id===2&&d.value>0)+1;
    return {stats:[stat('目标排名',rank||'落选'),stat('首位',scores[0].label),stat('倒数排名',rank?(1/rank).toFixed(2):0)],
      rows:scores.map(d=>row(d.label,d.value.toFixed(5),d.value*3050,d.id===2?'mint':blue)),
      note:'固定两路排序，RRF 常数为 60。同分按原文档编号排序。'};
  }
};
const delivery={
  id:'8B',title:'工具重放 · 一次工单写入',
  controls:[flag('lost','首次响应丢失',true),flag('key','复用业务幂等键',true),flag('lookup','重试前查单')],
  run({lost,key,lookup}){
    const tickets=new Map(),rows=[];
    for(let i=0;i<(lost?2:1);i++){
      if(i&&lookup){rows.push(row('查原请求','找到 T1',100,blue));break}
      const id=key?'incident-42':'attempt-'+i;
      const exists=tickets.has(id);
      if(!exists)tickets.set(id,'T'+(tickets.size+1));
      rows.push(row(exists?'复用结果':'创建工单',tickets.get(id)+(lost&&!i?' · 回包丢失':''),100,tickets.size>1?red:blue));
    }
    return {stats:[stat('工具调用',rows.length),stat('工单数',tickets.size),stat('重复创建',tickets.size-1)],rows,
      note:'服务端首次写入一定成功；查单读取权威记录。幂等键在事务内唯一，且请求内容相同。'};
  }
};
const quorum={
  id:'9B',title:'并行扇出 · 尾延迟',
  controls:[range('count','分支数',10,1,24),range('p','单支按时率 %',99,80,100),range('common','全局故障率 %',0,0,10)],
  run({count,p,common}){
    const ok=p/100,all=ok**count*(1-common/100),one=count*(1-ok)*ok**(count-1)*(1-common/100);
    const pct=x=>(Math.max(x,0)*100).toFixed(2)+'%';
    return {stats:[stat('全部按时',pct(all)),stat('只缺一份',pct(one)),stat('至少缺两份',pct(1-all-one))],
      rows:[row('全部必需',pct(all),all*100,blue),row('允许缺任意一份',pct(all+one),(all+one)*100)],
      note:'共同故障时所有分支都失败，其他时候各自独立。示例只计算汇合点，不含合稿。'};
  }
};
const memory={
  id:'10B',title:'摘要回放 · 日期约束',
  controls:[choice('policy','历史策略',['完整原文','仅摘要','摘要与日期字段']),flag('corrected','用户更正为今年'),flag('stale','字段未同步更新')],
  run({policy,corrected,stale}){
    const actual=corrected?2026:2025;
    const year=policy===0?actual:policy===1?undefined:stale?2025:actual;
    const rules=new Map([[2025,500],[2026,650]]);
    const fee=rules.get(year);
    const tokens=[9200,6500,6540][policy];
    return {stats:[stat('请求预算',fmt(tokens)),stat('适用年份',year??'缺失'),stat('候选标准',fee?fee+' 元':'需澄清')],
      rows:[row('窗口',tokens+' / 8192',Math.min(100,tokens*100/8192),tokens>8192?red:blue),row('约束对照',year===actual?'一致':'不一致',year===actual?100:0,gold)],
      note:tokens>8192?'超出预算，候选未发送。':!year?'摘要丢失出差日期，需要追问。':year===actual?'日期和原始证据一致。':'摘要可装下，但使用了被更正前的日期。'};
  }
};
export const decisions={burst,headroom,capacity,race,deadline,kv,fusion,delivery,quorum,memory};
