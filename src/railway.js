import * as T from '../vendor/three.module.js'
import { Builder } from './model.js'
import { Path, facing, distance, midpoint, rounded } from './geo.js'
import { metal, ivory, glazing, panels } from './street.js'

export const nakanogo=183967134
const wine=0x9d2034, cream=0xf8eee2, glass=0x254057, black=0x1e2731
const aluminium=0xb7c2cc, wire=0x3e434c

function cab(face) {
  face.front(0,2.45,.035,2.67,2.61,wine)
  face.front(0,1.52,.071,2.67,.75,cream)
  for(const d of [-1,1]){
    const x=d*.91
    face.front(x,2.72,.081,.76,1.41,black)
    face.front(x,2.72,.105,.67,1.29,glass,'glass')
    face.front(x,3.61,.077,.68,.37,cream)
    face.rod([x,3.62,.089],[x,3.62,.157],.13,0xe1c177,12)
    face.front(x,3.62,.164,.169,.171,0xfffed9,'glow')
    face.box(x,1.58,.119,.49,.146,.14,0x75706c)
    face.front(x,1.59,.198,.35,.082,0xff9d4b)
    face.front(x+d*.132,1.59,.21,.12,.082,0xbf2122)
  }
  face.box(0,2.29,.156,.94,2.15,.23,black)
  face.box(0,2.32,.271,.8,1.98,.1,wine)
  face.front(0,1.61,.34,.779,.62,cream)
  face.front(0,2.67,.34,.64,.99,glass,'glass')
  face.sign(0,3.61,.123,1,.29,'普 通  賢 島','#f6f1db','#2d4771')
  face.box(0,.63,.18,.39,.26,.53,0x282c30)
  face.box(0,.48,.111,2.22,.17,.31,0x5d656b)
}

function car(art,reverse) {
  const g=new Builder(art,null,Infinity), f=g.frame(0,0,reverse?Math.PI:0)
  f.box(0,1.48,0,19.72,.74,2.74,cream)
  f.box(0,2.82,0,19.75,1.98,2.75,wine)
  f.box(0,.914,0,19.27,.38,2.36,0x3b3c42)
  for (const x of [-6.77,6.77]){
    f.box(x,.75,0,3.38,.53,2.42,black)
    for(const j of [-.96,.96]) {
      f.rod([x+j,.54,-.77],[x+j,.54,.77],.41,0x202329,10)
      for(const d of [-1,1])f.box(x+j,.613,d*1.21,.42,.26,.16,aluminium)
    }
  }
  for(let j=0;j<10;j++){
    const z=i=>Math.cos(i*Math.PI/10)*1.383
    const y=i=>3.794+.258*Math.sin(i*Math.PI/10)
    f.quad([-9.88,y(j),z(j)],[9.88,y(j),z(j)],[9.88,y(j+1),z(j+1)],[-9.88,y(j+1),z(j+1)],aluminium)
    for (const s of [-1,1])f.tri([9.88*s,3.78,0],[9.88*s,y(j),z(j)],[9.88*s,y(j+1),z(j+1)],wine)
  }
  for(const d of [-1,1]){
    const s=f.at(0,0,d>0?0:Math.PI)
    for(let i=0;i<4;i++) {
      const u=(-7.62+i*4.84)*d
      s.front(u,2.29,1.387,1.42,2.31,0x503f40)
      for(let j of [-.34,.34]) {
        s.front(u+j,2.63,1.409,.649,1.63,wine)
        s.front(u+j,1.48,1.409,.649,.71,cream)
        s.front(u+j,2.69,1.432,.481,1.03,glass,'glass')
      }
      if(i<3){
        const mid=u+2.42*d
        s.front(mid,2.74,1.386,2.83,1.19,0xead8bd)
        s.front(mid,2.74,1.401,2.75,1.11,glass,'glass')
        s.box(mid,2.74,1.414,.051,1.13,.072,metal)
      }
    }
    s.front(8.81*d,2.75,1.397,1.04,1.36,glass,'glass')
    s.front(-8.98*d,2.75,1.397,.96,1.09,glass,'glass')
    s.box(.13,3.812,1.367,19.61,.083,.057,wine)
    s.front(0,3.52,1.391,1.22,.24,black)
    s.box(3,.91,1.23,1.68,.44,.17,0x737575)
  }
  for(const u of [-4.1,1.1,6.44])f.box(u,4.081,0,2.48,.198,1.84,metal)
  if(!reverse) {
    // Diamond pantograph between the air conditioners.
    for(const v of [-.49,.49]) {
      f.box(3.86,4.104,v,1.65,.101,.12,black)
      for(const d of [-1,1]) {
        const elbow=[3.86+1.28*d,4.474,v]
        f.rod([3.86,4.14,v],elbow,.045,0x3d4047,6)
        f.rod(elbow,[3.86,4.85,v],.037,0x3d4047,6)
      }
    }
    f.box(3.86,4.865,0,.32,.082,1.68,wire)
  }
  f.box(-9.94,2.38,0,.46,2.51,1.47,black)
  cab(f.at(9.87,0,Math.PI/2))
  f.shade(0,.141,0,12.2,2.22,.63)
  const group=new T.Group()
  g.place(group,false)
  return group
}

