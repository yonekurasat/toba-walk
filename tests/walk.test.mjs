/** Run from the project root with node --test tests/*.test.mjs (Node 22+). */
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.js'
import {buildDistrict} from '../src/district.js'
import {Collision, Path, distance, inside, pairs, rad, turn} from '../src/geo.js'
import {Walk} from '../src/walk.js'
import {buildTraffic} from '../src/traffic.js'
import {passersBy} from '../src/visitors.js'
import {crossings} from '../src/town.js'

const data=JSON.parse(readFileSync(new URL('../data/toba.json',import.meta.url)))
const collision=new Collision(data)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(63,16/9,.075,10500)
// The same building and furniture generators as the live app, with a stub
// for the canvas text atlas. Neither a browser nor a GPU is needed here.
const art={signs:{make:()=>[0,0,1,1]},mats:{}}
const animate=buildDistrict({scene,camera,renderer:{getPixelRatio:()=>1}},art,data,collision)
const walk=()=>new Walk(data,collision)
const way=id=>data.roads.find(row=>row[0]===id)[3]
const main=walk().path

test('Every exposed elevated edge of the terrain mesh has a matching cliff face',()=>{
  const bytes=readFileSync(new URL('../data/terrain.bin',import.meta.url))
  const n=bytes.readUInt32LE(),t=bytes.readUInt32LE(4)
  const pos=new Float32Array(bytes.buffer,bytes.byteOffset+8,n*3)
  const idx=new Uint32Array(bytes.buffer,bytes.byteOffset+8+n*12,t*3)
  const offset=8+12*(n+t)
  const rim=new Uint32Array(bytes.buffer,bytes.byteOffset+offset,(bytes.length-offset)/4)
  assert.ok(pos.every(Number.isFinite) && n>50000 && t>100000)
  const edges=new Set()
  const key=(a,b)=>Math.min(a,b)*n+Math.max(a,b)
  for(let i=0;i<idx.length;i+=3) {
    for(let j=0;j<3;j++) {
      const a=idx[i+j],b=idx[i+(j+1)%3]
      assert.ok(a<n)
      if(pos[a*3+1]===0 && pos[b*3+1]===0)continue
      const edge=key(a,b)
      if(!edges.delete(edge))edges.add(edge)
    }
  }
  assert.ok(rim.length>0)
  for(let i=0;i<rim.length;i+=2)assert.ok(edges.delete(key(rim[i],rim[i+1])))
  assert.equal(edges.size,0)
})

test('Sakate Island is labelled at the highest terrain sample inside its mapped coast',()=>{
  const bytes=readFileSync(new URL('../data/terrain.bin',import.meta.url))
  const pos=new Float32Array(bytes.buffer,bytes.byteOffset+8,bytes.readUInt32LE()*3)
  const island=data.land[2]
  const [a,y,b]=data.sakatePeak
  assert.ok(inside([a,b],island) && y>90 && a>1000)
  let max=-Infinity,found=false
  for(let i=0;i<pos.length;i+=3) {
    const x=pos[i],z=pos[i+2],h=pos[i+1]
    if(x===a && z===b && Math.abs(h-y)<.001)found=true
    if(h>max && inside([x,z],island))max=h
  }
  assert.ok(found && Math.abs(max-y)<.001)
})

test('The mapped route runs from the station via the dolphin basin to the aquarium',()=>{
  const w=walk()
  const [lat,lon]=data.origin
  const [mx,mz]=data.metres
  const position=(y,x)=>[(x-lon)*mx,(lat-y)*mz]
  assert.ok(distance(w.pos,position(34.486781,136.843063))<55)
  assert.ok(main.length>765 && main.length<800)
  assert.ok(main.nearest(data.fountain).distance<13)
  assert.ok(distance(main.point(main.length),position(34.48144,136.84558))<20)
  assert.equal(w.direction().waypoint,'Dolphin Fountain')
  assert.equal(w.direction().d,103)
  const stops=w.stops.slice(0,5)
  assert.equal(stops[0].s,0)
  for(let i=1;i<stops.length;i++)assert.ok(stops[i].s>stops[i-1].s)
  assert.equal(stops[4].s,main.length)
})

function clearance(path,margin) {
  for(let i=0;i<=Math.ceil(path.length*10);i++) {
    const p=path.point(i/10)
    assert.equal(collision.blocked(p,margin),null,'Obstacle at '+i/10+' m, x/z '+p)
  }
}

