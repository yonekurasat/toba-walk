import * as T from '../vendor/three.module.js'
import { Builder, tone } from './model.js'
import { Path, rounded, TAU, rad, bearing, clamp, distance, mix } from './geo.js'

const cream=0xfff4de, rubber=0x293042, navy=0x2c425e, brass=0xe1b16d
const skins=[0xefba8f,0xd69264,0xf3c7a7,0xca855a]
const outfits=[
  // shirt, trousers, hair, bag, skin, hat
  [0xfff7e7,navy,0x2d2528,0xbc4d39,0,'sun'],
  [0x346b85,0xc3ae8d,0x24232a,0x354453,1,'cap'],
  [0xefa957,0x415065,0x583128,0x774331,2,'bun'],
  [0xe9e5da,0x527d94,0x302627,0x1d4368,0],
  [0xa44848,0x443f42,0x5a3426,0xf4dcba,1,'sun'],
  [0x496569,0xd7c9ba,0x2f2323,0xe49348,3],
  [0xf6e5ba,0x2e4455,0x35313a,0x427464,0,'cap'],
  [0x7cbbc0,0x404352,0x282230,0x6f3a27,2,'bun']
]

// Faceted rings give the silhouettes a waist, shoulders and a tapered jaw.
// Radii are in metres, with the person looking along their local +Z axis.
function section(f,rows,n=12) {
  const pt=([y,w,d,z=0],i)=>[w*Math.cos(TAU*i/n),y,z+d*Math.sin(TAU*i/n)]
  for(let j=1;j<rows.length;j++) {
    const a=rows[j-1],b=rows[j]
    const paint=b[4]??a[4]
    for(let i=0;i<n;i++) {
      f.quad(pt(a,i),pt(a,i+1),pt(b,i+1),pt(b,i),paint)
      if(j===1)f.tri(pt(a,i),pt(a,i+1),[0,a[0],a[3]||0],paint)
      if(j===rows.length-1)f.tri(pt(b,i+1),pt(b,i),[0,b[0],b[3]||0],paint)
    }
  }
}

function head(f,person) {
  const {skin,hair,hat}=person
  section(f,[
    [.024,.045,.048,.048],[.047,.078,.096,.017,skin],
    [.122,.095,.111,0,skin],[.197,.09,.098,-.008,skin],[.247,.04,.072,-.014,skin]
  ])
  for(const s of [-1,1]){
    f.oval(s*.094,.098,.003,.018,.029,.021,skin,7,4)
    f.oval(.042*s,.114,.101,.0075,.011,.0051,0x381f20,6,4)
    f.rod([s*.029,.138,.105],[s*.058,.139,.087],.004,hair,4,.0028)
    f.rod([0,.065,.115],[s*.019,.069,.113],.0027,0x994837,4,.0016)
  }
  f.rod([0,.096,.1],[0,.089,.124],.013,tone(skin,.89),6,.005)
  f.oval(0,.178,-.016,.106,.099,.119,hair,14,8)
  f.oval(0,.124,-.054,.096,.1,.079,hair,12,7)
  for(let i=-3;i<=3;i++) {
    const x=i*.023
    const edge=.189-.009*Math.abs(i)
    f.rod([x,.21,.034],[x-.022,edge,.092-1.7*x*x],.033,hair,7,.011)
  }
  for(const s of [-1,1]){
    f.rod([s*.081,.202,.016],[s*.091,.105,.046],.021,hair,7,.006)
  }
  if(hat==='sun'||hat==='bun') {
    f.oval(0,.076,-.086,.092,.125,.064,hair,12,6)
    if(hat==='bun')f.oval(0,.187,-.132,.061,.061,.056,hair,9,5)
  }
  if(hat==='sun') {
    f.pole(0,.185,0,.204,.014,0xf3ce88,20,.216)
    f.pole(0,.197,0,.125,.088,0xffd992,18,.096)
    f.pole(0,.201,0,.126,.021,0x975338,18,.12)
    f.oval(0,.282,0,.096,.019,.096,0xffdf9a,16,4)
  } else if(hat==='cap') {
    f.oval(0,.21,0,.119,.089,.135,navy,14,7)
    f.oval(0,.194,.103,.105,.014,.102,0x425571,12,4)
    f.front(.01,.224,.133,.04,.023,cream)
  }
}

