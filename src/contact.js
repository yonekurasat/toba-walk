import * as T from '../vendor/three.module.js'
import { pairs, segmentDistSq } from './geo.js'

// Ground occlusion at pedestrian scale. Walls under eaves and the shaded
// sides of objects receive very little direct sun, but still occlude the sky.
// Trace the same static shapes as the walking controller into a single
// channel. This also keeps the shade fixed while shadow-map tiles change.
const width=1536,height=4096
const left=-68,top=-516,scale=3

export function contactMask(collision) {
  const data=new Uint8Array(width*height)
  function paint(a,b,r,reach,strength) {
    const x0=Math.max(1,Math.floor((Math.min(a[0],b[0])-reach-r-left)*scale))
    const x1=Math.min(width-2,Math.ceil((Math.max(a[0],b[0])+reach+r-left)*scale))
    const z0=Math.max(1,Math.floor((Math.min(a[1],b[1])-reach-r-top)*scale))
    const z1=Math.min(height-2,Math.ceil((Math.max(a[1],b[1])+reach+r-top)*scale))
    for(let j=z0;j<=z1;j++) {
      const z=(j+.5)/scale+top
      let k=j*width+x0
      for(let i=x0;i<=x1;i++,k++) {
        const d2=segmentDistSq((i+.5)/scale+left,z,a,b)
        if(d2>=(reach+r)**2)continue
        const u=Math.max(0,Math.sqrt(d2)-r)/reach
        // Strong contact band, then a long, soft falloff on either side.
        const value=strength*(1-u)**2/(1+5*u)
        data[k]=Math.max(data[k],Math.round(255*value))
      }
    }
  }
  const seen=new Set()
  for(const cell of collision.cells.values()) for(const obj of cell) {
    if(seen.has(obj) || obj.a)continue
    seen.add(obj)
    if(obj.poly){
      if(['parked car','bench','information board','pier information'].includes(obj.label))continue
      const low=obj.label==='planter'||obj.label==='poster stand'
      for(const [a,b] of pairs(obj.poly,true))paint(a,b,.055,low?1.28:4.8,low?.52:.68)
    }else if(obj.r<1.1) {
      const p=[obj.x,obj.z]
      paint(p,p,obj.r,.78+obj.r,.57)
    }
  }
  const texture=new T.DataTexture(data,width,height,T.RedFormat)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

export function contactShadows(art,collision) {
  const contact=contactMask(collision)
  for(const name of ['solid','terrain','road','paving','panel','asphalt','tactile','warning','plaza','deck','glass']) {
    const m=art.mats[name]
    const compile=m.onBeforeCompile.bind(m), key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+' contact'
    m.onBeforeCompile=(shader,renderer)=>{
      compile(shader,renderer)
      shader.uniforms.contact={value:contact}
      const v='varying vec3 contactPos;\n'
      shader.vertexShader=v+shader.vertexShader.replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        contactPos=(modelMatrix*vec4(transformed,1.)).xyz;`)
      shader.fragmentShader=v+'uniform sampler2D contact;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        vec2 surface=(contactPos.xz-vec2(${left}.,${top}.))*${scale}./vec2(${width}.,${height}.);
        float shade=texture2D(contact,surface).r;
        float y=max(0.,contactPos.y-.12);
        shade*=1./(1.+2.2*y+y*y);
        outgoingLight*=1.-shade*vec3(.91,.84,.69);
        #include <opaque_fragment>`)
    }
  }
}