test('The main walk and both optional quays have continuous clearance',()=>{
  const north=new Path([...way(183549842).slice(0,7).reverse(),...way(183719438).slice(0,6).reverse()])
  const south=new Path([main.point(main.length),...way(183549837).slice(18)])
  clearance(main,.84)
  clearance(north,.84)
  clearance(south,.84)
  const w=walk()
  for(const stop of w.stops) {
    w.jump(stop.i)
    assert.equal(collision.blocked(w.pos,.75),null,stop.name)
    assert.equal(w.here.i,stop.i)
    assert.ok(Number.isFinite(w.direction().angle))
  }
})

test('Route 42 crossings are painted on the road with no sidewalk covering the stripes',()=>{
  const spans=crossings(data)
  const surfaces=scene.children.filter(mesh=>['paint','paving','plaza','asphalt','road'].includes(mesh.name))
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1)
  for(const id of [1353174148,1343086675,438082449,1528635176,1528635178,1528635179]){
    const {a,b}=spans.find(span=>span.id===id)
    const path=new Path([a,b]),n=Math.round(path.length/1.06)
    for(let j=1;j<n-1;j++){
      const [x,z]=path.point(path.length*(j+.5)/n)
      ray.ray.origin.set(x,.2,z)
      const surface=ray.intersectObjects(surfaces,false)[0]
      assert.equal(surface?.object.name,'paint','Crossing '+id+' at '+[x,z])
      assert.ok(Math.abs(surface.point.y-.051)<.001)
    }
  }
})

test('Walking and running in the guide arrive, announce once, and reset',()=>{
  for(const run of [false,true]){
    const w=walk(), messages=[], checkpoints=new Set()
    w.notify=msg=>messages.push(msg)
    w.toggle()
    if(run)w.keys.add('ShiftLeft')
    let seconds=0
    while(w.guide && seconds<260) {
      const step=1/40
      seconds+=step
      const prev=w.pos
      w.step(step)
      assert.ok(distance(prev,w.pos)<.18)
      assert.ok(Number.isFinite(w.yaw+w.pitch))
      checkpoints.add(w.here.i)
    }
    w.step(1/60)
    assert.ok(w.arrived)
    assert.equal(w.guide,false)
    assert.equal(w.direction().d,0)
    assert.ok(seconds<(run?114:229))
    assert.deepEqual([...checkpoints],[0,1,2,3,4])
    assert.deepEqual(messages,['You reached Toba Aquarium'])
    assert.ok(Math.abs(turn(w.yaw-rad(63)))<rad(7))
    w.toggle()
    assert.deepEqual(w.pos,data.route[0])
    assert.equal(w.arrived,false)
  }
})

test('The next cue clears the guide’s sight line and returns on manual input',()=>{
  const w=walk()
  w.jump(3)
  assert.equal(w.sightseeing,false)
  w.toggle()
  assert.equal(w.sightseeing,true)
  w.reduce=true
  assert.equal(w.sightseeing,false)
  w.reduce=false
  w.look(.1,.02)
  assert.equal(w.sightseeing,false)
  w.keys.add('KeyW')
  w.step(.02)
  assert.equal(w.sightseeing,false)
})

test('Steering and running override assisted movement, and jumping clears input',()=>{
  const w=walk()
  const start=w.pos.slice()
  w.toggle()
  for(let j=0;j<180;j++)w.step(1/60)
  assert.ok(distance(w.pos,start)>6)
  w.toggle()
  assert.equal(w.guide,false)
  const stopped=w.pos.slice()
  w.step(.01)
  assert.deepEqual(stopped,w.pos)
  w.toggle()
  w.keys.add('KeyW')
  w.step(.02)
  assert.equal(w.guide,false)
  w.jump(2)
  assert.equal(w.keys.size,0)
  assert.equal(w.speed,0)
  const prev=w.pos.slice()
  w.touch=[0,-.6]
  for(let i=0;i<12;i++)w.step(1/60)
  assert.ok(distance(prev,w.pos)>.15)
  w.look(10,10)
  assert.ok(Math.abs(w.pitch)<Math.PI/2)
  w.jump(1)
  assert.deepEqual(w.touch,[0,0])
  w.toggle()
  assert.ok(w.guide)
  assert.ok(main.nearest(w.pos).distance<.01)
})

