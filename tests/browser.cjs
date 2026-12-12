/** Optional integration checks. Run against an existing server with Playwright installed. */
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {mkdirSync}=require('node:fs')
const {join}=require('node:path')

const url='http://127.0.0.1:8009/'
const out=process.env.TOBA_SCREENSHOTS
const errors=[]
const wait=(page,check,arg)=>page.waitForFunction(check,arg,{timeout:12000})
const capture=async(page,name)=>{
  if(!out)return
  mkdirSync(out,{recursive:true})
  await page.waitForTimeout(900)
  await page.screenshot({path:join(out,name+'.png')})
}
async function start(browser,touch,init) {
  const page=await browser.newPage({
    viewport:touch?{width:390,height:844}:{width:1152,height:648},
    hasTouch:touch,isMobile:touch
  })
  page.on('pageerror',e=>errors.push(e.toString()))
  page.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url())})
  page.on('request',r=>{
    if(r.url().startsWith('http')&&!r.url().startsWith(url))errors.push('Remote asset '+r.url())
  })
  page.on('console',m=>{
    if(m.type()==='error'||/WebGL: INVALID_/.test(m.text()))errors.push(m.text())
  })
  if(init)await page.addInitScript(init)
  await page.goto(url)
  await page.waitForFunction(()=>!document.body.classList.contains('loading'),null,{timeout:45000})
  await page.evaluate(async()=>{
    window.app=(await import('/src/main.js')).app
    window.walk=app.walk
  })
  assert.equal(await page.title(),'Toba Walk · 鳥羽 — Mie, Japan')
  assert.ok(await page.evaluate(()=>app.stage.renderer.info.render.triangles>10000))
  assert.equal(await page.textContent('h1'),'Toba Station')
  assert.equal(await page.textContent('#waypoint strong'),'103 m')
  return page
}

async function mapPin(p,index,touch) {
  // Observe the positions of the painted digits without reimplementing the
  // map projection. Click those canvas coordinates through real browser input.
  const map=p.locator('#map')
  await map.evaluate(el=>{
    const ctx=el.getContext('2d')
    el.pins={}
    ctx.fillText=function(label,x,y,...rest){
      if(/^[1-7]$/.test(label))el.pins[label]={
        x:x*el.clientWidth/el.width,y:y*el.clientHeight/el.height
      }
      return CanvasRenderingContext2D.prototype.fillText.call(this,label,x,y,...rest)
    }
  })
  if(touch)await p.tap('#mini')
  else await p.keyboard.press('m')
  await map.waitFor()
  const pins=await map.evaluate(el=>{
    delete el.getContext('2d').fillText
    return el.pins
  })
  assert.equal(Object.keys(pins).length,7)
  const position=pins[index+1]
  if(touch)await map.tap({position})
  else await map.click({position})
  await wait(p,i=>walk.here.i===i && !document.querySelector('#atlas').open,index)
}

async function graphicsReset(p) {
  await p.keyboard.press('g')
  await wait(p,()=>walk.progress>2)
  await p.evaluate(()=>{
    window.ext=app.stage.renderer.getContext().getExtension('WEBGL_lose_context')
    ext.loseContext()
  })
  await wait(p,()=>document.querySelector('#view').inert && document.body.classList.contains('loading'))
  const x=await p.evaluate(()=>walk.progress)
  await p.waitForTimeout(320)
  assert.equal(await p.evaluate(()=>walk.progress),x)
  await p.evaluate(()=>ext.restoreContext())
  await wait(p,s=>walk.progress>s+1 && !document.querySelector('#view').inert && !document.body.classList.contains('loading'),x)
  await p.keyboard.press('r')
  await wait(p,()=>app.stage.camera.position.x===54.5 && !app.stage.renderer.shadowMap.needsUpdate)
  assert.equal(await p.evaluate(()=>app.stage.renderer.getContext().getError()),0)
  await capture(p,'recovered')
  console.log('WebGL context loss, pause and restoration passed')
}

