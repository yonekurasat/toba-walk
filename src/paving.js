import * as T from '../vendor/three.module.js'
import { mix, seeded } from './geo.js'

// A single mipmapped, repeatable channel for aggregate and wear. Large
// patches and fine grit stay put as the camera travels across a tile seam.
function aggregate() {
  const size=512, rng=seeded(6482)
  const pixels=new Uint8Array(size*size)
  const field=Float32Array.from(pixels,()=>.53*rng())
  for(const [n,gain] of [[128,.13],[32,.14],[8,.13],[4,.07]]) {
    const values=Float32Array.from({length:n*n},rng)
    const sample=(x,y)=>values[(y%n)*n+(x%n)]
    for(let j=0;j<size;j++) {
      const v=j*n/size, y=Math.floor(v)
      for(let i=0;i<size;i++) {
        const u=i*n/size, x=Math.floor(u)
        const a=mix(sample(x,y),sample(x+1,y),u-x)
        const b=mix(sample(x,y+1),sample(x+1,y+1),u-x)
        field[j*size+i]+=gain*mix(a,b,v-y)
      }
    }
  }
  for(let i=0;i<pixels.length;i++)pixels[i]=Math.round(255*field[i])
  const texture=new T.DataTexture(pixels,size,size,T.RedFormat)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

const joints=`
  // Stagger the short joints. Filter both the groove and its sunlit edge.
  vec2 p=tiles*vec2(10.,15.);
  p.x+=.5*mod(floor(p.y),2.);
  vec2 aa=clamp(fwidth(tiles)*vec2(10.,15.),.001,.49);
  vec2 fc=fract(p);
  vec2 gap=min(fc,1.-fc);
  vec2 weight=1.-smoothstep(vec2(.06),vec2(.37),aa);
  vec2 seam=(1.-smoothstep(-aa*.37,vec2(.031)+aa*.54,gap))*weight;
  vec2 edge=(1.-smoothstep(-aa*.4,vec2(.026)+aa*.48,abs(fc-.034)))*weight;
  float tone=texture2D(grit,(floor(p)+.5)/512.).r-.5;
  outgoingLight*=1.+tone*.39*min(weight.x,weight.y)
              -.34*max(seam.x,seam.y)+.14*max(edge.x,edge.y);
`

const tactile=`
  // Four raised ribs on each tactile tile. The line needs to stay a
  // continuous gold trail when the individual ribs become subpixel.
  vec2 fw=fwidth(tiles);
  float u=fract(tiles.x*4.);
  float v=abs(fract(tiles.y)-.5);
  float k=abs(u-.5)+max(0.,v-.443)*4.;
  float close=1.-smoothstep(.015,.065,fw.x);
  float rib=(1.-smoothstep(.188,.273,k))*close;
  float border=smoothstep(.474,.499,v)*(1.-smoothstep(.02,.3,fw.y));
  outgoingLight*=1.+rib*(.22+.32*(.5-u))-.24*border
              -.23*smoothstep(.57,.81,u)*(1.-smoothstep(.81,.9,u))*close;
`

const warning=`
  // Domed studs at kerbs. Fade the individual dots at a distance.
  vec2 disk=fract(tiles*5.)-.5;
  vec2 aa=fwidth(tiles);
  float nearView=1.-smoothstep(.028,.12,max(aa.x,aa.y));
  float dome=1.-smoothstep(.16,.272,length(disk));
  outgoingLight*=1.+nearView*(dome*(.31-.97*disk.x-.74*disk.y)
              -.33*smoothstep(.14,.29,length(disk))*(1.-smoothstep(.23,.35,length(disk-.052))));
  vec2 seam=abs(fract(tiles)-.5);
  outgoingLight*=1.-.17*smoothstep(.46,.5,max(seam.x,seam.y));
`

const asphalt=`
  float x=abs(tiles.x);
  float tire=abs(abs(x-1.88)-.745);
  float wear=smoothstep(.54,.98,x)*(1.-smoothstep(2.8,3.56,x));
  outgoingLight*=1.02-.125*(1.-smoothstep(.07,.59,tire))*wear
                  +.055*(1.-wear)+.1*(texture2D(grit,spot*.082).r-.5);
`

const panels=`
  // A one-centimetre cladding joint often covers a fraction of a pixel.
  // Integrate the stripe across that pixel instead of sampling its centre.
  vec2 pixel=max(fwidth(tiles),vec2(.0001));
  vec2 gap=abs(fract(tiles+.5)-.5);
  vec2 halfJoint=vec2(.005,.0058);
  vec2 coverage=clamp((halfJoint-gap)/pixel+.5,0.,1.)
               -clamp((-halfJoint-gap)/pixel+.5,0.,1.);
  coverage*=1.-smoothstep(vec2(.17),vec2(.5),pixel);
  outgoingLight*=1.-max(.51*coverage.x,.43*coverage.y);
`

export function pavingMaterials(basic) {
  const grit=aggregate()
  function finish(extra='',gain=.47) {
    const mat=basic({})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.grit={value:grit}
      const v='varying vec2 spot,tiles;\n'
      shader.vertexShader=v+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // Wall faces on the planters and the basin need a vertical axis.
        spot=abs(normal.y)>.54?position.xz:vec2(dot(position.xz,vec2(-normal.z,normal.x)),position.y);
        tiles=uv;`)
      shader.fragmentShader=v+'uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float grain=texture2D(grit,spot*.279).r-.5;
        outgoingLight*=1.+grain*${gain};
        ${extra}
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>extra+gain
    return mat
  }
  return {road:finish(), panel:finish(panels,.067), paving:finish(joints), tactile:finish(tactile),
    warning:finish(warning), asphalt:finish(asphalt,.73)}
}