function bag(f,paint) {
  for(const s of [-1,1]){
    f.rod([s*.103,1.362,-.137],[s*.109,1.44,-.026],.024,paint,7)
    f.rod([s*.109,1.44,-.026],[s*.109,1.419,.083],.024,paint,7)
    f.rod([s*.109,1.419,.083],[s*.113,1.329,.131],.024,paint,7)
    f.rod([s*.113,1.329,.131],[s*.17,1.083,.039],.022,paint,7)
    f.rod([s*.17,1.083,.039],[s*.154,1.082,-.143],.022,paint,7)
  }
  const pack=f.at(0,-.17)
  section(pack,[[.989,.113,.076,0],[1.038,.155,.108,0,tone(paint,.74)],
    [1.294,.159,.094,0,paint],[1.374,.128,.088,0,paint],[1.406,.071,.042,0,paint]])
  pack.box(0,1.12,-.108,.242,.164,.059,tone(paint,.87))
  pack.box(0,1.189,-.142,.214,.015,.021,0x263543)
  pack.box(-.047,1.174,-.16,.019,.047,.009,brass)
  pack.box(0,1.309,-.092,.065,.036,.014,cream)
}

function upper(f,person) {
  const {shirt,pants,skin,carry,hat,accessory}=person
  section(f,[
    [.832,.131,.109,0],[.91,.174,.14,-.006,pants],[.988,.143,.105,.002,pants],
    [.999,.166,.132,0,tone(shirt,.8)],[1.115,.156,.121,0,shirt],
    [1.303,.19,.124,.009,shirt],[1.379,.197,.113,0,shirt],
    [1.415,.156,.09,0,shirt],[1.445,.071,.074,0,shirt]
  ])
  f.pole(0,1.424,0,.064,.086,skin,10,.06)
  f.pole(0,1.426,0,.084,.018,tone(shirt,.76),12,.081)
  if(hat==='bun'||hat==='sun'){
    // A loose hem over the waistband and a diagonal canvas satchel.
    section(f,[[.836,.205,.154],[.944,.191,.148,0,shirt],[1.043,.168,.135,0,shirt]])
    f.rod([-.131,1.413,.061],[0,1.227,.142],.017,accessory,6)
    f.rod([0,1.227,.142],[.187,.979,.083],.016,accessory,6)
    f.rod([-.131,1.413,.061],[-.132,1.389,-.092],.017,accessory,6)
    f.rod([-.132,1.389,-.092],[.003,1.21,-.137],.016,accessory,6)
    f.rod([.003,1.21,-.137],[.18,.95,-.091],.016,accessory,6)
    const purse=f.at(.198,0,Math.PI/2)
    purse.box(0,.911,0,.213,.166,.081,accessory)
    purse.box(0,.966,.039,.209,.071,.014,tone(accessory,1.21))
    purse.box(0,.935,.05,.033,.023,.012,brass)
  } else bag(f,accessory)
  if(carry==='camera') {
    f.box(0,1.537,.255,.177,.112,.072,rubber)
    f.box(-.044,1.596,.246,.072,.027,.039,0x697283)
    f.rod([0,1.538,.284],[0,1.538,.367],.055,0x1d2534,14)
    f.rod([0,1.538,.363],[0,1.538,.374],.044,0x397595,14)
  }else if(carry==='phone'){
    f.box(-.081,1.264,.339,.082,.149,.017,rubber)
    f.at(-.081,.327,Math.PI).front(0,1.258,0,.066,.127,0x9ac4e5)
  }
}

function arm(f,s,person) {
  const {skin,shirt,carry}=person
  let elbow=[s*.227,1.076,.011],palm=[s*.248,.837,.089]
  if(carry==='camera') {
    elbow=[s*.256,1.208,.192]
    palm=[s*.087,1.522,.26]
  }else if(carry==='phone'&&s===-1){
    elbow=[s*.214,1.083,.129];palm=[-.108,1.23,.327]
  }else if(carry==='case' && s===1) {
    elbow=[.263,1.089,.004];palm=[.356,.847,.074]
  }else if(carry==='back'){
    elbow=[s*.227,1.078,-.1];palm=[s*.037,.972,-.187]
  }
  const shoulder=[s*.171,1.369,0]
  const at=t=>elbow.map((x,i)=>shoulder[i]+t*(x-shoulder[i]))
  f.oval(...shoulder,.079,.069,.085,shirt,8,5)
  f.rod(shoulder,at(.53),.082,shirt,9,.076)
  f.rod(at(.51),at(.59),.078,tone(shirt,.83),9,.079)
  f.rod(at(.56),elbow,.051,skin,8,.042)
  f.oval(...elbow,.042,.043,.041,skin,7,4)
  f.rod(elbow,palm,.044,skin,8,.028)
  f.oval(...palm,.035,.057,.04,skin,8,5)
  f.oval(palm[0]-s*.026,palm[1]+.006,palm[2]+.018,.016,.032,.025,skin,7,4)
}

