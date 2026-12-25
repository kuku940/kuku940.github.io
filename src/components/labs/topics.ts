import {articlePages} from '../../posts';

const topics = [
  ['redis-avalanche','Redis 雪崩','redis-lab','burst','把命中率降到零再开启限流。超时消失后，还有多少请求能成功？','增加应用实例，观察进程内合并何时挡不住热点回源。'],
  ['jvm-gc','JVM 垃圾回收','heap','headroom','保留缓存引用并执行 GC，再移除引用重复一次，比较存活量。','预留 256 MiB 后，净消耗速度多快会让应用撑不到下一轮回收？'],
  ['thread-pool','Java 线程池','pool','capacity','保留 10 份任务，把队列容量从 4 调到 8。切到交付结果，比较按时完成数。','先增加线程，再增加数据库连接。吞吐量最先碰到哪一项上限？'],
  ['saga','Saga 事务补偿','saga','race','把支付结果设为响应丢失，逐步跟踪库存预留和支付状态。','交换确认与释放的顺序，关闭条件更新，检查库存是否重复释放。'],
  ['retry-storm','微服务重试','retries','deadline','两层各重试两次，再开启熔断，比较计划尝试与实际调用。','下游在第 600 毫秒恢复。比较退避 50、120 和 200 毫秒的结果。'],
  ['attention','注意力机制','attention','kv','把查询位置移到第二个词，切换因果遮罩，观察未来位置的权重。','固定上下文和并发数，切换 KV 头数，比较缓存占用。'],
  ['rag','RAG 检索','rag','fusion','上海住宿现行标准为 650 元。把候选数调到 3，再合并相邻段落，观察答案如何变化。','把每路候选数从 1 调到 3，追踪现行上海标准的排名。'],
  ['react-agent','ReAct 工具调用','react','delivery','分别模拟物流接口超时和查无此单，逐步查看工具调用轨迹。','模拟工单已写入但响应丢失。切换幂等键，检查是否重复创建。'],
  ['agent-team','多智能体调度','team','quorum','把并发席位从 2 增到 3，再让审校退回一次，比较总耗时。','单个分支按时率为 99%。增加分支数，观察全部按时的概率。'],
  ['context-budget','上下文预算','context','memory','缩小窗口，再减少历史轮数，观察证据还能保留多少。','把年份更正为今年，比较摘要和独立日期字段能否保留更正。'],
] as const;

export const labs=topics.flatMap(([slug,title,primary,secondary,first,second],index)=>{
  const post=articlePages.find(p=>p.category==='看得见的架构' && p.path.split('/').at(-1)===slug);
  if(!post)return [];
  return [{slug,title,primary,secondary,first,second,post,number:String(index+1).padStart(2,'0'),href:'/labs/'+slug+'/'}];
});
