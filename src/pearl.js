import { WHITE, tone } from './model.js'
import { distance, pairs, seeded, parallel } from './geo.js'
import { glazing, panels, metal, ivory, ink, railing, planter, bench } from './street.js'

export const pearlIds=[183552039,183555408,183555409,183569481,183967147,183967153]
const rose=0xf0d9d9
const pearl=0xfefbf9
const blue=0x466385

function span(f,map) {
  const [,a,b]=map.roads.find(([id])=>id===1375693959)[3]
  const beam=f.between(a,b)
  const length=distance(a,b)+2.6, count=15
  const u=j=>length*(j/count-.5)
  const deck=j=>5.25+1.26*Math.sin(j/count*Math.PI)
  for (let j=0;j<count;j++){
    const x=u(j),z=u(j+1),l=deck(j),r=deck(j+1)
    for(const h of [-.56,0,3.23,3.49]){
      beam.quad([x,l+h,2.31],[z,r+h,2.31],[z,r+h,-2.31],[x,l+h,-2.31],h===-.56?0x9ba6ac:ivory)
    }
    for(const side of [-1,1]) {
      const v=side*2.31
      const edge=(y,h,p,offset=0)=>{
        const d=v+offset*side
        beam.quad([x,l+y,d],[z,r+y,d],[z,r+h,d],[x,l+h,d],p)
      }
      edge(-.6,.7,pearl)
      edge(-.59,-.38,0x8393a4,.016)
      edge(3.11,3.53,pearl)
      edge(.73,1.58,0x94aebb,-.23)
      edge(1.56,1.62,0x3e5162,-.19)
      edge(2.51,2.63,blue,-.18)
      for(let k=0;k<4;k++) {
        const t=k/4, h=l+(r-l)*t
        beam.box(x+(z-x)*t,h+1.97,v-side*.22,.058,2.54,.073,ink)
      }
      beam.box(x,l+1.49,v,.42,3.84,.37,pearl)
      beam.box(x,l-.38,v,.41,.17,.49,metal)
      for(const dir of [-1,1]){
        beam.rod([x,l+2.48,v],[x+dir*.64,l+3.22,v],.134,ivory,4)
      }
    }
  }
}

function islandGateway(f,poly) {
  const base=poly.map(p=>p.slice())
  for(const i of [1,2,3,4])base[i][0]+=1.01
  f.mass(base,-.15,3.58,0xd4c4b7,0xc4b8b0,0x9f9085)
  f.mass(poly,3.56,10.45,rose,ivory,0xe1c6c5)
  f.b.collision.polygon(base,'Pearl Island entrance')
  const north=f.between(poly[9],poly[0])
  panels(north.at(0,.022),10.65,6.92,7,5,2,rose)
  north.sign(-.21,9.16,.087,9.41,1.96,'ミキモト真珠島\nMIKIMOTO PEARL ISLAND','#242e52','#efd9d9')
  north.box(0,10.51,0,10.77,.19,.32,metal)
  north.front(-.33,1.35,.05,3.76,2.73,0x597184,'glass')
  for(let i=-2;i<=2;i++)north.box(-.33+i*.942,1.36,.079,.06,2.77,.093,ivory)
  for(const [r,d,paint] of [[.85,.08,metal],[.767,.1,0x435262],[.69,.14,0x66afc5]])
    north.rod([-3.3,7.07,d],[-3.3,7.07,d+.036],r,paint,32)
  north.oval(-3.42,7.39,.19,.3,.11,.016,0xbbecf2)
  const spire=north.at(4.26,-.61)
  spire.box(0,9.74,0,1.65,5,1.54,rose)
  for(let i=0;i<4;i++){
    const side=spire.at(0,0,i*Math.PI/2)
    side.tri([-.83,12.24,.79],[.83,12.24,.79],[0,14.54,0],i===0?rose:0xe1c2bd)
  }
  spire.rod([0,11.29,.77],[0,11.29,.85],.45,blue,19)
  spire.rod([0,11.29,.85],[0,11.29,.87],.396,ivory,19)
  spire.rod([0,11.29,.88],[0,11.61,.88],.026,ink,4)
  spire.rod([0,11.29,.88],[.22,11.22,.88],.024,ink,4)
  for(let i=0;i<5;i++) {
    const a=poly[i],b=poly[i+1],l=distance(a,b)
    const face=f.between(a,b)
    panels(face.at(0,.026),l,6.86,7.01,Math.round(l*1.8),2,rose)
    face.box(0,3.53,.19,l+.08,.18,.44,0xb59f9b)
    face.box(0,10.45,0,l+.11,.13,.32,metal)
    const window=f.between(base[i],base[i+1])
    glazing(window.at(0,.049),distance(base[i],base[i+1])-.22,.28,2.94,Math.max(3,Math.round(l)),0x324a61,0xcdd2d0,i>=2)
    if(i===1) {
      face.sign(0,9.28,.081,l-.06,.98,'MIKIMOTO PEARL ISLAND','#253455','#edd3d0')
      window.box(0,.75,.32,l-.2,1.36,.67,0xa2998b)
      window.box(0,1.45,.36,l-.14,.082,.71,0x575451)
      window.sign(0,2.54,.19,4.13,.46,'入場券   TICKETS','#fff8ed','#3f4c59')
      for (let j=0;j<4;j++)window.sign(j*1.8-2.7,.81,.666,.95,.56,'真珠島\nPEARL ISLAND','#33455f','#e6dfce')
    } else if(i===2) {
      window.sign(0,3.1,.22,3.68,.61,'入口    ENTRANCE','#283c54','#e8d5c8')
    }
    face.shade(0,.087,.07,l*.74,1.19,.26)
  }
  const rear=f.between(poly[5],poly[6])
  rear.sign(0,8.62,.066,10.03,1.47,'ミキモト真珠島','#273352','#edd3d0')
  for(const [x,z,a] of [[181.44,345,-1.84],[172.13,364,-1.43]])planter(f.at(x,z,a),1.36,.82)
}

