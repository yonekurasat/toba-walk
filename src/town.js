import { Path, pairs, midpoint, center, distance, seeded, inside, parallel } from './geo.js'
import { tone, WHITE } from './model.js'
import { junctions } from './promenade.js'
import { headlandHotels } from './hotels.js'

export const roadWidth = {
  trunk:7.52, tertiary:8, residential:4.5, service:4.6, unclassified:4.2, track:2.2,
  footway:2.5, pedestrian:3.4, steps:2, path:1.6,
}

const pavements = new Set(['footway','pedestrian','steps','path'])
const cream=0xfffaf1, silver=0xb9babc, basalt=0x424650

// A crossing way generally extends to a pedestrian path on each side.
// Clip the painted span to the carriageways sharing nodes with that way.
export function crossings(map) {
  const byNode=new Map()
  for(const [,kind,,points] of map.roads) {
    if(pavements.has(kind)||!roadWidth[kind])continue
    for(const p of points)byNode.set(p.join(),roadWidth[kind]/2)
  }
  const spans=[]
  for(const [id,,,line] of map.roads) {
    if(!map.crossings.includes(id))continue
    const path=new Path(line)
    let start=path.length,end=0
    for(const [i,p] of line.entries()) {
      const width=byNode.get(p.join())
      if(!width)continue
      start=Math.min(start,path.at[i]-width)
      end=Math.max(end,path.at[i]+width)
    }
    if(end<=start) continue
    const a=path.point(start),b=path.point(end)
    spans.push({id,a,b,width:id===1353174148?4.2:3.4,line})
  }
  return spans
}

function markings(f, path, width, spans) {
  const breaks=[]
  for(const {a,b,width:w} of spans) {
    const centre=path.nearest(midpoint(a,b))
    if(centre.distance>distance(a,b)/2+1)continue
    breaks.push([centre.s-w/2-1.2,centre.s+w/2+1.2])
  }
  for (let d=2;d<path.length;d+=10) {
    if(breaks.some(([start,end])=>d+4.5>start && d<end))continue
    const a=path.point(d), b=path.point(d+4.5)
    f.between(a,b).flat(0,.045,0,distance(a,b),.145,0xfffbef)
  }
  let s=0
  for(const [start,end] of [...breaks.sort((a,b)=>a[0]-b[0]),[path.length,path.length]]) {
    if(start>s) {
      const points=[path.point(s), ...path.points.filter((_,i)=>path.at[i]>s && path.at[i]<start),path.point(start)]
      for(const off of [width/2-.4,-width/2+.4]) f.strip(points,.042,.13,0xfffbef,'paint',off)
    }
    s=Math.max(s,end)
  }
}

function crossing(f,{id,a,b,width,line}) {
  const path=f.between(a,b), length=distance(a,b)
  const n=Math.round(length/1.06)
  for(let i=0;i<n;i++)
    path.flat(length*((i+.5)/n-.5),.051,0,.48,width,0xfffbeb)
  // The station forecourt has its own dropped kerbs and raised studs.
  if(id===1353174148 || length<7.4 || a[1]>810)return
  for(const sign of [-1,1]){
    const kerb=path.at(sign*length/2,0,sign===1?0:Math.PI)
    const apron=Math.max(1.58,sign===1?distance(line.at(-1),b):distance(line[0],a))
    kerb.flat(apron/2,.056,0,apron,width+.35,0xc7beb1,'paving',3)
    kerb.flat(.082,.067,0,.17,width+.36,0xe0dcd3)
    kerb.flat(.61,.073,0,.58,3.19,0xf2b523,'warning',.29)
  }
}

// Route 42 is mapped as two separate one-way roads. Keep the surveyed
// directions and station-to-aquarium section shared by kerbs and traffic.
export function route42(map) {
  const roads=[
    [114674033,183301221,183301217,1135984224,1135984223,648184442,189161750],
    [30216086,648184440,1135984225,1135984226,114674024,183301218,183301219]
  ]
  return roads.map(ids=>new Path(ids.flatMap(id=>map.roads.find(r=>r[0]===id)[3])))
}

function median(f,map) {
  const [south,north]=route42(map)
  const west=new Path(parallel(north.points,roadWidth.trunk*.5))
  const east=new Path(parallel(south.points,roadWidth.trunk*.5))
  const start=east.nearest([150,48]).s,end=east.nearest([265,699]).s
  let prev
  for(let s=start;s<end;s+=1.5) {
    const p=east.point(s)
    if(p[1]>256 && p[1]<310) {prev=null;continue}
    const q=west.nearest(p).point
    const v=([x,z],y)=>[x,y,z]
    if(prev){
      const [a,b]=prev
      f.quad(v(a,.091),v(p,.091),v(q,.091),v(b,.091),0xbdb6a9,'road')
      for(const [from,to] of [[a,p],[b,q]])
        f.quad(v(from,.028),v(to,.028),v(to,.091),v(from,.091),0x9c9b97)
    }
    prev=[p,q]
  }
}