test('A long input step cannot tunnel into buildings or through the quay',()=>{
  assert.ok(collision.blocked([210,98]))
  assert.ok(collision.blocked(data.fountain))
  assert.ok(collision.blocked([240,566]))
  const start=main.nearest([184,93]).point
  const end=collision.move(start,55,0)
  assert.ok(end[0]<191)
  assert.ok(inside(end,data.land[0]))
  assert.equal(collision.blocked(end),null)
  const blocked=collision.move([136.7,-5.4],20,0)
  assert.ok(blocked[0]<146)
  assert.equal(collision.blocked(blocked),null)
})

test('All static mesh data and animated transforms stay finite',()=>{
  for(const t of [0,24.5,339,1550]) {
    animate(t)
    scene.updateMatrixWorld()
    scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name))
  }
  const checked=new Set()
  scene.traverse(o=>{
    if (!o.geometry||checked.has(o.geometry))return
    checked.add(o.geometry)
    for (const attr of Object.values(o.geometry.attributes)) {
      assert.ok(attr.array.every(Number.isFinite),o.name)
    }
  })
  assert.ok(checked.size>25)
})

test('Passers-by walk on land beside the route, plant their feet and give way',()=>{
  const c=Object.create(collision)
  c.moving=[]
  const stage={camera:new T.PerspectiveCamera(),scene:new T.Scene()}
  const {people}=passersBy(stage,art,c,main)
  assert.equal(people.length,3)
  for(const {lo,hi,at,shape,group,step,draw} of people){
    for(let i=lo;i<=hi;i+=.1) {
      const p=at(i)
      assert.equal(collision.blocked(p,.48),null,'Obstacle along pedestrian route at '+i)
      assert.ok(main.nearest(p).distance>1.4)
    }
    const feet=group.children[0].skeleton.bones.filter(b=>b.userData.origin.y===.05)
    assert.equal(feet.length,2)
    const ends=new Set()
    for(let i=0;i<4800;i++) {
      const prev=shape.a
      step(.05,[55,15])
      assert.ok(distance(prev,shape.a)<.062)
      if(distance(shape.a,at(lo))<.001)ends.add(lo)
      if(distance(shape.a,at(hi))<.001)ends.add(hi)
      if(i%7!==0)continue
      stage.camera.position.set(shape.a[0],1.72,shape.a[1])
      draw()
      group.updateMatrixWorld()
      const y=feet.map(f=>(f.matrixWorld.elements[13]-group.position.y)/group.scale.y)
      assert.ok(Math.abs(Math.min(...y)-.05)<.005)
      assert.ok(Math.max(...y)<.181)
    }
    assert.equal(ends.size,2)
    const person=at((lo+hi)/2)
    for(let i=0;i<2000;i++) {
      step(.05,person)
      assert.ok(distance(shape.a,person)>.83)
    }
    assert.ok(distance(shape.a,person)<1.2)
    for(let i=0;i<300;i++)step(.05,[55,15])
    assert.ok(distance(shape.a,person)>5)
  }
})

test('Both coaches round the mapped bends and stop at the station halls',()=>{
  const line=new Path([30183577,867952867,867952876,30183582,30216080,1135984221,
    1135984222,692393731,30216082].flatMap(way))
  const coaches=[1,2].map(i=>scene.getObjectByName('Kintetsu '+i))
  const centre=()=>coaches.map(({position:p})=>[p.x,p.z])
  for(let seconds=0;seconds<115;seconds+=.5) {
    animate(seconds)
    const [first,second]=centre()
    assert.ok(Math.abs(distance(first,second)-20.32)<.3)
    assert.ok(line.nearest(first).distance<1)
    assert.ok(line.nearest(second).distance<1)
  }
  for(const [t,target] of [[0,[0,5]],[105,[231.5,811.7]]]) {
    animate(t)
    const [a,b]=centre()
    assert.ok(distance([(a[0]+b[0])/2,(a[1]+b[1])/2],target)<2)
    animate(t+10)
    assert.deepEqual(centre(),[a,b])
  }
})

function waterline(boat) {
  const {length,beam}=boat.userData, scale=boat.scale.x
  const c=Math.cos(boat.rotation.y),s=Math.sin(boat.rotation.y)
  const x=length*scale/2,z=beam*scale/2
  return [[-x,-z],[x,-z],[x,z],[-x,z]].map(([u,v])=>
    [boat.position.x+c*u+s*v,boat.position.z-s*u+c*v])
}

