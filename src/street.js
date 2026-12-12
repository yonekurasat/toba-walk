import { TAU, seeded, distance, pairs, lerp, Path } from './geo.js'
import { color, tone, WHITE } from './model.js'

export const ink=0x233750, rail=0x495058, metal=0xb7bdbe, ivory=0xfaf7ef
const bark=0x765340, wood=0xa2643b

// A run of glazed bays, with frames, shadow reveals and glazing bars.
export function glazing(f, width, low, high, count, pane=0x2175a0, trim=ivory, doors=false) {
  const tall=high-low, middle=(low+high)/2
  f.front(0,middle,0,width,tall,pane,'glass')
  for (const y of [low,high])f.box(0,y,.05,width+.09,.085,.17,trim)
  for(let i=0;i<=count;i++){
    const u=width*(i/count-.5)
    f.box(u,middle,.054,.071,tall,.14,trim)
    if(i<count) {
      const x=u+width/count/2
      f.front(x,high-.115,.038,width/count-.07,.15,tone(pane,.58),'glass')
      if(doors && i%3===1) {
        f.box(x,low+.24,.036,width/count-.06,.32,.06,tone(trim,.8))
        f.box(x+.17,low+1.03,.138,.043,.53,.08,metal)
        f.box(x-.17,low+1.03,.138,.043,.53,.08,metal)
        f.front(x,low+1.72,.08,.23,.29,0xfff7d8)
        f.front(x,low+1.78,.083,.17,.071,0xb23321)
      }
    }
  }
  if(doors){
    f.box(0,low+2.36,.06,width,.09,.14,trim)
    f.front(0,low+1.32,.129,width,.045,0xafcfca)
  }
}

export function panels(f,w,h,y,cols,rows,paint=ivory) {
  f.front(0,y,0,w,h,paint,'panel',[0,0,Math.max(1,cols),Math.max(1,rows)])
}

export function coveredBridge(world,a,b,deck,width=4.3,height=3.25,supports=[],trim=ivory) {
  const len=distance(a,b)
  const f=world.between(a,b)
  f.box(0,deck-.38,0,len,.76,width,0xb2b7b7)
  f.box(0,deck+height,0,len+.23,.22,width+.2,trim)
  for(const side of [-1,1]) {
    const face=f.at(0,side*width/2,side>0?0:Math.PI)
    face.box(0,deck+.05,.035,len,1.38,.19,trim)
    face.box(0,deck+height-.16,.035,len,.34,.22,trim)
    face.box(0,deck-.58,.095,len,.082,.099,0x949ca7)
    const count=Math.ceil(len/2.7)
    for(let i=0;i<=count;i++) {
      const u=len*(i/count-.5)
      face.box(u,deck+height/2,0,.17,height,.17,trim)
      face.front(u,deck+.03,.136,.014,1.15,0xacb5bc)
    }
    face.box(0,deck+1.11,0,len,.072,.11,metal)
    face.box(0,deck+.65,.108,len,.19,.13,0x82adbd)
  }
  for(const q of supports){
    const u=len*(q-.5)
    f.pole(u,0,0,.54,deck-.25,trim,14)
    f.box(u,deck-.96,0,1.2,.5,width-.17,0xcccfca)
    f.obstacle(u,0,.55,'bridge column')
    f.shade(u,.092,0,1.5,1.5,.44)
  }
}

export function railing(f,points,spacing=2.4,height=1.08,paint=rail,foot=.09) {
  for(const [a,b] of pairs(points)){
    const side=f.between(a,b),len=distance(a,b)
    if(len<.03)continue
    const n=Math.ceil(len/spacing)
    for(let j=0;j<=n;j++){
      const u=(j/n-.5)*len
      if(j===n && b!==points.at(-1))break
      side.box(u,foot+height*.48,0,.077,height,.083,paint)
      side.box(u,foot+.08,0,.135,.16,.14,paint)
      side.box(u,foot+height,0,.104,.1,.105,paint)
      if(j<n)for(const t of [.22,.48,.74,1]){
        const y=foot+height*t
        side.cable([u,y,0],[u+len/n,y,0],t===1?.038:.017,paint,'rail')
      }
    }
  }
  f.b.collision?.fence(points.map(p=>f.xy(...p)),.04,'railing')
}

