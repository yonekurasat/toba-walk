import * as T from '../vendor/three.module.js'
import { Builder } from './model.js'
import { Path, TAU, facing, rounded, lerp, distance, pairs, turn, mix } from './geo.js'
import { ink, ivory, metal } from './street.js'
import { boatWakes, hullShadows, seaLevel } from './water.js'

const hullWhite=0xf3f3ec
const aqua=0x00a3b4

// A set of varying cross sections gives the bow flare, stern and waterline.
function hull(f,sections,levels,paints) {
  const ring=(u,w,level,side)=>{
    const [y,k,sheer]=levels[level]
    return [u*k,y+sheer*Math.pow(Math.abs(u/sections.at(-1)[0]),4),side*w*k]
  }
  for(let i=1;i<sections.length;i++){
    const [a,wa]=sections[i-1], [b,wb]=sections[i]
    for(let j=1;j<levels.length;j++) {
      for(const s of [-1,1]){
        f.quad(ring(a,wa,j-1,s),ring(b,wb,j-1,s),ring(b,wb,j,s),ring(a,wa,j,s),paints[j-1])
      }
    }
    const top=levels.length-1
    f.quad(ring(a,wa,top,1),ring(b,wb,top,1),ring(b,wb,top,-1),ring(a,wa,top,-1),0xb1b5ab)
  }
  for(const [x,w] of [sections[0],sections.at(-1)]){
    for(let j=1;j<levels.length;j++)
      f.quad(ring(x,w,j,-1),ring(x,w,j,1),ring(x,w,j-1,1),ring(x,w,j-1,-1),paints[j-1])
  }
}

export function ellipse(f,x,y,z,rx,ry,rotation,c) {
  function point(i){
    const t=i*TAU/16
    return [x+rx*Math.cos(t)*Math.cos(rotation)-ry*Math.sin(t)*Math.sin(rotation),
      y+rx*Math.cos(t)*Math.sin(rotation)+ry*Math.sin(t)*Math.cos(rotation),z]
  }
  for(let i=0;i<16;i++)f.tri([x,y,z],point(i),point(i+1),c)
}

export function ferryPaint(side,x,y,z,s=1,dir=1){
  for (let j=0;j<3;j++){
    for(let i=0;i<7;i++){
      const u=x+dir*(i*3.15+j*1.48)*s
      const v=y+(j*2.1-.06*i*i)*s
      ellipse(side,u,v,z,(.72+.21*i)*s,.44*s,dir*(1.19-.139*i),aqua)
    }
  }
}

function safetyRing(f,u,h,v,r) {
  for(let i=0;i<12;i++) {
    const point=j=>[u+Math.cos(j*TAU/12)*r,h+Math.sin(j*TAU/12)*r,v]
    f.rod(point(i),point(i+1),.21*r,i%3?0xef4e25:hullWhite,5,.21*r,false)
  }
}

