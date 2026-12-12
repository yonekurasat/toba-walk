import { Path, distance, lerp, pairs, rad, parallel } from './geo.js'
import { WHITE, tone } from './model.js'
import { streetLight, railing, bench, planter, tree, ink, metal, ivory, lantern,
  utilityLines, vehicle, bollard } from './street.js'

// Distance is positive landward on a shoreline running north to south.
function coastRun(world, a, b, type='rails') {
  const length=distance(a,b), f=world.between(a,b)
  const wall=type==='wall'
  f.box(0,.135,.36,length+.03,.29,.51,0xa09e95,'road')
  if(wall){
    f.box(0,.51,.37,length,.67,.43,0xb7b8b4,'road')
    f.box(0,.835,.37,length,.093,.49,0xd4d4cc)
    f.box(0,1.006,.37,length,.055,.07,0x505f69)
    for(let i=-length/2;i<length/2;i+=3.2) {
      f.box(i,.93,.37,.049,.18,.063,0x50606a)
      f.front(i,.536,.593,.024,.61,0x717a81)
    }
  } else {
    const n=Math.ceil(length/2.7)
    for(let j=0;j<=n;j++){
      const u=(j/n-.5)*length
      f.box(u,.724,.34,.067,1.07,.086,0x3d4955)
      f.box(u,.337,.34,.151,.16,.157,0x59636a)
      f.box(u,1.2,.34,.098,.127,.11,0x42505c)
      if(j<n)for(const y of [.49,.71,.93,1.21]) {
        f.cable([u,y,.34],[u+length/n,y,.34],y>1?.051:.019,0x374752,'rail')
      }
    }
  }
}

function marker(f,label,english) {
  f.box(0,.79,0,1.22,1.48,.246,0x575b58)
  f.sign(0,1.14,.147,1.06,.55,label+'\n'+english,'#143b52','#f4efe1')
  f.box(0,1.545,0,1.33,.134,.35,0x9c7652)
  f.front(0,.71,.148,1.045,.092,0x2194a2)
  f.block(0,0,1.3,.25,'promenade sign')
}

function boardwalk(f,shore) {
  const deckLine=shore.slice(34,46).reverse()
  const tint=0xe8e5da
  f.strip(deckLine,.116,6.5,tint,'deck',3.4,2.94)
  f.strip(deckLine,.126,.22,0x857468,'solid',6.58)
  f.strip(deckLine,.13,.081,0xceb498,'solid',5.96)
  for(const [a,b] of pairs(deckLine)) {
    const path=new Path([a,b])
    const len=path.length
    const long=a[1]<60 && a[1]>-102
    if(long) {
      const p=path.point(len*.56)
      coastRun(f,a,p,a[1]<0?'wall':'rails')
      coastRun(f,p,b,a[1]<0?'rails':'wall')
    } else coastRun(f,a,b,a[1]<-160?'wall':'rails')
  }
  const route=new Path([shore[40],shore[39]])
  for(let i=0;i<5;i++) {
    const s=9+i*20.5
    const p=f.between(route.point(s-1),route.point(s+1))
    planter(p.at(0,7.38),4.45,1.7,.89+(i%2)*.19)
    bench(p.at(4.37,6.18,Math.PI))
    if(i<4)lantern(p.at(7.33,6.3),.108)
    if(i===2 || i===4) {
      const post=p.at(2.5,7.6)
      post.pole(0,.08,0,.075,4.7,0x74808a,8)
      post.box(0,4.7,0,1.16,.08,.58,0x4c6474)
      post.box(0,4.64,-.21,.83,.11,.13,0xe3e0d6)
    }
  }
  const north=new Path([shore[41],shore[40]])
  for (const d of [14,35,52,66,125,136]) {
    const edge=f.between(north.point(d-1),north.point(d+1))
    bench(edge.at(0,6.02,Math.PI))
    if(d<80)planter(edge.at(4,6.81),4.8,1.43,.96)
  }
  marker(f.at(171.14,48.92,-1.21),'カモメの散歩道','Kamome Promenade')
  for(let i=0;i<6;i++)planter(f.at(194.1-i*1.97,-81+i*8.22,-.238),3.82,1.62,1.13)
  const parking=f.at(228.53,188,.316)
  for(let i=-7;i<=7;i++) {
    for(const dir of [-1,1]) {
      if(i===-1 || i===3 || (dir===1&&i%3===0) || (dir===-1&&i%5===0))continue
      vehicle(parking.at(dir*5.35,i*2.8+1.39,dir===1?0:Math.PI),
        [ivory,0x3a5371,0x9aa8ae,0xcee3df,0xbc5142,0x263149][(i+8*dir+36)%6],
        false,true,(i+dir)%3===1)
    }
  }
  for(let j=0;j<4;j++){
    const p=f.at(211.35,179+j*13.1)
    planter(p,1.53,4.23,j%2===0?.95:false)
  }
  const p=f.at(213.05,165.04,-2.21)
  p.pole(0,0,0,.082,4.41,metal)
  p.box(0,4,0,1.75,1.75,.13,ivory)
  p.sign(0,4,.079,1.64,1.64,'P','#ffffff','#1464a4')
  p.sign(0,2.69,.079,2.31,.72,'真珠島 駐車場','#1d4b72','#f3f6f7')
  p.obstacle(0,0,.14)
  for(const [a,b] of pairs(shore.slice(30,35).reverse()))coastRun(f,a,b)
  const pierPath=shore.slice(30,35).reverse()
  f.strip(pierPath,.084,5.17,0xe1e0d5,'deck',2.96,3.2)
  for(const [a,b] of pairs(shore.slice(22,25).reverse()))coastRun(f,a,b)
  f.strip(shore.slice(22,25).reverse(),.089,4.64,tint,'deck',2.65,3.15)
  marker(f.at(207.4,269,-2.8),'真珠島・水族館前','Sightseeing boats')
}