function shoe(f,shoe) {
  section(f,[[0,.055,.134,.042],[.017,.068,.147,.042,tone(cream,.67)],
    [.046,.068,.145,.042,cream]],12)
  f.oval(0,.064,.045,.068,.057,.144,shoe,10,6)
  f.oval(0,.102,-.016,.066,.068,.086,shoe,9,5)
  for(let i=0;i<3;i++)f.box(0,.122-i*.006,.052+i*.023,.071,.009,.012,cream)
}

function suitcase(f,c) {
  const g=f.at(.38,.074)
  for(const x of [-.116,.116])for(const z of [-.084,.084])
    g.oval(x,.04,z,.027,.041,.037,rubber,7,4)
  g.box(0,.325,0,.354,.492,.239,c)
  g.box(0,.327,.039,.356,.494,.016,rubber)
  for(const z of [-.123,.123]) {
    for(let i=-2;i<=2;i++)g.box(i*.062,.314,z,.027,.373,.016,tone(c,.82))
  }
  for(const x of [-.072,.072])g.pole(x,.57,0,.011,.28,0x9cabb1,6)
  g.box(0,.844,0,.181,.024,.033,rubber)
}

// Each visitor is a single skinned mesh. The static geometry builder's
// contours are bound to the skeleton in the standing rest pose.
function visitor(art,index,carry,scale) {
  const [shirt,pants,hair,accessory,tint,hat]=outfits[index]
  const person={shirt,pants,hair,accessory,hat,skin:skins[tint],carry}
  const g=new Builder(art,null,Infinity)
  const f=g.frame(), batch=g.batch('solid',0,0)
  const bones=[],indices=[],weights=[]
  function joint(parent,x,y,z,make) {
    const b=new T.Bone()
    b.position.set(x,y,z)
    b.userData.origin=b.position.clone()
    if(parent) {
      b.position.sub(parent.userData.origin)
      parent.add(b)
    }
    bones.push(b)
    make?.()
    while(indices.length/4<batch.positions.length/3) {
      indices.push(bones.length-1,0,0,0)
      weights.push(1,0,0,0)
    }
    return b
  }
  const root=joint(null,0,.89,0)
  const torso=joint(root,0,.9,0,()=>upper(f,person))
  const neck=joint(torso,0,1.448,0,()=>head(f.at(0,0,0,1.448),person))
  const legs=[-1,1].map(s=>{
    const x=s*.096
    const shoulder=joint(torso,s*.171,1.369,0,()=>arm(f,s,person))
    const hip=joint(root,x,.89,0,()=>{
      f.rod([x,.89,0],[x,.47,0],.102,pants,10,.073)
      f.oval(x,.47,0,.073,.074,.074,pants,9,5)
    })
    const knee=joint(hip,x,.47,0,()=>{
      f.rod([x,.474,0],[x,.155,0],.074,pants,10,.069)
      f.rod([x,.179,0],[x,.127,0],.07,tone(pants,.78),10,.072)
      f.pole(x,.071,0,.046,.076,cream,8)
    })
    const foot=joint(knee,x,.05,0,()=>shoe(f.at(x,0),index%2?navy:cream))
    return {s,hip,knee,foot,shoulder}
  })
  const geom=batch.geometry()
  geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  geom.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  const body=new T.SkinnedMesh(geom,art.mats.solid)
  body.add(root)
  body.bind(new T.Skeleton(bones))
  body.castShadow=carry!=='walk'
  body.receiveShadow=true
  const group=new T.Group()
  group.name='Traveller'
  group.add(body)
  group.scale.setScalar(scale)
  const extra=new Builder(art,null,Infinity)
  if(carry!=='walk')extra.frame().shade(0,.012,0,.56,.39,.51)
  if(carry==='case') {
    suitcase(extra.frame(),accessory)
    extra.frame().shade(.38,.014,.074,.33,.26,.52)
  }
  extra.place(group,carry!=='walk')

  function pose(t,stride=0,motion=0) {
    const breath=Math.sin(2.15*t), glance=Math.sin(t*.94)*Math.cos(t*.39)
    const photos=carry==='camera'
    // A supporting foot travels one step under the hips. Its partner lifts
    // and swings past. Solve the two-link knee from the ankle target.
    const down=.053*Math.cos(TAU*stride)**2
    const hipHeight=.877-motion*down
    root.position.y=hipHeight
    for(const {s,hip,knee,foot,shoulder} of legs) {
      const phase=(stride+(s<0?.5:0))%1
      const swing=Math.max(0,phase*2-1)
      const z=(phase<.5?.315-1.26*phase:.63*swing*swing*(3-2*swing)-.315)*motion
             +s*.071*(1-motion)
      const y=.05+.128*Math.sin(swing*Math.PI)*motion
      const drop=hipHeight-y
      const bend=Math.acos(Math.min(1,Math.hypot(drop,z)/.84))
      hip.rotation.x=-Math.atan2(z,drop)-bend
      knee.rotation.x=2*bend
      foot.rotation.x=-hip.rotation.x-knee.rotation.x+.22*Math.sin(TAU*swing)*motion
      foot.rotation.y=s*.09*(1-motion)
      shoulder.rotation.x=motion*(1.42*z+.082)+(photos?0:.022*glance*s)
    }
    torso.rotation.x=motion*.083+.009*breath
    torso.rotation.y=.109*Math.cos(TAU*stride)*motion+.03*glance
    neck.rotation.x=(carry==='phone'?.48:0)+.023*Math.cos(t*1.17)-.026*breath
    neck.rotation.y=(carry==='phone'?-.17:0)+glance*(photos?.042:.218)
  }
  return {group,pose,root,neck,legs}
}