function ferry(f) {
  hull(f,[[-36,4.5],[-33,6.22],[-28,6.78],[25,6.78],[31,6.14],[36,4.65]],
    [[-1.9,.91,0],[.43,.94,0],[1,.975,.14],[6.85,1,.68]],
    [0x8d3027,0xdfe4e0,hullWhite])
  f.box(-.5,7.17,0,51,.86,13.45,hullWhite)
  f.box(.42,8.89,0,44,2.79,12.53,hullWhite)
  f.box(.67,10.38,0,45,.24,13.67,hullWhite)
  f.box(2.9,11.59,0,27.3,2.54,11.29,hullWhite)
  f.box(2.56,12.93,0,30,.23,12.01,hullWhite)
  f.box(10,14.45,0,9,3.25,11.78,hullWhite)
  f.box(10,16.03,0,10.1,.24,13.09,hullWhite)
  for(const side of [-1,1]){
    const s=f.at(0,0,side===1?0:Math.PI)
    s.box(0,1.25,6.62,55,.33,.32,0xb7c5c3)
    for(let i=0;i<17;i++)s.front(-19+i*2.37,8.71,6.28,2.02,1.34,0x284459,'glass')
    for(let i=0;i<10;i++)s.front((-8.86+i*2.62)*side,11.68,5.69,2.3,1.16,0x214258,'glass')
    for(let j=0;j<5;j++)s.front((6.2+j*1.94)*side,14.92,5.92,1.67,1.09,0x1e3443,'glass')
    for(let i=-9;i<=9;i++)s.box(i*2.45,10.96,6.63,.064,1.19,.08,hullWhite)
    for(const y of [10.89,11.51])s.box(0,y,6.63,44.4,.075,.08,hullWhite)
    ferryPaint(s,1.3*side,3.87,6.82,.99,-side)
    s.sign(17.1*side,5.28,6.84,16.75,2.47,'ISEWAN FERRY','#c32d27','#f5f4ee')
    s.sign(20*side,3.67,6.84,7.14,.86,'伊勢湾フェリー','#c32d27','#f5f4ee')
    s.box(-14.9*side,12.57,3.67,5.2,4.72,2.2,ivory)
    s.box(-14.9*side,14.97,3.67,5.29,.36,2.31,ink)
    s.sign(-14.9*side,13.53,4.81,4.02,1.81,'I F','#185389','#fff')
    safetyRing(s,6.65,11.42,6.72,.51)
    const end=f.at(side*36,0,side*Math.PI/2)
    end.front(0,4.71,.044,7.32,5.21,0x475262)
    end.box(0,4.52,.19,7.04,4.78,.24,0x79838b)
    for(let i=-3;i<=3;i++)end.box(i*.95,4.51,.37,.126,4.79,.13,0x586675)
    for(let k=0;k<4;k++)end.box(0,2.29+k*1.45,.43,7,.16,.17,metal)
    for(const j of [-1,1]) {
      end.box(j*4.03,4.37,.05,.4,6.06,.28,ivory)
      end.box(j*3.67,5.31,.22,.19,4.31,.16,ink)
      end.box(j*3.67,6.49,.36,.16,1.47,.13,0xd45136)
      end.oval(j*4.29,1.54,.23,.55,.55,.59,ink,8,4)
      end.rod([j*4.51,7.78,0],[j*6.04,8.96,-4.16],.06,ink)
    }
    end.box(0,7.43,0,9.34,.41,.46,hullWhite)
    end.sign(0,7.81,.24,8.31,.96,'伊勢湾フェリー  ISEWAN FERRY','#294d72','#fff')
  }
  const front=f.at(14.58,0,Math.PI/2)
  for(let i=-3;i<=3;i++)front.front(i*1.58,14.79,0,1.38,1.23,0x1c3f51,'glass')
  f.pole(10,16,0,.156,6.8,ivory,8,.086)
  for(let i=0;i<3;i++)f.box(10,17.47+i*1.63,0,3.9-i,.14,.22,metal)
  f.pole(-9,13.04,0,.196,6.44,hullWhite,8,.088)
  f.box(9.1,20,0,.54,.33,2.18,0xbfd4dd)
  f.rod([-9,19.5,0],[-22,10.42,-4],.031,ink,4)
  f.rod([-9,19.5,0],[-24,10.42,4],.031,ink,4)
}

