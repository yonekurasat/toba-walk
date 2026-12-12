import { distance, facing, lerp, pairs } from './geo.js'
import { glazing, panels, planter, tree, bench, railing, metal, ivory, streetLight, vehicle } from './street.js'
import { ellipse, ferryPaint } from './boats.js'

export const terminalIds=[183967143,183719455]
const snow=0xfdfbf8, deep=0x203d66, slate=0x3b4c59

// The vehicle ramp continues the surveyed ferry approach to the stern.
function carRamp(f,map) {
  const a=map.isewan[0], end=lerp(map.isewan[1],map.isewan[2],.15)
  const ramp=f.at(...a,facing(a,map.isewan[2]))
  const length=distance(a,end)-36.3
  const steel=0x487781
  ramp.box(length*.48,-.28,0,length+.56,.66,10.38,0x636f78)
  ramp.box(length*.49,.081,0,length+.64,.086,9.78,0x5c646e)
  for(let i=0;i<length;i+=.49)ramp.box(i,.13,0,.108,.029,9.76,0x9fa4a3)
  ramp.box(length/2,.161,0,length+.31,.073,.14,ivory)
  for(const side of [1,-1]) {
    const v=side*5.09
    ramp.box(length*.41,.38,v,length+2.31,.68,.54,0x383b37)
    for(let i=-2;i<length-.21;i+=1.05) {
      ramp.box(i,.39,v,.54,.72,.58,0xf8be19)
      ramp.box(i,1.15,v,.09,1.24,.091,metal)
    }
    ramp.box(length*.41,1.72,v,length+2.31,.091,.093,metal)
    ramp.box(length*.41,1.23,v,length+2.31,.061,.063,metal)
    ramp.box(5.01,3.78,v,1.26,12.68,1.17,steel)
    ramp.box(8.38,9.73,v,8.28,.91,1.37,steel)
    ramp.rod([4.49,4,v],[12.02,9.81,v],.37,steel,4)
    for(const x of [10.96,12.21]) {
      ramp.rod([x,9.67,v],[x,.31,v],.079,0x384353,6)
      ramp.rod([x,9.26,v-.65],[x,9.26,v+.65],.36,metal,9)
    }
    ramp.rod([1.3,-2.1,v*1.43],[5.18,8.67,v],.41,steel,4)
    ramp.box(-3.82,.42,v,.96,.86,.96,0x414643)
    ramp.box(-3.82,.83,v,1.07,.25,1.07,0xe6ac23)
    ramp.obstacle(-3.82,v,.61,'quay bollard')
  }
  ramp.box(5.24,9.53,0,.97,.99,10.24,steel)
  ramp.box(5.24,10.09,0,1.13,.16,11.86,ivory)
  ramp.at(4.65,0,-Math.PI/2).sign(0,9.61,0,8.04,1.29,'伊勢湾フェリー','#fff','#245687')
  ramp.box(-2,.117,0,.41,.08,9.46,ivory)
  ramp.block(-.6,0,1.46,10.49,'end of quay')
}

function waveMark(f) {
  const c=0x3071ae
  for(const x of [-1.81,-.43])
    f.quad([x,-1.49,.08],[x+.87,-1.49,.08],[x+1.61,.73,.08],[x+.74,.73,.08],c)
  ellipse(f,-.29,1.46,.09,.556,.539,0,c)
  ellipse(f,1.98,1.53,.093,1.63,.639,.44,c)
  ellipse(f,1.91,.18,.096,1.13,.421,.21,c)
}

function fascia(f,x,w,count) {
  for (let i=0;i<count;i++) {
    const width=w/count
    for (const y of [9.39,13.11]) {
      ellipse(f,x+width*(i+.45),y,.32,width*.45,.48,.25,0x00a3b4)
    }
  }
}

