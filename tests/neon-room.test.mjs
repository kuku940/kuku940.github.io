import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'

test('霓虹超车的每日入口保留挑战标记，全屏尊重当前方向',async()=>{
  const source=readFileSync(new URL('../src/game-room.ts',import.meta.url),'utf8')
  let frame,locks=0,entered=false,focused
  const href='/articles/neon-overpass.html'
  const stage={
    querySelector:()=>frame,append:f=>{frame=f},classList:{add(){},remove(){}},
    async requestFullscreen(){entered=true}
  }
  const button=id=>({focus(){focused=id}})
  const nodes={stage,controls:{},daily:button('daily'),play:button('play'),full:{},quit:button('quit'),poster:{}}
  const document={
    getElementById:id=>nodes[id],fullscreenEnabled:true,
    querySelector:()=>({dataset:{game:href},textContent:'霓虹超车'}),
    createElement:()=>({focus(){},remove(){frame=null}}),
    querySelectorAll:()=>[],addEventListener(){}
  }
  runInNewContext(stripTypeScriptTypes(source),{
    document,addEventListener(){},location:{search:''},URLSearchParams,
    screen:{orientation:{async lock(){locks++}}}
  })
  const event={preventDefault(){}}
  nodes.daily.onclick(event)
  assert.equal(focused,'quit')
  assert.equal(frame.src,href+'#daily')
  await nodes.full.onclick()
  assert.ok(entered)
  assert.equal(locks,0)
  nodes.quit.onclick()
  assert.equal(focused,'daily')
  nodes.play.onclick(event)
  assert.equal(frame.src,href)
  nodes.quit.onclick()
  assert.equal(focused,'play')
})
