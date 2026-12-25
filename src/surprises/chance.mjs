// A visit gets one roll. Only a completed load of an actual scene consumes the cooldown.
export const scenes = ['blackout', 'whales', 'gravity', 'ufo', 'snow'];
export const cooldown = 30 * 60 * 1000;

export function choose(previous, now, random = Math.random) {
  const elapsed = now - previous?.at;
  if (elapsed >= 0 && elapsed < cooldown || random() >= 1 / 8) return;
  const pool = scenes.filter(name => name !== previous?.name);
  return pool[Math.floor(random() * pool.length)];
}
