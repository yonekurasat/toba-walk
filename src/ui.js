import { Vector3 } from '../vendor/three.module.js'
import { clamp } from './geo.js'
import { routeMaps } from './maps.js'
import { Soundscape } from './audio.js'

const $=id=>document.querySelector(id)
const icon=(parent,name)=>parent.querySelector('use').setAttribute('href','#'+name)
const text=(el,value)=>{ if(el.textContent!==value)el.textContent=value }

export function controls(walk,map,resize) {
  const canvas=$('#view'),atlas=$('#atlas'),manual=$('#manual')
  const guide=$('#guide'),waypoint=$('#waypoint'),stick=$('#stick')
  const audio=$('#audio'), full=$('#fullscreen')
  const sound=new Soundscape()
  const maps=routeMaps(map,walk,jump)
  let timeout
  walk.notify=message=>{
    clearTimeout(timeout)
    if(!message) {
      $('#notice').classList.remove('show')
      text($('#notice'),'')
      return
    }
    text($('#notice'),message)
    $('#notice').classList.add('show')
    timeout=setTimeout(()=>$('#notice').classList.remove('show'),2600)
  }

  const modal=()=>atlas.open||manual.open
  const release=()=>{
    if(document.pointerLockElement) document.exitPointerLock()
  }
  const clearPointers=()=>{
    stick.firstElementChild.style.transform=''
    look=null;stride=null
  }
  const clear=()=>{
    walk.resetInput()
    clearPointers()
  }
  function open(panel) {
    release()
    clear()
    document.body.classList.remove('minimal')
    panel.showModal()
    if(panel===atlas) {
      maps.atlas()
      $('#locations').querySelectorAll('button').forEach((el,i)=>{
        const current=i===walk.here.i
        el.classList.toggle('current',current)
        if(current)el.setAttribute('aria-current','location')
        else el.removeAttribute('aria-current')
      })
    }
  }
  function jump(i){
    if(modal())(atlas.open?atlas:manual).close()
    clear()
    walk.jump(i)
    maps.mini(true)
  }
  for(const panel of [atlas,manual]) {
    panel.querySelector('.close').onclick=()=>panel.close()
    panel.addEventListener('click',e=>{
      const r=panel.getBoundingClientRect()
      if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()
    })
    panel.addEventListener('close',()=>canvas.focus({preventScroll:true}))
  }
  for(const {i,name,ja} of walk.stops) {
    const b=document.createElement('button')
    b.innerHTML='<span>'+(i+1)+'</span><span>'+name+'<small lang="ja">'+ja+'</small></span>'
    b.onclick=()=>jump(i)
    if(i>4)b.classList.add('detour')
    $('#locations').appendChild(b)
  }
  $('#length').textContent=Math.round(walk.path.length)+' m walk · 2 optional ferry stops'
  $('#home').onclick=()=>jump(0)
  $('#mini').onclick=()=>open(atlas)
  $('#help').onclick=()=>open(manual)
  guide.onclick=()=>{clearPointers();walk.toggle();canvas.focus({preventScroll:true})}
  audio.onclick=async()=>{
    try {
      const on=await sound.toggle()
      icon(audio,on?'sound':'mute')
      audio.setAttribute('aria-pressed',String(on))
      audio.ariaLabel=audio.title=on?'Mute sound':'Turn on sound'
    }catch {walk.notify('Audio is unavailable in this browser')}
  }
  const syncFull=()=>{
    const isFull=!!document.fullscreenElement
    icon(full,isFull?'shrink':'expand')
    full.ariaLabel=full.title=(isFull?'Exit full screen':'Full screen')+' (F)'
  }
  if(!document.fullscreenEnabled)full.style.display='none'
  full.onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch { walk.notify('Full screen is unavailable in this view') }
  }
  document.addEventListener('fullscreenchange',syncFull)
  document.addEventListener('keydown',e=>{
    if(canvas.inert||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
    if(modal()){
      if(e.code==='KeyM' && atlas.open)atlas.close()
      if(e.code==='Slash' && manual.open)manual.close()
      return
    }
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      walk.keys.add(e.code)
      e.preventDefault()
    } else if(e.code==='KeyM')open(atlas)
    else if(e.code==='Slash')open(manual)
    else if(e.code==='KeyG')guide.click()
    else if(e.code==='KeyF')full.click()
    else if(e.code==='KeyR')jump(0)
    else if(e.code==='KeyH')document.body.classList.toggle('minimal')
    else if(e.code==='Escape')document.body.classList.remove('minimal')
  })
  document.addEventListener('keyup',e=>walk.keys.delete(e.code))
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',()=>{
    clear()
    if(sound.enabled){
      if(document.hidden)sound.ac.suspend()
      else sound.ac.resume()
    }
  })
  window.addEventListener('resize',()=>{resize(); if(atlas.open)maps.atlas()})

  let look=null,stride=null,lockPending=false
  function noLock(){
    if(lockPending)walk.notify('Drag to look around')
    lockPending=false
  }
  document.addEventListener('pointerlockerror',noLock)
  document.addEventListener('pointerlockchange',()=>{
    look=null
    lockPending=false
    if(!document.pointerLockElement){
      walk.keys.clear()
      document.body.classList.remove('minimal')
    }
  })
  document.addEventListener('mousemove',e=>{
    // Some browsers emit a cursor recentring delta before pointerlockchange.
    // It must not turn the player's head when they click to take control.
    if(lockPending||document.pointerLockElement!==canvas||modal())return
    if(e.movementX||e.movementY)walk.look(e.movementX*.0023,-e.movementY*.0023)
  })
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||look||document.pointerLockElement||modal())return
    canvas.setPointerCapture(e.pointerId)
    look={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!look||look.id!==e.pointerId||document.pointerLockElement)return
    const dx=e.clientX-look.x,dy=e.clientY-look.y
    look.dist+=Math.hypot(dx,dy)
    look.x=e.clientX;look.y=e.clientY
    const gain=e.pointerType==='mouse'?.004:.005
    if(dx||dy)walk.look(dx*gain,-dy*gain)
  })
  canvas.addEventListener('pointerup',e=>{
    if(!look || look.id!==e.pointerId) return
    const click=look.dist<4 && e.pointerType==='mouse'
    look=null
    if(click && document.pointerLockElement!==canvas) {
      lockPending=true
      try {canvas.requestPointerLock()?.catch(noLock)}catch{noLock()}
    }
  })
  canvas.addEventListener('lostpointercapture',()=>{look=null})
  function joystick(e) {
    if(e.pointerId!==stride)return
    const r=stick.getBoundingClientRect(),range=r.width*.36
    let x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
    const len=Math.max(1,Math.hypot(x,y)/range)
    x/=len;y/=len
    stick.firstElementChild.style.transform='translate('+x+'px,'+y+'px)'
    walk.touch=Math.hypot(x,y)<4?[0,0]:[x/range,y/range]
  }
  stick.addEventListener('pointerdown',e=>{
    stick.setPointerCapture(e.pointerId)
    stride=e.pointerId;joystick(e)
  })
  stick.addEventListener('pointermove',joystick)
  stick.addEventListener('lostpointercapture',e=>{
    if(e.pointerId===stride) {
      stride=null
      walk.touch=[0,0]
      stick.firstElementChild.style.transform=''
    }
  })

  let lastStop=-1,lastMode='',lastPaint=0
  const arrow=waypoint.querySelector('svg'),title=waypoint.querySelector('b'),metres=waypoint.querySelector('strong')
  const island=$('#island'),summit=new Vector3().fromArray(map.sakatePeak),screen=new Vector3()
  function sightline(camera,markerX) {
    // Only the middle of the open deck has this uninterrupted view.
    // Project from the last painted camera, including the actual lens.
    const p=camera.position
    if(p.z<40||p.z>127||walk.nearest.distance>6||walk.here.i!==2)return false
    screen.copy(summit).project(camera)
    if(Math.abs(screen.z)>1)return false
    const x=(1+screen.x)*innerWidth/2,y=(1-screen.y)*innerHeight/2
    const border=Math.min(85,Math.max(56,innerWidth*.06))
    if(x<border||x>innerWidth-border||y<Math.max(120,innerHeight*.26)||y>innerHeight*.58)return false
    if(!walk.sightseeing && Math.abs(x-markerX)<waypoint.offsetWidth/2+border)return false
    island.style.left=x+'px'
    island.style.top=y+'px'
    return true
  }
  function hud(time,dt,camera) {
    sound.tick(walk,dt)
    if(walk.here.i!==lastStop){
      lastStop=walk.here.i
      text($('#location h1'),walk.here.name)
      text($('#location p'),walk.here.ja)
      waypoint.classList.toggle('raised',lastStop===3||lastStop===4)
    }
    const mode=walk.guide?'Pause walk':walk.arrived||lastStop>4?'Back to station':'Guided walk'
    if(lastMode!==mode) {
      lastMode=mode
      guide.classList.toggle('running',walk.guide)
      icon(guide,walk.guide?'pause':mode==='Guided walk'?'play':'restart')
      text(guide.querySelector('span'),mode)
      guide.title=mode+' (G)'
    }
    const {waypoint:name,d,angle}=walk.direction()
    const reached=walk.arrived
    waypoint.style.display=(lastStop>4 || reached)?'none':''
    waypoint.classList.toggle('sightseeing',walk.sightseeing)
    text(title,name)
    text(metres,d+' m')
    const edge=Math.max(.135,(waypoint.offsetWidth*.5+16)/innerWidth)
    const horizontal=clamp(.5+.46*angle,edge,1-edge)
    waypoint.style.left=(100*horizontal)+'%'
    arrow.style.transform='rotate('+clamp(angle,-Math.PI/2,Math.PI/2)+'rad)'
    island.classList.toggle('visible',sightline(camera,horizontal*innerWidth))
    if(time-lastPaint>.048) {maps.mini();lastPaint=time}
  }
  return {modal,hud,clear}
}
