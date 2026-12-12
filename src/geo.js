// Coordinates are [east, south] in metres. Bearings start at north, clockwise.
export const TAU = 2 * Math.PI
export const rad = a => a * Math.PI / 180
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const mix = (a, b, t) => a + t * (b - a)
export const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const bearing = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1])
export const turn = angle => Math.atan2(Math.sin(angle), Math.cos(angle))
export const facing = (a, b) => Math.atan2(a[1] - b[1], b[0] - a[0])
export const midpoint = (a, b) => lerp(a, b, .5)
export const center = points => points.reduce(([x,z], p) =>
  [x + p[0] / points.length, z + p[1] / points.length], [0, 0])

export function seeded(seed = 17) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function inside([x,z], ring) {
  let hit = false
  for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
    const [ax,az] = ring[i], [bx,bz] = ring[j]
    if ((az>z) !== (bz>z) && x < (bx-ax)*(z-az)/(bz-az) + ax) hit = !hit
  }
  return hit
}

export function projection(x, z, a, b) {
  const dx = b[0]-a[0], dz = b[1]-a[1]
  return clamp(((x-a[0])*dx + (z-a[1])*dz)/(dx*dx + dz*dz || 1), 0, 1)
}

export function segmentDistSq(x,z,a,b) {
  const t = projection(x,z,a,b)
  const dx = x - mix(a[0],b[0],t), dz = z - mix(a[1],b[1],t)
  return dx*dx + dz*dz
}

export function pairs(points, closed = false) {
  return (closed ? points : points.slice(1)).map((_, i) => [points[i], points[(i+1)%points.length]])
}

// At corners use the intersection of the two offset segments so adjacent
// strips (road edges, pavement and railings) can share the same alignment.
export function miters(line) {
  const normal=(a,b)=>{
    const len=distance(a,b)||1
    return [(a[1]-b[1])/len,(b[0]-a[0])/len]
  }
  const dirs=pairs(line).map(([a,b])=>normal(a,b))
  return line.map((_,i)=>{
    const along=dirs[i-1]||dirs[0]
    const [u,v]=lerp(along,dirs[i]||along,.5)
    const m=Math.max(.25,u*u+v*v)
    return {nx:u/m,nz:v/m,along}
  })
}

export function parallel(line,offset) {
  const axes=miters(line)
  return line.map(([x,z],i)=>[x+axes[i].nx*offset,z+axes[i].nz*offset])
}

// Round only the immediate neighbourhood of a turn. Long spans stay exactly on the survey.
export function rounded(line, radius=1.35) {
  const out = [line[0]]
  for (let i=1; i<line.length-1; i++) {
    const p=line[i], a=line[i-1], b=line[i+1]
    const r=Math.min(radius, .42*distance(a,p), .42*distance(p,b))
    if (r<.02) continue
    const start=lerp(p,a,r/distance(p,a)), end=lerp(p,b,r/distance(p,b))
    for(let j=0;j<=5;j++) {
      const t=j/5
      out.push(lerp(lerp(start,p,t), lerp(p,end,t), t))
    }
  }
  out.push(line.at(-1))
  return out
}

export class Path {
  constructor(points) {
    this.points = points.filter((p,i) => !i || distance(p,points[i-1])>.001)
    this.at = [0]
    for (let i=1;i<this.points.length;i++) {
      this.at[i] = this.at[i-1] + distance(this.points[i-1], this.points[i])
    }
    this.length = this.at.at(-1)
  }

  point(s, offset=0) {
    s = clamp(s,0,this.length)
    let lo=1,hi=this.points.length-1
    while (lo<hi) {
      const mid=(lo+hi)>>1
      if (this.at[mid] < s) lo=mid+1
      else hi=mid
    }
    const a=this.points[lo-1], b=this.points[lo], len=this.at[lo]-this.at[lo-1]
    const p=lerp(a,b,(s-this.at[lo-1])/len)
    // Positive offsets are on the right side looking along the line.
    return [p[0]-(b[1]-a[1])*offset/len, p[1]+(b[0]-a[0])*offset/len]
  }

  nearest([x,z]) {
    let best=Infinity, s=0
    for (let i=1; i<this.points.length; i++) {
      const a=this.points[i-1], b=this.points[i], d=segmentDistSq(x,z,a,b)
      if (d<best) {
        best=d
        s=mix(this.at[i-1],this.at[i],projection(x,z,a,b))
      }
    }
    return {s, distance:Math.sqrt(best), point:this.point(s)}
  }
}

// Broad phase grid. Only the small set of nearby edges matters while sliding.
export class Collision {
  constructor(map) {
    this.cells = new Map()
    this.moving = []
    this.land = map.land[0]
    this.radius = .36
    this.boundary = [[-115,-154],[-44,-164],[25,-195],[30,-300],[138,-320],
      [163,-550],[235,-550],[470,-500],[470,840],[239,840],[233,775],[234,700],
      [211,633],[150,554],[119,505],[105,443],[116,333],[150,243],
      [138,155],[98,98],[0,43],[-115,-16]]
    this.fence(map.shore, .56, 'quay')
    this.fence(this.boundary.concat([this.boundary[0]]),0,'district')
  }

  add(item,x1,z1,x2,z2) {
    for(let x=Math.floor((x1-1)/12);x<=Math.floor((x2+1)/12);x++) {
      for(let z=Math.floor((z1-1)/12);z<=Math.floor((z2+1)/12);z++) {
        const key=x*10000+z
        if (!this.cells.has(key)) this.cells.set(key,[])
        this.cells.get(key).push(item)
      }
    }
  }

  circle(x,z,r,label='object') {
    this.add({x,z,r,label},x-r,z-r,x+r,z+r)
  }

  fence(line, r=.1,label='fence') {
    for (const [a,b] of pairs(line)) {
      this.add({a,b,r,label}, Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,
        Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r)
    }
  }

  polygon(poly,label='building') {
    const xs=poly.map(p=>p[0]), zs=poly.map(p=>p[1])
    this.add({poly,label},Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs))
    this.fence([...poly,poly[0]],0,label)
  }

  blocked(p, radius=this.radius) {
    const [x,z]=p
    if (!inside(p,this.boundary) || !inside(p,this.land)) return 'outside'
    for(const {a,b,r,label} of this.moving){
      if(Math.abs(x-a[0])<r+radius+3 && segmentDistSq(x,z,a,b)<(r+radius)**2)return label
    }
    const cell=this.cells.get(Math.floor(x/12)*10000+Math.floor(z/12))
    if (!cell) return null
    for(const obj of cell) {
      if (obj.poly) {
        if(inside(p,obj.poly)) return obj.label
        continue
      }
      const d=obj.a ? segmentDistSq(x,z,obj.a,obj.b) : (x-obj.x)**2+(z-obj.z)**2
      if (d<(radius+obj.r)**2) return obj.label
    }
    return null
  }

  move(p,dx,dz) {
    const steps=Math.max(1, Math.ceil(Math.hypot(dx,dz)/.16))
    dx/=steps
    dz/=steps
    for(let i=0;i<steps;i++) {
      const [x,z]=p, next=[x+dx,z+dz]
      if (!this.blocked(next)) p=next
      else if (dx && !this.blocked([x+dx,z])) p=[x+dx,z]
      else if (dz && !this.blocked([x,z+dz])) p=[x,z+dz]
      else break
    }
    return p
  }
}