function island(f,poly) {
  const entrance=poly(183555409)
  f.mass(entrance,-2.87,9.3,0xe1d5ce,0xe1dadd,0xb5ada8)
  for(const [a,b] of pairs(entrance,true)) {
    const side=f.between(a,b), w=distance(a,b)
    side.box(0,1.25,.06,w,.3,.38,blue)
    side.box(0,9.28,.06,w,.18,.32,ivory)
    if(w>4.7) {
      side.front(0,6.99,.073,w-.69,2.62,0x3d6074,'glass')
      for(let i=-w/2+.5;i<w/2;i+=1.33)side.box(i,6.99,.1,.085,2.66,.13,ivory)
    }
  }
  const market=poly(183555408)
  f.mass(market,-.25,5.79,0xefe7dd,0x605e5b,0x9b9280)
  for(const [a,b] of pairs(market,true)){
    const side=f.between(a,b), w=distance(a,b)
    side.box(0,5.48,0,w+.3,.38,1.4,0x544e50)
    if(w>6)side.box(0,3.16,0,w-.34,2.08,.22,0x3d4b56)
  }
  // Sheltered inlet and the small cultivation floats visible on the GSI aerial.
  const farm=f.at(211.43,453,-1.065)
  for (const [u,v,l,n] of [[-.15,0,38,4],[0,-14.7,47,2],[.2,14,13,3],[44,-20,16,2]]) {
    const rack=farm.at(u,v)
    for(let j=0;j<n;j++) {
      const z=j*2.93
      for(let i=-l/2;i<l/2;i+=3.46) {
        rack.box(i,-2.12,z,1.24,.64,2.02,0x344a49)
        rack.box(i,-1.77,z,.18,.142,2.54,0xac8750)
      }
      for(let i=-1;i<=1;i++)rack.box(0,-1.75,z+i*.87,l,.18,.31,0xc29657)
    }
  }
  farm.box(0,-1.46,-7,11.4,.31,3.23,0xb8b1a5)
  farm.box(0,-.51,-7,7.89,1.99,3.12,ivory)
  farm.box(0,.56,-7,8.7,.19,3.64,0x496383)
  const rnd=seeded(183555408)
  for(const [x,z,count] of [[269,344,7],[279,379,6],[298,400,11],[304,360,19],[343,389,22],[362,416,13],[399,364,12],[328,315,12],[302,432,6]]) {
    for(let i=0;i<count;i++) {
      const w=7+rnd()*6
      const b=f.at(x+rnd()*21-10,z+rnd()*22-11,rnd()*1.42)
      for(let j=0;j<2;j++)b.at(0,0,j*1.57).front(0,3.84,0,w,w*.93,tone(WHITE,.64+rnd()*.37),'forest')
    }
  }
}

