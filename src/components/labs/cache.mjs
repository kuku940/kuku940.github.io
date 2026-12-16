export const baseline = { qps: 10000, capacity: 2000, hit: 98, limited: false };

// A one-second budget: every cache miss asks for one query. Nothing queues across windows.
export function sample({ qps, capacity, hit, limited }) {
  const misses = Math.round(qps * (100 - hit) / 100);
  const budget = limited ? Math.floor(capacity * .8) : capacity;
  const admitted = limited ? Math.min(misses, budget) : misses;
  const rejected = misses - admitted;
  const overdue = Math.max(0, admitted - capacity);
  const success = 100 * (qps - rejected - overdue) / qps;
  const status = overdue ? '过载' : rejected ? '限流中' : hit < baseline.hit ? '冷缓存' : '正常';
  // The slider moves in whole percentage points. Round required hits up, never down.
  const minHit = Math.max(0, Math.ceil((qps - budget) * 100 / qps));
  return { misses, admitted, rejected, overdue, success, status, minHit };
}

export function refill(hit) {
  return [20,40,60,79,80,84,baseline.hit].find(target=>target>hit) ?? baseline.hit;
}
