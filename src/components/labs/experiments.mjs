import {range,flag,choice,row,stat,fmt,blue,gold,red} from './lab-controls.mjs';
import {decisions} from './decisions.mjs';
const heap={
  id:2,title:'堆内存与强引用',
  controls:[range('batch','创建批次',3,1,8),flag('held','保留缓存引用',true),flag('gc','执行一次 GC')],
  run({batch,held,gc}){
    const before=16+batch*6,live=16+(held?batch*2:0),used=gc?live:before;
    return {
      stats:[stat('已使用',used+' MB'),stat('强可达',live+' MB'),stat('本次释放',before-used+' MB')],
      rows:[row('长期对象','16 MB',25,blue),row('缓存持有',(live-16)+' MB',(live-16)/64*100),
        row('等待回收',(used-live)+' MB',(used-live)/64*100,gold),row('剩余空间',(64-used)+' MB',(64-used)/64*100,blue)],
      note:held?'根 → 缓存表 → 图片。只要这条强引用还在，图片就仍然可达。':
        gc?'缓存表已清空。回收后只剩 16 MB 长期对象。':'引用已断开，但对象占用的空间尚未回收。'
    };
  }
};

const pool={
  id:3,title:'报表生成：每份耗时 1 秒',
  controls:[range('jobs','任务数',10,1,16),range('core','核心线程',2,1,8),range('max','最大线程',4,1,8),range('queue','队列容量',4,1,10)],
  run({jobs,core,max,queue,delivery=false}){
    const ids=Array.from({length:jobs},(_,i)=>i+1);
    const first=ids.splice(0,core),wait=ids.splice(0,queue),extra=ids.splice(0,max-core);
    const running=[...first,...extra],workers=running.length,accepted=jobs-ids.length;
    // All reports arrive together; two one-second batches fit before the 2.5 s deadline.
    const second=wait.slice(0,workers),late=wait.slice(workers);
    const onTime=workers+second.length;
    const group=(name,items,tone)=>row(name,items.length?'#'+items.join(' · #'):'空',100*items.length/jobs,tone);
    return {
      stats:delivery
        ? [stat('按时交付',onTime),stat('迟到',late.length),stat('拒绝',ids.length)]
        : [stat('运行',workers),stat('排队',wait.length),stat('拒绝',ids.length)],
      rows:delivery
        ? [group('第 1 秒完成',running,blue),group('第 2 秒完成',second),group('迟到',late,gold),group('拒绝任务',ids,red)]
        : [group('核心线程',first,blue),group('等待队列',wait,gold),group('新增线程',extra),group('拒绝任务',ids,red)],
      note:`2.5 秒内交付 ${onTime} 份，迟到 ${accepted-onTime} 份，拒绝 ${ids.length} 份。最后一份在第 ${Math.ceil(accepted/workers)} 秒完成。`
    };
  }
};