async function graphicsFallbacks(browser) {
  // Simulate browsers which withhold the renderer name. This exercises
  // the direct rendering path, including on a software-only test machine.
  const p=await start(browser,false,()=>{
    const proto=WebGL2RenderingContext.prototype,orig=proto.getExtension
    proto.getExtension=function(name){
      return name==='WEBGL_debug_renderer_info'?null:orig.call(this,name)
    }
  })
  assert.equal(await p.evaluate(()=>app.stage.software),false)
  await capture(p,'direct')
  await p.keyboard.press('g')
  await wait(p,()=>walk.progress>1)
  await p.close()
  const unavailable=await browser.newPage({viewport:{width:360,height:640}})
  unavailable.on('pageerror',e=>errors.push(e.toString()))
  await unavailable.addInitScript(()=>{
    const proto=HTMLCanvasElement.prototype,orig=proto.getContext
    proto.getContext=function(type,...args){
      return type==='webgl2'?null:orig.call(this,type,...args)
    }
  })
  await unavailable.goto(url)
  await unavailable.locator('body.failed #load').waitFor()
  assert.match(await unavailable.textContent('#load'),/WebGL 2/)
  assert.equal(await unavailable.isVisible('#guide'),false)
  await capture(unavailable,'webgl-required')
  await unavailable.close()
  console.log('Direct rendering, hidden device name and WebGL-unavailable message passed')
}
async function desktop(browser) {
  const p=await start(browser,false)
  const key=k=>p.keyboard.press(k)
  const click=q=>p.locator(q).click()
  await capture(p,'station')
  await key('h')
  assert.equal(await p.isVisible('#guide'),false)
  await key('Escape')
  await click('#help')
  await p.locator('#manual[open]').waitFor()
  await capture(p,'controls')
  await key('Escape')
  await click('#audio')
  await p.waitForSelector('#audio[aria-pressed=true]')
  await click('#audio')
  await p.waitForSelector('#audio[aria-pressed=false]')
  if(await p.evaluate(()=>document.fullscreenEnabled)){
    await key('f')
    await wait(p,()=>!!document.fullscreenElement)
    await click('#fullscreen')
    await wait(p,()=>!document.fullscreenElement)
  }
  console.log('Controls, audio, full screen and HUD passed')

  const initialYaw=await p.evaluate(()=>walk.yaw)
  await p.mouse.move(350,230)
  await p.mouse.down()
  await p.mouse.move(510,220,{steps:6})
  await p.mouse.up()
  await wait(p,y=>walk.yaw>y+.45,initialYaw)
  assert.equal(await p.evaluate(()=>!!document.pointerLockElement),false)
  const yaw=await p.evaluate(()=>walk.yaw)
  await p.evaluate(()=>{
    window.lockReady=false
    document.addEventListener('pointerlockchange',()=>{window.lockReady=true},{once:true})
  })
  await p.mouse.click(500,320)
  await wait(p,()=>window.lockReady && document.pointerLockElement===document.querySelector('#view'))
  assert.ok(Math.abs(await p.evaluate(()=>walk.yaw)-yaw)<.01)
  // CDP only emits absolute mouse positions. Once capture is active Chromium
  // cancels each of those deltas by moving its headless cursor back to zero.
  await p.evaluate(()=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:70})))
  await wait(p,y=>Math.abs(walk.yaw-y)>.02,yaw)
  await key('m')
  await wait(p,()=>document.querySelector('#atlas').open&&!document.pointerLockElement)
  await capture(p,'map')
  assert.equal(await p.locator('#locations button').count(),7)
  await key('m')
  await p.evaluate(()=>{
    document.querySelector('#view').requestPointerLock=()=>Promise.reject(new Error('blocked'))
  })
  await p.mouse.click(470,310)
  await wait(p,()=>document.querySelector('#notice').textContent==='Drag to look around')
  await p.evaluate(()=>{delete document.querySelector('#view').requestPointerLock})
  console.log('Drag, pointer lock, release for map and denied-lock fallback passed')

  await key('r')
  await p.keyboard.down('ArrowRight')
  await wait(p,()=>walk.yaw>-.27)
  await p.keyboard.up('ArrowRight')
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await wait(p,()=>walk.speed>4 && Math.hypot(walk.pos[0]-54.5,walk.pos[1]-15.35)>1)
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await key('r')
  await click('#guide')
  await wait(p,()=>walk.progress>2 && walk.guide)
  await key('m')
  const point=await p.evaluate(()=>walk.progress)
  await p.waitForTimeout(300)
  assert.equal(await p.evaluate(()=>walk.progress),point)
  await key('Escape')
  await wait(p,x=>walk.progress>x+.5,point)
  await key('g')
  await wait(p,()=>!walk.guide)
  await key('g')
  await p.keyboard.down('d')
  await wait(p,()=>!walk.guide && walk.speed>0)
  await p.keyboard.up('d')
  await key('r')
  assert.deepEqual(await p.evaluate(()=>walk.pos),[54.5,15.35])
  console.log('Arrow keys, running, guide pause, takeover and restart passed')

  for(const i of [1,2,3,4,5,6,0]){
    await click('#mini')
    await p.locator('#locations button').nth(i).click()
    await wait(p,n=>walk.here.i===n && document.querySelector('h1').textContent===walk.here.name,i)
    await capture(p,['reset','fountain','promenade','pearl','aquarium','ise','marine'][i])
  }
  await key('?')
  await click('#home')
  await wait(p,()=>!document.querySelector('#manual').open)
  await mapPin(p,6,false)
  await mapPin(p,0,false)
  console.log('All seven map destinations and canvas pin selection passed')
  await p.setViewportSize({width:804,height:493})
  await wait(p,()=>document.querySelector('#view').width===804)
  assert.equal(await p.isVisible('#legend'),true)
  const hints=await p.locator('#legend').boundingBox()
  const guide=await p.locator('#guide').boundingBox()
  assert.ok(hints.x+hints.width+8<guide.x)
  await key('?')
  assert.ok(await p.locator('#manual').evaluate(el=>el.open && el.clientHeight===el.scrollHeight))
  await key('Escape')
  await mapPin(p,5,false)
  await key('r')
  await p.setViewportSize({width:1152,height:648})
  await wait(p,()=>document.querySelector('#view').width===1152)
  console.log('Small desktop keyboard strip, help panel and route map passed')
  await graphicsReset(p)
  await p.close()
}

