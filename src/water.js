import * as T from '../vendor/three.module.js'

export const seaLevel = -2.4

// Keep a single 1 m per pixel silhouette of the harbour in world coordinates.
// The smaller mip levels act as blurred versions for reflected shade.
function shoreline(map) {
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=2048
  const ctx=sheet.getContext('2d',{alpha:false})
  ctx.translate(0,768)
  ctx.fillStyle='white'
  function draw(points) {
    ctx.beginPath()
    for(const p of points)ctx.lineTo(...p)
    ctx.closePath()
    ctx.fill()
  }
  for(const island of map.land)draw(island)
  for(const [,kind,poly] of map.areas)if(kind==='pier')draw(poly)
  const texture=new T.CanvasTexture(sheet)
  texture.flipY=false
  return texture
}

const waveNoise=`
      float hash(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
    `

// Two directions of ripples, shallow teal, a haze band and narrow sun glints.
// The projection is world-anchored, so it stays still under camera motion.
export function bayWater(texture,dir,time,map) {
  const mat=new T.ShaderMaterial({
    uniforms:{coast:{value:shoreline(map)},sky:{value:texture},clock:time,lightDir:{value:dir}},
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform float clock;
      uniform sampler2D sky,coast;
      uniform vec3 lightDir;
      ${waveNoise}
      void main(){
        vec3 eye=normalize(cameraPosition-world);
        float d=length(cameraPosition-world);
        vec2 p=world.xz;
        float t=clock*.64;
        float swell=noise(p*.13+vec2(t*.22,t*.15));
        vec2 q=p*vec2(3.,.93)+swell*4.;
        float a=noise(q+vec2(t,-t*.12))-.5;
        float b=noise(q.yx*vec2(2.,.61)+vec2(t*.23,-t*.69))-.5;
        float c=noise(q*3.2-vec2(.63*t,.17*t))-.5;
        float detail=(1.-smoothstep(38.,150.,d));
        vec3 n=normalize(vec3((a+.75*b)*.22+c*.14*detail,1.,(b-.7*c*detail)*.16));
        vec3 ref=reflect(-eye,n);
        float r=clamp(dot(ref,lightDir),0.,1.);
        float light=smoothstep(.52,.94,dot(normalize(eye.xz),normalize(-lightDir.xz)));
        vec3 tint=mix(vec3(.002,.235,.34),vec3(.01,.53,.55),swell*.67+a*.24+b*.18);
        vec3 deep=mix(tint,vec3(.012,.22,.42),smoothstep(12.,94.,d)*.75);
        vec3 cloud=texture2D(sky,vec2(atan(ref.x,-ref.z)*.31831+.667,clamp(ref.y*.8,0.,.8))).rgb;
        float fresnel=pow(1.-max(0.,dot(n,eye)),3.);
        vec3 col=mix(deep,cloud*vec3(.35,.74,.98),fresnel*.48);
        // Project the wall behind the surface toward the eye. A small
        // normal-dependent offset breaks up the reflection into ripples.
        vec2 shore=p+vec2(0.,768.);
        vec2 scatter=n.xz*min(d,42.);
        float contact=textureLod(coast,(shore+n.xz*1.4)/2048.,1.22).r;
        float edge=textureLod(coast,(shore+scatter*.41)/2048.,3.45).r;
        vec2 shadow=shore-eye.xz*min(36.,.46*d)+scatter;
        float reflected=textureLod(coast,shadow/2048.,min(5.,1.+.028*d)).r;
        float dim=clamp(contact*1.14+edge*.66+reflected*.36,0.,1.);
        col=mix(col,vec3(.005,.064,.084),dim);
        col+=vec3(.04,.08,.09)*contact*(1.+b);
        float crest=smoothstep(.62,.89,a+.7*b+detail*c*.52+light*.25);
        col+=vec3(.81,.97,1.)*(.95*crest*detail+pow(r,160.)*1.78)*(1.-dim);
        col=mix(col,vec3(.51,.75,.89),1.-exp(-.00085*d));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  // A single bay-sized triangle can lose enough depth precision to
  // swallow the foam just above the surface at certain viewing angles.
  // Use short edges in the harbour and stretch only the outer sea.
  const grid=new T.PlaneGeometry(36,40,36,40)
  const axis=(value,limit)=>Math.abs(value)<=limit?value*64:
    Math.sign(value)*[1820,3650,8750][Math.abs(value)-limit-1]
  const points=grid.attributes.position
  for(let i=0;i<points.count;i++) {
    points.setXY(i,axis(points.getX(i),15),axis(points.getY(i),17))
  }
  const water=new T.Mesh(grid,mat)
  water.rotation.x=-Math.PI/2
  water.position.set(200,seaLevel,135)
  return water
}

// One instanced draw under the fleet. Keep this horizontal, independently
// of the swell that rocks each hull, and disturb it with world-space waves.
export function hullShadows(scene,boats) {
  const plane=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
  const clock={value:0}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1,
    uniforms:{clock},
    vertexShader:`
      varying vec2 world,local;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        world=p.xz;
        local=position.xz*vec2(1.41,2.25);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 world,local;
      uniform float clock;
      ${waveNoise}
      void main(){
        vec2 q=world*vec2(2.7,1.33);
        float a=noise(q+vec2(0.,clock*.5))-.5;
        float b=noise(q.yx*vec2(3.2,.6)-vec2(clock*.4,0.))-.5;
        vec2 p=abs(local+vec2(a*.09,(a+b)*.31));
        // A long straight run amidships, rounded stern and tapered bow.
        p.y+=smoothstep(.46,1.,local.x)*.56;
        vec2 edge=max(p-vec2(.75,.66),0.);
        float d=length(edge*vec2(1.65,1.));
        float alpha=1.-smoothstep(.32,1.16,d);
        alpha*=1.-smoothstep(1.04,1.4,p.x);
        vec3 col=vec3(.001,.045,.067);
        float wave=smoothstep(.47,.86,d)*smoothstep(.37,.8,a+b);
        col+=vec3(.48,.73,.79)*wave;
        gl_FragColor=vec4(col,.77*alpha);
        #include <colorspace_fragment>
      }`
  })
  const shade=new T.InstancedMesh(plane,material,boats.length)
  shade.name='Hull shadows'
  shade.frustumCulled=false
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const pose=new T.Object3D()
  scene.add(shade)
  return time=>{
    clock.value=time
    shade.count=0
    for(const boat of boats) {
      if(!boat.visible)continue
      const {length,beam}=boat.userData
      pose.position.set(boat.position.x,seaLevel+.025,boat.position.z)
      pose.rotation.y=boat.rotation.y
      pose.scale.set(length*.705,1,beam*1.125).multiplyScalar(boat.scale.x)
      pose.updateMatrix()
      shade.setMatrixAt(shade.count++,pose.matrix)
    }
    shade.instanceMatrix.needsUpdate=true
  }
}

// Sample how the boat came into the berth, including its bends. One thin
// surface strip per visible launch replaces a spray attached to the stern.
export function boatWakes(scene,path,count) {
  const steps=26, strip=2*(steps+1)
  const positions=new T.BufferAttribute(new Float32Array(count*strip*3),3)
  positions.setUsage(T.DynamicDrawUsage)
  const coords=[],indices=[]
  for(let k=0;k<count;k++) {
    for(let i=0;i<=steps;i++) {
      const s=i/steps
      coords.push(-1,s,1,s)
      const n=k*strip+2*i
      if(i<steps)indices.push(n,n+2,n+1,n+2,n+3,n+1)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',positions)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  const strength=new T.BufferAttribute(new Float32Array(count*strip),1)
  strength.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('strength',strength)
  const clock={value:0}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    polygonOffset:true,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 widthAge,water;
      attribute float strength;
      varying float power;
      void main(){
        power=strength;
        widthAge=uv;
        water=position.xz;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 widthAge,water;
      varying float power;
      uniform float clock;
      ${waveNoise}
      void main(){
        float age=widthAge.y;
        float a=noise(water*1.04+vec2(clock*.18,0.));
        float b=noise(water*3.6-vec2(clock*.32,0.));
        float u=abs(widthAge.x)+.31*(a-.5)+.12*(b-.5);
        float crests=1.-smoothstep(.01,.18,abs(u-.68));
        float churn=(1.-smoothstep(.05,.71,u))*(1.-smoothstep(.01,.62,age));
        float alpha=(crests*.87+churn)*smoothstep(.46,1.38,a+b)
                    *smoothstep(.0,.047,age)*(1.-smoothstep(.18,1.,age));
        gl_FragColor=vec4(.82,1.,.96,alpha*power);
        #include <colorspace_fragment>
      }`
  })
  const foam=new T.Mesh(geometry,material)
  foam.name='Launch wakes'
  foam.frustumCulled=false
  foam.renderOrder=2
  scene.add(foam)
  return (time,motions)=>{
    clock.value=time
    let n=0
    for(const {s,speed} of motions) {
      for(let i=0;i<=steps;i++) {
        const age=i/steps
        const behind=(s-8.6-12*speed*age+path.length)%path.length
        const radius=3.42+2.65*speed*age
        for(const side of [-1,1]) {
          const [x,z]=path.point(behind,side*radius)
          strength.setX(n,speed/4.55)
          positions.setXYZ(n++,x,seaLevel+.042,z)
        }
      }
    }
    positions.needsUpdate=true
    strength.needsUpdate=true
    geometry.setDrawRange(0,motions.length*steps*6)
  }
}