export function buildStreets(g, map) {
  const f=g.frame()
  // Continue the asphalt between the carriageways where the central
  // island ends for the forecourt, sightseeing pier and ferry crossings.
  const [east,west]=route42(map)
  const spans=crossings(map)
  const marked=new Set(spans.map(p=>p.id))
  const nodes=path=>path.points.filter(([x,z])=>x>16&&z>-63&&z<930)
  f.floor([...nodes(east),...nodes(west)],.034,0x646673,'paint')
  // The paved strip between Route 42 and the seafront changes width at
  // the edge of the car park. The car park and timber deck sit above it.
  const edge=parallel(east.points,-roadWidth.trunk/2)
  const start=east.nearest([120.98,15.39]).s
  const end=east.nearest(map.shore[30]).s
  const kerb=edge.filter((_,i)=>east.at[i]>=start && east.at[i]<end)
  kerb.push(east.point(end,-roadWidth.trunk/2))
  f.floor([...kerb,...map.shore.slice(30,41),[181.7,9.8],[145,7.5]],.005,0xbfb5a2,'paving')
  f.strip(kerb,.041,.23,0xb1ac9e,'road',-.12)
  for(const lane of [east,west])for(const {point,setback} of junctions) {
    // Stop positions in traffic.js refer to car centres. Paint the line
    // half a metre ahead of the front bumper of a stopped car.
    const s=lane.nearest(point).s-setback+2.8
    f.between(lane.point(s,-3.49),lane.point(s,3.49)).flat(0,.046,0,6.98,.41,cream)
  }
  // Lot edges and paths are separate from the road centrelines.
  for (const [id, kind, polygon] of map.areas) {
    if(kind==='parking') {
      f.floor(polygon,.011,0x898883,'paint')
      if (id===183549844) {
        const lot=f.at(228.53,188,.316)
        for(let i=-7;i<=8;i++)for(const v of [-1,1])
          lot.flat(5*v,.025,i*2.8,5,.11,cream)
      }
    }
    if(kind==='park') f.floor(polygon,.015,0x84ae59)
  }
  const joints=new Map()
  for(const [i,kind,bridge,line] of map.roads) {
    if(kind==='rail' || !(kind in roadWidth)) continue
    const width=roadWidth[kind]
    const path=new Path(line)
    const trunk=kind==='trunk'
    if(pavements.has(kind)) {
      if(bridge && [183309098,183309094,183719444,437706472,184274742,1375693959].includes(i)) continue
      if(marked.has(i))continue
      if([183719447,1034962094,183549833,183549841,183549839,183549842,420011003].includes(i)) continue
      f.strip(line,.054,width,0xc7c4b8,'paving')
      if(i===183549837 || i===464478745 || i===183549834 || i===183569497) {
        f.strip(line,.062,3.35,0xc7beb1,'paving')
        f.strip(line,.067,.288,0xf7c24e,'tactile',.68,.3)
      }
    } else {
      f.strip(line,.023,width+.74,0xb5b1a7)
      f.strip(line,trunk?.038:.031,width,trunk?0x60636e:0x757880,trunk?'asphalt':'paint',0,1)
      for (const p of [line[0],line.at(-1)]) {
        const key=p.join()
        if(!joints.has(key) || joints.get(key).width<width) joints.set(key,{p,width})
      }
      if(trunk && path.length>20) markings(f,path,width,spans)
    }
  }
  for(const {p,width} of joints.values()) f.pole(p[0],.008,p[1],width*.495,.028,0x6e717c,12)
  for(const span of spans)crossing(f,span)
  median(f,map)
  f.strip(map.river,.021,7,0x458691)
  f.strip(map.river,.018,9,0x747975)
}

export function buildRailway(g,map) {
  const f=g.frame()
  for(const [,kind,,line] of map.roads) {
    if(kind!=='rail')continue
    f.strip(line,.073,3.1,0x77736d,'road')
    for(const j of [-.71,.71]){
      f.strip(line,.105,.18,0x64554d,'solid',j)
      f.strip(line,.13,.09,0xb5bdbf,'solid',j)
    }
    const path=new Path(line)
    for(let i=0;i<path.length;i+=.85) {
      const p=path.point(i)
      if (p[0]<-220 || p[0]>300 || p[1]>810)continue
      f.between(p,path.point(i+.2)).flat(0,.092,0,.18,2.36,0x645e54)
    }
    g.collision.fence(line,1.68,'railway')
  }
  for(const [,kind,poly] of map.areas) {
    if(kind!=='platform')continue
    f.mass(poly,.04,1.1,0x7d8188,0xcac6bd)
  }
}

const palette=[0xd7c7af,0xeee2c9,0xcebcac,0xcbd4d5,0xf3f0e6,0xebdfd6,0xa1adba,0xddd4bc]
const roofs=[0x49576a,0x665960,0x374957,0x808286,0x8d5142]
const glass=[0x32617b,0x456375,0x344a61,0x427784]