async function mobile(browser) {
  const p=await start(browser,true)
  const cdp=await p.context().newCDPSession(p)
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const {x,y,width,height}=await p.locator('#stick').boundingBox()
  const joy={id:1,x:x+width/2,y:y+height/2}
  const forward={...joy,y:joy.y-48},look={id:2,x:230,y:310}
  await capture(p,'phone')
  await touch('touchStart',joy)
  await touch('touchMove',forward)
  await touch('touchStart',forward,look)
  await touch('touchMove',forward,{...look,x:326,y:280})
  await wait(p,()=>walk.touch[1]<-.85 && walk.speed>3 && walk.yaw>-.56)
  await touch('touchEnd')
  await wait(p,()=>walk.touch[1]===0 && walk.speed===0)
  assert.equal(await p.evaluate(()=>!!document.pointerLockElement),false)
  await touch('touchStart',forward)
  await wait(p,()=>walk.speed>2)
  await touch('touchCancel')
  await wait(p,()=>walk.touch[1]===0 && walk.speed===0)
  console.log('Two-finger look and movement, lift and cancellation passed')
  await p.tap('#mini')
  await capture(p,'phone-map')
  await p.locator('#locations button').nth(4).tap()
  await wait(p,()=>walk.arrived && document.querySelector('#guide').textContent==='Back to station')
  await capture(p,'phone-aquarium')
  await p.tap('#guide')
  await wait(p,()=>walk.here.i===0)
  await mapPin(p,2,true)
  await mapPin(p,0,true)
  await p.tap('#mini')
  await p.locator('#atlas[open]').waitFor()
  const portraitSize=await p.evaluate(()=>document.querySelector('#view').width)
  await p.setViewportSize({width:844,height:390})
  await wait(p,()=>Math.abs(walk.yaw+32*Math.PI/180)<.01 && app.stage.camera.aspect>2)
  // There is no new frame while the map is open. Resizing the back
  // buffer at this point would wipe out the 3D view behind the dialog.
  assert.equal(await p.evaluate(()=>document.querySelector('#view').width),portraitSize)
  await p.tap('#atlas .close')
  await wait(p,()=>document.querySelector('#view').width===844)
  await capture(p,'landscape')
  await p.tap('#guide')
  await wait(p,()=>walk.guide && walk.progress>1)
  await p.tap('#guide')
  await wait(p,()=>!walk.guide)
  console.log('Touch destinations, screen rotation and guide buttons passed')
  await p.close()
}

