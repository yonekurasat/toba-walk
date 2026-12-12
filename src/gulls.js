import * as T from '../vendor/three.module.js'
import { Builder } from './model.js'
import { TAU } from './geo.js'

// Centres, radii and mean altitudes in metres over open parts of the harbour.
// Within each group the birds follow at different heights, with staggered
// glides and brief flapping intervals.
const circuits=[
  [231,66,34,61,10.6,3,1],
  [272,270,35,42,13.5,2,-1],
  [267,-380,38,48,15.5,2,1],
  [471,677,45,78,24,2,-1]
]

const white=0xfffdf1, grey=0xc1ccda, dark=0x233042

function body(f) {
  f.oval(0,0,0,.201,.079,.083,white,7,4)
  f.oval(.162,.051,0,.092,.075,.066,white,7,4)
  f.rod([.218,.045,0],[.323,.042,0],.029,0xf29c2a,5,.008)
  for(const side of [-1,1]) {
    f.oval(.199,.07,.055*side,.012,.012,.008,dark,4,2)
    f.tri([-.081,.02,0],[-.295,.03,side*.103],[-.301,.031,0],white)
    f.tri([-.088,.017,side*.064],[-.295,.03,side*.103],[-.081,.02,0],white)
    f.quad([-.272,.032,0],[-.266,.029,side*.095],[-.284,.033,side*.098],[-.293,.034,0],dark)
  }
}

// Slightly cambered leading edge and swept, dark primary feathers. Local
// +X is forward. The wrist is 32 cm outboard from the shoulder.
function wing(f,side,outer) {
  const sections=outer?[
    [-.024,.137,-.109,.028],[.169,.09,-.115,.023],[.302,-.015,-.143,.017],
    [.402,-.111,-.169,.009],[.454,-.181,-.184,.002]
  ]:[
    [.01,.074,-.135,.03],[.162,.093,-.118,.036],[.32,.137,-.109,.028]
  ]
  const points=([z,x,a,h])=>[[x,0,side*z],[x*.53+a*.47,h,side*z],[a,-h*.25,side*z]]
  let prev=points(sections[0])
  for(let i=1;i<sections.length;i++) {
    const next=points(sections[i])
    const tip=outer&&i>=3
    f.quad(prev[0],prev[1],next[1],next[0],tip?dark:grey)
    f.quad(prev[1],prev[2],next[2],next[1],tip?dark:white)
    prev=next
  }
}

export function buildGulls(stage,art) {
  const birds=[]
  for(const [x,z,a,b,h,count,dir] of circuits) {
    for(let i=0;i<count;i++)birds.push({
      x:x+3*i,z:z-2*i,a:a-i*2,b:b-2*i,h:h+3.3*i,dir,
      phase:2.7-i*.34+birds.length*.028,
      rate:dir*8.2/Math.sqrt((a*a+b*b)*.5),
      scale:.945+.071*(i%3)
    })
  }
  // Five draws for the entire flock, including two links on each wing.
  function batch(draw,name) {
    const g=new Builder(art,null,Infinity),group=new T.Group()
    draw(g.frame())
    g.place(group,false)
    const {geometry,material}=group.children[0]
    const mesh=new T.InstancedMesh(geometry,material,birds.length)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    stage.scene.add(mesh)
    return mesh
  }
  const bodies=batch(body,'Gulls')
  const wings=[-1,1].map(side=>({
    side,arm:batch(f=>wing(f,side,false),'Gull wings'),
    primaries:batch(f=>wing(f,side,true),'Gull primaries')
  }))
  const bird=new T.Object3D(),arm=new T.Object3D(),wrist=new T.Object3D()
  bird.add(arm)
  arm.add(wrist)
  bird.rotation.order='YZX'
  return time=>{
    for(const [i,{x,z,a,b,h,dir,phase,rate,scale}] of birds.entries()) {
      const t=time*rate+phase,s=Math.sin(t),c=Math.cos(t)
      const dx=-a*rate*s,dz=b*rate*c
      const lift=2*t+i*.43
      const effort=Math.max(0,Math.sin(time*.88+i*1.6))**2
      const stroke=time*TAU*(2.71+.09*(i%3))+i*2.8
      bird.scale.setScalar(scale)
      bird.position.set(x+a*c,h+1.43*Math.sin(lift)-.061*effort*Math.sin(stroke),z+b*s)
      // Bank into the turn. The flexible tips lag the shoulder stroke.
      bird.rotation.y=Math.atan2(-dz,dx)
      bird.rotation.z=Math.atan2(2.86*rate*Math.cos(lift),Math.hypot(dx,dz))
      bird.rotation.x=dir*(.143+.096*Math.cos(2*t))+.06*Math.sin(lift)
      bird.updateMatrixWorld()
      bodies.setMatrixAt(i,bird.matrixWorld)
      for(const part of wings){
        arm.rotation.x=-part.side*(.18+.68*effort*Math.sin(stroke))
        wrist.position.set(0,0,part.side*.32)
        wrist.rotation.x=part.side*(.27-.41*effort*Math.sin(stroke-1.08))
        arm.updateMatrixWorld()
        part.arm.setMatrixAt(i,arm.matrixWorld)
        part.primaries.setMatrixAt(i,wrist.matrixWorld)
      }
    }
    bodies.instanceMatrix.needsUpdate=true
    for(const part of wings) {
      part.arm.instanceMatrix.needsUpdate=true
      part.primaries.instanceMatrix.needsUpdate=true
    }
  }
}