function station(f,p) {
  // The surveyed footprint is tagged layer=1. Its hall passes OVER the line.
  const blue=0x447398
  f.mass(p,5.83,11.03,ivory,metal,0xe1e2df)
  const g=f.at(...p[5],facing(p[4],p[5]))
  g.box(-.81,2.91,-7.89,3.85,5.87,15.86,ivory)
  g.block(-.81,-7.89,3.85,15.86,'station stairwell')
  g.box(-21.97,2.91,-8.37,4.43,5.87,15.86,ivory)
  g.block(-21.97,-8.37,4.43,15.86,'station stairwell')
  const frame=g.at(-10.46,-8.09)
  for(let j=0;j<18;j++){
    const a=i=>[(Math.cos(i*Math.PI/18)*8.21),10.93+Math.sin(i*Math.PI/18)*5.51]
    const [v,h]=a(j),[z,y]=a(j+1)
    frame.quad([-9.33,h,v],[9.33,h,v],[9.33,y,z],[-9.33,y,z],blue)
    for(const x of [-9.33,9.33])frame.tri([x,h,v],[x,y,z],[x,10.82,0],ivory)
  }
  const side=frame.at(12.44,0,Math.PI/2)
  const base=g.at(1.137,-7.86,Math.PI/2)
  panels(base,15.77,5.76,2.89,10,5,0xedece5)
  panels(base.at(-12.12,.75),8.27,5.44,2.79,6,4,0xf7f7f0)
  for(const u of [-11.8,-5.25,1.72])glazing(base.at(u,u< -8?.81:.03),.94,2.37,3.94,1,0x425c75)
  base.box(0,.28,.05,15.78,.56,.18,0x999991)
  glazing(side.at(0,.016),11.34,7.19,10.43,9,0x426886,metal)
  side.sign(0,6.49,.148,8.41,1.14,'近鉄　中之郷駅','#165586','#fff')
  const stairs=g.at(-.12,4)
  stairs.box(0,2.75,0,3.92,5.53,8.31,ivory)
  stairs.block(0,0,3.96,8.31,'Nakanogo Station')
  stairs.front(0,1.84,4.19,3.24,3.42,0x40414e)
  stairs.sign(0,4.11,4.23,3.91,.85,'中 之 郷 駅\nNAKANOGO','#144884','#fff')
  for(let i=0;i<5;i++)stairs.front(0,.19+i*.175,4.22,3.16,.139,metal)
  stairs.box(0,5.52,0,4.11,.22,8.44,blue)
  for(const d of [-1,1]){
    const face=frame.at(0,8.48*d,d>0?0:Math.PI)
    face.box(0,8.51,-.46,22.27,5.38,.92,ivory)
    panels(face.at(0,.012),22.24,5.34,8.51,15,6)
    for(let j=-3;j<=3;j++)glazing(face.at(j*2.95,.098),2.16,7.48,10.26,3,0x324b67,metal)
    for(let i=0;i<18;i++) {
      const arc=k=>[Math.cos(k*Math.PI/18)*8.21,10.93+Math.sin(k*Math.PI/18)*5.51,0]
      frame.at(d*9.36,0,d*Math.PI/2).rod(arc(i),arc(i+1),.142,blue,7)
    }
  }
}

