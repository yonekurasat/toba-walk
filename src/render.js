import * as T from '../vendor/three.module.js'

export function softwareWebGL() {
  // The canvas multisampling mode cannot be changed after context creation.
  // Probe locally so a software implementation can use a cheaper back buffer.
  const test=document.createElement('canvas')
  const gl=test.getContext('webgl2',{powerPreference:'high-performance'})
  if(!gl)return false
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const result=!!info && /swiftshader|llvmpipe|softpipe|software rasterizer|basic render/i
    .test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return result
}

// Software WebGL can enqueue several seconds of stale camera poses.
// Bound that queue, with a single-sample moving image and
// the full multisampled image as soon as the camera settles.
export function display(stage,art) {
  const {renderer,scene,camera,software}=stage
  const gl=renderer.getContext()
  const target=software ? new T.WebGLRenderTarget(1,1,{samples:Math.min(4,renderer.capabilities.maxSamples)}) : null
  const copy=software ? new T.Mesh(new T.PlaneGeometry(2,2),
    new T.MeshBasicMaterial({map:target.texture,depthTest:false,depthWrite:false})) : null
  const flat=software ? new T.OrthographicCamera(-1,1,1,-1,0,2) : null
  if(software){
    target.texture.colorSpace=T.SRGBColorSpace
    copy.position.z=-1
    renderer.info.autoReset=false
  }

  const pending=[]
  // Restored contexts cannot reuse fences or cached shadow depths from
  // the old context. Three.js re-uploads the CPU-side mesh and texture data.
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    pending.length=0
    renderer.shadowMap.needsUpdate=true
    resize()
  })
  const foliage=[art.mats.leaves,art.mats.grove,art.mats.forest]
  function coverage(msaa) {
    // Alpha-to-coverage only makes sense with multiple samples. Leaving it
    // on in a single-sample buffer produces sparkling white foliage edges.
    for(const material of foliage) if(material.alphaToCoverage!==msaa){
      material.alphaToCoverage=msaa
      material.needsUpdate=true
    }
  }
  coverage(software?target.samples>1:!!gl.getContextAttributes()?.antialias)
  let smaller=1,full=1,moving=false,pendingSize=false
  function resize() {
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    camera.aspect=w/h
    camera.fov=camera.aspect<.82 ? 78 : 63
    camera.updateProjectionMatrix()
    full=Math.min(devicePixelRatio,2,Math.sqrt(2600000/(w*h)))
    smaller=Math.min(full,Math.sqrt(214000/(w*h)))
    // Resizing the backing buffer clears the last visible frame. Keep it
    // on screen through a rotation, even while paused in the route map.
    pendingSize={w,h}
  }

  function ready(active) {
    // A second small frame can overlap the first one, avoiding a wasted
    // display interval at the end of each GPU job. Never queue large frames.
    while(pending.length && gl.clientWaitSync(pending[0],0,0)!==gl.TIMEOUT_EXPIRED)
      gl.deleteSync(pending.shift())
    return pending.length<(moving && active?2:1)
  }

  function draw(active) {
    if(software && moving!==active) {
      moving=active
      coverage(!moving && target.samples>1)
      if(!pendingSize)renderer.setPixelRatio(moving?smaller:full)
    }
    if(pendingSize){
      const {w,h}=pendingSize
      pendingSize=false
      renderer.setDrawingBufferSize(w,h,moving?smaller:full)
      if(software)target.setSize(Math.floor(w*full),Math.floor(h*full))
    }
    if(software)renderer.info.reset()
    if(software&&!moving)renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    if(software&&!moving) {
      renderer.setRenderTarget(null)
      renderer.render(copy,flat)
    }
    if(software) {
      const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      if(fence)pending.push(fence)
      gl.flush()
    }
  }
  resize()
  return {resize,ready,draw,software}
}
