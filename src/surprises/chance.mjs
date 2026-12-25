// Common, rare and epic weights only affect which event plays after a qualifying visit.
const weights = {blackout:3, whales:1, gravity:6, ufo:3, snow:6};
export const scenes = Object.keys(weights);
export const cooldown = 30 * 60 * 1000;
export const keepsakeKey = 'bubu:keepsake:v1:';

export function choose(previous, now, random = Math.random) {
  const elapsed = now - previous?.at;
  if ((elapsed >= 0 && elapsed < cooldown) || random() >= 1 / 8) return;
  const pool = scenes.filter(name => name !== previous?.name);
  let draw = random() * pool.reduce((sum,id)=>sum+weights[id],0);
  return pool.find(id=>(draw-=weights[id])<0);
}
