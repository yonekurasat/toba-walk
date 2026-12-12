import * as T from '../vendor/three.module.js'
import { TAU, rad, seeded, distance } from './geo.js'
import { WHITE, tone } from './model.js'
import { boardLocation } from './maps.js'
import { glazing, panels, ink, ivory, bench, planter, tree, lantern, metal, bollard } from './street.js'

export const plazaIds=[183549829,183549830,183549831,-155,-156]

const v3=(...values)=>new T.Vector3(...values)
const bronze=new T.MeshPhongMaterial({
  color:0xffffff,vertexColors:true,specular:0xf2bc70,shininess:42,side:T.DoubleSide,
})

// Sweep an elliptical profile along the arch from the beak down to the tail.
// Separate tapered smaller sweeps give the fins and flukes a curved leading edge.
function dolphin() {
  const pos=[],colors=[],indices=[]
  const patina=new T.Color(0x24494a), golden=new T.Color(0xa07140)
  function sweep(rows,lateral=false,n=18) {
    const spine=new T.CatmullRomCurve3(rows.map(r=>v3(...r.slice(0,3))),false,'catmullrom',.38)
    const radii=new T.CatmullRomCurve3(rows.map(r=>v3(r[3],r[4],0)),false,'catmullrom',.38)
    const steps=(rows.length-1)*4
    let last
    for(let i=0;i<=steps;i++) {
      const t=i/steps, p=spine.getPoint(t), d=spine.getTangent(t)
      const a=v3(0,0,0).crossVectors(lateral?v3(0,1,0):v3(0,0,1),d).normalize()
      const b=v3(0,0,0).crossVectors(d,a)
      const radius=radii.getPoint(t)
      const curr=pos.length/3
      for(let j=0;j<n;j++) {
        const angle=TAU*j/n
        const q=p.clone().addScaledVector(a,Math.cos(angle)*radius.x).addScaledVector(b,Math.sin(angle)*radius.y)
        pos.push(...q.toArray())
        const co=patina.clone().lerp(golden,.18+.27*Math.cos(angle)+.194*q.y)
        colors.push(co.r,co.g,co.b)
        const next=(j+1)%n
        if(i) indices.push(last+j,last+next,curr+j,curr+j,last+next,curr+next)
      }
      last=curr
    }
  }
  sweep([
    [-1.66,1.6,0,.003,.003],[-1.63,1.615,0,.034,.049],[-1.39,1.72,0,.065,.103],
    [-1.33,1.77,0,.149,.163],[-1.19,1.875,0,.225,.235],[-.89,1.98,0,.289,.292],
    [-.56,2.04,0,.32,.325],[-.18,2.02,0,.326,.314],[.14,1.91,0,.306,.268],
    [.423,1.677,0,.247,.211],[.579,1.382,0,.188,.16],[.655,1.09,0,.124,.112],
    [.65,.902,0,.082,.095],[.594,.73,0,.025,.071],[.55,.683,0,.003,.008]
  ],false,26)
  // Curved lower jaw and dorsal fin.
  sweep([[-1.59,1.49,0,.005,.009],[-1.5,1.53,0,.022,.039],[-1.24,1.685,0,.042,.105],[-1,1.762,0,.002,.005]])
  sweep([[-.19,2.245,0,.243,.102],[-.08,2.336,0,.165,.079],[.071,2.437,0,.106,.044],
    [.212,2.489,0,.034,.017],[.27,2.481,0,.002,.003]])
  for(const s of [-1,1]) {
    sweep([[-.97,1.83,.21*s,.06,.03],[-.82,1.73,.326*s,.135,.056],
      [-.623,1.588,.511*s,.105,.041],[-.45,1.54,.582*s,.05,.021],
      [-.356,1.54,.605*s,.002,.003]],true)
    sweep([[.6,.79,0,.054,.059],[.607,.772,.144*s,.123,.059],[.599,.776,.323*s,.106,.034],
      [.54,.78,.48*s,.042,.018],[.51,.798,.56*s,.002,.002]],true)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const statue=new T.Mesh(g,bronze)
  statue.castShadow=statue.receiveShadow=true
  const eyeGeo=new T.SphereGeometry(.031,10,6)
  const eyeMat=new T.MeshPhongMaterial({color:0x392b23,specular:0xffdeac})
  for(const s of [-1,1]){
    const eye=new T.Mesh(eyeGeo,eyeMat)
    eye.position.set(-1.204,1.813,.222*s)
    statue.add(eye)
  }
  return statue
}

function fountains(scene,f,stage) {
  const time={value:0}, pixelRatio={value:stage.renderer.getPixelRatio()}
  const random=seeded(1237),pos=[],attr=[]
  const stream=new T.MeshBasicMaterial({color:0xd0f4ff,transparent:true,opacity:.29,depthWrite:false})
  const jets=new T.Group()
  jets.position.set(f.x,.633,f.z)
  scene.add(jets)
  // Each droplet is evaluated in local space on a ballistic arc.
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    const dx=Math.cos(a),dz=Math.sin(a), high=i%2===0?1.84:1.22
    const p=s=>v3(dx*(3.34-s*2.31),.07*(1-s)+4*s*(1-s)*high,dz*(3.34-s*2.31))
    f.rod([3.4*dx,.54,3.4*dz],[3.34*dx,.68,3.34*dz],.04,0x98855c,7)
    const arc=new T.CatmullRomCurve3(Array.from({length:10},(_,j)=>p(j/9)))
    jets.add(new T.Mesh(new T.TubeGeometry(arc,22,.019,5,false),stream))
    for(let j=0;j<130;j++){
      pos.push(a,high,random())
      attr.push(random()-.5,random()-.5,random())
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('scatter',new T.Float32BufferAttribute(attr,3))
  const drops=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,pixelRatio},
    vertexShader:`uniform float time,pixelRatio;
      attribute vec3 scatter;varying float alpha;
      void main(){
        float s=fract(position.z+time*(.81+.16*scatter.x));
        float angle=position.x+scatter.x*s*.4;
        float r=3.34-s*(2.31+scatter.y*.65);
        vec3 p=vec3(cos(angle)*r,.08*(1.-s)+4.*s*(1.-s)*(position.y+scatter.y*.29),sin(angle)*r);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((9.+scatter.z*18.)*pixelRatio/-mv.z,1.,4.);
        alpha=.42+.42*scatter.z;
      }`,
    fragmentShader:`varying float alpha;
      void main(){
        float r=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(.90,.99,1.,alpha*(1.-smoothstep(.15,.5,r)));
      }`
  }))
  drops.frustumCulled=false
  jets.add(drops)
  const surface=new T.Mesh(new T.CircleGeometry(5.02,72),new T.ShaderMaterial({
    uniforms:{time},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;varying vec2 p;
      void main(){
        float r=length(p);
        float ripple=sin(25.*r+1.6*sin(7.*p.x+2.*time)+sin(9.*p.y)-time*5.);
        float wave=sin(p.x*20.+ripple+time*3.)*sin(p.y*22.+time*2.3);
        float edge=pow(clamp(r/5.,0.,1.),4.);
        vec3 col=mix(vec3(.034,.35,.4),vec3(.31,.72,.61),.33+edge*.51+wave*.08+.12*ripple);
        float spray=1.-smoothstep(.08,.58,abs(r-1.03));
        col+=vec3(.37,.45,.38)*spray*(.57+.43*wave)+smoothstep(1.34,1.75,ripple+wave)*.2;
        col*=.65+.35*smoothstep(.1,1.,length(p+vec2(.75,-.13)+ripple*.06));
        col*=1.-smoothstep(4.67,5.,r)*.4;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  surface.rotation.x=-Math.PI/2
  jets.add(surface)
  return t=>{
    time.value=t
    pixelRatio.value=stage.renderer.getPixelRatio()
    jets.visible=Math.hypot(f.x-stage.camera.position.x,f.z-stage.camera.position.z)<130
  }
}

function basin(stage,f) {
  f.shade(0,.095,0,8.2,8.2,.25)
  f.pole(0,.04,0,5.38,.46,0xc9b8a8,72)
  f.pole(0,.49,0,5.43,.119,0xaa9282,72)
  for(let i=0;i<64;i++) {
    const a=TAU*i/64,b=TAU*(i+.98)/64
    const p=(t,r,h)=>[r*Math.cos(t),h,r*Math.sin(t)]
    const c=tone(0xe0cdb5,.91+.1*Math.sin(i*27))
    f.quad(p(a,5,.68),p(b,5,.68),p(b,5.51,.68),p(a,5.51,.68),c,'road')
    f.quad(p(a,5.51,.68),p(b,5.51,.68),p(b,5.51,.55),p(a,5.51,.55),c,'road')
    f.quad(p(a,5,.68),p(b,5,.68),p(b,5,.56),p(a,5,.56),c)
    f.quad(p(a,5.408,.53),p(b,5.408,.53),p(b,5.408,.06),p(a,5.408,.06),tone(c,.76),'road')
  }
  for(let j=0;j<5;j++){
    const count=96+j*6
    const r=5.5+j*.44
    for(let i=0;i<count;i++){
      const a=TAU*(i+(j%2)*.5)/count,b=a+TAU*.982/count
      const p=(angle,r)=>[r*Math.sin(angle),.096,r*Math.cos(angle)]
      f.quad(p(a,r+.431),p(b,r+.431),p(b,r),p(a,r),
        tone(j%2?0xe1b296:0xdab499,.91+.07*Math.sin(i*1381+j*1821)),'road')
    }
  }
  f.obstacle(0,0,5.51,'dolphin basin')
  f.pole(0,.59,0,.32,1.06,0x665743,12,.195)
  f.oval(0,.7,0,.51,.21,.49,0x656047)
  const large=dolphin()
  large.position.set(...f.xyz(-.68,.69,-.05))
  large.rotation.y=f.a-.31
  large.scale.setScalar(1.14)
  const small=dolphin()
  small.position.set(...f.xyz(-.17,.094,.469))
  small.rotation.y=f.a+.23
  small.scale.setScalar(.86)
  stage.scene.add(large,small)
  return fountains(stage.scene,f,stage)
}

function market(f,map) {
  const outline=map.buildings.find(b=>b[0]===183549829)[3]
  const side=f.between(outline[1],outline[2])
  f.mass(outline,.04,4.42,0x50463d,0x42494b)
  f.b.collision.polygon(outline,'Toba Marché')
  side.box(0,4.56,-7.5,33,.32,17.8,0x393e43)
  side.box(0,4.35,.68,32.7,.14,1.47,0x8f6145)
  side.box(0,.25,.9,32,.49,2.88,0xd5cbb9)
  for(let i=0;i<3;i++)side.box(-5,.32-i*.116,2.21+i*.32,11.6,.27,.355,0xd6d0be)
  glazing(side.at(.44,.033),29,.56,3.73,17,0x245062,0xf4eee2,true)
  side.box(-10.6,2.11,.14,1.8,3.23,.27,0xf0be43)
  side.box(-1.5,3.83,1.55,8.59,1.25,.28,0x302e29)
  side.sign(-1.5,3.82,1.705,8.53,1.17,'鳥 羽 マ ル シ ェ','#38725f','#faeabd')
  for(const u of [-13.5,-11,-7.4,8.7,12.45]) {
    side.box(u,2.96,.27,1.71,.88,.1,0xf6eada)
    side.sign(u,2.96,.337,1.66,.77,u<0?'朝 市':'旬 鮮','#ffffff',u<0?'#235677':'#b5442e')
  }
  side.pole(-11,4.41,-4,.15,1.72,0x272c31)
  side.block(0,1.1,31.8,2.32,'market terrace')
  for (const u of [4.8,8.4,12]){
    bench(side.at(u,4.33))
    side.pole(u,.08,5.24,.47,.075,wood,14)
    side.pole(u,.08,5.24,.065,.78,ink,8)
    side.pole(u,.86,5.24,.64,.08,wood,16)
    side.obstacle(u,5.24,.64,'table')
  }
}
const wood=0x906142

function footbath(f) {
  f.box(0,.21,0,5.14,.31,5.18,0xb4a792)
  f.box(0,.42,0,2.05,.38,3.58,0x5e4938)
  f.flat(0,.624,0,1.89,3.42,0x5dbbb7)
  for (const u of [-1.67,1.67]) {
    f.box(u,.65,0,.56,.45,3.91,0xb57a46)
    for(const v of [-1.86,1.86]){
      f.box(u,1.7,v,.24,3.3,.25,wood)
      f.box(u,2.95,0,.29,.3,4.57,wood)
    }
  }
  f.box(0,3.16,0,5.83,.18,5.9,0xc4905a)
  for(let i=0;i<4;i++) {
    const r=f.at(0,0,i*Math.PI/2)
    r.tri([-3,3.28,3],[3,3.28,3],[0,4.16,0],0x427a72)
    r.box(0,3.22,2.98,6,.165,.12,0x35554f)
  }
  f.sign(0,2.51,1.96,2.3,.5,'鳥羽足湯処 とまり湯','#675139','#e9d4af')
  f.block(0,0,4.8,4.9,'foot bath')
}

// Small reliefs on the brown brick corner of the station koban.
function silverDolphin(f,x,y,angle,size) {
  const ring=[[-.7,-.09],[-.56,.047],[-.51,.16],[-.38,.246],[-.2,.278],
    [-.15,.34],[-.04,.39],[.05,.39],[-.015,.28],[.13,.23],[.26,.14],
    [.33,.035],[.42,-.25],[.57,-.22],[.66,-.29],[.51,-.34],[.45,-.46],
    [.39,-.31],[.23,-.12],[.12,-.05],[-.14,0],[-.3,-.135],[-.29,-.01],
    [-.47,-.014],[-.55,-.03]]
  const c=Math.cos(angle),s=Math.sin(angle)
  const p=ring.map(([u,v])=>new T.Vector2(x+size*(u*c-v*s),y+size*(v*c+u*s)))
  const pt=i=>[p[i].x,p[i].y,.147]
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(p,[]))f.tri(pt(a),pt(b),pt(c),0xf4f3e6)
  for(let i=0;i<p.length;i++)f.rod(pt(i),pt((i+1)%p.length),.012,0xc0cbce,4,.012,false)
}

function police(f,map) {
  const poly=map.buildings.find(b=>b[0]===-155)[3]
  const navy=0x233651, brick=0x92614a
  const face=f.between(poly[2],poly[3]), side=f.between(poly[7],poly[0])
  f.mass(poly,0,4.14,navy,0x5d6367)
  f.mass([poly[0],poly[1],poly[2],face.xy(.8,0),poly[6],poly[7]],4.14,7.53,navy,0x696b6a)
  f.b.collision.polygon(poly,'Koban')
  const corner=f.between(poly[0],poly[1])
  const flanks=[corner,side.at(distance(poly[7],poly[0])/2-1.59,0)]
  for(const wall of flanks) {
    wall.front(0,3.83,.042,3.18,7.34,brick)
    wall.sign(0,6.76,.113,2.78,.75,'K O B A N','#fffbef','#90604b')
    for(let i=0;i<39;i++)wall.front(0,.26+i*.157,.069,3.18,.012,0x724732)
    wall.box(0,7.56,.01,3.19,.11,.22,0xa9a298)
  }
  silverDolphin(corner,-.69,4.41,.23,.87)
  silverDolphin(corner,.62,5.28,-.97,.87)
  silverDolphin(corner,.34,2.22,-.51,.80)
  const window=(wall,x,h,w=1.5,n=2)=>{
    glazing(wall.at(x,.052),w,h-.66,h+.66,n,0x516779,ivory)
    wall.box(x,h-.69,.126,w+.15,.105,.31,metal)
  }
  for(const x of [-4.38,-2.21,.18,1.99,4.29])window(side.at(0,.084),x,4.96,.63,1)
  window(side,-3.63,1.68,2.37,3)
  window(f.between(poly[1],poly[2]),0,5.04,1.32)
  window(face,-2.35,1.67,4.36,4)
  window(face,-2.33,5.04,1.74)
  window(f.between(poly[3],poly[4]),-.57,1.73,3.54,4)
  face.box(0,.21,.048,10.88,.43,.177,0xb2bbb7)
  face.box(3.03,3.94,.51,5.92,.29,1.38,0x354755)
  face.box(3.04,3.74,.56,5.81,.14,1.25,0xd5b892)
  glazing(face.at(2.94,.09),3.72,.24,2.84,4,0x215373,metal,true)
  face.box(2.97,.169,.41,4.29,.226,1.21,0xaaa59c)
  face.sign(3.08,3.28,.28,3.37,.54,'鳥羽駅前交番','#fff','#174979')
  face.oval(.79,3.25,.29,.169,.18,.18,0xe22c13,10,6,'glow')
  for(const x of [-4.08,-3.55,-1.2,-.67])face.box(x,2.91,.123,.23,.16,.21,ivory)
  face.rod([.36,7.49,-4],[.36,9.46,-4],.025,ink,6)
  face.rod([-.21,9.28,-4],[.91,9.28,-4],.018,ink,5)
  const shed=map.buildings.find(b=>b[0]===-156)[3]
  f.mass(shed,0,3.49,0xdcddd9,0x8e9296,0xa5a7a3)
  // The small GSI outbuilding faces the street. Model its exposed sides
  // as a utility building with clerestory windows and a shallow eave.
  shed.forEach((a,i)=>{
    const b=shed[(i+1)%shed.length],wall=f.between(a,b),len=distance(a,b)
    wall.box(0,3.47,.027,len+.24,.21,.37,ink)
    wall.box(0,3.59,0,len+.3,.061,.44,metal)
    wall.box(0,.267,.027,len,.48,.09,0x949b99)
    if(i!==4 && i!==5)return
    panels(wall.at(0,.024),len,2.92,1.95,Math.round(len*1.86),1,0xe4e4da)
    wall.box(0,.56,.039,len,.16,.113,navy)
    wall.pole(len/2-.157,.11,.153,.055,3.34,0xa6a8a9,7)
    for(const u of [-1.36,1.36]){
      glazing(wall.at(u,.053),2.27,1.88,2.77,3,0x618192,0x7e898d)
      wall.box(u,1.84,.112,2.39,.088,.29,ivory)
      wall.box(u,2.84,.16,2.39,.083,.48,navy)
    }
    if(i===5){
      wall.box(2.07,1.11,.14,.68,.77,.22,0xc1c5bc)
      for(let j=0;j<7;j++)wall.front(2.07,.88+.081*j,.261,.55,.045,0x76858a)
    }
  })
  const garage=f.between(shed[2],shed[3])
  garage.box(0,3.07,.18,3.61,.24,.73,navy)
  garage.front(0,1.39,.07,2.86,2.65,0x929aa1)
  for(let j=1;j<16;j++)garage.front(0,.14+j*.16,.092,2.86,.034,0x77858b)
  f.b.collision.polygon(shed,'Koban')
}

function visitorMap(f) {
  const wood=0xb99270
  for(const x of [-1.39,1.39]){
    f.pole(x,.045,0,.087,2.62,metal)
    f.pole(x,.05,0,.14,.27,0x7c8584)
    f.pole(x,2.49,0,.104,.18,wood)
  }
  f.box(0,1.52,0,2.74,1.88,.106,wood)
  f.front(0,1.52,.059,2.62,1.71,ivory)
  f.front(0,1.52,.07,2.56,1.6,WHITE,'board')
  f.box(0,2.53,0,2.91,.14,.26,0x85624a)
  f.rod([-1.49,2.62,0],[1.49,2.62,0],.14,wood,12)
  f.block(0,0,2.94,.18,'information board')
}

export function buildPlaza(stage,g,map) {
  const f=g.frame(),pool=f.at(...map.fountain,rad(-39))
  f.floor([[121.9,-3],[125,-25],[148,-33],[186,-22],[180,9.7],
    [163.5,7.6],[152.7,6.2],[134.8,14.9]],.076,0xd19684,'paving')
  pool.pole(0,.058,0,8.75,.028,0xdfb499,70)
  pool.pole(0,.061,0,8.37,.028,0xd89b83,70)
  pool.pole(0,.064,0,7.91,.028,0xd5b5a0,70)
  f.floor([[166,-24],[185,-21],[180.1,9.78],[166,7.76],[161,-4]],.094,0xf3e6cf,'plaza',5.4)
  market(f,map)
  footbath(f.at(173.69,-2.1,-.216))
  police(f,map)
  visitorMap(f.at(...boardLocation,rad(-163)))
  for(const [x,z] of [[129,-11.2],[138,-22.8],[130.8,2.03],[142,6.35],[156,6.21],[166,-6.68]]){
    planter(f.at(x,z,.12),2.27,1.54,x<140?1:false)
  }
  for(const [x,z,a] of [[135,-15,-1.9],[139.7,5.05,2.73],[154,6.5,-2.76],[164,-5,-1.8]])
    bench(f.at(x,z,a))
  for (const [x,z] of [[124.7,-6.8],[132.15,10.14],[165,3.4],[180.7,-7.48]])lantern(f.at(x,z),.081)
  return basin(stage,pool)
}