// Test each edge as well as containment. The elongated boat can swing
// across a pier in a tight turn even with its centre several metres clear.
function overlaps(p,q) {
  const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  if(inside(p[0],q)||inside(q[0],p))return true
  const edges=pairs(p,true)
  for(let i=0,j=q.length-1;i<q.length;j=i++) {
    const a=q[j],b=q[i]
    for(const [c,d] of edges){
      if(side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0)return true
    }
  }
  return false
}

test('Sightseeing hulls clear land, piers and moored vessels along a full circuit',()=>{
  const boats=scene.children.filter(g=>g.name==='Bay launch')
  const duration=boats[0].userData.duration
  assert.ok(boats.length>1 && duration>2000)
  const fixed=scene.children.filter(g=>g.userData.beam && !boats.includes(g)).map(waterline)
  const piers=data.areas.filter(row=>row[1]==='pier').map(row=>row[2])
  const obstacles=[...data.land,...piers,...fixed].map(poly=>{
    const x=poly.map(p=>p[0]),z=poly.map(p=>p[1])
    return {poly,left:Math.min(...x)-14,right:Math.max(...x)+14,top:Math.min(...z)-14,bottom:Math.max(...z)+14}
  })
  let previous=new Map()
  for(let t=0;t<duration;t+=.5) {
    animate(t)
    const positions=[],headings=new Map()
    for(const boat of boats.filter(o=>o.visible)) {
      const {x,z}=boat.position,p=[x,z],hull=waterline(boat)
      for(const {poly,left,right,top,bottom} of obstacles) {
        if(x<left||x>right||z<top||z>bottom)continue
        assert.ok(!overlaps(hull,poly),'Obstruction at '+p)
      }
      if(previous.has(boat))assert.ok(Math.abs(turn(boat.rotation.y-previous.get(boat)))<rad(5))
      headings.set(boat,boat.rotation.y)
      assert.ok(positions.every(q=>distance(p,q)>26),'Boat spacing at '+p)
      positions.push(p)
    }
    previous=headings
    assert.ok(positions.length)
  }
})

test('The direction arrow can be followed the whole way with manual forward input',()=>{
  // Simulate a player turning toward the cue. This does not call the guide,
  // snap to a waypoint, or reset the position at any intermediate stop.
  for(const [run,delay] of [[false,.1],[true,.5]]) {
    const w=walk()
    if(run)w.keys.add('ShiftLeft')
    for(let i=0;i<13400 && !w.arrived;i++){
      if(i%Math.round(delay*40)===0) {
        const {angle}=w.direction()
        w.look(Math.sign(angle)*Math.min(Math.abs(angle),delay*2),0)
        if(Math.abs(angle)<.64)w.keys.add('KeyW')
        else w.keys.delete('KeyW')
      }
      w.step(.025)
      assert.ok(w.nearest.distance<1.1)
    }
    assert.equal(w.guide,false)
    assert.ok(w.arrived,'Stopped at '+w.progress.toFixed(2)+' m')
  }
})

test('Narrow screens reframe the entrance and respect manual looking on rotation',()=>{
  const w=walk()
  w.setAspect(390/844)
  assert.ok(Math.abs(w.yaw-rad(-49))<.01)
  w.look(.2,.3)
  const view=[w.yaw,w.pitch]
  w.setAspect(844/390)
  assert.deepEqual([w.yaw,w.pitch],view)
  w.jump(0)
  assert.ok(Math.abs(w.yaw-rad(-32))<.01)
  w.setAspect(390/844)
  w.toggle()
  w.keys.add('ShiftLeft')
  for(let j=0;j<5000 && w.guide;j++)w.step(.025)
  assert.ok(w.arrived)
  assert.ok(Math.abs(w.yaw-rad(87))<rad(6))
})

function drivingScene() {
  const c=Object.create(collision)
  c.moving=[]
  const traffic=buildTraffic({scene:new T.Scene()},art,data,c)
  return {w:new Walk(data,c),traffic}
}

test('The station crossing stays clear at different start times, walking and running',()=>{
  for(let i=0;i<12;i++) {
    const {w,traffic}=drivingScene()
    for(let j=0;j<i*60;j++)traffic.step(.1,w.pos)
    if(i%2===0)w.keys.add('ShiftLeft')
    w.toggle()
    const goal=i<2?main.length:110
    for(let k=0;w.progress<goal && k<40*(i%2===0?114:229);k++){
      traffic.step(.025,w.pos)
      w.step(.025)
      assert.equal(w.collision.blocked(w.pos),null)
      if(w.progress>55 && w.progress<86)assert.equal(traffic.lights[0].phase,2)
    }
    assert.ok(w.progress>=goal,'Trial '+i+' stopped at '+w.progress)
  }
})