// North crossing, sightseeing pier and ferry approach. Pole locations and
// timings are illustrative. Both lanes at a junction share a signal phase.
export const junctions=[
  {point:[118,18],setback:8.5,posts:[[103.8,26.48,rad(41)],[131.35,14.71,rad(-136)],[117.89,-9.65,rad(-67)]]},
  {point:[193,282],setback:25,posts:[[207.3,269.31,-2.9],[172,286,.47],[191.84,295.75,-2.7]]},
  {point:[260,734],setback:26,posts:[[277.3,722,-2.35],[250,720.3,0],[270.7,748.54,Math.PI]]}
]

function lights(f) {
  f.pole(0,.04,0,.135,5.97,0x65727a,10,.096)
  f.pole(0,.04,0,.168,.79,0x475058,9)
  f.box(1.4,5.55,0,3,.09,.098,metal)
  f.box(2.5,5.25,.085,1.64,.62,.255,0x393e43)
  f.box(2.5,5.26,.22,1.53,.55,.096,0xe4e7e5)
  for(let j=0;j<3;j++) {
    const x=2+(j*.5)
    f.rod([x,5.25,.22],[x,5.25,.31],.208,0x172435,13)
    f.rod([x,5.25,.32],[x,5.25,.33],.163,[0x21454d,0x7e693a,0x512827][j],16)
    f.box(x,5.447,.37,.413,.035,.29,0x323b3f)
  }
  f.box(-.35,2.86,.026,.512,.9,.284,ink)
  f.front(-.35,3.07,.174,.375,.319,0x3e3531)
  f.front(-.35,2.66,.174,.375,.319,0x173344)
  f.obstacle(0,0,.16,'traffic light')
}

export function signalLamps(f,phase) {
  const u=2+phase*.5
  f.rod([u,5.25,.331],[u,5.25,.342],.162,[0x00e19a,0xffb320,0xff3829][phase],16,.162,true,'glow')
  if(phase!==2) {
    f.oval(-.35,3.17,.185,.037,.041,.018,0xff4d35,8,4,'glow')
    f.front(-.35,3.061,.185,.087,.116,0xff4d35,'glow')
    for(const x of [-.025,.025])f.front(x-.35,2.98,.185,.027,.084,0xff4d35,'glow')
    return
  }
  f.oval(-.35,2.76,.185,.037,.041,.018,0x51f4b2,8,4,'glow')
  for(const [x,y,X,Y] of [[0,2.73,0,2.64],[0,2.71,.085,2.65],[0,2.71,-.08,2.68],[0,2.64,.07,2.55],[0,2.64,-.07,2.55]])
    f.rod([x-.35,y,.19],[X-.35,Y,.19],.014,0x51f4b2,4,.014,false,'glow')
}

