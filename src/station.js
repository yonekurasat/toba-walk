import { pairs, rad, seeded } from './geo.js'
import { tone, WHITE } from './model.js'
import { ink, metal, ivory, glazing, panels, railing, coveredBridge, planter, hydrangeas, lantern, bollard, utilityLines, vehicle } from './street.js'

export const stationIds = [183309090,183309104]

function vaultedRoof(f) {
  const r=4.63, h=4.5, n=26
  const arch=(i,radius,z,lift=0)=>{
    const a=Math.PI*i/n
    return [Math.cos(a)*radius,h+Math.sin(a)*radius+lift,z]
  }
  const sections=[[1.4,0],[-.38,0],[-2.25,0],[-4.25,.05],[-6.45,.63],
    [-8.65,1.44],[-10.85,2.25],[-13.05,3.06],[-15.25,3.87],[-17.45,4.61],[-20,4.61],[-22,4.61]]
  for(const [[z,dy],[z2,dy2]] of pairs(sections)){
    for(let i=0;i<n;i++) {
      f.quad(arch(i,r,z,dy),arch(i+1,r,z,dy),arch(i+1,r,z2,dy2),arch(i,r,z2,dy2),
        i<2||i>23?0xede8dd:0x86c1db,i<2||i>23?'solid':'glass')
      // Pale aluminium ribs defining each section of the barrel roof.
      f.quad(arch(i,r+.125,z,dy),arch(i+1,r+.125,z,dy),
        arch(i+1,r-.16,z,dy),arch(i,r-.16,z,dy),0xe1dbcd)
      f.quad(arch(i,r-.16,z,dy),arch(i+1,r-.16,z,dy),
        arch(i+1,r-.16,z-.14,dy),arch(i,r-.16,z-.14,dy),0xd0ccc3)
    }
    for(let i=0;i<=n;i+=2)f.rod(arch(i,r-.04,z,dy),arch(i,r-.04,z2,dy2),.066,0xe1dbd4,6,.066,false)
  }
  const outer=r+.32,inner=r-.34
  for(let i=0;i<n;i++){
    f.quad(arch(i,outer,1.6),arch(i+1,outer,1.6),arch(i+1,inner,1.6),arch(i,inner,1.6),0xfdf8ee)
    for (const radius of [inner,outer])
      f.quad(arch(i,radius,1.6),arch(i+1,radius,1.6),arch(i+1,radius,1.04),arch(i,radius,1.04),0xf4eadc)
    for(const j of [0,.5])f.rod(arch(i+j,inner-.005,1.59),arch(i+j,inner-.005,1.06),.007,0x918a7f,4,.007,false)
    if(i%4===1)f.rod(arch(i,inner,1.604),arch(i,outer,1.604),.009,0x888579,4)
    f.quad(arch(i,inner,1.034),arch(i+1,inner,1.034),arch(i+1,inner+.23,1.034),arch(i,inner+.23,1.034),0xe4d2b9)
    f.tri([0,4.48,-1.97],arch(i,r,-1.97),arch(i+1,r,-1.97),0x488396,'glass')
    f.rod(arch(i,r-.26,-1.87),arch(i+1,r-.26,-1.87),.15,ivory,6,.15,false)
  }
  // Three aluminium mullions meet at the crown of the nameplate.
  for(const i of [6.4,13,19.6])f.rod([0,6.07,-1.82],arch(i,r-.29,-1.82),.087,ivory,6)
  // Four original pearl motifs in the fanlight above the station lettering.
  for(const side of [-1,1]) {
    for(const [x,y] of [[.94,7.65],[2.65,6.78]]) {
      const motif=f.at(x*side,-1.961,0,y)
      motif.rod([0,0,0],[0,0,.03],.408,0x205875,16)
      motif.rod([0,0,.03],[0,0,.05],.365,0x39bcc3,16)
      motif.rod([0,.036,.05],[0,.036,.063],.255,0xe6f7f6,16)
      motif.rod([-.08,.136,.063],[-.08,.136,.073],.081,WHITE,10)
      motif.tri([-.31,-.32,.076],[0,-.43,.076],[.41,-.061,.076],0x6ad8d6)
    }
  }
  for(const u of [-4.58,4.58]){
    f.pole(u,0,1.21,.313,4.55,0xd4d6d0,18)
    f.pole(u,0,1.21,.329,.58,0x8e9c9e,18)
    f.pole(u,.58,1.21,.326,.039,0x696c6f,18)
    f.pole(u,4.28,1.21,.326,.24,0xf3efe8,18)
    f.obstacle(u,1.21,.3,'station pillar')
    f.box(u,2.24,-7.75,.39,4.5,16.8,ivory)
    for(let i=0;i<6;i++)f.box(u,4.5+i*.6,-3.18-i*2.77,.43,2.04,2.79,0xf4eff0)
  }
  f.box(0,5.055,-1.97,9.21,2.13,.65,0x6b7173)
  f.box(0,4.282,-1.598,9.13,.49,.134,0xf8f2e7)
  f.box(0,5.304,-1.585,9.17,1.51,.129,0xf5f1e8)
  for(const u of [-3.22,3.22])f.box(u,5.061,-1.492,.039,2.07,.032,0x7a7774)
  for(const h of [4.56,6.06])f.box(0,h,-1.49,6.44,.063,.069,0x878681)
  f.front(0,5.312,-1.51,6.41,1.43,0xfffdf7)
  f.sign(.53,5.32,-1.486,5.13,1.401,'鳥　羽　駅\nTOBA   STATION','#11284a','#fffdf7')
  f.front(-2.62,5.315,-1.482,.995,1.008,0xb25e50)
  f.sign(-2.62,5.315,-1.464,.911,.925,'近鉄\nKINTETSU','#15568e','#fffdf7')
  f.box(0,4,-3.86,9.07,.126,4.72,0xbeb8a7)
  for(const u of [-2.27,0,2.27]) {
    f.rod([u,6.135,-1.85],[u,6.22,-1.16],.027,ink,5)
    f.box(u,6.19,-1.157,.32,.135,.115,0x55595b)
    f.box(u,3.915,-2,.54,.048,.57,0x706e69)
    f.box(u,3.885,-2,.47,.024,.43,0xfff3d2,'glow')
  }
}

