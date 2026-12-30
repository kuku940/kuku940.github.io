import {drawTicket,mergeTourData,ticketDescription,cityScores,ticketWidth,ticketHeight} from './assets/neon-print.js'
import {personalStars,editionLabel,albumGoal,starGlyphs,drawTripPrint,printSettings,printWidth,printHeight} from './assets/neon-print.js'

// Same factory colours, ownership thresholds and paint slots as the garage.
// Collecting a badge never silently equips its paint.
export function chooseCar(data,paint){
  const tier=Math.max(0,printSettings.thresholds.findLastIndex(cost=>data.coins>=cost))
  const rule=Number.isInteger(paint)?printSettings.paints[paint]:null
  const unlocked=rule&&(rule[0]==='stamps'?data.marks.filter(Boolean).length:data.progress[rule[0]])>=rule[1]
  return {carX:352*tier,carY:unlocked?154*(paint+1):0}
}
export function compose(context,assets,data,paint){
  const art={...assets,skyY:data.index*188,fonts:printSettings.fonts,...chooseCar(data,paint)}
  const stars=personalStars(data.progress)
  drawTripPrint(context,art,{...data,stars})
  return editionLabel(stars,data.index)
}

export function roomTour(card){
  const best={}
  for(const entry of card.lapEntries??[])mergeTourData(best,entry,printSettings.openings,printSettings.marks)
  return best.tour
}
const modelIndex=tour=>printSettings.thresholds.findLastIndex(cost=>tour.startCoins>=cost)
export function composeTicket(c,assets,tour,names){
  const i=modelIndex(tour),model=printSettings.models[i]
  drawTicket(c,{...assets,fonts:printSettings.fonts,carX:352*i},tour,names,model)
  return ticketDescription(tour,names,model)
}

// The room and the atlas load independently. Render immediately if records
// are ready, and again after station changes or a storage refresh.
export function installChart(doc){
  const card=doc.getElementById('neon-card')
  const goal=doc.getElementById('neon-star-goal')
  if(!goal||!card)return
  const stops=Array.from(doc.querySelectorAll('[data-stop]'))
  const tally=doc.getElementById('neon-star-total')
  function paint(){
    if(!card.dataset.trip)return
    const {index,progress,marks,visited,names}=JSON.parse(card.dataset.trip)
    const panel=doc.getElementById('neon-lap')
    if(panel){
      const lap=roomTour(card)
      const total=doc.getElementById('neon-lap-score')
      const part=doc.getElementById('neon-lap-split')
      panel.hidden=!lap
      doc.getElementById('neon-tour').hidden=!lap
      total.textContent=lap?lap.splits.at(-1).toLocaleString('zh-CN')+' 分':''
      part.textContent=lap?names[index]+' '+cityScores(lap)[index].toLocaleString('zh-CN')+' 分 · 起步 '+
        printSettings.models[modelIndex(lap)]+' · 地图 '+lap.seed:''
    }
    const stars=personalStars(progress)
    const total=stars.reduce((sum,v)=>sum+v,0)
    tally.textContent='★ '+total+' / '+3*stars.length
    tally.setAttribute('aria-label','已收集 '+total+' 星，共 '+3*stars.length+' 星')
    const first=['左右交替过门','优先清密集车队','集中火力打精英','跟提示换列过门','跟紧双翼弱点']
    goal.textContent=stars[index]?albumGoal(progress,index,stars):first[index]+' · 一星获赤铜版'
    goal.hidden=!visited
    stops.forEach((button,i)=>{
      const item=button.dataset
      const level=stars[i]
      button.querySelector('span').dataset.stars=starGlyphs(level)
      button.setAttribute('aria-label',item.stop+'，'+(item.visited==='true'?'已收录':'未抵达')+
        (marks[i]?'，已获无伤金印':'')+'，'+level+' 星')
    })
  }
  card.addEventListener('neon:trip',paint)
  paint()
}

