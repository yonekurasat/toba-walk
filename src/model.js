import * as T from '../vendor/three.module.js'
import { pavingMaterials } from './paving.js'
import { TAU, distance, facing, midpoint, pairs, miters } from './geo.js'

const colors = new Map()
export function color(hex) {
  if (typeof hex === 'object') return hex
  if (!colors.has(hex)) colors.set(hex, new T.Color(hex))
  return colors.get(hex)
}
export const tone = (hex, gain) => color(hex).clone().multiplyScalar(gain)
export const WHITE = 0xffffff
const UP = new T.Vector3(0,1,0)
const vec = (x,y,z) => new T.Vector3(x,y,z)

// Camera-facing strips keep the overhead wires continuous even when their
// physical diameter projects to less than one pixel. Fade that pixel in
// proportion to coverage, so distant wires still look finer.
function cableMaterial(rail=false) {
  const pixels={value:1}
  const material=new T.ShaderMaterial({
    defines:rail?{HANDRAIL:1}:{},
    uniforms:{height:pixels},vertexColors:true,transparent:true,depthWrite:false,
    side:T.DoubleSide,
    vertexShader:`
      uniform float height;
      attribute vec3 along;
      varying vec3 tint;
      varying vec2 extent;
      #ifdef HANDRAIL
        varying vec2 skyAmount;
        varying float cap;
      #endif
      void main(){
        vec3 view=(modelViewMatrix*vec4(position,1.)).xyz;
        vec3 axis=mat3(modelViewMatrix)*along;
        vec3 edge=cross(axis,view);
        edge*=inversesqrt(max(1e-7,dot(edge,edge)));
        float d=max(0.1,-view.z);
        float density=0.5*projectionMatrix[1].y*height/d;
        float stripe=uv.x*(uv.y+.75/density);
        extent=vec2(uv.y,stripe)*.5*projectionMatrix[1].y*height;
        #ifdef HANDRAIL
          vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
          vec3 front=cross(normalize(axis),edge);
          skyAmount=vec2(dot(front,up),dot(edge,up));
          cap=step(.032,uv.y);
        #endif
        tint=color;
        gl_Position=projectionMatrix*vec4(view+edge*stripe,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying vec2 extent;
      #ifdef HANDRAIL
        varying vec2 skyAmount;
        varying float cap;
      #endif
      void main(){
        float radius=extent.x*gl_FragCoord.w;
        float stripe=extent.y*gl_FragCoord.w;
        float a=clamp(radius+.60-abs(stripe),0.,min(1.,radius*2.));
        gl_FragColor=vec4(tint,a);
        #ifdef HANDRAIL
          float u=clamp(stripe/radius,-1.,1.);
          float sky=dot(skyAmount,vec2(sqrt(1.-u*u),u));
          gl_FragColor.rgb*=.83+.36*sky;
          gl_FragColor.rgb+=vec3(.19,.21,.22)*smoothstep(.42,.9,sky)*(.23+.77*cap);
        #endif
        #include <colorspace_fragment>
      }`
  })
  material.forceSinglePass=true
  material.onBeforeRender=renderer=>{pixels.value=renderer.domElement.height}
  return material
}