function stairs(f) {
  for(let i=0;i<19;i++){
    const y=.085+(i+1)*.172
    const z=.9-i*.341
    f.box(0,y-.093,z,8.25,.185,.346,0xa49d92,'road')
    f.box(0,y-.021,z+.163,8.25,.041,.036,0xddd7cb)
    f.box(0,y+.002,z+.124,8.2,.009,.035,0x615644)
    f.front(0,y-.058,z+.176,8.23,.025,0x635e58)
    for(const j of [-3,-1.5,0,1.5])f.front(j, y-.109,z+.175,.01,.113,0x494644)
  }
  for(const u of [-4.12,-3.93,-.31,.31,3.93,4.12]){
    for(const h of [.66,1.036]) {
      f.rod([u,h+.14,1.26],[u,h+4.14,-6.7],.041,metal,7)
      f.rod([u,h+.14,1.26],[u,h+.14,1.62],.041,metal,7)
    }
    for(let j=0;j<23;j+=4)f.pole(u,.2+j*.172,1.15-j*.341,.038,1.03,metal,7)
  }
  f.box(0,2.46,-8.94,8.31,5.31,6.3,0x364556)
  glazing(f.at(0,-5.82),8.43,3.03,5.06,6,0x30485a,metal)
  f.sign(0,3.69,-5.68,1.56,.36,'改札口','#f7f6ef','#215786')
  for (const u of [2.04,3.89]) {
    f.quad([u,.16,1.36],[u,3.49,-5.33],[u,4.36,-5.33],[u,1.02,1.36],0x7394a1,'glass')
    f.rod([u,1.02,1.38],[u,4.36,-5.33],.056,0x24272b)
    f.rod([u,.2,1.33],[u,3.52,-5.33],.07,0x66656c)
    f.rod([u,1.02,1.38],[u,.23,1.43],.057,0x3c424a)
    f.rod([u,.19,1.34],[u,.19,1.64],.111,0x736f68)
    f.rod([u,.2,1.48],[u,.69,1.48],.099,0xa0a4a1)
    f.rod([u,.69,1.48],[u,.71,1.5],.065,0xffc63c,8)
  }
  for(let i=0;i<19;i++){
    const y=.085+(i+1)*.172
    const z=.9-i*.341
    f.box(2.96,y-.076,z,1.78,.194,.36,0x373d43)
    f.box(2.96,y+.018,z+.16,1.78,.016,.024,0xf4c457)
  }
  f.block(0,-6.37,9.6,15.8,'station stairs')
  for(const u of [-4,4])f.shade(u,.086,1.44,1.8,.86,.41)
}