test('Traffic follows clear lanes, queues at all three signals and yields to a stopped walker',()=>{
  const {w,traffic}=drivingScene()
  for(const {path} of traffic.lanes) {
    for(let s=0;s<path.length;s+=.3){
      const pt=path.point(s),b=collision.blocked(pt,1.1)
      assert.ok(!b||b==='outside'||b==='district',b+' at '+pt)
    }
  }
  const simulate=(n,p)=>{
    for(let k=0;k<n;k++){
      traffic.step(.05,p)
      for(const {cars,path} of traffic.lanes)for(const [i,car] of cars.entries()){
        const next=cars[(i+1)%cars.length]
        assert.ok((next.s-car.s+path.length)%path.length>=7.29)
      }
    }
  }
  const zebras=[[1353174148],[1343086675,438082449],[1528635178,1528635179]]
  const spans=crossings(data)
  for(const [i,light] of traffic.lights.entries()) {
    simulate(1,light.point)
    assert.equal(light.phase,1)
    simulate(4000,light.point)
    assert.equal(light.phase,2)
    for(const {path,cars} of traffic.lanes){
      const stop=path.nearest(light.point).s-light.setback
      assert.ok(cars.some(car=>Math.abs(car.s-stop)<.05 && car.speed===0))
      for(const id of zebras[i]){
        const {a,b,width}=spans.find(p=>p.id===id)
        const stripe=new Path([a,b])
        const p=stripe.nearest(path.point(stop)).point
        assert.ok(path.nearest(p).s-stop>2.6+width/2,'Queue beyond crossing '+id)
      }
    }
    simulate(20,w.pos)
    assert.equal(light.phase,0)
  }
  const lane=traffic.lanes[0], p=lane.path.nearest([202,180])
  simulate(4000,p.point)
  assert.ok(lane.cars.some(c=>Math.abs(p.s-c.s-5.3)<.1 && c.speed===0))
  assert.equal(w.collision.blocked(p.point),null)
  assert.equal(w.collision.blocked(lane.path.point(p.s-5.3)),'traffic')
  const end=w.collision.move(p.point,...lane.path.point(p.s-5.3).map((v,i)=>v-p.point[i]))
  assert.ok(distance(end,p.point)<3)
  simulate(100,w.pos)
  assert.ok(lane.cars.every(car=>car.speed>0))
})

test('Rejoining the guide mid-crossing never places the player in a passing car',()=>{
  const {w,traffic}=drivingScene()
  for(const {cars,path} of traffic.lanes){
    const p=path.nearest([118,18])
    cars.sort((a,b)=>a.s-b.s)
    const car=cars.findLast(c=>c.s<p.s)
    car.s=p.s
  }
  traffic.step(0,w.pos)
  assert.ok(traffic.lanes.every(lane=>lane.cars.every(c=>c.speed>9)))
  w.pos=main.point(69.5,-4)
  w.updateLocation()
  assert.equal(w.collision.blocked(w.nearest.point),'traffic')
  w.toggle()
  assert.equal(w.collision.blocked(w.pos),null)
  for(let k=0;k<400;k++){
    traffic.step(.025,w.pos)
    w.step(.025)
    assert.equal(w.collision.blocked(w.pos),null)
  }
  assert.ok(w.progress>97 && w.guide)
})

test('The gulls bank over water and their wings stay attached',()=>{
  const flock=scene.getObjectByName('Gulls')
  const parts=scene.children.filter(o=>o.name.startsWith('Gull'))
  const matrix=new T.Matrix4(),point=new T.Vector3(),other=new T.Vector3()
  for(let i=0;i<flock.count;i++){
    for(let t=0;t<60;t+=.5) {
      animate(t)
      flock.getMatrixAt(i,matrix)
      point.setFromMatrixPosition(matrix)
      assert.ok(point.y>8 && point.y<30)
      assert.ok(data.land.every(poly=>!inside([point.x,point.z],poly)))
      for(const part of parts) {
        part.getMatrixAt(i,matrix)
        assert.ok(matrix.elements.every(Number.isFinite))
        assert.ok(other.setFromMatrixPosition(matrix).distanceTo(point)<.37)
      }
    }
  }
})