export function bench(f) {
  f=f.detail(2)
  for (const u of [-.73,.73]) {
    for(const v of [-.21,.18])f.box(u,.29,v,.1,.48,.12,rail)
    f.box(u,.48,0,.1,.075,.62,rail)
    f.rod([u,.43,-.2],[u,1,-.36],.04,rail)
    f.box(u,.65,.045,.075,.05,.44,rail)
    f.box(u,.58,.23,.044,.15,.048,rail)
  }
  for(let k=0;k<5;k++)f.box(0,.54,k*.112-.23,1.94,.066,.097,tone(wood,1+k*.056))
  for(let k=0;k<3;k++)f.box(0,.685+k*.115,-.227-.03*k,1.94,.095,.058,wood)
  f.shade(0,.108,0,1.64,.71,.25)
  f.block(0,0,1.95,.67,'bench')
}

export function lantern(f,base=0) {
  f=f.detail(2)
  const pole=0x433f44
  f.pole(0,base,0,.137,.22,pole,10)
  f.pole(0,base+.18,0,.093,3.22,pole,10,.061)
  f.pole(0,base+.18,0,.099,.055,metal,10)
  f.pole(0,base+3.36,0,.115,.14,pole,8,.18)
  const top=f.at(0,0,Math.PI/4,base+3.5)
  top.pole(0,0,0,.2,.43,0xffe8be,4,.306)
  top.pole(0,.40,0,.368,.044,pole,4)
  top.pole(0,.44,0,.366,.127,pole,4,.082)
  top.pole(0,.563,0,.058,.045,pole,8)
  top.pole(0,-.02,0,.25,.053,pole,4)
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    top.rod([x*.207,0,z*.207],[x*.311,.422,z*.311],.023,pole,5)
  }
  f.shade(0,base+.01,0,.33,.33)
  f.obstacle(0,0,.15,'lamp')
}

export function tree(f,scale=1,leafTint=0xecffdc) {
  f=f.detail(1)
  const rand=seeded(Math.floor(f.x*131.81+f.z*459.3))
  const s=scale, base=[.12*s,2.15*s,.06*s], trunk=[-.022*s,3.3*s,.08*s]
  const woodColor=tone(bark,.73+rand()*.4)
  f.rod([0,0,0],base,.168*s,woodColor,9,.122*s)
  f.rod(base,trunk,.12*s,woodColor,8,.067*s)
  f.obstacle(0,0,.165*s,'tree')
  for(let j=0;j<7;j++){
    const a=j*2.4+rand()*.38
    const r=(1.32+rand()*.42)*s*(j===6?.27:1)
    const cb=Math.cos(a),sb=Math.sin(a),x=cb*r,z=sb*r
    const h=(3.3+(j%3)*.47+rand()*.45+(j===6?1.2:0))*s
    const joint=[x*.56,h-.8*s,z*.52],tip=[x,h,z]
    f.rod(j%2?base:trunk,joint,.083*s,woodColor,6,.056*s)
    f.rod(joint,tip,.058*s,woodColor,5,.026*s)
    f.rod(joint,[x*.74-z*.41,h+.05*s,z*.54],.04*s,woodColor,5,.01*s)
    for(let k=0;k<7;k++){
      const b=k*2.4+rand()*.38
      const w=(1.29+rand()*.64)*s
      const uy=k===0?.91:rand()*.72
      const shade=tone(leafTint,.62+uy*.48)
      const fr=f.at(x+.64*s*Math.sin(b),z+.62*s*Math.cos(b),b+rand()*.8)
      fr.quad([-w*.48,h+uy*s-w*.47,-.16*w],[w*.48,h+uy*s-w*.47,-.16*w],
        [w*.56,h+uy*s+w*.39,.13*w],[-w*.56,h+uy*s+w*.39,.13*w],shade,'leaves')
    }
    f.at(x,z,a).front(0,h+.06*s,0,2.58*s,1.95*s,tone(WHITE,.83),'forest')
  }
}

export function planter(f,w=2.5,d=1.2,withTree=false) {
  f=f.detail(1)
  const rand=seeded(Math.floor(f.x*349+f.z*128))
  f.shade(0,.107,0,w*.9,d*1.3,.24)
  f.box(0,.28,0,w,.43,d,0xc2b6a7,'road')
  f.box(0,.49,0,w+.025,.068,d+.025,0xd5cbbc,'road')
  f.flat(0,.53,0,w-.16,d-.16,0x544336)
  f.block(0,0,w,d,'planter')
  const count=Math.ceil(w/.37)
  for(let k=0;k<count;k++) {
    const u=((k+.5)/count-.5)*(w-.1)
    const h=.66+.13*rand(), size=.7+rand()*.36
    for(let j=0;j<3;j++){
      const side=f.at(u,(j-1)*d*.26,(rand()-.5)*1.7)
      side.front(0,h,0,size,.68+rand()*.18,tone(WHITE,.8+rand()*.4),'leaves')
    }
    f.at(u,0,Math.PI/2).front(0,h,0,d,.72,WHITE,'leaves')
  }
  if(withTree)tree(f,typeof withTree==='number'?withTree:1)
}

