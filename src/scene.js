import * as T from '../vendor/three.module.js'
import { softwareWebGL } from './render.js'
import { color, tone, WHITE } from './model.js'
import { clamp, seeded } from './geo.js'
import { bayWater, seaLevel } from './water.js'

export const horizon = 0xc3e4f5

export function makeStage(canvas) {
  const software=softwareWebGL()
  const renderer=new T.WebGLRenderer({canvas,antialias:!software,alpha:false,powerPreference:'high-performance'})
  renderer.setClearColor(horizon,1)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene()
  scene.fog=new T.FogExp2(horizon,.00042)
  const camera=new T.PerspectiveCamera(63,1,.075,10500)
  camera.rotation.order='YXZ'
  const ambient=new T.HemisphereLight(0xcbdfff,0xe1e6fc,1.84)
  const sun=new T.DirectionalLight(0xfff2e2,3.09)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-48,top:48,near:10,far:250})
  sun.shadow.normalBias=.038
  sun.shadow.bias=-.000215
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(ambient,sun,sun.target)
  const sunDir=new T.Vector3(.99,1,-.092).normalize()
  let oldX=-9999,oldZ=-9999
  function lighting(x,z) {
    if((x-oldX)**2+(z-oldZ)**2>16**2) {
      oldX=x; oldZ=z
      sun.target.position.set(x,0,z)
      sun.position.copy(sun.target.position).addScaledVector(sunDir,128)
      renderer.shadowMap.needsUpdate=true
    }
  }
  return {renderer,scene,camera,lighting,sunDir,software}
}

