import { clamp, rad, bearing, turn, lerp, distance, Path, rounded, mix } from './geo.js'

export const stopList = [
  // Landmark, Japanese caption, photo point, camera target, tilt.
  ['Toba Station','鳥羽駅',[54.5,15.35],[39,5],8],
  ['Dolphin Fountain','ドルフィン噴水',[141,1.26],[147.6,-8.95],2],
  ['Kamome Promenade','カモメの散歩道',[184,93],[212,111],-2],
  ['Pearl Island','ミキモト真珠島',[190,314],[198.6,353],10],
  ['Toba Aquarium','鳥羽水族館',[227.2,597.75],[241.65,590.31],24],
  ['Ise Bay Ferry','伊勢湾フェリー',[309,752],[332,737],16],
  ['Marine Terminal','鳥羽マリンターミナル',[198,-332],[181,-359],9],
]

// Yaw and elevation for a narrow portrait lens. Keep the entrance signage
// in frame without turning the player when they are already looking around.
const portraitViews=[[-49,11],[70,-1.5],[106,-2],[182,7],[87,16],[51,16],[-39,9]]
const glances=[
  // stop, approach, hold past stop, ease out, weight (distances in metres)
  [1,25,2,10,1],[2,42,4,39,1],[3,40,5,23,.72],[4,58,0,0,1]
]