// A matching strip perpendicular to the sun keeps the handrail shadows
// at the true physical width, independent of viewing distance.
function railDepth() {
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  depth.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 along;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
      vec3 light=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
      vec3 transformed=position+normalize(cross(along,light))*uv.x*uv.y;`)
  }
  return depth
}

// Lettering is typeset once into an atlas. Shared shop names and directional
// signs then cost no more draw calls than an unlettered wall.
class Signs {
  constructor() {
    this.canvas=document.createElement('canvas')
    this.canvas.width=4096
    this.canvas.height=2048
    this.ctx=this.canvas.getContext('2d')
    this.texture=new T.CanvasTexture(this.canvas)
    this.texture.colorSpace=T.SRGBColorSpace
    this.texture.anisotropy=8
    this.labels=new Map()
    this.x=0
    this.y=0
  }
  make(text,fg,bg,ratio) {
    const key=[text,fg,bg,ratio.toFixed(1)].join('|')
    if(this.labels.has(key)) return this.labels.get(key)
    const w=Math.min(1024,Math.max(64,Math.round(128*ratio/8)*8)), h=128
    if (this.x+w>4096) { this.x=0; this.y+=h }
    if (this.y+h>2048) throw new Error('Sign atlas full')
    const x=this.x, y=this.y
    this.x+=w
    const ctx=this.ctx
    ctx.save()
    ctx.translate(x,y)
    ctx.fillStyle=bg
    ctx.fillRect(0,0,w,h)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=fg
    const lines=text.split('\n')
    function row(s, size, y) {
      ctx.font='750 '+size+'px Outfit, TobaJP, sans-serif'
      ctx.fillText(s,w/2,y,w*.91)
    }
    if(lines.length===2) {
      row(lines[0],69,46)
      row(lines[1],33,100)
    } else if(lines.length>2) {
      lines.forEach((s,i)=>row(s,104/lines.length,5+(i+.5)*118/lines.length))
    } else row(text,89,67)
    ctx.restore()
    const uv=[(x+3)/4096,1-(y+h-3)/2048,(x+w-3)/4096,1-(y+3)/2048]
    this.labels.set(key,uv)
    this.texture.needsUpdate=true
    return uv
  }
}

export async function loadArt(renderer) {
  const loader=new T.TextureLoader()
  const images={}
  await Promise.all(['sky','leaves','forest','canopy','deck','plaza','otter'].map(async name=>{
    const t=await loader.loadAsync('assets/'+name+'.webp')
    t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    const anisotropy=['deck','plaza'].includes(name)?8:name==='otter'?4:1
    t.anisotropy=Math.min(anisotropy,renderer.capabilities.getMaxAnisotropy())
    images[name]=t
  }))
  images.sky.wrapT=T.ClampToEdgeWrapping
  const signs=new Signs()
  const basic = props => new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide,...props})
  const mats={
    solid:basic({}),
    terrain:basic({}),
    glass:basic({}),
    awning:basic({transparent:true,opacity:.32,depthWrite:false}),
    sign:basic({map:signs.texture,emissive:0x696969,emissiveMap:signs.texture}),
    deck:basic({map:images.deck}),
    plaza:basic({map:images.plaza}),
    poster:basic({map:images.otter}),
    grove:basic({map:images.forest,alphaTest:.48,alphaToCoverage:true}),
    forest:basic({map:images.forest,alphaTest:.6,alphaToCoverage:true}),
    leaves:basic({map:images.leaves,alphaTest:.46,alphaToCoverage:true}),
    glow:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    ...pavingMaterials(basic),
    cable:cableMaterial(),
    rail:cableMaterial(true),
    railDepth:railDepth(),
    shade:new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
      transparent:true,depthWrite:false,blending:T.MultiplyBlending}),
  }
  // Rotate only distant canopy cards about their ground anchors to avoid
  // exposing a thin slice of foliage from the side.
  mats.grove.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 anchor;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 axis=normalize(cameraPosition.xz-anchor);
      float dx=length(position.xz-anchor)*sign(uv.x-.5);
      transformed.xz=anchor+vec2(axis.y,-axis.x)*dx;`)
  }
  // A triplanar ground texture wraps the actual slopes without stretching
  // across steep faces. Leave the flattened harbour and streets uncovered.
  mats.terrain.onBeforeCompile=shader=>{
    shader.uniforms.canopy={value:images.canopy}
    const varyings='varying vec3 terrainPos; varying vec3 terrainNormal;\n'
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nterrainPos=position; terrainNormal=normal;')
    shader.fragmentShader=varyings+'uniform sampler2D canopy;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      if(terrainPos.y>.02) {
        vec3 p=terrainPos/83.;
        vec3 w=terrainNormal*terrainNormal;
        w=w*w;
        w/=max(.0001,dot(w,vec3(1.)));
        vec3 leaf=texture2D(canopy,p.zy).rgb*w.x
                 +texture2D(canopy,p.xz).rgb*w.y
                 +texture2D(canopy,p.xy).rgb*w.z;
        vec3 green=leaf*vec3(1.02,1.12,1.07)+diffuseColor.rgb*vec3(.24,.13,.24);
        diffuseColor.rgb=mix(diffuseColor.rgb,green,smoothstep(.02,2.51,terrainPos.y)*.95);
      }`)
  }
  // A low-cost reflection of the sky and the horizon in the station glazing.
  mats.glass.onBeforeCompile=shader=>{
    shader.uniforms.atmosphere={value:images.sky}
    shader.vertexShader='varying vec3 worldPos;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nworldPos=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader='varying vec3 worldPos; uniform sampler2D atmosphere;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
      vec3 worldN=inverseTransformDirection(normal,viewMatrix);
      vec3 eye=normalize(worldPos-cameraPosition);
      vec3 refl=reflect(eye,worldN);
      vec2 rUV=vec2(atan(refl.x,-refl.z)*.31831+.52,clamp(refl.y*.97+.05,0.,1.));
      vec3 sky=texture2D(atmosphere,rUV).rgb;
      float fresnel=1.-clamp(abs(dot(eye,worldN)),0.,1.);
      sky=mix(vec3(.065,.13,.17),sky,smoothstep(-.08,.12,refl.y));
      outgoingLight=mix(outgoingLight,sky*vec3(.55,.86,1.),.16+.48*fresnel);
      #include <opaque_fragment>`)
  }
  mats.paint=mats.road
  function setBoard(canvas) {
    const texture=new T.CanvasTexture(canvas)
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    mats.board=basic({map:texture,emissive:0x696969,emissiveMap:texture})
  }
  return {images,signs,mats,setBoard}
}