function stationHead(f) {
  const shell=0xf6f4ef
  // Elevated concourse over the tracks and glazed station frontage.
  f.box(-14.1,8.74,-27,32.5,6.6,39.2,shell)
  f.box(-14.1,12.05,-27,32.75,.21,39.5,0xccc8bf)
  f.box(-8.48,5,-17.5,7.75,10,33,shell)
  f.block(-8.48,-17.5,7.75,33,'concourse')
  f.block(-14.1,-27,32.5,39.2,'station')
  const left=f.at(-10.98,1.89)
  left.box(0,5.11,-4.61,12.63,10.22,9.16,shell)
  left.block(0,-4.61,12.63,9.16,'station')
  panels(left,12.62,1.54,9.45,9,2,shell)
  panels(left,12.62,1.71,4.92,9,2,shell)
  glazing(left.at(0,.056),12.56,5.82,8.68,9,0x1285b4,0xd4d4cb)
  for(let i=0;i<3;i++) {
    const g=left.at(-4.2+i*4.2,.09)
    glazing(g,4.18,.19,3.85,4,0x275369,0x888f90,true)
    g.box(-2,2.075,.16,.36,4.15,.44,0xdbd8cd)
    g.box(-2,.41,.16,.39,.82,.45,0x838587)
  }
  left.box(0,4,.22,12.65,.18,.9,0xf3f2ea)
  left.box(0,10.24,0,12.7,.22,.65,0xf4f3ef)
  left.front(-5.47,1.37,.28,1.14,1.71,WHITE,'poster')
  left.box(0,.12,.22,12.65,.17,.33,metal)
  const street=f.at(1.27,-26.4,Math.PI/2)
  street.box(0,5.65,-1.3,40.6,11.3,3.2,0xe3e3db)
  street.block(0,-1.3,40.6,3.2,'station')
  glazing(street.at(0,.34),40,6,8.53,20,0x267796)
  panels(street.at(0,.31),40.6,2.66,9.96,22,2)
  street.sign(5,9.91,.36,8.52,1.34,'近 鉄　鳥 羽 駅')
  const right=f.at(4.61,-9.15,Math.PI/2)
  right.box(0,2.56,0,17.33,5.12,.48,0xe7e8e4)
  panels(right.at(0,.26),17.28,5.07,2.57,11,4)
  right.front(4.28,1.46,.3,1.18,1.8,WHITE,'poster')
  right.sign(1.87,2.13,.3,2.7,.65,'きっぷうりば\nTickets')
  for(const i of [0,1,2]){
    const v=right.at(1.2+i*.7,.56)
    v.box(0,1.02,0,.66,2.03,.56,i===1?0xf5f3e8:0xc94739)
    v.front(0,1.34,.29,.6,.89,0xc5dfec,'glow')
    for(let k=0;k<3;k++)v.front(0,1.15+k*.26,.31,.52,.049,0x688397)
    v.front(0,.31,.29,.51,.17,0x292b33)
  }
  f.block(4.96,-8.92,.95,17.88,'station wall')
  f.box(4.76,6.35,-7,.648,2.46,9.2,shell)
  for(let j=0;j<4;j++) {
    const z=-5.28-j*2.1
    f.box(4.8,4.06,z,.38,8.12,.46,ivory)
    f.front(5.05,2.26,z,.08,4.23,metal)
  }
}