// Exercise the complete walking controller with the guide off. Read the
// displayed arrow and feed relative mouse deltas to the locked pointer.
// Neither the player's position nor the camera is assigned by the test.
async function manualWalk(browser) {
  const p=await start(browser,false)
  await p.mouse.click(433,343)
  await wait(p,()=>document.pointerLockElement===document.querySelector('#view'))
  const startTime=Date.now()
  await p.evaluate(()=>{
    const marker=document.querySelector('#waypoint svg')
    const turn=(dx,dy=0)=>document.dispatchEvent(new MouseEvent('mousemove',{
      movementX:Math.round(dx/.0023),movementY:Math.round(dy/.0023)
    }))
    window.steering={facing:false,guide:false,offCourse:0,done:false}
    const state=window.steering
    turn(0,.17)
    let last=0
    function steer(t){
      state.guide||=walk.guide
      state.offCourse=Math.max(state.offCourse,walk.nearest.distance)
      if(walk.arrived){
        // Release on the same browser frame as the arrival cue, even if a
        // screenshot or slow connection delays the next Playwright command.
        document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}))
        state.done=true
        return
      }
      if(t-last>75){
        const angle=parseFloat(marker.style.transform.slice('rotate('.length))
        if(Math.abs(angle)<.08)state.facing=true
        turn(Math.min(.28,Math.max(-.28,angle)))
        last=t
      }
      requestAnimationFrame(steer)
    }
    requestAnimationFrame(steer)
  })
  await wait(p,()=>steering.facing)
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  for(const s of [75,115,222,310,411,485,594,690,758]){
    try{
      await p.waitForFunction(x=>walk.progress>=x,s,{timeout:40000})
    }catch(e){
      console.error('Before checkpoint',s,await p.evaluate(()=>({
        ...steering,progress:walk.progress,keys:[...walk.keys],pos:walk.pos,yaw:walk.yaw,
        speed:walk.speed,direction:walk.direction(),locked:!!document.pointerLockElement,
        nearby:walk.collision.blocked(walk.pos,.45)
      })))
      await capture(p,'manual-paused')
      throw e
    }
    const state=await p.evaluate(()=>[walk.progress,walk.here.name,walk.collision.blocked(walk.pos)])
    console.log(Math.round((Date.now()-startTime)/1000)+' s',Math.floor(state[0])+' m',state[1])
    assert.equal(state[2],null)
    if(s===222||s===485||s===690)await capture(p,'manual-'+s)
  }
  await wait(p,()=>steering.done && !walk.keys.has('KeyW') && walk.speed===0)
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  const info=await p.evaluate(()=>({...steering,distance:walk.progress,arrived:walk.arrived,
    stopDistance:Math.hypot(...walk.pos.map((x,i)=>x-walk.stops[4].point[i]))}))
  assert.ok(info.arrived && info.distance>773 && info.offCourse<1.5 && info.stopDistance<=6,JSON.stringify(info))
  assert.equal(info.guide,false)
  assert.equal(await p.textContent('#notice'),'You reached Toba Aquarium')
  await capture(p,'manual-arrival')
  await p.keyboard.press('r')
  await wait(p,()=>walk.here.i===0 && !walk.arrived)
  console.log('Full keyboard and pointer walk passed',info)
  await p.close()
}

async function fullWalk(browser,touch) {
  const p=await start(browser,touch)
  const startTime=Date.now()
  if(touch)await p.tap('#guide')
  else {
    await p.keyboard.press('g')
    await p.keyboard.down('Shift')
  }
  for(const goal of [16,65,100,152,230,360,462,529,616,703,759,780]){
    await p.waitForFunction(s=>walk.progress>=s || !walk.guide,goal,{timeout:65000})
    const state=await p.evaluate(()=>({
      distance:walk.progress,name:walk.here.name,blocked:walk.collision.blocked(walk.pos),
      active:walk.guide||walk.arrived
    }))
    console.log(Math.round((Date.now()-startTime)/1000)+' s', Math.floor(state.distance)+' m',state.name)
    assert.equal(state.blocked,null)
    assert.ok(state.active && state.distance>=goal)
    if(goal===230){
      await wait(p,()=>document.querySelector('#island.visible'))
      const label=await p.locator('#island').boundingBox()
      const {width,height}=p.viewportSize()
      assert.ok(label && label.x>0 && label.x+label.width<width && label.y>50 && label.y<height*.5)
      assert.equal(await p.locator('#waypoint').evaluate(el=>el.classList.contains('sightseeing')),true)
    }
    if(goal===360)assert.equal(await p.isVisible('#island'),false)
    if(out && goal<780)await capture(p,'guide-'+goal)
  }
  await wait(p,()=>walk.arrived && !walk.guide)
  if(!touch)await p.keyboard.up('Shift')
  assert.equal(await p.textContent('#notice'),'You reached Toba Aquarium')
  assert.equal(await p.textContent('#guide'),'Back to station')
  await capture(p,'arrival')
  if(touch)await p.tap('#guide')
  else await p.click('#guide')
  await wait(p,()=>walk.here.i===0 && !walk.arrived && walk.progress===0)
  assert.equal(await p.textContent('#notice'),'')
  await p.close()
  console.log('Real-time guided walk, arrival and return passed')
}

;(async()=>{
  const browser=await chromium.launch({
    // Use full Chrome in headless mode. During long pointer captures the
    // standalone headless shell can generate a flood of cursor warp events.
    executablePath:process.env.CHROMIUM_EXECUTABLE||chromium.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
      '--disable-dev-shm-usage','--ignore-gpu-blocklist','--enable-webgl','--disable-gpu-watchdog']
  })
  try{
    if(process.env.TOBA_FULL_WALK==='manual')await manualWalk(browser)
    else if(process.env.TOBA_FULL_WALK)await fullWalk(browser,process.env.TOBA_FULL_WALK==='touch')
    else {
      await desktop(browser)
      await mobile(browser)
      await graphicsFallbacks(browser)
    }
    assert.deepEqual(errors,[])
  } finally {
    if(errors.length)console.error(errors)
    await browser.close()
  }
})().catch(e=>{console.error(e);process.exitCode=1})