const saga={
  id:4,title:'订单 S-42 · Saga 日志',
  controls:[choice('issue','支付结果',['明确拒绝','扣款成功','响应丢失']),flag('stuck','首次释放库存失败')],
  run({issue,stuck}){
    const events=[['创建订单','待支付','待支付',0],['预留库存','锁定 1 件','待支付',1]];
    if(issue===0){
      events.push(['请求支付','明确拒绝','补偿中',1,red]);
      if(stuck)events.push(['释放库存','执行失败','待重试',1,red]);
      events.push([stuck?'重试释放':'释放库存','释放 1 件','补偿中',0,gold],['取消订单','已取消','已取消',0]);
    }else{
      if(issue===2)events.push(['请求支付','响应超时','待核对',1,gold],['按流水查单','已扣款','已支付',1]);
      else events.push(['请求支付','已扣款','已支付',1]);
      events.push(['确认订单','预留转成交','已确认',0]);
    }
    return timeline(events,([,,status,count])=>[stat('订单状态',status),stat('预留库存',count+' 件')],
      issue===0?'先解除预留，再关闭订单。失败的补偿需要保留重试记录。':'同一笔支付只扣一次。查单确认成功后继续履约。');
  }
};
function timeline(events,metrics,note){
  return {events,metrics,note};
}
const retries={
  id:5,title:'调用链 · 网关 → 订单 → 库存',
  controls:[range('requests','入口请求',10,1,50),range('a','网关重试',2,0,3),range('b','订单重试',2,0,3),flag('breaker','连续 5 次失败熔断')],
  run({requests,a,b,breaker}){
    const orders=requests*(1+a),planned=orders*(1+b),sent=breaker?Math.min(planned,5):planned;
    return {
      stats:[stat('库存调用',sent),stat('快速拒绝',planned-sent),stat('成功订单',0)],
      rows:[row('入口',requests+' 次',100*requests/planned,blue),row('订单服务',orders+' 次',100*orders/planned,blue),
        row('库存尝试',planned+' 次',100,gold),row('实际发出',sent+' 次',100*sent/planned,red)],
      note:breaker&&planned>=5?'熔断器已打开。未发出的尝试在本地失败，库存仍然不可用。':'库存持续失败，每个入口请求最多触发 '+(1+a)*(1+b)+' 次库存调用。'
    };
  }
};
const attention={
  id:6,title:'单头注意力 · 四个位置',
  controls:[range('position','查询位置',4,1,4),range('score','「猫」的分数',2,-3,5),flag('mask','因果遮罩',true)],
  run({position,score,mask}){
    const tokens=['小','猫','睡','了'],logits=[0,score,1,0],values=[0,10,4,0];
    const exp=logits.map((s,i)=>mask&&i>=position?0:Math.exp(s));
    const total=exp.reduce((x,y)=>x+y,0),weights=exp.map(x=>x/total);
    const output=weights.reduce((sum,w,i)=>sum+w*values[i],0);
    return {
      stats:[stat('当前查询',tokens[position-1]),stat('可见位置',exp.filter(Boolean).length),stat('加权结果',output.toFixed(2))],
      rows:tokens.map((word,i)=>row(word+' · V='+values[i],exp[i]?'分数 '+logits[i]+' / '+(weights[i]*100).toFixed(2)+'%':'已遮罩',100*weights[i],i===1?gold:blue)),
      note:'输出 = 10 × '+weights[1].toFixed(3)+' + 4 × '+weights[2].toFixed(3)+' ≈ '+output.toFixed(2)+'。其余两项的 V 为零。'
    };
  }
};