// Small clusters of blue hydrangeas in a few sunny forecourt planters.
// Scatter the individual florets over a dome above the hedge.
export function hydrangeas(f,w,d) {
  f=f.detail(3)
  const random=seeded(Math.round(f.x*557+f.z*89))
  const palette=[0x6e8fdc,0x7799ed,0x656ada,0x9e88eb,0xa3bdea]
  for(const sign of [-1,1]) {
    for(let i=0;i<7;i++){
      const x=sign*w*(.17+random()*.25),z=(random()-.5)*d*.78
      const y=.98+.16*random(),r=.106+random()*.055
      const tint=palette[Math.floor(random()*palette.length)]
      f.pole(x,.59,z,.012,y-.59,0x58843d,4)
      f.oval(x,y,z,r*.85,r*.74,r*.85,tone(tint,.71),6,3)
      for(let j=0;j<22;j++) {
        const a=j*2.4,h=j/22,k=Math.sqrt(1-h*h),s=Math.sin(a),c=Math.cos(a)
        const pt=(u,v)=>[x+r*(c*k+u*s-v*c*h),y+r*(h*.85+v*k),z+r*(s*k-u*c-v*s*h)]
        const q=random()*.11+.21,paint=tone(tint,.88+random()*.73)
        f.quad(pt(-q,0),pt(0,q),pt(q,0),pt(0,-q),paint)
      }
    }
  }
}

export function bollard(f) {
  f=f.detail(2)
  f.pole(0,0,0,.073,.91,0x504d49,10)
  f.pole(0,.74,0,.075,.05,0xededde,12)
  f.pole(0,.89,0,.079,.06,metal,10,.057)
  f.obstacle(0,0,.08,'bollard')
}

export function streetLight(f) {
  f.pole(0,.03,0,.115,7.2,metal,8,.065)
  f.pole(0,.03,0,.158,.77,0x8c979c,8)
  f.rod([0,7.18,0],[.34,7.63,0],.061,metal)
  f.rod([.34,7.63,0],[1.76,7.75,0],.061,metal)
  f.box(1.8,7.74,0,1,.13,.35,0x687c85)
  f.box(1.8,7.66,0,.82,.044,.27,ivory)
  f.obstacle(0,0,.14,'streetlight')
}

export function utilityLines(f,line,height=9.2) {
  for (const [x,z] of line){
    const p=f.at(x,z)
    p.pole(0,0,0,.18,height,0x92918a,9,.106)
    for(const y of [height-.4,height-1.5]){
      p.box(0,y,0,2.3,.105,.094,0x4c535b)
      for(const u of [-1,-.62,.62,1])p.pole(u,y,0,.072,.22,0xdbdbcc,6)
    }
    p.pole(.28,height-2.8,0,.21,.83,0x909897,10)
    p.obstacle(0,0,.19,'utility pole')
  }
  for(const [a,b] of pairs(line)) {
    for(const [u,h] of [[-1,-.23],[1,-.23],[.62,-1.35],[-.62,-1.35],[.15,-2.55]]) {
      const at=t=>{
        const [x,z]=lerp(a,b,t)
        return [x+u,height+h-2.6*t*(1-t),z]
      }
      for(let i=0;i<8;i++)f.cable(at(i/8),at((i+1)/8),.019,0x252b35)
    }
  }
}

