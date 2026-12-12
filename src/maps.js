import { TAU, distance } from './geo.js'
import { roadWidth } from './town.js'

const orange='#fb4d1c', blue='#007582'
const northWest=[-520,-760], width=1230, height=1820, scale=2
const line=(ctx,points,stroke,sw,fill)=>{
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i])
  if(fill) { ctx.fillStyle=fill; ctx.fill() }
  if(stroke){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke()}
}
function player(ctx,x,y,turn,k) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(turn)
  ctx.scale(k,k)
  ctx.shadowColor='#14294180';ctx.shadowOffsetY=3;ctx.shadowBlur=7
  line(ctx,[[0,-20],[15,15],[0,9.5],[-15,15],[0,-20]],'#fff',2.7,blue)
  ctx.restore()
}
function drawRoads(c,data) {
  c.lineJoin=c.lineCap='round'
  for(const p of data.land)line(c,p,null,0,'#f0e6d6')
  // Relief above the quay, OSM vegetation, then the higher ridges. Follow
  // the DEM outline around low-lying streets, including the interior rings.
  for(const [i,areas] of data.shading.entries()) {
    c.fillStyle=['#d3e3b9','#bfdc9c','#abc997'][i]
    for(const rings of areas) {
      c.beginPath()
      for(const ring of rings) {
        c.moveTo(...ring[0])
        for(let j=1;j<ring.length;j++)c.lineTo(...ring[j])
        c.closePath()
      }
      c.fill('evenodd')
    }
  }
  for(const [id,k,p] of data.areas) {
    if(k==='park')line(c,p,null,0,'#b9d992')
    if(k==='pier')line(c,p,null,0,'#ddd7c7')
  }
  line(c,data.river,'#87d9ea',8)
  for(const [,k,,p] of data.roads) {
    if(k==='rail')line(c,p,'#ccbead',2.3)
    else if(k!=='steps'&& k!=='path')line(c,p,'#fff',roadWidth[k]||2)
  }
  for(const [,,,p] of data.buildings) {
    line(c,p,'#c3bcb4',.5,'#c9c6c3')
  }
  c.beginPath();c.arc(...data.fountain,6,0,TAU);c.fillStyle='#62bedf';c.fill()
}

export function routeMaps(map,walk,onJump) {
  const base=document.createElement('canvas')
  base.width=width*scale;base.height=height*scale
  const c=base.getContext('2d')
  c.scale(scale,scale)
  c.translate(-northWest[0],-northWest[1])
  drawRoads(c,map)
  const small=document.querySelector('#miniMap')
  const large=document.querySelector('#map')
  const pins=[]
  let old=null, angle=null
  function draw(canvas,full) {
    const ctx=canvas.getContext('2d')
    const w=canvas.width,h=canvas.height
    const top=Math.min(-332,walk.pos[1]),bottom=Math.max(752,walk.pos[1])
    const ratio=full?Math.min((w-110)/600,(h-84)/(bottom-top)):w/394
    const focus=full?[178,(top+bottom)/2]:walk.pos
    const x=w/2-focus[0]*ratio, y=h/2-focus[1]*ratio
    ctx.fillStyle='#79d3e8';ctx.fillRect(0,0,w,h)
    ctx.save();ctx.translate(x,y);ctx.scale(ratio,ratio)
    if(full)drawRoads(ctx,map)
    else ctx.drawImage(base,...northWest,width,height)
    const size=full?2:w/240
    const sw=(full?3.6:4.8)*size/ratio
    ctx.lineJoin='round'
    ctx.lineCap='round'
    line(ctx,map.route,'#fff9',sw+1.7*size/ratio)
    ctx.lineCap='butt'
    ctx.setLineDash([sw*1.75,sw*1.05])
    line(ctx,map.route,orange,sw)
    ctx.restore()
    ctx.lineJoin='round'
    if (full) {
      pins.length=0
      // Set each number beside its geographic point to make room for the
      // current-position arrow, especially at the three closely spaced stops.
      const offsets=[[-1,0],ratio<.43?[-.77,-.73]:[0,-1],[1,0],[-1,0],[-1,0],[1,0],[1,0]]
      const font=h<790?24:27
      const loc=[x+walk.pos[0]*ratio,y+walk.pos[1]*ratio]
      const coords=walk.stops.map(stop=>[x+stop.point[0]*ratio,y+stop.point[1]*ratio])
      if(ratio>.34 && x+420*ratio<w-50) {
        ctx.font='600 21px Outfit, sans-serif'
        ctx.fillStyle='#24788f'
        ctx.textAlign='center'
        ctx.fillText('Toba Bay',Math.min(w-60,x+475*ratio),y-102*ratio)
      }
      const scaleLength=ratio*100>=53?100:200
      const left=27,limit=left+scaleLength*ratio
      ctx.font='600 20px Outfit, sans-serif'
      ctx.textAlign='left'
      ctx.strokeStyle='#ffffff';ctx.lineWidth=5
      ctx.strokeText(scaleLength+' m',left,h-32)
      ctx.fillStyle='#253747'
      ctx.fillText(scaleLength+' m',left,h-32)
      const bar=[[left,h-24],[left,h-17],[limit,h-17],[limit,h-24]]
      line(ctx,bar,'#fff',8)
      line(ctx,bar,'#253747',4)
      ctx.font='700 '+font+'px Outfit, sans-serif'
      ctx.textBaseline='middle';ctx.textAlign='center'
      walk.stops.forEach(stop=>{
        const point=coords[stop.i]
        const [dx,dy]=offsets[stop.i]
        const where=mag=>[point[0]+dx*mag,point[1]+dy*mag]
        const pin=where(font*2.35)
        const [px,py]=distance(pin,loc)<font*1.9?where(font*4.3):pin
        const fill=stop.i<5?orange:'#267d94'
        pins.push({point,number:[px,py]})
        line(ctx,[point,[px,py]],'#fff',7)
        line(ctx,[point,[px,py]],fill,3)
        ctx.beginPath();ctx.arc(...point,6,0,TAU)
        ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke()
        ctx.beginPath();ctx.arc(px,py,font*.8,0,TAU)
        ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.stroke()
        ctx.fillStyle='white';ctx.fillText(stop.i+1,px,py+.5)
      })
    }
    player(ctx,x+walk.pos[0]*ratio,y+walk.pos[1]*ratio,walk.yaw,full?1.02:size)
  }
  function atlas() {
    large.width=large.clientWidth*2
    large.height=large.clientHeight*2
    draw(large,true)
  }
  function mini(force=false) {
    if(!force && old && distance(walk.pos,old)<.32 && Math.abs(angle-walk.yaw)<.007)return
    old=walk.pos;angle=walk.yaw
    draw(small,false)
  }
  function pick(e) {
    const click=[e.offsetX*2,e.offsetY*2]
    const dist=pins.map(p=>Math.min(distance(p.number,click),distance(p.point,click)+12))
    return Math.min(...dist)<45?dist.indexOf(Math.min(...dist)):-1
  }
  large.addEventListener('pointermove',e=>{large.style.cursor=pick(e)<0?'auto':'pointer'})
  large.addEventListener('click',e=>{
    const i=pick(e)
    if(i>=0)onJump(i)
  })
  return {mini,atlas}
}