function launch(f,paint) {
  hull(f,[[-12,2.75],[-11,3.43],[6.1,3.43],[9.5,2.82],[12.7,1.55],[14,.1]],
    [[-.86,.87,0],[.48,.94,.16],[1.12,.99,.32],[2.49,1,.79]],
    [0x203d5b,paint,hullWhite])
  f.box(-1.61,3.17,0,18.47,2.86,5.92,hullWhite)
  f.box(-1.92,4.66,0,19.61,.33,6.52,paint)
  f.box(3.89,5.66,0,6.38,2.16,5.01,hullWhite)
  f.box(3.97,6.8,0,7.05,.23,5.42,hullWhite)
  f.pole(2,6.86,0,.084,3.1,ivory,6)
  f.box(2,8.72,0,.18,.12,2.23,ivory)
  f.box(2,9.58,0,.21,.1,1.53,ivory)
  f.pole(4.03,6.9,0,.081,.58,ivory,6)
  f.box(4.03,7.5,0,.48,.19,1.48,ivory)
  const bridge=f.at(7.09,0,Math.PI/2)
  const bow=f.at(7.64,0,Math.PI/2)
  for(let i=-2;i<=2;i++) {
    bridge.front(i*.94,5.94,.02,.844,1.12,0x123e57,'glass')
    bow.front(i*1.11,3.76,.02,1,.96,0x123e57,'glass')
  }
  bow.box(0,2.92,.04,2.82,.65,.24,0xdbdeda)
  bow.sign(0,2.94,.17,2.74,.59,'鳥 羽   TOBA','#1e4556','#ffffff')
  f.box(-3.83,6.38,0,7.85,.17,5.45,ivory)
  f.box(-3.83,6.49,0,7.65,.058,5.18,paint)
  for(let i=0;i<6;i++)f.box(-1.32-i*.985,5.12,0,.39,.59,3.78,0x457c93)
  const rear=f.at(-10.861,0,-Math.PI/2)
  rear.front(0,3.44,.042,5.61,1.26,0x1a475f,'glass')
  for(const x of [-1.94,-1,1,1.94])rear.box(x,3.44,.08,.092,1.34,.11,hullWhite)
  rear.box(0,3.4,.115,1.66,2.03,.13,0xccd5d7)
  rear.front(0,3.56,.186,1.23,.98,0x23455a,'glass')
  rear.box(0,2.7,1.18,5.71,.084,.08,ivory)
  for(let i=-3;i<=3;i++)rear.box(i*.9,2.4,1.18,.06,.64,.08,metal)
  rear.sign(0,1.72,1.18,4.16,.87,'鳥 羽   TOBA','#1e4556','#ffffff')
  for(const x of [-2.23,2.23])safetyRing(rear,x,2.43,1.23,.38)
  for(const side of [-1,1]){
    const s=f.at(0,0,side===1?0:Math.PI)
    for(let i=0;i<9;i++)s.front((-9.34+1.89*i)*side,3.53,2.977,1.68,1.25,0x1a475f,'glass')
    for(let i=0;i<4;i++)s.front((1.69+1.46*i)*side,5.99,2.522,1.29,1.12,0x1d4762,'glass')
    s.front(-1.53*side,2.68,3.017,17.73,.243,paint)
    s.front(-2.38*side,1.67,3.435,16,.116,0xc73d3a)
    s.box(-2.38*side,2.32,3.46,16.7,.148,.118,0x32434c)
    for(let i=0;i<8;i++)s.pole((-7.51+i*1.87)*side,4.79,3.01,.043,.86,metal,5)
    for(const u of [-7.5,-4.81,-2.17,-.11])s.box(side*u,5.54,2.62,.102,1.59,.094,ivory)
    for(const h of [5.21,5.63])s.box(-.97*side,h,3.01,13.23,.071,.08,ivory)
    safetyRing(s,-6*side,5.33,3.14,.412)
    safetyRing(s,1.14*side,5.33,3.14,.412)
    s.rod([2*side,8.74,0],[.57*side,6.88,1.99],.043,ivory,5)
    // Bow rails trace the narrowing foredeck and its upswept gunwale.
    const stations=[[7.6,2.57,3.12],[9.5,2.68,2.8],[11.12,2.87,2.16],[12.7,3.07,1.52],[13.91,3.29,.123]]
    for(const [x,y,z] of stations)f.pole(x,y,z*side,.045,.82,ivory,5)
    for(const [a,b] of pairs(stations)) {
      for(const h of [0,.4,.82]){
        const pt=([x,y,z])=>[x,y+h,z*side]
        f.rod(pt(a),pt(b),h?.038:.07,h?ivory:paint,5,undefined,false)
      }
    }
    for(const u of [-9.3,-7.54,-3.4,-1.64,.12,4.03]) {
      s.rod([u*side,1.968,3.389],[u*side,1.968,3.455],.143,0x203846,9)
    }
  }
}