function garageEdge(f,width,count,top=14.2) {
  f.front(0,7.63,.19,width,2.24,0x5690a0,'glass')
  const span=width/count
  for(let i=0;i<count;i++){
    const u=(i+.5-count/2)*span
    f.front(u,11.19,.205,span-.55,2.04,0x2b3440)
    f.front(u,12.02,.228,span-.58,.38,0x171e26)
    for (let j=0;j<3;j++){
      const x=u+(j-1)*span*.32
      f.front(x,7.62,.22,span*.32-.21,2.11,j%2?0x748b95:0x435463,'glass')
      f.box(x,7.63,.245,.068,2.13,.051,ivory)
    }
    for (let j=0;j<=12;j++)f.box(u+span*.073*(j-6),10.49,.28,.038,.84,.045,metal)
    f.box(u,10.91,.28,span-.29,.077,.11,ivory)
    f.front(u,5.34,.146,.023,9.9,metal)
  }
  f.box(0,top,.2,width,.23,.41,snow)
  f.box(0,top+.67,.221,width,.064,.068,metal)
  for(let i=-width/2;i<=width/2;i+=1.37)f.box(i,top+.34,.22,.039,.69,.06,metal)
  for(let i=-width/2+2;i<width/2;i+=13.3) {
    f.pole(i,top,-.44,.065,2.39,metal,6)
    f.box(i,top+2.41,-.52,.29,.13,.62,slate)
  }
}

function isewan(world,p,map) {
  world.b.collision.polygon(p,'Ise Bay Ferry Terminal')
  world.mass(p,-.13,14.14,snow,0x9d9d97,0xe7e6df)
  const f=world.at(...p[1],facing(p[1],p[2]))
  const tower=f.at(5.09,0)
  tower.box(0,16.45,-5.45,10.27,5.02,11.01,snow)
  panels(tower.at(0,.1),10.29,18.94,9.49,6,9,snow)
  const side=f.at(-.21,-5.3,-Math.PI/2)
  panels(side,10.65,18.94,9.49,6,9,snow)
  for(const t of [tower,side]) {
    const face=t.at(0,.24)
    waveMark(face.at(-1.88,0,0,16.15))
    face.sign(.05,13.75,.092,8.09,1.27,'ISEWAN FERRY','#26374c','#fff')
    glazing(face.at(0,.089),8.74,6.61,8.79,7,0x39465a,0xb9bebf)
  }
  side.sign(2.59,16.41,.405,4.16,3.47,'フェリー\nのりば','#152b42','#fff')
  side.sign(2.6,11.46,.44,4.18,1.76,'伊良湖','#172e45','#fff')
  for(let i=0;i<3;i++)f.box(-.41,8,i*1.2-8,.14,15.8,.13,metal)
  ferryPaint(tower,-3.97,10.26,.23,.38)
  tower.sign(0,3.67,.195,6.94,.99,'2F　お食事・お土産','#20436b','#fff')
  tower.front(0,1.59,.25,3.61,2.98,0x21313d)
  tower.sign(0,2.83,.28,3.43,.52,'きっぷ売り場','#101b34','#ffcf37')
  glazing(tower.at(0,.34),3.48,.04,2.59,3,0x13263c,0x5e6569,true)
  const front=f.at(23.14,0)
  garageEdge(front,25.59,5)
  fascia(front,-12.56,25,5)
  front.sign(.07,5.34,.407,24.13,1.57,'伊良湖行　伊勢湾フェリーのりば','#0c667e','#fffffa')
  for(const [x,w] of [[-.63,10.52],[9.87,5.06]]){
    front.front(x,2.26,.16,w,4.47,0x151e24)
    front.front(x,1.72,.204,w-.28,3.37,0x2b363e)
    front.front(x,.67,.249,w-.32,1.21,0x384041)
    front.box(x,4.51,.56,w+.45,.28,1.19,ivory)
    for(const u of [-w/2,w/2]){
      front.box(x+u,2.26,.26,.46,4.56,.53,snow)
      for(let i=0;i<4;i++)front.box(x+u,.34+i*.48,.53,.47,.19,.064,0x209f91)
    }
    front.box(x,3.91,.33,w-.54,.076,.14,metal)
    front.sign(x,3.73,.36,3.83,.7,'フェリーのりば','#fff','#26717d')
    for(let j=0;j<4;j++)front.box(x-w*.34+j*w*.22,3.38,.26,.46,.064,.11,0xfff9dd,'glow')
  }
  front.sign(-10.06,3.31,.35,5.21,1.54,'フェリーのりば\nFERRY PORT','#155695','#fff')
  front.box(-9.71,4.34,.38,5.91,.11,.23,0xb42626)
  const east=world.between(p[2],p[3])
  garageEdge(east,60.32,12)
  fascia(east,-29.56,59,10)
  for(let i=0;i<12;i++){
    const u=(i-5.5)*5.02
    east.front(u,2.42,.11,4.39,4.49,0x26313a)
    east.box(u-2.19,2.47,.24,.32,4.63,.44,snow)
    if(i%2===1) {
      east.box(u,3.66,.19,3.71,.072,.23,ivory)
      east.front(u,1.25,.22,4.2,1.76,0x42525e)
    }
  }
  for(let i=0;i<7;i++){
    const u=3.69+i*4.58
    f.flat(u,14.172,-26,.17,40,ivory)
    f.pole(u,14.17,-6,.078,.71,metal,5)
  }
  for(const [u,v,w] of [[-6.57,1.28,7.43],[12.11,1.37,8.28],[28.63,1.51,3.17]])planter(f.at(u,v),w,1.01)
  for(const u of [-3.27,14.12,33.88])streetLight(f.at(u,2.04,-1.39))
  const way=map.roads.find(([id])=>id===183549837)[3]
  world.strip(way.slice(27),.087,3.66,0xf2d6b9,'plaza',0,3.35)
  world.strip(way.slice(27),.094,.28,0xf5be50,'solid',.58)
  for(const [x,z] of [[316.27,732.09],[298.62,730.26],[294.71,729.28],[288.86,727.82]]){
    planter(world.at(x,z,-.2),3.28,1.65,.86)
  }
  for(let i=0;i<4;i++)vehicle(world.at(373.91+i*1.64,731-i*7.61,1.36),[0xfefffe,0x9bafc7,0xbf3f31,0x4d5a6a][i])
  carRamp(world,map)
}