const rag={
  id:7,title:'知识库 · 差旅报销',
  controls:[range('k','候选数 K',1,1,3),flag('join','合并相邻段落'),flag('rank','按证据重排',true),range('amount','现行标准（元）',650,550,850,10)],
  run({k,join,rank,amount}){
    const docs=['旧版：上海住宿上限为 500 元。','现行：上海住宿按城市标准执行。','本条上限为 '+amount+' 元。'];
    if(join)docs.splice(1,2,docs.slice(1).join(''));
    const terms=['上海','住宿','上限'];
    const chunks=docs.map(text=>{
      const score=terms.filter(term=>text.includes(term)).length;
      const answer=text.includes('现行')&&text.includes('上海')?text.match(/\d+ 元/)?.[0]:undefined;
      return {text,score,answer};
    }).sort((a,b)=>b.score-a.score);
    const candidates=chunks.slice(0,k);
    if(rank)candidates.sort((a,b)=>Number(!!b.answer)-Number(!!a.answer));
    const best=candidates[0];
    return {
      stats:[stat('切片',chunks.length),stat('召回',candidates.length),stat('可引用答案',best.answer??'证据不足')],
      rows:chunks.map(d=>row(d.text,candidates.includes(d)?'第 '+(candidates.indexOf(d)+1)+' 名':'未召回',d.score/3*100,d===best?gold:blue)),
      note:'首选片段：'+best.text
    };
  }
};
const scans=['杭州站','宁波站','上海站'];
const react={
  id:8,title:'订单查询 · 工具轨迹',
  controls:[choice('mode','物流接口',['正常','首次超时','一直超时','未找到']),flag('known','已提供订单号',true),choice('station','扫描地点',scans)],
  run({mode,known,station}){
    const events=[['接收问题','包裹到哪了？','待核实',0]];
    if(!known)events.push(['请求补充','请提供订单号','等待用户',0,gold]);
    else{
      events.push(['订单查询','A17 → 运单 L8','查询物流',1]);
      let calls=1,observation;
      while(calls<3){
        calls++;
        const action=calls===2?'查询 L8':'重试 L8';
        if(mode===2 || (mode===1&&calls===2)){
          events.push([action,'超时',calls===3?'预算用尽':'等待重试',calls,red]);
          continue;
        }
        if(mode===3){events.push([action,'未找到','核对单号',calls,gold]);break}
        observation={time:'14:20',place:scans[station]};
        events.push([action,observation.time+' 到达'+observation.place,'已核实',calls]);
        break;
      }
      if(observation)events.push(['答复',observation.time+' 最新扫描：'+observation.place,'完成',calls]);
      else events.push(['答复',mode===3?'暂无记录，请核对运单号':'暂时无法确认位置','未确认',calls,gold]);
    }
    return timeline(events,([,,status,n])=>[stat('状态',status),stat('工具调用',n+' / 3')],'本地固定样本 · 无真实订单或外部调用');
  }
};
const team={
  id:9,title:'报告生产线 · 任务调度',
  controls:[range('slots','并发席位',2,1,3),range('research','调研耗时（秒）',6,2,12),flag('redo','审校退回一次')],
  run({slots,research,redo}){
    const free=Array(slots).fill(0);
    const tasks=[['调研',research],['数据核对',4],['配图',3]].map(([name,time])=>{
      const start=Math.min(...free);
      free[free.indexOf(start)]=start+time;
      return [name,start,time,blue];
    });
    const ready=Math.max(...free);
    tasks.push(['合稿',ready,3,gold],['审校',ready+3,2,'mint']);
    if(redo)tasks.push(['修订',ready+5,3,red],['复核',ready+8,2,'mint']);
    const end=ready+(redo?10:5);
    return {
      stats:[stat('素材齐备',ready+' s'),stat('交付',end+' s'),stat('总工时',tasks.reduce((n,t)=>n+t[2],0)+' s')],
      rows:tasks.map(([name,start,time,tone])=>({...row(name,start+' ~ '+(start+time)+' s',100*time/end,tone),offset:100*start/end})),
      note:'合稿依赖三份素材。最后一份在第 '+ready+' 秒交付。'
    };
  }
};
const context={
  id:10,title:'上下文窗口 · 预算分配',
  controls:[range('window','窗口大小',8192,4096,16384,1024),range('turns','历史轮数',8,0,16),
    range('docs','证据片段',4,0,8),flag('summary','将旧对话压缩成摘要'),range('reserve','输出预留',1200,400,2400,100)],
  run({window,turns,docs,summary,reserve}){
    const history=summary&&turns>2?1300:turns*500;
    const parts=[['指令与问题',800,blue],['历史消息',history,gold],['检索证据',docs*800,'mint'],['预留输出',reserve,blue]];
    const total=parts.reduce((n,p)=>n+p[1],0),delta=window-total;
    return {
      stats:[stat('总预算',fmt(total)),stat(delta<0?'超出':'余量',fmt(Math.abs(delta))),stat('占用',(100*total/window).toFixed(1)+'%')],
      rows:parts.map(([name,n,tone])=>row(name,fmt(n)+' tokens',Math.min(100,n*100/window),tone)),
      note:delta>=0?'预算足够。仍需检查是否保留关键约束。':window<history+800+reserve?'移除全部证据仍然超出预算，需要缩短历史或增加窗口。':'预算不足。保留输出空间后，最多容纳 '+Math.floor((window-history-800-reserve)/800)+' 个完整片段。'
    };
  }
};
export const experiments={...decisions,heap,pool,saga,retries,attention,rag,react,team,context};
export function defaults(model){
  return Object.fromEntries(model.controls.map(c=>[c.name,c.value]));
}
export function evaluate(model,values,step=0){
  const result=model.run(values);
  if(!result.events)return result;
  const {events,metrics,note}=result;
  const index=Math.min(step,events.length-1);
  return {
    stats:[stat('进度',(index+1)+' / '+events.length),...metrics(events[index])],
    rows:events.map(([name,detail,,,tone],i)=>row(name,i<=index?detail:'待执行',i<=index?100:0,tone)),
    note,step:index,last:events.length-1
  };
}