function overhang(f) {
  f=f.detail(3)
  const rng=seeded(37),branch=0x674c34
  const a=[.15,2.8,.07],b=[1.5,4.57,.39],c=[3.1,5.35,-.1]
  f.rod(a,b,.12,branch,7,.081)
  f.rod(b,c,.085,branch,7,.061)
  for(let j=0;j<8;j++){
    const x=2.23+.39*j,y=5.75+rng()*.72,z=(rng()-.5)*2.32
    const elbow=[x-.64,y-.37,z+.17]
    f.rod(j<3?b:c,elbow,.047,branch,6,.025)
    f.rod(elbow,[x,y,z],.025,branch,5,.012)
    for(let i=0;i<7;i++) {
      const angle=i*2.39
      const g=f.at(x+.34*Math.cos(angle),z+.53*Math.sin(angle),angle*.63,y+rng()*.47)
      const col=tone(0xf0ffbf,.89+rng()*.38)
      g.quad([-.79,-.59,.26],[.77,-.55,.26],[.81,.45,-.31],[-.8,.39,-.31],col,'leaves')
    }
  }
}

function forecourt(f) {
  const ceramic=tone(0xfff9ee,.978)
  f.floor([[-18,-32],[7.3,-32],[7.3,15],[3.2,32],[2,44],[4,54],
    [14,65],[11,76],[-13,60],[-17,34]],.081,ceramic,'plaza',4.68)
  f.strip([[7.3,-32],[7.3,15],[3.2,32],[2,44],[4,54],[14,65]],.102,.41,0xe2dbd0)
  for(let j=-1;j<3;j++)f.box(7.32,.072,j*5+3.2,.29,.08,4.92,0xd5cabe)
  f.flat(0,.09,8.1,.5,13.4,0xe0a22a)
  for(let j=-2;j<=2;j++)f.flat(j*.09,.093,8.12,.044,13.31,0xffdc51)
  f.flat(-6.47,.091,12,12.72,.46,0xffbc2f)
  for(let j=-2;j<=2;j++)f.flat(-6.57,.094,12+.08*j,12.6,.043,0xffd044)
  for(const z of [2.1,12]) {
    f.flat(0,.097,z,.58,.58,0xf6b32e)
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)
      f.pole(i*.082,.098,z+j*.082,.019,.011,0xfedc53,6)
  }
  const tactile=[[0,14.7],[-3.88,32.6],[-3.54,40.7],[1.24,51.5],[11.75,68.3]]
  f.strip(tactile,.091,.42,0xe5a325)
  for(let j=-2;j<=2;j++)f.strip(tactile,.095,.04,0xffd949,'solid',.081*j)
  for(const v of [1.97,3.7,5.48,14.3])bollard(f.at(6.74,v))
  planter(f.at(-6.38,4.15),2.86,1.12)
  planter(f.at(-6.14,10.15),2.37,1.47,1.29)
  overhang(f.at(-6.14,10.15))
  planter(f.at(5.44,5.45),2.58,1.29,1.08)
  planter(f.at(5.88,14.4),2.43,1.28)
  hydrangeas(f.at(-6.38,4.15),2.86,1.12)
  hydrangeas(f.at(-6.14,10.15),2.37,1.47)
  hydrangeas(f.at(5.88,14.4),2.43,1.28)
  lantern(f.at(4.54,10.56),.084)
  railing(f,[[7.21,8.8],[7.21,15],[5.15,23.9]],2.4,.83,0x55545a)
  planter(f.at(3.55,18.83),1.81,1.36,1.34)
  for (let i=0;i<3;i++)planter(f.at(6.02,-5-i*9),1.27,3.38,i===1?1.0:false)
  const directions=f.at(6.95,10.38,-.93)
  directions.pole(0,0,0,.047,3.25,metal,8)
  directions.box(0,2.86,0,2.48,1.02,.112,ivory)
  directions.sign(0,2.86,.068,2.37,.91,'水族館・真珠島 →\nAquarium  /  Pearl Island','#fff','#105291')
  directions.obstacle(0,0,.07)
  // Taxi stands on the service loop, parallel to the Kintetsu tracks.
  f.floor([[7.4,-34],[20.3,-34],[20.7,49],[22.6,57],[14.8,65],[6.4,57],
    [2.15,43],[3.2,32],[7.4,14.88]],.047,0x747785,'road')
  for (let i=0;i<7;i++) {
    const v=11-i*6.44
    f.flat(9.9,.058,v,4.72,.109,ivory)
    if([1,2,4,5].includes(i))vehicle(f.at(9.47,v-3.32,1.57),i===2?0x274562:ivory,true)
  }
  f.flat(12.22,.058,-5.2,.089,34.5,ivory)
  f.flat(16.14,.055,-1,.12,52,ivory)
  for(let i=0;i<10;i++) {
    const p=f.at(9.26,15.8+i*2.76,-.24)
    p.flat(0,.065,0,5.33,.098,ivory)
    if(i%3!==2)vehicle(p.at(0,1.37),i%2?0x242f40:0xeff1f2,false)
  }
  for(const v of [22.4,33.5,45]) {
    planter(f.at(.97,v),2.45,1.42,1.04)
    if(v!==33.5)hydrangeas(f.at(.97,v),2.45,1.42)
    lantern(f.at(1.36,v+2),.084)
  }
  for(const v of [22,34.6,46,58])planter(f.at(-9.3,v),3.64,1.63,1.12)
}