function skyMesh(texture,dir) {
  const m=new T.ShaderMaterial({
    uniforms:{sky:{value:texture},lightDir:{value:dir}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v;
      void main(){
        v=position;
        gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform sampler2D sky;
      uniform vec3 lightDir;
      void main(){
        vec3 d=normalize(v);
        vec2 uv=vec2(atan(d.x,-d.z)*.31831+.667,clamp(d.y*1.22-.014,0.,1.));
        // Blend the two edges of the painted sky across the azimuth seam.
        uv.x=fract(uv.x-.055556)*.9+.1;
        vec3 col=textureLod(sky,uv,0.).rgb;
        if(uv.x>.9)col=mix(col,textureLod(sky,uv-vec2(.9,0.),0.).rgb,smoothstep(.9,1.,uv.x));
        col=mix(vec3(.57,.8,.92),col,smoothstep(.0,.11,d.y));
        float sun=max(0.,dot(d,lightDir));
        col+=vec3(1.,.85,.65)*(.14*pow(sun,8.)+.25*pow(sun,280.)+.94*pow(sun,4600.));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const sky=new T.Mesh(new T.SphereGeometry(10,32,20),m)
  sky.frustumCulled=false
  sky.renderOrder=100
  return sky
}

// Share positions and smooth normals across the tile edges. Index buffers
// stay separate, so looking at the station doesn't also submit the outer bay.
function terrainTiles(stage,ground,positions,indices,material) {
  const tiles=new Map(), point=new T.Vector3()
  for(let i=0;i<indices.length;i+=3) {
    point.fromArray(positions,indices[i]*3)
    const far=Math.max(Math.abs(point.x-100),Math.abs(point.z-180))
    const size=far<1050 ? 375 : far<2600 ? 960 : 2450
    const key=size+':'+Math.floor(point.x/size)+':'+Math.floor(point.z/size)
    if(!tiles.has(key))tiles.set(key,{box:new T.Box3(),faces:[]})
    const tile=tiles.get(key)
    for(let j=0;j<3;j++) {
      const k=indices[i+j]
      tile.faces.push(k)
      tile.box.expandByPoint(point.fromArray(positions,3*k))
    }
  }
  for(const {box,faces} of tiles.values()) {
    const g=new T.BufferGeometry()
    for(const [name,attribute] of Object.entries(ground.attributes))g.setAttribute(name,attribute)
    g.setIndex(faces)
    g.boundingBox=box
    g.boundingSphere=box.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(g,material)
    mesh.receiveShadow=box.max.x>-200 && box.min.x<500 && box.min.z<900 && box.max.z>-610
    mesh.name='DEM'
    mesh.matrixAutoUpdate=false
    stage.scene.add(mesh)
  }
}

// Select terrain vertices on the horizon from several points along the walk.
// Keep the recognisable tree silhouettes even when a wooded hill is distant.
function ridgePoints(positions) {
  const ridge=new Set(), sectors=540
  for (const [x,z] of [[189,-342],[55,15],[182,151],[159,386],[227,598],[365,708]]) {
    const best=new Map()
    for (let i=0;i<positions.length;i+=3) {
      const u=positions[i]-x,h=positions[i+1],v=positions[i+2]-z
      if(h<3.2)continue
      const d2=u*u+v*v
      if(d2>3400*3400)continue
      const key=Math.round(Math.atan2(v,u)*sectors/(Math.PI*2))
      const slope=h*h/d2
      if(!best.has(key)||best.get(key).slope<slope)best.set(key,{slope,i})
    }
    for(const {i} of best.values())ridge.add(i)
  }
  return ridge
}

export function landscape(stage, art, builder, map, bytes) {
  const {scene,sunDir}=stage
  const time={value:0}
  scene.add(skyMesh(art.images.sky,sunDir),bayWater(art.images.sky,sunDir,time,map))
  const [nv,nt]=new Uint32Array(bytes,0,2)
  const positions=new Float32Array(bytes,8,nv*3)
  const indices=new Uint32Array(bytes,8+12*nv,nt*3)
  const cliffs=new Uint32Array(bytes,8+12*(nv+nt))
  const shades=new Float32Array(3*nv)
  const random=seeded(2412)
  const forest=builder.frame()
  const ridge=ridgePoints(positions)
  const plain=color(0xc0b8a9)
  const nearGreen=color(0x588343), deepGreen=color(0x296849)
  for(let i=0;i<positions.length;i+=3) {
    const x=positions[i], h=positions[i+1], z=positions[i+2]
    const d=Math.hypot(x-125,z-260)
    const far=d>730
    const rise=clamp((h+.1)*.42,0,1)
    const green=nearGreen.clone().lerp(deepGreen,.23+.53*random())
    const c=plain.clone().lerp(green,far ? .85 : rise)
    c.multiplyScalar(far || h>1.2 ? .81+random()*.37 : 1)
    c.toArray(shades,i)
    if(h>3 && (ridge.has(i)||d<1650 && random()<(d>840?.06:.13))) {
      const w=d>880 ? 18+random()*17 : 10+random()*8
      const hh=w*(.54+random()*.3)
      const tree=forest.at(x,z,Math.atan2(120-x,260-z),h-.93)
      // Distant canopy cards only. Trees at street level have branched trunks.
      const shade=tone(WHITE,.58+.42*random())
      tree.front(0,hh*.16,0,w,hh,shade,'grove')
    }
  }
  const ground=new T.BufferGeometry()
  ground.setAttribute('position',new T.BufferAttribute(positions,3))
  ground.setAttribute('color',new T.BufferAttribute(shades,3))
  ground.setIndex(new T.BufferAttribute(indices,1))
  ground.computeVertexNormals()
  terrainTiles(stage,ground,positions,indices,art.mats.terrain)
  for(let i=0;i<cliffs.length;i+=2) {
    const a=cliffs[i]*3,b=cliffs[i+1]*3
    const x=positions[a],z=positions[a+2],u=positions[b],v=positions[b+2]
    forest.quad([x,0,z],[u,0,v],[u,positions[b+1],v],[x,positions[a+1],z],
      0x7f7969,'solid',undefined,0x69794c)
  }
  for(const rim of map.land) {
    forest.wall([...rim,rim[0]],seaLevel-.25,.72,0x294b4c,0x52645b)
    forest.wall([...rim,rim[0]],seaLevel+.47,1.94,0x636c6c,0xb8b5a1)
  }
  return t=>{ time.value=t }
}
