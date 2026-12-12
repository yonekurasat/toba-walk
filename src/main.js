import { buildDistrict } from './district.js'
import { contactShadows } from './contact.js'
import { display } from './render.js'
import { makeStage, landscape } from './scene.js'
import { Builder, loadArt } from './model.js'
import { Collision } from './geo.js'
import { Walk } from './walk.js'
import { controls } from './ui.js'
import { visitorBoard } from './maps.js'
import { buildTraffic } from './traffic.js'
import { passersBy } from './visitors.js'

const view=document.querySelector('#view')
export let app

async function getData(file,type) {
  const response=await fetch('data/'+file)
  if(!response.ok) throw new Error('Could not load '+file)
  return response[type]()
}

async function start() {
  const stage=makeStage(view)
  const {renderer,camera,scene}=stage
  const [map,terrain,art]=await Promise.all([
    getData('toba.json','json'),getData('terrain.bin','arrayBuffer'),loadArt(renderer),
    document.fonts.load('750 60px Outfit'),document.fonts.load('750 60px TobaJP','鳥羽駅')
  ])
  const output=display(stage,art)
  const collision=new Collision(map)
  const walk=new Walk(map,collision)
  art.setBoard(visitorBoard(map,walk))
  walk.setAspect(camera.aspect)
  const land=new Builder(art,null,710)
  const animateWater=landscape(stage,art,land,map,terrain)
  land.place(scene,false)
  const animateDistrict=buildDistrict(stage,art,map,collision)
  contactShadows(art,collision)
  const traffic=buildTraffic(stage,art,map,collision)
  const pedestrians=passersBy(stage,art,collision,walk.path)
  const ui=controls(walk,map,()=>{
    output.resize()
    walk.setAspect(camera.aspect)
  })
  app={map,stage,walk,collision,art,output,traffic,pedestrians}
  let last=0,time=0,paused=false,retry
  const load=document.querySelector('#load span')
  const pauseGraphics=()=>{
    if(paused)return
    paused=true
    if(document.pointerLockElement===view)document.exitPointerLock()
    ui.clear()
    view.inert=true
    load.textContent='Restoring the 3D view…'
    document.body.classList.add('loading')
    retry=setTimeout(()=>{
      document.body.classList.add('failed')
      load.textContent='The 3D view is unavailable. Please reload the page.'
    },12000)
  }
  view.addEventListener('webglcontextlost',pauseGraphics)
  view.addEventListener('webglcontextrestored',()=>{
    clearTimeout(retry)
    last=0
    paused=false
    view.inert=false
    document.body.classList.remove('loading','failed')
  })
  document.addEventListener('visibilitychange',()=>{last=0})
  function frame(now) {
    const dt=last?Math.max(0,Math.min(.25,(now-last)*.001)):0
    last=now
    if (!paused && !document.hidden && !ui.modal()) {
      time+=dt
      const steps=Math.max(1,Math.ceil(dt*40))
      for(let j=0;j<steps;j++){
        traffic.step(dt/steps,walk.pos)
        pedestrians.step(dt/steps,walk.pos)
        walk.step(dt/steps)
      }
      const active=walk.guide || walk.speed>.02 || walk.lookTime>2.36
      if(output.ready(active)) {
        walk.apply(camera)
        stage.lighting(...walk.pos)
        animateWater(time)
        animateDistrict(time)
        pedestrians.draw()
        output.draw(active)
      }
      ui.hud(time,dt,camera)
    }
    requestAnimationFrame(frame)
  }
  if(renderer.getContext().isContextLost())pauseGraphics()
  frame(performance.now())
  if(!paused)document.body.classList.remove('loading')
}

start().catch(error=>{
  console.error(error)
  document.body.classList.add('failed')
  document.querySelector('#load span').textContent=view.getContext('webgl2')
    ? 'Toba could not load. Please reload the page.'
    : 'This walk needs WebGL 2.\nEnable hardware acceleration or try a different browser.'
})