export class Walk {
  constructor(map,collision) {
    this.path=new Path(rounded(map.route))
    this.collision=collision
    this.stops=stopList.map(([name,ja,point,target,tilt],i)=>{
      const n=this.path.nearest(point)
      return {name,ja,i,point:i<5?n.point:point,s:i===4?this.path.length:n.s,
        target,tilt:rad(tilt)}
    })
    this.speed=0
    this.head=0
    this.guide=false
    this.reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
    this.keys=new Set()
    this.touch=[0,0]
    this.portrait=0
    this.notify=()=>{}
    this.jump(0)
  }
  resetInput(keepShift=false) {
    this.touch=[0,0]
    for(const key of this.keys)if(!keepShift || !key.startsWith('Shift'))this.keys.delete(key)
    this.speed=0
    this.vx=this.vz=0
  }
  jump(i) {
    this.resetInput()
    this.notify('')
    const stop=this.stops[i]
    this.guide=false
    this.pos=i===1?[136.7,-5.4]:stop.point.slice()
    this.viewpoint=i
    this.frameStop()
    this.head=0
    this.arrived=i===4
    this.lookTime=0
    this.progress=stop.s
    this.updateLocation()
  }
  setAspect(aspect) {
    this.portrait=clamp((1.36-aspect)/.8,0,1)
    if(this.viewpoint!=null)this.frameStop()
  }
  frameStop() {
    const i=this.viewpoint,stop=this.stops[i]
    const yaw=i===0?rad(-32):bearing(this.pos,stop.target)
    this.yaw=turn(mix(yaw,rad(portraitViews[i][0]),this.portrait))
    this.pitch=mix(i===1?rad(-1.5):stop.tilt,rad(portraitViews[i][1]),this.portrait)
  }
  look(dx,dy) {
    this.viewpoint=null
    this.yaw=turn(this.yaw+dx)
    this.pitch=clamp(this.pitch+dy,-1.26,1.28)
    this.lookTime=2.6
  }
  updateLocation() {
    this.nearest=this.path.nearest(this.pos)
    if(!this.guide)this.progress=this.nearest.s
    const [x,z]=this.pos
    const s=this.progress
    if(this.arrived && distance(this.pos,this.path.point(this.path.length))>22) this.arrived=false
    if(!this.guide && !this.arrived && distance(this.pos,this.path.point(this.path.length))<6){
      this.arrived=true
      this.notify('You reached Toba Aquarium')
    }
    const i=z< -205?6:z>675||x>300?5:s<83?0:s<163?1:s<414?2:s<663?3:4
    this.here=this.stops[i]
    this.next=this.stops.slice(1,5).find(k=>k.s>s+6) || this.stops[4]
  }
  // Guide always starts on the mapped footpath, avoiding shortcuts through
  // buildings when activated from a side street or across the fountain.
  toggle() {
    this.resetInput(true)
    if(this.guide) { this.guide=false;return }
    if(this.arrived || this.here.i===5 || this.here.i===6) {
      this.jump(0)
      return
    }
    this.progress=this.nearest.s
    // A visitor can rejoin from well outside the signal's detection area.
    // Do not put them in a car occupying the nearest point of the crossing.
    while(this.collision.blocked(this.path.point(this.progress))==='traffic' &&
        this.progress<this.path.length)this.progress+=.25
    this.pos=this.path.point(this.progress)
    if(this.nearest.distance>3 || this.progress!==this.nearest.s)this.notify('Back on the walking route')
    this.viewpoint=null
    this.guide=true
    this.lookTime=0
    this.guideLead=.75
  }
  hold(key) { return this.keys.has(key)?1:0 }
  autoStep(dt,run) {
    const path=this.path
    const prev=this.progress
    this.guideLead-=dt
    if(this.guideLead<=0){
      this.speed=mix(this.speed,run?7:3.45,1-Math.exp(-dt*3.4))
      this.progress=Math.min(path.length,this.progress+dt*this.speed)
    }
    const next=path.point(this.progress)
    const hit=this.collision.blocked(next)
    if(hit) {
      this.progress=prev
      this.speed=0
      if(hit!=='traffic') {
        this.guide=false
        this.notify('Path blocked')
      }
      return
    }
    this.pos=next
    if(this.lookTime<=0) {
      const s=this.progress, p=path.point(s+7)
      let yaw=bearing(this.pos,p), pitch=rad(-2)
      // Let the camera take in the landmarks instead of staring past them.
      for(const [id,before,hold,after,weight] of glances) {
        if(this.reduce && id!==4)continue
        const stop=this.stops[id], diff=s-stop.s
        if(diff< -before||diff>hold+after)continue
        const u=diff<0?1+diff/before:diff>hold?1-(diff-hold)/after:1
        const factor=weight*u*u*(3-2*u)
        const adjust=id===4?this.portrait*factor:0
        // Turn east across the launch channel to Sakatejima, then back
        // to the deck well before the turn by Mikimoto Parking.
        const target=id===2?rad(95-9*this.portrait):bearing(this.pos,stop.target)
        const goal=target+turn(rad(portraitViews[id][0])-target)*adjust
        yaw+=turn(goal-yaw)*factor
        pitch=mix(pitch,mix(stop.tilt,rad(portraitViews[id][1]),adjust),factor)
      }
      const turnSpeed=dt*(this.reduce?1.35:1.8)
      this.yaw=turn(this.yaw+clamp(turn(yaw-this.yaw)*(1-Math.exp(-dt*4)), -turnSpeed,turnSpeed))
      this.pitch=mix(this.pitch,pitch,1-Math.exp(-dt*3))
    }
    if(this.progress>=path.length){
      this.guide=false
      this.arrived=true
      this.speed=0
      this.notify('You reached Toba Aquarium')
    }
  }
  step(dt) {
    const k=code=>this.hold(code)
    const turning=k('ArrowRight')-k('ArrowLeft'), tilt=k('ArrowUp')-k('ArrowDown')
    if(turning||tilt)this.look(turning*dt*1.72,tilt*dt*1.28)
    const forward=k('KeyW')-k('KeyS')-this.touch[1]
    const side=k('KeyD')-k('KeyA')+this.touch[0]
    if(forward||side){this.guide=false;this.viewpoint=null}
    const run=k('ShiftLeft')||k('ShiftRight')
    this.lookTime-=dt
    if(this.guide) this.autoStep(dt,run)
    else {
      const speed=(run?6.1:Math.hypot(...this.touch)>.87?4.6:2.55)/Math.max(1,Math.hypot(forward,side))
      const sx=Math.sin(this.yaw),cz=Math.cos(this.yaw)
      const blend=1-Math.exp(-18*dt)
      this.vx=mix(this.vx,(forward*sx+side*cz)*speed,blend)
      this.vz=mix(this.vz,(side*sx-forward*cz)*speed,blend)
      if(Math.hypot(this.vx,this.vz)>.01) {
        const p=this.collision.move(this.pos,this.vx*dt,this.vz*dt)
        this.speed=distance(p,this.pos)/Math.max(.0001,dt)
        this.pos=p
      } else this.speed=0
    }
    this.head+=dt*this.speed*3.9
    this.updateLocation()
  }
  apply(camera) {
    const bob=this.reduce?0:Math.sin(this.head)*Math.min(this.speed*.007,.023)
    camera.position.set(this.pos[0],1.72+bob,this.pos[1])
    camera.rotation.set(this.pitch,-this.yaw,0,'YXZ')
    // A slightly wider lens frames the tall, close-set entrance. Vary it
    // gradually along the approach and keep it fixed for reduced motion.
    const d=distance(this.pos,this.stops[4].point)
    const blend=clamp(1-d/34,0,1)
    const fov=camera.aspect<.82 ? 78 : this.reduce?68:63+10*blend*blend*(3-2*blend)
    if(Math.abs(camera.fov-fov)>.005) {
      camera.fov=fov
      camera.updateProjectionMatrix()
    }
  }
  get sightseeing() {
    // When the guide looks across the path, let the landmark stay clear of
    // the new destination label. Keep the cue during manual navigation.
    if(!this.guide || this.reduce || this.lookTime>0)return false
    return glances.some(([i,,hold,after])=>{
      if(i===4)return false
      const diff=this.progress-this.stops[i].s
      return diff> -9 && diff<hold+.65*after
    })
  }
  direction() {
    let waypoint=this.next.name
    const s=this.progress
    const backtrack=this.nearest.distance>8 && !this.arrived
    let ahead=Math.min(this.next.s-s,10)
    let target=this.path.point(s+ahead)
    // A long sight line is steady on straight sections, but its chord can
    // cut straight through a planter or railing at a corner. Shorten it
    // until the steering cue follows the footway to within half a metre.
    while(!backtrack && ahead>2.1) {
      const mid=lerp(this.pos,target,.5)
      if(distance(mid,this.path.point(s+ahead*.5))<.51)break
      ahead*=.57
      target=this.path.point(s+ahead)
    }
    if(backtrack)target=this.nearest.point
    let d=backtrack?this.nearest.distance:Math.max(0,this.next.s-s)+this.nearest.distance
    if(backtrack)waypoint='Walking route'
    let a=turn(bearing(this.pos,target)-this.yaw)
    if(this.arrived) {waypoint='Toba Aquarium';d=0;a=0}
    return {waypoint,d:Math.round(d),angle:a}
  }
}