const orange=0xf47a21, turquoise=0x49b7bd

function shop(f,w,name,paint=blue) {
  const n=Math.max(3,Math.round(w/1.2))
  glazing(f.at(0,.067),w-.16,.12,2.97,n,0x294457,0xd6d6d0,true)
  f.box(0,3.07,.39,w+.08,.18,.88,ivory)
  f.box(0,3.23,.85,w+.1,.24,.14,paint)
  f.front(0,.3,.245,w-.06,.34,orange)
  f.box(0,3.52,.08,w,.37,.22,turquoise)
  for(const side of [-1,1]){
    f.box(side*(w/2-.09),1.61,.11,.17,2.99,.23,ivory)
    f.box(side*(w/2-.09),.37,.23,.17,.47,.036,orange)
    const a=side*w*.32
    f.box(a,1.1,.19,w*.253,.48,.187,0x655448)
    f.front(a,.87,.294,w*.253,.34,0xf7f4e7)
    for(let j=0;j<3;j++) {
      const x=a+(j-1)*w*.081
      f.front(x,1.19,.295,w*.065,.21,0xbfa880)
      f.oval(x,1.35,.237,.056,.058,.056,0xffeed9,6,4)
    }
    f.box(a,2.99,.52,w*.19,.035,.091,0xfff5cf,'glow')
  }
  if(name)f.sign(0,2.77,.269,Math.min(w-.3,3.8),.414,name,'#f6efe2','#654b3b')
  f.shade(0,.113,0,w*.7,1.72,.22)
}