function intersection(f) {
  for(const junction of junctions)for(const post of junction.posts)lights(f.at(...post))
  for(let i=0;i<5;i++) {
    const p=f.at(84.9+i*4.19,28.84)
    bollard(p)
  }
  for(const [x,z,a] of [[103.15,35.94,30],[116.63,47.21,19],[90,41.35,12],[154.8,43.15,35]]) {
    const p=f.at(x,z,rad(a))
    planter(p,4.8,1.68,1.35)
    lantern(p.at(3.42,0),.075)
  }
  bench(f.at(87.85,37.4,Math.PI))
  bench(f.at(93.4,37.3,Math.PI))
  f.floor([[77,30],[102,25.4],[118.2,35.6],[136,55],[137.9,68],
    [116,84],[76,53]],.079,0xf8f2e4,'plaza',4.67)
  const landing=f.between([114.01,22.34],[120.98,15.39])
  for(const sign of [-1,1]) {
    const k=landing.at(8.77*sign,0,sign===1?0:Math.PI)
    k.flat(2.8,.064,0,5.86,5.21,0xcac1ae,'paving',3)
    k.flat(0,.081,0,.28,5.21,0xdbd5ca)
    k.flat(.57,.099,0,.54,4.28,0xf1b535)
    const studs=k.detail(3)
    for(let i=-6;i<=6;i++) {
      k.flat(.57,.102,i*.32,.53,.306,0xeaaa29)
      for(let x=0;x<6;x++)for(let z=-1;z<=1;z++){
        studs.pole(.351+x*.086,.103,i*.32+z*.084,.024,.011,0xffda64,6)
      }
    }
  }
  f.strip([[87,31.76],[104.8,31],[111.04,25.24]],.094,.34,0xf5ba32,'tactile',0,.33)
  f.strip([[124.03,12.32],[130.25,6.52],[136.66,1.87]],.089,.34,0xf6bc34,'tactile',0,.33)
  const sign=f.at(109.6,32.51,-1.97)
  sign.pole(0,.06,0,.081,3.48,ink)
  sign.box(0,3.1,0,2.93,.71,.12,ink)
  sign.sign(0,3.1,.08,2.81,.66,'鳥羽水族館　↑\nToba Aquarium','#fff','#1c6082')
  sign.obstacle(0,0,.12)
  // Local stop and shelter near the station.
  const shelter=f.at(128,64,rad(34))
  for(const u of [-4,0,4])shelter.pole(u,0,0,.076,3.4,ink)
  shelter.box(0,3.41,.4,10.14,.146,2.25,0xf8f4e7)
  shelter.box(0,3.49,1.48,10.14,.17,.12,0x37556a)
  shelter.sign(0,3.22,1.57,3.8,.49,'鳥羽駅前  Toba Station','#fff','#22537b')
  bench(shelter.at(1,0))
  bench(shelter.at(-1,0))
}

function roadside(f,map) {
  utilityLines(f,[[156.3,52],[171.17,81.1],[182.26,111.6],[196.4,145],[206.9,177],
    [210.45,210],[210.3,241],[199.72,277],[189.22,309],[177.48,339]])
  utilityLines(f,[[161.8,382],[152.3,412.5],[150.6,449],[153.21,482],
    [167.7,518],[192,551.3]])
  utilityLines(f,[[261.2,648],[272.4,685],[274,719]])
  for(const [x,z,a] of [[159,58,159],[186.8,124,159],[210.3,196,178],[210.6,234,189],
    [203.8,280,201],[195.15,305.4,202],[152.98,425,185],[149.54,455,165],
    [157.4,497,151],[195.3,555,144],[244.8,618,143],[270.3,676,158]])streetLight(f.at(x,z,rad(a)))
  const path=parallel(map.roads.find(r=>r[0]===183301217)[3].slice(14,19),-4.04)
  railing(f,path,2.92,.83,0x737d86)
  for (const [x,z,s] of [[160,242,1],[176,277,1.1],[163.44,311.3,1],[152,338,.9]]) {
    const t=f.at(x,z)
    planter(t,1.5,2.32,s)
  }
}

export function buildPromenade(g,map) {
  const f=g.frame()
  intersection(f)
  boardwalk(f,map.shore)
  roadside(f,map)
}