// A fixed map for the information board beside the fountain. Here the
// shoreline runs across the board, with the sea above it and north to the
// left. All seven numbers and the route are shared with the on-screen map.
export const boardLocation=[151.95,8.43]
export function visitorBoard(data,walk) {
  const board=document.createElement('canvas')
  board.width=1536
  board.height=960
  const c=board.getContext('2d')
  const paper='#fffdf2',navy='#1a3f57'
  function label(x,y,words,size,colour=navy,weight=700) {
    c.font=weight+' '+size+'px Outfit, TobaJP, sans-serif'
    c.fillStyle=colour
    c.fillText(words,x,y)
  }
  const textWidth=1042
  c.fillStyle=paper
  c.fillRect(0,0,board.width,board.height)
  c.fillStyle=navy
  c.fillRect(0,0,board.width,112)
  label(40,75,'鳥 羽   観 光 案 内',52,paper)
  label(520,73,'TOBA   /   WATERFRONT WALK',43,paper)
  label(1318,75,Math.round(walk.path.length)+' m',48,'#8fe1eb')
  c.save()
  c.beginPath();c.rect(0,112,textWidth,790);c.clip()
  c.fillStyle='#83d6e6'
  c.fillRect(0,112,textWidth,790)
  const point=([x,z])=>[351+z*.78,640-x*.78]
  c.save()
  c.translate(...point([0,0]))
  c.rotate(-Math.PI/2)
  c.scale(.78,.78)
  drawRoads(c,data)
  line(c,data.route,paper,13)
  line(c,data.route,orange,7)
  c.restore()
  label(466,225,'Toba Bay',34,'#317487')
  line(c,[[104,168],[42,168],[59,153],[59,183],[42,168]],navy,5,navy)
  label(113,177,'N',27)
  const offsets=[[4,61],[-58,10],[14,-64],[0,-59],[24,62],[37,26],[10,-67]]
  for(const stop of walk.stops) {
    const p=point(stop.point)
    const [dx,dy]=offsets[stop.i]
    const q=[p[0]+dx,p[1]+dy]
    line(c,[p,q],paper,10)
    line(c,[p,q],stop.i<5?orange:blue,5)
    number(q,stop.i)
  }
  const here=point(boardLocation)
  line(c,[here,[here[0]-56,365]],navy,5)
  c.fillStyle=navy
  c.fillRect(here[0]-180,311,236,60)
  label(here[0]-159,352,'You are here',32,paper)
  c.beginPath();c.arc(...here,13,0,TAU);c.fillStyle=navy;c.fill()
  c.strokeStyle=paper;c.lineWidth=5;c.stroke()
  c.restore()
  function number(p,i) {
    c.beginPath();c.arc(...p,27,0,TAU)
    c.fillStyle=i<5?orange:blue;c.fill()
    c.strokeStyle=paper;c.lineWidth=4;c.stroke()
    c.textAlign='center'
    label(p[0],p[1]+11,String(i+1),31,paper)
    c.textAlign='left'
  }
  for(const stop of walk.stops) {
    const y=174+110*stop.i
    number([1096,y],stop.i)
    label(1144,y-2,stop.name,33)
    label(1144,y+34,stop.ja,25,blue)
    if(stop.i!==6)line(c,[[1072,y+51],[1506,y+51]],'#d0dbd6',2)
  }
  label(25,939,'© OpenStreetMap contributors  ·  GSI  ·  MLIT',23,navy,500)
  label(1136,939,'鳥羽駅   →   鳥羽水族館',25)
  return board
}