function marine(world,p,map) {
  const f=world.at(...p[4],facing(p[4],p[5]))
  const length=65.86
  world.b.collision.polygon(p,'Marine Terminal')
  world.mass(p,-.16,4.55,snow,0x9aaca0,0xb6c3c5)
  // Capsule section at the southern end continues north above the glass hall.
  const top=v=>11.83-2.26*Math.sin(-v/length*Math.PI*.76)+.83*(-v/length)**3
  const edge=i=>[8.18+Math.sin(i*Math.PI/22-Math.PI/2)*3.65,3.65*Math.cos(i*Math.PI/22-Math.PI/2)]
  const lip=i=>[8.18+Math.sin(i*Math.PI/22-Math.PI/2)*2.62,2.62*Math.cos(i*Math.PI/22-Math.PI/2)]
  for(let i=0;i<22;i++) {
    const a=edge(i),b=edge(i+1),c=lip(i+1),d=lip(i)
    f.quad([-.63,...a],[24.26,...a],[24.26,...b],[-.63,...b],snow)
    for(const x of [-.63,24.26]) {
      f.quad([x,...a],[x,...b],[x,...c],[x,...d],snow)
      f.tri([x,8.18,0],[x,...c],[x,...d],0x628d9e,'glass')
      if(i%3===2)f.rod([x-.026,(a[0]+d[0])/2,(a[1]+d[1])/2],[x+.022,(a[0]+d[0])/2,(a[1]+d[1])/2],.142,0x589bae,10)
    }
  }
  f.box(11.79,8.43,3.67,22.84,.18,.31,0x788999)
  f.sign(11.78,8.99,3.79,20.26,1.46,'T O B A   Marine   Terminal','#26384b','#fffcf9')
  f.front(11.65,2.03,.072,22.82,4.02,metal)
  panels(f.at(8.8,.085),16.75,4.26,2.16,19,2,snow)
  glazing(f.at(20.12,.131),6.15,.12,4.19,5,0x2f4d60,slate,true)
  f.sign(20.13,3.27,.37,5.91,.76,'鳥羽マリンターミナル','#fff','#226e93')
  f.box(20.23,3.82,.431,6.92,.129,1.36,slate)
  f.pole(23.58,.091,.58,.26,4.62,snow,12)
  f.obstacle(23.58,.58,.26,'column')
  f.box(11.79,6.54,-33,24.81,3.86,65.93,0x4f899f,'glass')
  f.box(11.79,4.72,-33,25.2,.37,66.1,snow)
  const width=24.9
  for(let i=0;i<32;i++){
    const v=-i*length/32, w=-(i+1)*length/32
    const h=top(v), k=top(w)
    f.quad([-.64,h,v],[24.26,h,v],[24.26,k,w],[-.64,k,w],snow)
    for(const x of [-.64,24.26]) {
      f.quad([x,4.53,v],[x,4.53,w],[x,5.56,w],[x,5.56,v],snow)
      f.quad([x,h-.98,v],[x,k-.98,w],[x,k,w],[x,h,v],snow)
      f.quad([x,5.56,v],[x,5.56,w],[x,k-.98,w],[x,h-.98,v],0x6898a4,'glass')
      f.box(x,(h+4.56)/2,v,.126,h-6.43,.074,0x374957)
      for(let j=0;j<3;j++) {
        const z=v+(w-v)*j/3
        f.box(x+.015,(h+4.91)*.5,z,.066,h-7.08,.031,metal)
      }
      f.rod([x-.034,5.06,v],[x+.039,5.06,v],.151,0x6395a7,8)
      f.rod([x-.034,h-.49,v],[x+.039,h-.49,v],.151,0x6395a7,8)
    }
  }
  const rear=f.at(11.78,-65.92,Math.PI)
  glazing(rear,width,4.48,top(-65.9)-.13,11,0x508199,ivory)
  rear.sign(0,9.03,.18,18.31,1.56,'TOBA Marine Terminal','#f5f3eb','#276b8c')
  const east=f.at(23.55,-32.84,Math.PI/2)
  panels(east,65.56,4.44,2.22,55,3,snow)
  for(let i=-4;i<=4;i++) {
    const d=i*6.6
    glazing(east.at(d,.08),5.91,i%3===0?.21:1.73,3.58,4,0x355669,metal,i%3===0)
  }
  f.box(-5,5.19,-45.6,10.21,1.57,40.76,snow)
  f.box(-4.91,6.01,-45.56,10.42,.19,40.97,metal)
  const west=f.at(-10.24,-45.63,-Math.PI/2)
  glazing(west,38.76,.42,3.61,24,0x42647c,metal,true)
  f.flat(9.48,.09,7.56,34.74,15.24,0xe4d2bc,'plaza',3.65)
  f.flat(31.68,.087,-30.62,15.93,87.63,0xe8dbcf,'plaza',3.51)
  f.strip([[10,16.02],[10,7.11],[20,7.11],[20,1.03]],.108,.41,0xe9c156,'tactile',0,.38)
  for (const u of [2.21,10.51,25.81])planter(f.at(u,2.38),4.24,1.44)
  for (let i=0;i<3;i++){
    const seat=f.at(28.09,-14.13-i*14.24,Math.PI/2)
    bench(seat)
    planter(seat.at(4,0),3.79,1.47,.9)
  }
  for(const [x,z,j] of [[236.37,-326,'9・10'],[210.3,-357,'7・8'],[214.03,-397.4,'5・6'],
    [217.32,-438,'3・4'],[221.99,-489,'1・2']]) {
    const gate=world.at(x,z,-1.52)
    gate.pole(0,.04,0,.093,3.85,slate,8)
    gate.box(0,3.62,0,1.95,1.34,.24,deep)
    gate.sign(0,3.62,.141,1.83,1.17,j,'#fff','#008297')
    gate.at(0,0,Math.PI).sign(0,3.62,.141,1.83,1.17,j,'#fff','#008297')
    gate.obstacle(0,0,.13,'berth marker')
  }
  const roof=world.between([198.93,-350.27],[213.64,-491.46])
  for(let j=0;j<30;j++){
    const u=(j/30-.5)*141.2+2.2
    if(j===16)continue
    roof.box(u,3.51,0,4.77,.13,3.47,0x5f7990)
    roof.box(u,3.38,-1.67,4.77,.17,.22,snow)
    roof.box(u,3.38,1.67,4.77,.17,.22,snow)
    for(const v of [-1.45,1.45]) {
      roof.pole(u,0,v,.079,3.54,metal,7)
      roof.obstacle(u,v,.08,'covered path')
    }
  }
  for(const [a,b] of pairs(map.shore.slice(45,65))){
    if(distance(a,b)<12)continue
    railing(world,[lerp(a,b,.04),lerp(a,b,.96)],2.93,1.08,slate)
  }
}