function facade(f,poly,height,base,paint,rand,detailed) {
  const steps=Math.max(1,Math.round(height/3.36))
  const story=height/steps
  // Faces are oriented out of their actual surveyed polygon.
  for(let [a,b] of pairs(poly,true)) {
    const len=distance(a,b)
    if(len<2.7)continue
    let side=f.between(a,b)
    if(inside(side.xy(0,.15),poly)) side=f.between(b,a)
    const n=Math.max(1,Math.floor(len/3.1))
    const pane=glass[Math.floor(rand()*glass.length)]
    const windows=Math.min(n,13)
    if(!detailed) {
      // At bay scale keep a single course of dark windows on the side that
      // faces the walk. Avoid high-detail glazing on distant house fronts.
      const [x,z]=side.xy(0,0),[fx,fz]=side.xy(0,1)
      if((fx-x)*(145-x)+(fz-z)*(245-z)<-200)continue
      const w=len*.35
      for(let j=0;j<steps;j++){
        const y=base+(j+.34)*story,t=y+story*.41
        side.quad([-w,y,.093],[w,y,.093],[w,t,.093],[-w,t,.093],pane)
      }
      continue
    }
    for(let j=0;j<steps;j++) {
      const y=base+(j+.54)*story
      for(let k=0;k<windows;k++) {
        const w=len/windows*.62
        const u=-len/2+(k+.5)*len/windows
        side.front(u,y,.035,w+.18,1.65,0xf2eee5)
        side.front(u,y,.065,w,1.47,pane,'glass')
        side.box(u,y,.089,.055,1.51,.065,0x9fa3a8)
        side.box(u,y-.795,.08,w+.23,.086,.23,0xe3e1d6)
      }
    }
    side.box(0,base+height-.11,.035,len,.19,.3,tone(paint,.85))
    if(rand()<.4)side.pole(len/2-.1,base,.16,.062,height,0xe3e1d3,6)
  }
}

// Conventional hipped roof on small, nearly rectangular footprints. Four
// surveyed corners define the eaves, with the ridge along the longer pair.
function hipRoof(f,poly,y,roof) {
  if(poly.length!==4)return
  let [a,b,c,d]=poly
  if(distance(a,b)<distance(b,c))[a,b,c,d]=[b,c,d,a]
  const len=distance(a,b),width=distance(b,c)
  if(len>24||width<3||width>14)return
  if(Math.abs(distance(d,c)-len)>len*.15||Math.abs(distance(a,d)-width)>width*.15)return
  if(Math.abs(distance(a,c)-distance(b,d))>1.4)return
  const left=midpoint(a,d),right=midpoint(b,c)
  const t=Math.min(.44,.32*width/len)
  const peak=s=>[left[0]+(right[0]-left[0])*s, y+Math.min(2.4,width*.27),
    left[1]+(right[1]-left[1])*s]
  const p=peak(t),q=peak(1-t)
  const [A,B,C,D]=[a,b,c,d].map(([x,z])=>[x,y,z])
  f.quad(A,B,q,p,roof)
  f.quad(C,D,p,q,roof)
  f.tri(B,C,q,roof)
  f.tri(D,A,p,roof)
}

export function buildHouses(g,map,special) {
  const f=g.frame()
  for(const [id,kind,levels,poly,h] of map.buildings) {
    if(special.has(id)) continue
    const hotel=headlandHotels.get(id)
    if(hotel) {
      hotel(f,poly,h)
      continue
    }
    const rand=seeded((id*7141)>>>0)
    const [x,z]=center(poly)
    const near=x>-135 && x<445 && z>-465 && z<860
    const steps=levels || (kind==='hotel'?6:kind==='roof'?1:1+Math.floor(rand()*2.6))
    const height=(kind==='commercial' || kind==='retail'?3.9:3.25)*steps+.4
    const paint=palette[Math.floor(rand()*palette.length)], roof=roofs[Math.floor(rand()*roofs.length)]
    const base=h>0?h-.24:-.3
    // The sampled height applies to the building centre. Extend a footing
    // down the slope so the downhill corners cannot hang above the terrain.
    if(base>-.3)f.wall(poly.concat([poly[0]]),-.3,base+.3,0x656867,0xa7a498)
    f.mass(poly,base,h+height,paint,roof,tone(paint,.67))
    if (near) g.collision.polygon(poly,'building '+id)
    if(kind!=='roof') {
      facade(f,poly,height,h,paint,rand,near && x>55)
    }
    const small=steps<=3 && ['house','residential','yes','gsi'].includes(kind)
    if(small && poly.length===4 && rand()<.8)hipRoof(f,poly,h+height,roof)
    else if (near && rand()<.51) f.box(x,h+height+.52,z,2.6,1.05,2.3,0xbab5a7)
  }
}