// x, z, ground height, compass bearing, clothes, activity, stature.
// The travellers are illustrative and stand clear of the mapped route.
const stops=[
  [50.6,5.25,.083,44,0,'case',.93],
  [41.7,9.8,.083,119,1,'phone',.992],
  [73,34,.083,67,5,'case',1.02],
  [141,-16,.076,137,6,'camera',.98],
  [141.91,-16.26,.076,76,7,'back',.927],
  [150.49,6.62,.012,149,2,'back',.959],
  [192.14,108.86,.117,92,4,'camera',.938],
  [209.82,253.53,.085,97,7,'back',.972],
  [183,324.55,.09,118,3,'phone',1.03],
  [227,584,.088,77,1,'camera',1.013],
  [243.59,596.15,.086,65,2,'back',.947],
  [309,745,.016,122,5,'phone',1.04],
  [191,-335,.105,318,4,'case',.932]
]

export function buildVisitors(stage,art,collision) {
  const people=stops.map(([x,z,y,bearing,style,carry,size],i)=>{
    const {group,pose}=visitor(art,style,carry,size)
    const angle=Math.PI-rad(bearing)
    group.rotation.y=angle
    group.position.set(x,y,z)
    stage.scene.add(group)
    collision.circle(x,z,.325*size,'traveller')
    if(carry==='case')collision.circle(x+Math.cos(angle)*.38*size,z-Math.sin(angle)*.38*size,.225,'luggage')
    return t=>{
      const p=stage.camera.position
      group.visible=(p.x-x)**2+(p.z-z)**2<112**2
      if(group.visible)pose(t+i*3.287)
    }
  })
  return t=>{for(const update of people)update(t)}
}

