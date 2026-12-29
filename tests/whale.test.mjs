import test from 'node:test'
import assert from 'node:assert/strict'
import { journey } from '../src/whale/journey.mjs'
import { restore, field, direction, railKind, TAU } from '../src/whale/world.mjs'

test('a stroke over the seam changes both shores and the train route, undo restores it', () => {
  const map = field()
  const lake = [...direction(0, 0), -0.37, 0]
  map.apply(lake)
  assert.equal(railKind(map.height(0), 0), 'bridge')
  const source = map.values.slice()
  const edit = [...direction(0, 0), 1.83, 0]
  map.apply(edit)
  assert.equal(railKind(map.height(0), 0), 'tunnel')
  assert.ok(Math.abs(map.height(-0.01) - map.height(TAU - 0.01)) < 0.00001)
  const loaded = field()
  loaded.reset(restore(JSON.stringify({ edits: [lake, edit], sun: 2 })).edits)
  assert.deepEqual(loaded.values, map.values)
  map.reset([lake])
  assert.deepEqual(map.values, source)
})

test('invalid data cannot inject non-finite or unbounded edits into the globe', () => {
  for (const raw of ['{', 'null', '{"edits":"abc"}', '{"edits":[[0,0,0,1,1],[1,0,0,99,0],[1,0,0,null,1]],"sun":7}']) {
    assert.deepEqual(restore(raw), { sun: 0, edits: [], steps: [] })
  }
  assert.equal(restore(JSON.stringify({ edits: Array(200).fill([1, 0, 0, 1, 0]) })).edits.length, 160)
})

test('runoff descends to lower terrain and stops when it reaches water', async () => {
  const { runoff } = await import('../src/whale/world.mjs')
  const path = runoff(field(), direction(-0.84, 0.83))
  assert.ok(path.length > 5)
  assert.ok(path.every((pt, i) => i === 0 || pt.h < path[i - 1].h))
  assert.equal(runoff({ height: () => -0.1 }, direction(0, 0)).length, 1)
})

test('the last surviving edit picks the railway view and undo brings back the previous one', () => {
  const map = { height: (t, lat) => (lat > 0.6 ? -0.2 : 0.5) }
  const edits = [
    [...direction(-3.14, 0.7), -0.68, 0],
    [...direction(0.4, 0.3), 0.74, 0],
    [...direction(1, 0.36), 0.13, 1],
    [...direction(-0.9, 0.52), 0, 2],
    [...direction(0.5, 0.7), 0, 2], // a flooded spring cannot make a rainbow
  ]
  for (const kind of ['rain', 'rain', 'grove', 'peak', 'lake', 'sky']) {
    const route = journey(map, edits, 44)
    assert.equal(route.kind, kind)
    const distance = route.encounter - 44
    assert.ok(distance >= 1.5 && distance < 1.5 + TAU)
    assert.ok(distance / route.cruise <= 12)
    edits.pop()
  }
})

test('the train looks for a clearing near a summit and can still meet on an enclosed route', () => {
  const peak = [[...direction(0.14, 0.25), 1.2, 0]]
  const map = { height: (t) => (Math.abs(t) < 0.25 ? 1.7 : 0.1) }
  const route = journey(map, peak, 0)
  assert.ok(Math.abs(Math.atan2(Math.sin(route.encounter), Math.cos(route.encounter))) > 0.46)
  assert.equal(journey({ height: () => 2 }, peak, 0).overhead, true)
})
