import * as T from '../vendor/three.module.js'
import { Path, distance, facing, parallel, rounded, segmentDistSq } from './geo.js'
import { Builder } from './model.js'
import { vehicle } from './street.js'
import { route42 } from './town.js'
import { junctions, signalLamps } from './promenade.js'

// Light scenic traffic. The signal responds as a visitor approaches, even
// when they leave the guide and decide to cross at a different intersection.
function signal(scene,art,site) {
  const lamps=[0,1,2].map(phase=>{
    const g=new Builder(art,null,Infinity),group=new T.Group()
    for(const post of site.posts)signalLamps(g.frame(...post),phase)
    g.place(group,false)
    scene.add(group)
    return group
  })
  let timer=0,phase=0
  return {
    ...site,
    changed:false,
    get phase(){return phase},
    step(dt,point) {
      const d=distance(site.point,point)
      const demand=d<site.setback+(timer?39:34)
      this.changed=demand && !timer && dt>0
      timer=demand?timer+dt:0
      phase=!timer?0:timer<1.65?1:2
      for(let i=0;i<3;i++)lamps[i].visible=i===phase && d<165
    }
  }
}

function fleet(art) {
  return [0xecf3f6,0x335574,0xf8f4ee,0xbd5041,0x909faa,0x27384a,0xd0e7e6]
    .map((paint,i)=>{
      const g=new Builder(art,null,Infinity),group=new T.Group()
      vehicle(g.frame(),paint,i===2,false,[1,4,6].includes(i))
      g.place(group,false)
      group.name=i===2?'Taxi':i===1||i>=4&&i!==5?'Van':'Car'
      return group
    })
}

function lane(road,index,models,lights,scene,collision) {
  // Japan drives on the left. Follow the OSM direction of each one-way
  // carriageway using the through lane nearest the median.
  const path=new Path(rounded(parallel(road.points,1.63),16))
  const stops=lights.map(light=>({light,at:path.nearest(light.point).s-light.setback}))
  const starts=index?[20,285,536,763,949,1125,1289,1610,1830]:[90,260,539,689,980,1250,1470,1730]
  const cruise=index?10.2:10.6
  const cars=starts.map((s,i)=>{
    const body=models[(i*3+index)%models.length].clone()
    scene.add(body)
    const obstacle={a:[0,0],b:[0,0],r:1.02,label:'traffic'}
    collision.moving.push(obstacle)
    return {body,s,speed:cruise,obstacle,clearing:null}
  })

  function step(dt,player) {
    const person=path.nearest(player)
    for(let i=0;i<cars.length;i++){
      const car=cars[i],leader=cars[(i+1)%cars.length]
      // Following distance and braking to a stop line. Let a car already
      // past its stopping point clear the crossing on amber.
      let gap=(leader.s-car.s+path.length)%path.length-7.3
      for(const {light,at} of stops) {
        const ahead=at-car.s
        // Make this decision only when the light changes. A braking car
        // must not start accelerating again partway through the amber.
        if(light.changed && ahead>0 && ahead<car.speed*1.3)car.clearing=light
        if(!light.phase || ahead<0) {
          if(car.clearing===light)car.clearing=null
          continue
        }
        if(car.clearing===light)continue
        gap=Math.min(gap,ahead)
      }
      const ahead=person.s-car.s
      if(person.distance<3.15 && ahead>0 && (ahead>4 || person.distance<1.4))
        gap=Math.min(gap,ahead-5.3)
      const v=Math.min(cruise,car.speed+dt*2.5,Math.sqrt(6.6*Math.max(0,gap)))
      const ds=Math.min(Math.max(gap,0),dt*v)
      const s=(car.s+ds)%path.length
      const a=path.point(s-1.33),b=path.point(s+1.33)
      const p=path.point(s)
      // A second check handles someone stepping directly alongside a car
      // between ticks. The same capsule blocks a walk through the bodywork.
      if(ds>0 && segmentDistSq(...player,a,b)<1.39**2 &&
          segmentDistSq(...player,a,b)<segmentDistSq(...player,car.obstacle.a,car.obstacle.b)){
        car.speed=0
        continue
      }
      car.s=s
      if(dt>0)car.speed=ds>0?v:0
      Object.assign(car.obstacle,{a,b})
      car.body.visible=distance(p,player)<250
      if(car.body.visible) {
        car.body.position.set(p[0],0,p[1])
        car.body.rotation.y=facing(a,b)
      }
    }
  }
  return {path,cars,step}
}

export function buildTraffic(stage,art,map,collision) {
  const models=fleet(art)
  const lights=junctions.map(site=>signal(stage.scene,art,site))
  const lanes=route42(map).map((road,i)=>lane(road,i,models,lights,stage.scene,collision))
  function step(dt,player) {
    for(const signal of lights)signal.step(dt,player)
    for(const lane of lanes)lane.step(dt,player)
  }
  return {step,lanes,lights}
}