// Project a walking skeleton onto its patch of level pavement. The sun map
// is cached for static objects, so a moving shadow needs to update separately.
function walkingShadow(stage,rig,sunny) {
  const {root,legs,neck,group}=rig
  const joints=Array.from({length:11},()=>new T.Vector2())
  const plant=new T.Vector2()
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.MultiplyBlending,
    uniforms:{joints:{value:joints},plant:{value:plant},sunny:{value:sunny?1:0}},
    vertexShader:`
      varying vec2 offset;
      void main() {
        offset=position.xy-vec2(.77,0.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(offset.x,.008,offset.y,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      uniform vec2 joints[11],plant;
      uniform float sunny;
      float segment(vec2 a,vec2 b,float r) {
        vec2 p=offset-a,d=b-a;
        return length(p-d*clamp(dot(p,d)/max(dot(d,d),.00001),0.,1.))-r;
      }
      void main(){
        float d=segment(joints[0],joints[1],.189);
        d=min(d,length(offset-joints[2])-.129);
        float occlusion=0.;
        for(int s=0;s<2;s++) {
          int n=3+4*s;
          d=min(d,segment(joints[0],joints[n],.097));
          d=min(d,segment(joints[n],joints[n+1],.076));
          d=min(d,segment(joints[n+2],joints[n+3],.056));
          vec2 delta=offset-joints[n+1];
          occlusion=max(occlusion,plant[s]*(1.-smoothstep(.054,.294,length(delta))));
        }
        float blur=.016+fwidth(d)*.65;
        float shade=.58*sunny*(1.-smoothstep(-blur,blur,d));
        shade+=.57*occlusion*(1.-shade);
        gl_FragColor=vec4(1.-shade*vec3(1.,.93,.76),1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(3.4,2.3),material)
  mesh.frustumCulled=false
  stage.scene.add(mesh)
  const p=new T.Vector3()
  const light=stage.sunDir||new T.Vector3(.99,1,-.092)
  function project(index,b,x=0,y=0,z=0) {
    p.set(x,y,z).applyMatrix4(b.matrixWorld).sub(group.position)
    const t=p.y/light.y
    joints[index].set(p.x-t*light.x,p.z-t*light.z)
    return p.y
  }
  return ()=>{
    mesh.visible=group.visible
    if(!mesh.visible)return
    mesh.position.copy(group.position)
    group.updateMatrixWorld()
    project(0,root)
    project(1,neck)
    project(2,neck,0,.16)
    legs.forEach(({knee,foot,shoulder,s},i)=>{
      const n=3+4*i
      project(n,knee)
      const h=project(n+1,foot,0,-.04,.04)
      plant.setComponent(i,clamp(1-h*5,0,1))
      project(n+2,shoulder)
      project(n+3,shoulder,.064*s,-.53,.085)
    })
  }
}

// Stretches of level, open deck or pavement. The offset is positive on the
// walker’s right when travelling towards the aquarium.
const strolls=[
  // Start and end along the walk, offset, floor Y, style, height factor, initial station, direction
  [194,281,1.65,.117,3,1,269,-1],
  [386,411,-3.94,.085,6,.988,389,1],
  [596,651,-1.48,.094,5,1.01,633,-1]
]

export function passersBy(stage,art,collision,route) {
  const people=strolls.map(([lo,hi,offset,y,style,size,s,dir])=>{
    const rig=visitor(art,style,'walk',size)
    const {group,pose}=rig
    group.name='Walker'
    const shadow=walkingShadow(stage,rig,lo<590)
    stage.scene.add(group)
    // Parameterise the offset line by its own length. Simply applying an
    // offset to the current route segment can jump at a change of bearing.
    const n=Math.ceil((hi-lo)/1.65)
    const path=new Path(rounded(Array.from({length:n+1},(_,i)=>route.point(mix(lo,hi,i/n),offset)),.79))
    hi=lo+path.length
    const at=d=>path.point(d-lo)
    const point=at(s)
    const shape={a:point,b:point,r:.31,label:'pedestrian'}
    collision.moving.push(shape)
    let stride=0,speed=0,pause=0,time=0
    const cruise=1.12*size
    function step(dt,player) {
      time+=dt
      if(pause>0){
        pause=Math.max(0,pause-dt)
        if(!pause)dir=-dir
        return
      }
      const edge=dir===1?hi:lo
      const gap=distance(shape.a,player)
      const forward=gap>1.95 || distance(at(s+.28*dir),player)>gap
      const slow=forward?1:clamp((gap-.98)/.84,0,1)
      const limit=Math.sqrt(Math.abs(edge-s)*2.2)
      speed=mix(speed,Math.min(limit,cruise*slow),1-Math.exp(-dt*7.2))
      const next=clamp(s+dir*dt*speed,lo,hi)
      const p=at(next)
      // A player stepping into the path has priority, including mid-stride.
      if(distance(p,player)<.87 && distance(p,player)<gap) {
        speed=0
        return
      }
      stride=(stride+distance(shape.a,p)/(1.26*size))%1
      s=next
      shape.a=shape.b=p
      if(s===edge){pause=4.5;speed=0}
    }
    function draw() {
      const [x,z]=shape.a,p=stage.camera.position
      group.visible=(p.x-x)**2+(p.z-z)**2<108**2
      if(!group.visible)return shadow()
      const turn=clamp((3-pause)/1.6,0,1)
      const angle=bearing(at(s-.4),at(s+.4))
      group.position.set(x,y,z)
      group.rotation.y=(dir===1?Math.PI:0)-angle+(pause?Math.PI*turn*turn*(3-2*turn):0)
      pose(time,stride,Math.min(1,speed/cruise))
      shadow()
    }
    return {lo,hi,at,shape,group,step,draw}
  })
  return {
    people,
    step(dt,player){for(const p of people)p.step(dt,player)},
    draw(){for(const p of people)p.draw()}
  }
}