function seafront(f,map) {
  const grass=f.at(183.88,-476.76,-.1)
  grass.flat(0,.09,0,28.31,68.33,0x8dbb4f)
  grass.flat(0,.101,0,2.66,75.73,0xe6dbbf,'plaza',3.4)
  grass.pole(0,.109,0,7.07,.031,0xd9ccae,32)
  for(const u of [-9.7,9.7]) {
    for (let j=0;j<4;j++)tree(grass.at(u,-32.55+j*4.33),1+j*.061)
    for(let j=0;j<4;j++)tree(grass.at(u,24+j*4.77),.88)
    bench(grass.at(u,.41,u<0?Math.PI/2:-Math.PI/2))
  }
  const round=f.at(172.08,-319.48)
  round.pole(0,.057,0,7.11,.21,metal,32)
  round.pole(0,.266,0,6.52,.083,0x779543,32)
  tree(round.at(0,0),1.47)
  for(let i=0;i<8;i++)planter(round.at(0,0,i*Math.PI/4).at(0,5.93),3.29,.87)
  for(let i=0;i<10;i++){
    const u=i*2.95
    round.flat(-u*.17,.076,8.19+u,10.39-.19*u,.47,0xfffcea)
  }
  for(const [x,z,a] of [[172,-346,.14],[189,-321,0],[187,-309,.19],[175,-273,.38],
    [174.04,-236,.16],[186,-186,.21],[198,-133,.27],[201,-91,.43]]) {
    streetLight(f.at(x,z,a))
  }
  for(const [x,z] of [[193.81,-303],[187.73,-282],[181.21,-262],[168,-240],[172,-218],[177,-186],[179,-165],[185,-138],[190,-119]]) {
    planter(f.at(x,z,.02),2.38,5.44,1.16)
  }
  for(let i=0;i<4;i++) {
    const g=f.at(155.28+5.13*i,-343.46,.18)
    vehicle(g,i===2?0x374b61:ivory,i===1)
  }
  for (let i=0;i<4;i++)bench(f.at(207.78+i*26,-323.4,0))
  const northPath=map.roads.find(r=>r[0]===183719438)[3]
  f.strip(northPath.slice(0,7),.11,3.87,0xe3cec4,'plaza',0,3.23)
}

export function buildTerminals(g,map) {
  const world=g.frame()
  const [south,north]=terminalIds.map(id=>map.buildings.find(r=>r[0]===id)[3])
  isewan(world,south,map)
  marine(world,north,map)
  seafront(world,map)
}