export function vehicle(f,paint=0xfdfefa,taxi=false,parked=true,van=false) {
  f=f.detail(1)
  const black=0x232a35, glass=0x1b405a
  const h=van?1.755:1.516, rear=van?-1.96:-1.56
  const rearTop=van?-1.84:-1.2,frontTop=van?.92:.72
  // Successive rings form the bumper, body crease, bonnet and cabin.
  const ring=(lo,hi,w,y,r)=>[
    [lo+r,y,w],[hi-r,y,w],[hi,y,w-r],[hi,y,r-w],
    [hi-r,y,-w],[lo+r,y,-w],[lo,y,r-w],[lo,y,w-r]]
  const wrap=(a,b,c,top=c)=>{
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      f.quad(a[i],a[j],b[j],b[i],c,'solid',undefined,top)
    }
  }
  const cap=points=>{
    const mid=points.reduce((v,p)=>v.map((n,i)=>n+p[i]/8),[0,0,0])
    for(let i=0;i<8;i++)f.tri(points[i],points[(i+1)%8],mid,paint)
  }
  f.shade(-.06,.112,0,3.18,1.59,.54)
  const low=ring(-2,2,.781,.24,.19),bump=ring(-2.135,2.14,.855,.426,.245)
  const high=ring(-2.08,2.1,.87,.706,.188),belt=ring(-2.019,2.036,.825,.96,.145)
  wrap(low,bump,tone(paint,.34),tone(paint,.8))
  wrap(bump,high,tone(paint,.74),paint)
  wrap(high,belt,paint)
  cap(belt)
  const roof=ring(rearTop+.03,frontTop-.03,.692,h+.072,.11)
  wrap(ring(rearTop-.055,frontTop+.055,.77,h-.047,.071),roof,paint)
  cap(roof)
  f.box(0,.25,0,3.96,.113,1.46,black)
  for(const sign of [-1,1]){
    const a=[rear,.954,sign*.827],b=[1.45,.954,sign*.827]
    const c=[frontTop,h,sign*.75],d=[rearTop,h,sign*.75]
    f.quad(a,b,c,d,glass,'glass')
    f.rod(a,b,.031,black,4,.031,false)
    f.rod(a,d,.092,paint,5,.066,false)
    f.rod(b,c,.058,paint,5,.048,false)
    if(van)f.rod([-1.32,.968,.833*sign],[-1.28,h,.764*sign],.032,black,4)
    f.rod([-.16,.941,.835*sign],[-.21,h,.752*sign],.059,black,5)
    const veryFront=sign===1
    const x=veryFront?1.45:rear,u=veryFront?frontTop:rearTop
    f.quad([x,.952,-.818],[x,.952,.818],[u,h,.749],[u,h,-.749],glass,'glass')
    if(veryFront)for(const k of [-.67,.06])
      f.rod([x-.033,.988,k],[x-.048,1,k+.61],.015,black,4,.015,false)
    const face=f.at(sign*(veryFront?2.1:2.08),0,sign*Math.PI/2)
    face.box(0,.449,.035,1.36,.045,.047,black)
    face.box(0,.623,.01,.84,.16,.037,veryFront?black:tone(paint,.53))
    if(veryFront)for(let i=0;i<3;i++)face.front(0,.566+i*.052,.043,.776,.01,metal)
    face.box(0,.516,.062,.369,.188,.038,0x6a727a)
    face.front(0,.516,.086,.347,.164,taxi?0x246046:van?0xfad04a:ivory)
    for(const j of [-1,1]){
      const lens=face.at(j*.607,0)
      lens.box(0,.748,0,.429,.19,.039,veryFront?0x86979f:0x96251d)
      lens.front(0,.748,.023,.39,.132,veryFront?0xeaffff:0xed3231)
      lens.front(j*.133,.752,.026,.085,.093,0xffa53a)
    }
    const g=f.at(0,0,veryFront?0:Math.PI)
    g.box(0,.31,.844,2.51,.107,.036,tone(paint,.37))
    for(const u of [-1.362,1.362]){
      g.rod([u,.37,.73],[u,.37,.894],.331,0x181d23,14)
      g.rod([u,.37,.896],[u,.37,.903],.213,0x686e77,12)
      g.rod([u,.37,.906],[u,.37,.913],.143,0xe0e3e3,9)
      for(let i=0;i<5;i++) {
        const a=i*TAU/5
        g.front(u+Math.sin(a)*.163,.37+Math.cos(a)*.163,.917,.069,.067,0xbec4c2)
      }
    }
    for(const u of [-1.061,-.16,.978])g.front(sign*u,.664,.877,.012,.56,tone(paint,.33))
    g.box(sign*1.02,1.067,.913,.236,.119,.175,paint)
    g.box(sign*1.026,.989,.861,.057,.071,.135,black)
    for(const u of [-.88,.034])g.box(sign*u,.857,.874,.188,.032,.049,metal)
    if(taxi)g.box(0,.765,.873,3.81,.084,.022,0x207054)
  }
  if(taxi){
    f.box(0,1.672,0,.488,.17,.58,0xffc332)
    for(const a of [0,Math.PI])f.at(0,0,a).sign(0,1.672,.293,.44,.142,'TAXI','#303f39','#ffce38')
  }
  if(parked) f.block(0,0,4.36,1.82,'parked car')
}