function corridor(f,track,stationS) {
  let last
  for(let s=stationS+110;s<track.length-110;s+=24.5){
    const p=f.between(track.point(s-1),track.point(s+1))
    const active=s<stationS+889 || s>stationS+980
    // Overhead line on the two electrified tracks, with a low fence facing
    // Route 42. These poles and supports are representative street details.
    if(active) {
      for(const v of [-2.31,6.21]) {
        p.box(0,3.31,v,.214,6.62,.28,0x757d82)
        p.box(0,.32,v,.43,.64,.45,0xbab5ab)
        for(let j=0;j<6;j++) {
          p.rod([-.22,j+.12,v],[.21,j+.86,v],.042,metal,4,.042,false)
          p.rod([.22,j+.12,v],[-.21,j+.86,v],.042,metal,4,.042,false)
        }
      }
      p.box(0,5.94,2,.16,.086,9.48,wire)
      p.box(0,6.54,2,.16,.086,9.48,wire)
      for(let j=0;j<18;j++)p.rod([0,5.94+(j%2)*.6,-2.53+j*.51],[0,5.94+((j+1)%2)*.6,-2.02+j*.51],.043,metal,4,.043,false)
      for(const v of [0,3.5]){
        p.pole(0,5.58,v,.094,.34,0xdad7ce,5)
        p.box(0,5.5,v,.41,.17,.09,wire)
        p.rod([0,5.5,v],[0,4.89,v-.18],.041,wire,6)
        if(last){
          for(const [y,delta] of [[4.91,0],[5.79,.58]]){
            const a=last.xyz(0,y,v),b=p.xyz(0,y,v)
            const mid=midpoint([a[0],a[2]],[b[0],b[2]])
            const c=[mid[0],y-delta,mid[1]]
            f.cable(a,c,.024,wire)
            f.cable(c,b,.024,wire)
          }
        }
      }
    }
    last=p
  }
  // Follow the bends between gantries. Keep a break at the station stairs.
  for(let s=stationS+40;s<track.length-110;s+=6){
    if(s<stationS+889 || s>stationS+980) {
      const a=track.point(s,-2.57),b=track.point(s+6,-2.57)
      const side=f.between(a,b),len=distance(a,b)
      side.box(0,.39,0,len+.23,.77,.29,0xa4a5a0,'road')
      side.box(0,.79,0,len+.16,.095,.34,0xc6c5bd)
      for(let j=0;j<2;j++)side.box((j/2-.5)*len,1.14,0,.064,.81,.051,0x5b6b71)
      side.box(0,1.53,0,len+.07,.057,.074,0x6c7379)
      side.box(0,1.14,0,len+.07,.028,.037,0x71787c)
      f.b.collision.fence([a,b],.13,'railway fence')
    }
  }
}

// A constant-acceleration run between station stops. Speeds and dwell times
// are scenic animation choices, independent of real timetables.
function journey(stops,speed=13) {
  const legs=[]
  let end=0
  for(let i=0;i<stops.length-1;i++){
    const [from,wait]=stops[i], [to]=stops[i+1]
    const a=i===0?0:13,b=i===stops.length-2?0:13
    const cruise=(to-from)/speed-(a+b)*.5
    const start=end+wait
    end=start+a+b+cruise
    legs.push({from,to,a,b,start,end})
  }
  return time=>{
    const t=time%end
    const leg=legs.find(l=>t<=l.end)
    const {from,to,a,b,start,end:finish}=leg
    const elapsed=Math.max(0,t-start)
    if(elapsed<a)return from+.5*speed*elapsed*elapsed/a
    if(t>=finish-b && b>0)return to-.5*speed*(finish-t)**2/b
    return from+speed*(elapsed-a*.5)
  }
}

function coachPose(path,coach,d) {
  if(d<11||d>path.length-11) {coach.visible=false;return}
  const a=path.point(d-6.75),b=path.point(d+6.75)
  const [x,z]=midpoint(a,b)
  coach.visible=true
  coach.position.set(x,0,z)
  coach.rotation.y=facing(a,b)
}

export function buildTrains(stage,g,map) {
  const line=ids=>new Path(rounded(ids.flatMap(id=>map.roads.find(r=>r[0]===id)[3].slice(0,-1))
    .concat([map.roads.find(r=>r[0]===ids.at(-1))[3].at(-1)]),18))
  const track=line([30183577,867952867,867952876,30183582,30216080,1135984221,1135984222,692393731,30216082])
  const toba=track.nearest([0,5]).s
  const next=track.nearest([231.5,811.7]).s
  station(g.frame(),map.buildings.find(r=>r[0]===nakanogo)[3])
  corridor(g.frame(),track,toba)
  const local=[car(g.art,false),car(g.art,true)]
  for(const [i,coach] of local.entries())coach.name='Kintetsu '+(i+1)
  stage.scene.add(...local)
  const motion=journey([[0,0],[toba,19],[next,14],[track.length,0]])
  return t=>{
    const s=motion(t+toba/13+6.5)
    for(let j=0;j<local.length;j++)coachPose(track,local[j],s+(j===0?10.16:-10.16))
  }
}