const unitUV=[0,0,1,1]
// Big structures last to the horizon. Group smaller features by visual size
// before batching, so a distant sign never keeps a whole block of bolts alive.
const ranges=[Infinity,425,158,84]
const tier={road:1,paint:1,paving:1,panel:1,asphalt:1,tactile:1,plaza:1,deck:1,glass:1,leaves:1,forest:1,awning:1,
  sign:2,board:2,poster:2,glow:2,warning:2,shade:3}
// Painted lines and thin layers of paving receive shade without casting
// saw-toothed shadows on one another. Steps and kerbs still cast shadows.
const noShadow=new Set(['glow','shade','sign','board','poster','awning','cable','paint',
  'paving','panel','asphalt','tactile','warning','plaza','deck'])
class Batch {
  positions=[]
  colors=[]
  uvs=[]
  indices=[]
  vertex(p,c,u,v) {
    this.positions.push(...p)
    this.colors.push(c.r,c.g,c.b)
    this.uvs.push(u,v)
  }
  quad(a,b,c,d,paint,uv=unitUV,top=paint) {
    const i=this.positions.length/3, low=color(paint),high=color(top)
    const planar=uv.length===8
    this.vertex(a,low,uv[0],uv[1])
    this.vertex(b,low,uv[2],uv[planar?3:1])
    this.vertex(c,high,uv[planar?4:2],uv[planar?5:3])
    this.vertex(d,high,uv[planar?6:0],uv[planar?7:3])
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  triangle(a,b,c,paint) {
    const i=this.positions.length/3, co=color(paint)
    this.vertex(a,co,0,0); this.vertex(b,co,1,0); this.vertex(c,co,.5,1)
    this.indices.push(i,i+1,i+2)
  }
  geometry() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
    g.setIndex(this.indices)
    if(this.along)g.setAttribute('along',new T.Float32BufferAttribute(this.along,3))
    if(this.mat==='grove') {
      const centers=[]
      for(let i=0;i<this.positions.length;i+=12){
        const x=(this.positions[i]+this.positions[i+3])*.5
        const z=(this.positions[i+2]+this.positions[i+5])*.5
        for(let j=0;j<4;j++)centers.push(x,z)
      }
      g.setAttribute('anchor',new T.Float32BufferAttribute(centers,2))
    }
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

export class Builder {
  constructor(art, collision=null, tileSize=80) {
    this.art=art
    this.collision=collision
    this.tileSize=tileSize
    this.batches=new Map()
  }
  batch(mat,x,z,level=0) {
    // Animated groups and the distant terrain have their own culling.
    const type=this.collision ? Math.max(level,tier[mat]||0) : 0
    const size=this.collision ? this.tileSize*[3.5,1.75,1,1][type] : this.tileSize
    const key=mat+':'+type+':'+Math.floor(x/size)+':'+Math.floor(z/size)
    if(!this.batches.has(key)) {
      const batch=new Batch()
      batch.mat=mat
      batch.range=ranges[type]
      this.batches.set(key,batch)
    }
    return this.batches.get(key)
  }
  frame(x=0,z=0,a=0,y=0) {
    return new Frame(this,x,z,a,y)
  }
  place(parent,shadows=true) {
    const limited=[]
    for (const data of this.batches.values()) {
      const mesh=new T.Mesh(data.geometry(),this.art.mats[data.mat])
      if(data.mat==='rail')mesh.customDepthMaterial=this.art.mats.railDepth
      mesh.castShadow=shadows && !noShadow.has(data.mat)
      mesh.receiveShadow=shadows && !['shade','glow'].includes(data.mat)
      mesh.matrixAutoUpdate=false
      mesh.name=data.mat
      parent.add(mesh)
      if(Number.isFinite(data.range)) {
        const {center,radius}=mesh.geometry.boundingSphere
        limited.push({mesh,x:center.x,z:center.z,d2:(data.range+radius)**2})
      }
    }
    this.batches.clear()
    return (x,z)=>{
      for(const item of limited)
        item.mesh.visible=(x-item.x)**2+(z-item.z)**2<item.d2
    }
  }
}

// Local architectural frame: +u to the right and +v out of the front facade.
export class Frame {
  constructor(builder,x,z,a,y,level=0) {
    this.b=builder; this.x=x; this.z=z; this.y=y; this.a=a
    this.c=Math.cos(a); this.s=Math.sin(a)
    this.level=level
  }
  xy(u,v) { return [this.x+u*this.c+v*this.s,this.z-u*this.s+v*this.c] }
  xyz(u,h,v) { return [this.x+u*this.c+v*this.s,this.y+h,this.z-u*this.s+v*this.c] }
  at(u,v,a=0,h=0) { return new Frame(this.b,...this.xy(u,v),this.a+a,this.y+h,this.level) }
  detail(level) { return new Frame(this.b,this.x,this.z,this.a,this.y,Math.max(this.level,level)) }
  batch(mat,u,v,level=0) { return this.b.batch(mat,...this.xy(u,v),Math.max(level,this.level)) }
  block(u,v,w,d,label) {
    const ring=[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]]
    this.b.collision?.polygon(ring.map(p=>this.xy(...p)),label)
  }
  obstacle(u,v,r,name) { this.b.collision?.circle(...this.xy(u,v),r,name) }
  quad(a,b,c,d,paint,mat='solid',uv=unitUV,top=paint) {
    this.batch(mat,a[0],a[2]).quad(this.xyz(...a),this.xyz(...b),this.xyz(...c),this.xyz(...d),paint,uv,top)
  }
  tri(a,b,c,paint,mat='solid') {
    this.batch(mat,a[0],a[2]).triangle(this.xyz(...a),this.xyz(...b),this.xyz(...c),paint)
  }
  flat(u,h,v,w,d,paint,mat='solid',repeat=0) {
    if(mat==='solid' && h+this.y<.16)mat='paint'
    this.quad([u-w/2,h,v+d/2],[u+w/2,h,v+d/2],[u+w/2,h,v-d/2],[u-w/2,h,v-d/2],
      paint,mat,repeat ? [0,0,w/repeat,d/repeat] : unitUV)
  }
  front(u,h,v,w,height,paint,mat='solid',uv=unitUV,top=paint) {
    const batch=this.batch(mat,u,v,Math.max(w,height)<1.7 ? 2 : 1)
    batch.quad(this.xyz(u-w/2,h-height/2,v),this.xyz(u+w/2,h-height/2,v),
      this.xyz(u+w/2,h+height/2,v),this.xyz(u-w/2,h+height/2,v),paint,uv,top)
  }
  sign(u,h,v,w,height,text,fg='#153250',bg='#f8f6ec') {
    const uv=this.b.art.signs.make(text,fg,bg,w/height)
    this.front(u,h,v,w,height,WHITE,'sign',uv)
  }
  box(u,h,v,w,height,d,paint,mat='solid') {
    const large=Math.max(w,height,d)
    const level=large<2.7 || w+height+d-large<.39 ? 2 : large<6.3 ? 1 : 0
    const b=this.batch(mat,u,v,level)
    const a=u-w/2, x=u+w/2, l=h-height/2,t=h+height/2,n=v-d/2,f=v+d/2
    const A=this.xyz(a,l,f),B=this.xyz(x,l,f),C=this.xyz(x,l,n),D=this.xyz(a,l,n)
    const E=this.xyz(a,t,f),F=this.xyz(x,t,f),G=this.xyz(x,t,n),H=this.xyz(a,t,n)
    b.quad(A,B,F,E,paint);b.quad(B,C,G,F,paint);b.quad(C,D,H,G,paint);b.quad(D,A,E,H,paint)
    b.quad(E,F,G,H,paint);b.quad(D,C,B,A,paint)
  }
  // A truncated circular section between arbitrary 3D points.
  rod(a,b,r,paint,sides=8,r2=r,closed=true,mat='solid') {
    const p=vec(...this.xyz(...a)),q=vec(...this.xyz(...b))
    const y=q.clone().sub(p).normalize()
    if(y.lengthSq()<.01) return
    const x=vec(0,0,0).crossVectors(y,Math.abs(y.y)>.96?vec(0,0,1):UP).normalize()
    const z=vec(0,0,0).crossVectors(x,y)
    const batch=this.batch(mat,a[0],a[2],r<.11?2:r<.27?1:0)
    let start,end
    for(let i=0;i<=sides;i++) {
      const angle=i*TAU/sides
      const dir=x.clone().multiplyScalar(Math.cos(angle)).addScaledVector(z,Math.sin(angle))
      const a1=p.clone().addScaledVector(dir,r).toArray()
      const b1=q.clone().addScaledVector(dir,r2).toArray()
      if(i) {
        batch.quad(a1,start,end,b1,paint)
        if(closed){
          batch.triangle(p.toArray(),start,a1,paint)
          batch.triangle(q.toArray(),b1,end,paint)
        }
      }
      start=a1; end=b1
    }
  }
  pole(u,h,v,r,height,paint,n=10,r2=r) {
    this.rod([u,h,v],[u,h+height,v],r,paint,n,r2)
  }
  cable(a,b,r,paint,mat='cable') {
    const batch=this.batch(mat,a[0],a[2],1)
    const p=this.xyz(...a),q=this.xyz(...b)
    const delta=q.map((v,i)=>v-p[i])
    batch.along??=[]
    for(let i=0;i<4;i++)batch.along.push(...delta)
    batch.quad(p,p,q,q,paint,[-1,r,1,r,1,r,-1,r])
  }
  oval(u,h,v,rx,ry,rz,paint,n=10,m=6,mat='solid') {
    const batch=this.batch(mat,u,v,Math.max(rx,ry,rz)<.64?2:1)
    const point=(i,j)=>{
      const a=TAU*i/n, b=(j/m-.5)*Math.PI
      return this.xyz(u+rx*Math.cos(a)*Math.cos(b),h+ry*Math.sin(b),v+rz*Math.sin(a)*Math.cos(b))
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++)
      batch.quad(point(i+1,j),point(i,j),point(i,j+1),point(i+1,j+1),paint)
  }
  shade(u,h,v,rx,rz,opacity=.3) {
    const batch=this.batch('shade',u,v)
    const inner=tone(WHITE,1-opacity)
    const pt=(i,r)=>this.xyz(u+rx*r*Math.cos(i*TAU/16),h,v+rz*r*Math.sin(i*TAU/16))
    for(let i=0;i<16;i++) {
      batch.triangle(this.xyz(u,h,v),pt(i+1,.4),pt(i,.4),inner)
      batch.quad(pt(i+1,.4),pt(i,.4),pt(i,1),pt(i+1,1),inner,unitUV,WHITE)
    }
  }
  floor(poly,h,paint,mat='solid',repeat=3) {
    const list=poly.slice()
    if(distance(list.at(-1),list[0])<.01) list.pop()
    const points=list.map(p=>new T.Vector2(...p))
    const batch=this.batch(mat,...list[0])
    const first=batch.positions.length/3
    const triangles=T.ShapeUtils.triangulateShape(points,[])
    for (const [u,v] of list) batch.vertex(this.xyz(u,h,v),color(paint),u/repeat,-v/repeat)
    for (const [i,j,k] of triangles) batch.indices.push(first+i,first+k,first+j)
  }
  wall(line,base,height,paint,top=paint,mat='solid') {
    for (const [[x,z],[a,b]] of pairs(line)) {
      this.quad([x,base,z],[a,base,b],[a,base+height,b],[x,base+height,z],paint,mat,unitUV,top)
    }
  }
  mass(poly,base,top,paint,roof,low=paint) {
    this.wall(poly.concat([poly[0]]),base,top-base,low,paint)
    this.floor(poly,top,roof)
  }
  between(a,b) {
    return this.at(...midpoint(a,b),facing(a,b))
  }
  // A mitered strip along an OSM centreline, with continuous texture UVs.
  strip(line,h,width,paint,mat='solid',offset=0,repeat=3) {
    if(line.length<2)return
    if(mat==='solid' && h+this.y<.16)mat='paint'
    const origin=mat==='tactile'?offset:0
    const axes=miters(line)
    let prev, s=0
    for(let i=0;i<line.length;i++) {
      const p=line[i]
      const {nx,nz,along:n1}=axes[i]
      const sides=[offset-width/2,offset+width/2].map(k=>[p[0]+k*nx,h,p[1]+k*nz])
      if(i) {
        const next=s+distance(line[i-1],p)/repeat
        const corners=[prev[0],prev[1],sides[1],sides[0]]
        // Project along this particular segment so miters do not skew the planks.
        const uv=corners.flatMap(([x,,z])=>[
          ((x-p[0])*n1[0]+(z-p[1])*n1[1]-origin)/repeat,
          next+((x-p[0])*n1[1]-(z-p[1])*n1[0])/repeat
        ])
        this.quad(...corners,paint,mat,uv)
        s=next
      }
      prev=sides
    }
  }
}