function departmentStore(f,map) {
  const outline=map.buildings.find(b=>b[0]===183309104)[3]
  f.mass(outline,0,13.98,0xf5f3ee,0xb2afa6,0xd5d5d0)
  f.b.collision.polygon(outline,'Toba Ichibangai')
  const a=[51.73,-45.16],b=[91.91,-23.02]
  const front=f.between(a,b).at(0,.64)
  front.box(0,6.85,-.55,45.1,13.72,1.21,0xf9f7f1)
  for(const x of [-15.7,-6.4,3.45]){
    const fr=front.at(x,.15)
    for(const h of [5.93,10.05])glazing(fr,7.8,h-1.18,h+1.18,5,0x304d63,0xa3acb4)
    glazing(fr,8,.15,3.4,5,0x32536b,ink,true)
    fr.sign(0,3.92,.28,7.83,.81,x<0?'おみやげ　真珠':'海の幸　お食事','#fff',x<0?'#264774':'#cd4a31')
  }
  front.box(13.73,7.2,.1,8.41,14.48,1.05,0x294061)
  for(const y of [2.45,7,11.55])glazing(front.at(13.73,.67),6.45,y-1.48,y+1.48,4,0x19577b,ink)
  front.sign(-6.73,12.36,.14,12,1.52,'鳥 羽 一 番 街','#142746','#f4f4ed')
  front.box(20.96,7.12,0,7.32,15.39,4,ivory)
  front.sign(20.96,13.17,2.047,6.45,1.81,'鳥羽一番街\nTOBA  ICHIBANGAI')
  for (const u of [7.91,17.83]) {
    front.box(u,8.2,.28,1.26,9.01,.45,ivory)
    front.sign(u,8.2,.52,1.21,8.87,u<10?'お\nみ\nや\nげ':'お\n食\n事\n処','#fff',u<10?'#c73b32':'#176d9b')
  }
  const entry=front.at(20.83,2.27)
  glazing(entry,8.31,.12,5.46,6,0x205171,ink,true)
  for(let i=0;i<7;i++) {
    entry.box(i*1.2-3.6,5.2,.06,1.14,1.65,.24,[0xee8192,0x71bcd7,0xeabc55,0xecdb92][i%4])
  }
  for(const u of [-4.2,4.2])entry.box(u,2.84,.29,.165,5.68,.55,0xedaf1a)
  entry.box(0,3.86,.28,8.72,1.02,.57,ink)
  entry.sign(0,3.88,.591,6.15,.87,'鳥 羽 一 番 街','#fff','#1f354c')
  front.block(20.75,1.43,9.88,3.08,'shop entrance')
  f.strip([a,b],.048,7.12,0xd7baa0,'plaza',2.22,4.5)
}

export function buildStation(g,map) {
  const world=g.frame(), f=g.frame(41,5,rad(57.86))
  stationHead(f)
  stairs(f)
  vaultedRoof(f)
  forecourt(f)
  coveredBridge(world,[16.23,-11.55],[39.05,-58.05],6.16,4.35,3.26,[.16,.84])
  coveredBridge(world,[39.05,-58.05],[54.45,-50.16],6.16,4.35,3.26,[.25])
  coveredBridge(world,[39.05,-58.05],[64.6,-104.35],6.16,4.35,3.26,[.6])
  utilityLines(world,[[35.12,-45.06],[60.86,-30.5],[84.84,-16.37],[111,-2],[140,28]],9.5)
  departmentStore(world,map)
}