export function installPrint(doc){
  const element=id=>doc.getElementById(id)
  const dialog=element('neon-print-dialog')
  if(!dialog)return
  const preview=element('neon-print-canvas')
  const status=element('neon-print-note')
  const download=element('neon-print-save')
  const share=element('neon-print-share')
  const card=element('neon-card')
  let task=0,url='',file,strip
  const dispose=()=>{
    task++
    if(url)URL.revokeObjectURL(url)
    url=''
    file=null
    download.removeAttribute('href')
    download.hidden=share.hidden=preview.hidden=true
    preview.width=preview.height=1
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)dispose()})
  element('neon-print-close').onclick=()=>dialog.close()
  async function open(asTicket){
    if(dialog.open||!card.dataset.trip)return
    if(url||!preview.hidden)dispose()
    const data=JSON.parse(card.dataset.trip)
    const lap=asTicket?roomTour(card):null
    if(asTicket&&!lap)return
    const name=data.names[data.index]
    const title=lap?'霓虹超车 · 五城首圈':'霓虹超车 · '+name+(data.visited?'':' · 风景预览')
    const id=++task
    const stale=()=>id!==task||!dialog.open
    element('neon-print-title').textContent=title
    status.textContent=lap?'正在绘制五城车票…':'正在绘制旅程海报…'
    dialog.showModal()
    let paint=-1
    if(!lap)try{paint=JSON.parse(localStorage.getItem('neon-overpass-1-settings'))?.paint??-1}catch{}
    try{
      // The vehicle sheet stays inside an inert template until requested.
      strip??=doc.importNode(element('neon-print-art').content,true)
      const assets={
        car:strip.querySelector('[data-cars]'),logo:strip.querySelector('[data-logo]'),
        sky:element('neon-atlas')
      }
      if(!lap)assets.seals=element('neon-seals')
      for(const image of Object.values(assets)){
        image.loading='eager'
        await image.decode()
        if(stale())return
      }
      preview.width=lap?ticketWidth:printWidth
      preview.height=lap?ticketHeight:printHeight
      const ctx=preview.getContext('2d')
      let note,filename
      if(lap){
        preview.setAttribute('aria-label',composeTicket(ctx,assets,lap,data.names))
        note='首圈 '+lap.splits.at(-1).toLocaleString('zh-CN')+' 分 · '+ticketWidth+' × '+ticketHeight
        filename='霓虹超车-五城首圈-'+lap.seed+'-'+lap.splits.at(-1)+'.png'
      }else{
        const edition=compose(ctx,assets,data,paint)
        const count=data.marks.filter(Boolean).length
        preview.setAttribute('aria-label',title+' · 最高分 '+data.score+' · 无伤金印 '+count+' 枚 · '+edition)
        note=edition+' · 1080 × 1350 · '+count+' 枚无伤金印'
        filename='霓虹超车-'+name+'-旅程海报.png'
      }
      preview.hidden=false
      const blob=await new Promise(resolve=>preview.toBlob(resolve,'image/png'))
      if(stale())return
      if(!blob)throw Error('PNG')
      url=URL.createObjectURL(blob)
      download.href=url
      download.download=filename
      download.hidden=false
      status.textContent=note
      if(typeof File==='function'&&navigator.share&&navigator.canShare){
        try{
          file=new File([blob],download.download,{type:'image/png'})
          share.hidden=!navigator.canShare({files:[file]})
        }catch{share.hidden=true}
      }
    }catch{
      if(stale())return
      strip=null
      status.textContent='暂时无法生成。请关闭重试，或在游戏'+(lap?'战报':'车库')+'内保存。'
    }
  }
  share.onclick=async()=>{
    if(!file||share.hidden||!dialog.open)return
    const id=task
    try{await navigator.share({files:[file],title:element('neon-print-title').textContent})}
    catch(error){
      if(error.name!=='AbortError'&&id===task)status.textContent='分享未完成，可先保存图片。'
    }
  }
  element('poster').onclick=element('neon-print-open').onclick=()=>open(false)
  const ticket=element('neon-ticket-open')
  if(ticket)ticket.onclick=()=>open(true)
}