function shops(f,poly,sidewalk) {
  const p=poly(183569481)
  const b=f.b.collision
  f.mass(p,-.19,4.16,ivory,0x6b7074,0xdfdacf)
  b.polygon(p,'Pearl Town')
  const shops=[[0,1,'PEARL BOAT'],[2,3,'まどかパール'],[5,6,'真珠専門店'],[8,9,'パールタウン'],[9,10,'鳥羽パール']]
  for (const [k,l,name] of shops) {
    const frame=f.between(p[k],p[l]),w=distance(p[k],p[l])
    shop(frame,w,name)
    if(k!==9) {
      frame.pole(-w*.42,.08,.87,.207,3.03,orange,12)
      frame.obstacle(-w*.42,.87,.2,'shop column')
      frame.sign(-w*.42,1.89,1.079,.262,1.16,'T\nO\nB\nA','#fff','#009eaf')
    }
    if(k===2||k===5||k===0) {
      frame.box(0,5.48,-.24,w,3.18,.47,0xf1efea)
      frame.box(0,7.04,-.21,w+.14,.17,.81,metal)
      frame.box(0,6.92,.03,w,.124,.089,blue)
      panels(frame.at(0,.03),w-.19,3.1,5.41,6,4)
      frame.sign(0,6.19,.112,w-.24,1.22,k===0?'真珠の街':'パールタウン','#b72035','#fffaf4')
      frame.box(0,4.64,.095,w-.18,1.16,.058,0x8badbc,'glass')
      frame.box(0,4.08,.09,w,.19,.15,turquoise)
    }
  }
  for(const i of [1,3,4,6,7,10]) {
    const face=f.between(p[i],p[i+1]),w=distance(p[i],p[i+1])
    face.front(0,.36,.048,w,.43,orange)
    face.front(0,3.66,.048,w,.25,turquoise)
  }
  // Sea-facing wing and the approach to the next block.
  const q=poly(183967147)
  f.mass(q,-.04,4.08,ivory,0x516974,0xe3e0d5)
  b.polygon(q,'waterfront arcade')
  for(let i=0;i<4;i++){
    const g=f.between(q[i],q[(i+1)%4]), w=distance(q[i],q[(i+1)%4])
    g.box(0,4.07,0,w+.47,.36,.71,ivory)
    g.box(0,3.77,.09,w,.19,.63,turquoise)
    g.front(0,.36,.08,w,.45,orange)
    if(i===3) {
      g.box(0,2,.071,6.56,2.81,.2,0xb6d1d3)
      g.sign(0,2.16,.193,6.21,2.29,'鳥羽 パールタウン\nTOBA   PEARL TOWN','#f9f3df','#257695')
    } else {
      for(let j=0;j<(i===1?1:4);j++)shop(g.at(i===1?0:(j-1.5)*7.16,0),i===1?7.28:6.91)
    }
  }
  const o=poly(183967153)
  f.mass(o,-.34,5.33,0xf2e4cb,0x3a4e5b,0xa48e77)
  b.polygon(o,'music box hall')
  for(let j=0;j<3;j++){
    const e=f.between(o[j],o[j+1]),w=distance(o[j],o[j+1])
    e.box(0,5.18,0,w+.79,.42,1.32,0x1c4861)
    e.box(0,3.34,0,w+.24,.29,.89,0x44767b)
    glazing(e.at(0,.07),w-.55,.11,3.26,Math.ceil(w/1.28),0x29465c,0x956640,true)
    if(j===0)e.sign(0,4.32,.139,w-.28,1.29,'鳥羽オルゴール館\nMUSIC BOX HALL','#796443','#f9e7c7')
  }
  const path=sidewalk.slice(5,13)
  path.push([161.73,512.34]) // overlap the start of the aquarium forecourt
  f.strip(path,.093,6.35,0xefd6bf,'plaza',-1.72,3.18)
  f.strip(path,.101,.29,0xf2bf4a,'tactile',.65,.3)
  const edge=parallel(sidewalk.slice(0,13),1.4)
  f.strip(edge,.112,.21,0xcec8bb)
  railing(f,edge.slice(0,6),2.5,.78,ivory)
  railing(f,edge.slice(5),2,.88,0x566065)
  planter(f.at(152,454.3,-1.34),2.67,1.44,.83)
  planter(f.at(158.15,495.38,-1.28),1.64,1.28)
}

function promenade(f) {
  const walk=[[183.66,334.68],[179.4,347.61],[177.46,353.47],[171.58,361.9],[166.51,366.58],[164.89,368.39],[159.44,383.98]]
  f.strip(walk,.081,3.26,0xd7cbc2,'plaza',0,3.26)
  f.strip(walk,.087,.286,0xf4c355,'tactile',.69,.3)
  railing(f,[[168.3,368.39],[162.55,384.42]],2.56,.88,0x556261)
  const right=[[179.73,341.01],[172.21,358.52],[163.17,367.51],[157.89,383.31]]
  railing(f,right,2.43,.79,ivory)
  // Waterfront benches and wayfinding at the sightseeing pier.
  for (const [x,z,a] of [[205.32,279,-2.77],[198.89,300,-2.77],[186.62,334,-2.77],[159,402,-2.87]]) {
    const t=f.at(x,z,a)
    bench(t.at(0,0,-1.57))
    if(z!==334)planter(f.at(x+1.11,z-3.74,a-1.57),2.81,1.04)
  }
  const board=f.at(200.61,290.39,-1.92)
  board.box(0,1.68,0,2.54,1.89,.21,blue)
  board.sign(0,2.29,.13,2.42,.47,'鳥羽湾めぐり   観光船のりば','#fff','#1d537d')
  board.sign(0,1.42,.13,2.41,1.15,'真珠島・水族館前\nTOBA BAY CRUISE','#185079','#dcf1ed')
  for (const x of [-1.1,1.1])board.box(x,.4,0,.146,.89,.142,blue)
  board.block(0,0,2.66,.33,'pier information')
}

export function buildPearl(g,map) {
  const f=g.frame()
  const poly=id=>map.buildings.find(b=>b[0]===id)[3]
  span(f,map)
  islandGateway(f,poly(183552039))
  island(f,poly)
  shops(f,poly,map.roads.find(r=>r[0]===183549837)[3])
  promenade(f)
}