function skiff(f,paint) {
  hull(f,[[-4.91,1.11],[-4,1.53],[2,1.53],[4.3,.96],[5.21,.04]],
    [[-.53,.94,0],[.66,.992,.34],[.83,1,.39]],[ivory,paint])
  f.box(-.55,1.4,0,3.43,1.57,2.34,hullWhite)
  f.box(-.55,1.76,0,3.49,.69,2.4,0x264661,'glass')
  f.box(-.55,2.28,0,3.81,.205,2.63,paint)
  f.pole(-1.75,2.23,0,.052,2.39,metal,6)
  f.box(-4.86,.53,0,.64,1,.57,0x283444)
  f.box(1.1,.94,0,2.6,.37,2.49,ivory)
  for(const s of [-1,1])f.box(-1.74,1.71,s*1.21,.11,.8,.12,ivory)
}

function model(art,fn,paint){
  const g=new Builder(art,null,Infinity), group=new T.Group()
  group.userData=fn===ferry?{length:70,beam:13}:fn===skiff?{length:9.8,beam:2.98}:{length:24.3,beam:6.22}
  fn(g.frame(),paint)
  g.place(group,false)
  return group
}

// The MLIT outline is land. Floating OSM piers are kept slightly above the
// surface at all times, with sloping steel brow plates from the higher quay.
export function buildPiers(builder,map) {
  const f=builder.frame()
  for (const [id,kind,poly] of map.areas) {
    if(kind!=='pier' || poly.length<4) continue
    f.mass(poly,-2.64,-1.41,0x56606b,0xafa99d)
    for(const [a,b] of pairs(poly)) {
      const edge=f.between(a,b), length=distance(a,b)
      edge.box(0,-1.46,0,length,.18,.19,0xebe4d0)
      if(length<5)continue
      const n=Math.ceil(length/5)
      for(let i=0;i<n;i++) {
        const u=length*((i+.5)/n-.5)
        // Rubber fender, tie ring and twin-horn cleat.
        edge.box(u,-2,0,.62,.84,.55,0x28313a)
        edge.box(u,-1.91,0,.31,.24,.57,0x44484c)
        edge.box(u,-1.29,0,.15,.27,.14,ink)
        edge.box(u,-1.16,0,.59,.092,.14,ink)
      }
    }
  }
  for(const [a,b] of [
    [[214.95,249.44],[222,250.58]],[[201.63,296.76],[210,299.93]],
    [[212.14,-360.12],[225.77,-367.64]],[[215.48,-398.73],[233,-408.32]],
    [[237.3,-328.09],[247.36,-339.52]],[[219.3,-438.5],[232,-441.79]],
    [[224,-489],[243,-487.36]]
  ]) {
    const g=f.between(a,b),d=distance(a,b),v=1.05
    const row=(t,y,z)=>[(t-.5)*d,.14+y-1.49*t,z]
    g.quad(row(0,0,v),row(1,0,v),row(1,0,-v),row(0,0,-v),0xb4c1c4)
    for(const z of [v,-v]) {
      g.quad(row(0,0,z),row(1,0,z),row(1,-.33,z),row(0,-.33,z),0x758698)
      for(const h of [.1,.61,1.14])
        g.rod(row(0,h,z),row(1,h,z),.052,ivory,5)
      for(let j=0;j<=6;j++){
        const p=row(j/6,0,z)
        g.pole(p[0],p[1],z,.049,1.16,ivory,5)
      }
    }
    for(let j=1;j<d/.41;j++) {
      const p=row(j*.41/d,.013,0)
      g.box(...p,.076,.037,2.1,0x787e80)
    }
  }
}

