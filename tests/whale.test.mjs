import test from 'node:test'
import assert from 'node:assert/strict'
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
  for (const raw of [
    '{',
    'null',
    '{"edits":"abc"}',
    '{"edits":[[0,0,0,1,1],[1,0,0,99,0],[1,0,0,null,1]],"sun":7}',
  ]) {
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