// A launch slows before a tight turn. Estimate curvature at one-metre
// intervals and limit acceleration on either side of each bend. Integrating
// the speeds once lets the boats share a timetable regardless of frame rate.
function cruise(path) {
  const n=Math.ceil(path.length), ds=path.length/n
  const speeds=new Float32Array(n),times=new Float64Array(n+1)
  const point=s=>path.point((s+path.length)%path.length)
  const angle=s=>facing(point(s-7),point(s+7))
  for(let i=0;i<n;i++) {
    const curvature=Math.abs(turn(angle(i*ds+1)-angle(i*ds-1)))*.5
    speeds[i]=Math.max(.75,Math.min(4.55,.145/(curvature+.0001)))
  }
  for(const dir of [1,-1])for(let i=0;i<2*n;i++) {
    const k=(2*n+i*dir)%n
    const v=speeds[(k+n-dir)%n]
    speeds[k]=Math.min(speeds[k],Math.sqrt(v*v+2*ds*.23))
  }
  for(let i=0;i<n;i++)times[i+1]=times[i]+2*ds/(speeds[i]+speeds[(i+1)%n])
  const duration=times[n]
  function sample(time) {
    const t=time%duration
    let i=0,j=n
    while(j-i>1) {
      const k=(i+j)>>1
      if(times[k]<=t)i=k
      else j=k
    }
    const f=(t-times[i])/(times[i+1]-times[i]), s=(i+f)*ds
    return {s,angle:angle(s),speed:mix(speeds[i],speeds[(i+1)%n],f)}
  }
  return {duration,sample,at:s=>times[Math.round(s/ds)]}
}

export function buildBoats(stage,art,map) {
  const moored=[]
  function berth(group,x,z,a,s=1) {
    group.position.set(x,seaLevel,z)
    group.rotation.order='YXZ'
    group.rotation.y=a
    group.scale.setScalar(s)
    stage.scene.add(group)
    moored.push(group)
  }
  const line=map.isewan
  const carFerry=model(art,ferry)
  berth(carFerry,...lerp(line[1],line[2],.15),facing(line[0],line[2]))
  const white=model(art,launch,0x2167ac)
  berth(white,218,311,1.256)
  berth(white.clone(),230,-380,.485,1.16)
  berth(white.clone(),242,-403,.526)
  const red=model(art,launch,0xb0372c)
  berth(red,266,-342,.825,1.13)
  const small=model(art,skiff,0x3a8fc0)
  for(const [x,z,a] of [[201,312,1.27],[202,327,1.27],[231,262,.1],
    [172,394,-.31],[175,411,-.43],[165,422,-.34],[260,394,-.57],[379,463,.54],[237,-428,.32]]) {
    berth(small.clone(),x,z,a)
  }
  // Follow the sightseeing loop (OSM 183704422). Round the final approach
  // outside the occupied berth, then rejoin the outbound leg.
  const loop=map.excursion.slice(4,-5)
  // The OSM route doubles back at the north pontoon. Stay outside it
  // on a continuous arc so the bow and stern clear the floating deck.
  loop.splice(19,2,[279,-505],[276,-514],[282,-521])
  loop.push([251,296],[246,300],[240,301],[234,297],[232,291],[234,286],
    [240,281],[251,280],[264.5,281],loop[0])
  const trip=new Path(rounded(loop,18))
  const teal=model(art,launch,0x138d91),orange=model(art,launch,0xe68537)
  // A circuit is over ten kilometres long. Space the boats around it so
  // voyages continue after the two initially in view round the headland.
  const schedule=cruise(trip),a=schedule.at(126),b=schedule.at(trip.length-610)
  const phases=[a,b,...Array.from({length:6},(_,i)=>mix(a,b,(i+1)/7))]
  const moving=phases.map((_,i)=>(i%2?orange:teal).clone())
  for(const boat of moving) {
    boat.name='Bay launch'
    boat.userData.duration=schedule.duration
    stage.scene.add(boat)
  }
  const shadow=hullShadows(stage.scene,[...moored,...moving])
  const wakes=boatWakes(stage.scene,trip,moving.length)
  const positions=[]
  return t=>{
    for(let i=0;i<moored.length;i++) {
      const obj=moored[i]
      obj.position.y=seaLevel+Math.sin(t*1.27+i*13)*.082
      obj.rotation.x=Math.sin(t*.83+i*3)*.016
      obj.rotation.z=Math.sin(t*.91+i*7)*.006
    }
    positions.length=0
    for(let i=0;i<moving.length;i++){
      const obj=moving[i],motion=schedule.sample(t+phases[i])
      const p=trip.point(motion.s)
      obj.visible=p[1]>-970 && p[0]>0
      if(obj.visible)positions.push(motion)
      obj.position.set(p[0],seaLevel+.07*Math.sin(t*1.1),p[1])
      obj.rotation.y=motion.angle
    }
    shadow(t)
    wakes(t,positions)
  }
}
