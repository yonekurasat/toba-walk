import { distance, seeded, mix } from './geo.js'
import { WHITE, tone } from './model.js'
import { glazing, panels, metal, ivory, railing, planter, ink, vehicle } from './street.js'

export const aquariumIds=[183967154,183967144]
const china=0xfffefa, indigo=0x5272b9, lagoon=0x34c7c4
const salmon=0xf16086, ice=0x8fcbf0, marine=0x145f99
const blueGlass=0x344f6d

// Fan palms along Route 42. Each blade is folded about its radial vein, with
// a skirt of shorter old, dry fronds below the crown.
function palm(f,h,seed) {
  f=f.detail(2)
  const rnd=seeded(seed)
  const bend=.83*(rnd()-.5)
  const trunk=p=>[bend*p*p,p*h,.29*Math.sin(p*3.81)]
  const r=t=>.213+.16*Math.pow(1-t,2)+.06*t**13
  for(let i=0;i<17;i++) {
    const a=i/17,b=(i+1)/17
    f.rod(trunk(a),trunk(b),r(a),tone(0x86684d,.92+.37*rnd()),9,r(b),false)
    f.rod(trunk(b-.007),trunk(b),r(b)+.02,0x624c38,9,r(b)+.048,false)
  }
  f.obstacle(0,0,.32,'palm')
  const [x,y,z]=trunk(1)
  f.oval(x,y-.24,z,.47,.68,.43,0x694f32,9,6)
  const size=.81+h/45
  for(let i=0;i<28;i++) {
    const a=i*2.3996+rnd()*.62, dry=i<6
    const axis=-1.31+2.68*i/27+.13*rnd()
    const leaf=f.at(x,z,a,y-.3+i*.022)
    const length=size*(dry?.49:.77+.38*rnd())
    const cx=length*Math.cos(axis),cy=length*Math.sin(axis)
    const color=dry?0x976d38:[0x467836,0x345d30,0x4a8028,0x669030,0x528029][i%5]
    leaf.rod([0,0,0],[cx,cy,0],.054,dry?0xa17842:0x859439,4,.029,false)
    const blade=(j,t)=>{
      const theta=(j/16-.5)*2.05
      const u=t*length*Math.cos(theta)
      const slope=axis-t*.6
      return [cx+u*Math.cos(slope),cy+u*Math.sin(slope)-(j%2?.054:0)*t,t*length*Math.sin(theta)]
    }
    for(let k=0;k<16;k++) {
      const mid=blade(k,.47), b=blade(k+1,.47), a=blade(k+.14,1+rnd()*.25), end=blade(k+.93,1+rnd()*.2)
      const shade=tone(color,k%2?.82:1.33)
      leaf.tri([cx,cy,0],mid,b,shade)
      leaf.quad(mid,a,end,b,shade)
      leaf.tri(a,[(a[0]+end[0])*.5,a[1]-.34,(a[2]+end[2])*.5],end,tone(shade,.73))
    }
  }
}

function rooftop(f,u,v,y) {
  const ac=f.at(u,v,0,y)
  ac.box(0,.21,0,6.46,.42,3.12,metal)
  for(const x of [-1.86,0,1.86]) {
    ac.box(x,1.06,0,1.76,1.49,2.48,0xebe9df)
    ac.pole(x,1.76,0,.76,.32,0x8b969f,10)
    ac.pole(x,2.07,0,.65,.03,0x3a4552,10)
    ac.front(x,1.32,1.25,1.46,.61,0x798691)
  }
}

function logo(f,x,y,z,w=1) {
  const icon=f.at(x,z,0,y)
  icon.box(0,.53*w,0,3.99*w,1.15*w,.38,0x00beae)
  icon.box(0,-.63*w,0,1.31*w,1.18*w,.38,0x00bdb9)
  icon.front(0,.65*w,.21,3.91*w,.79*w,0x13c9bd)
  icon.box(0,-2.71*w,-.065,9.7*w,1.8*w,.18,china)
  icon.sign(0,-2.69*w,.044,9.64*w,1.86*w,'鳥羽水族館','#0b3998','#fffcf8')
}

function windows(f,x,y,w,h,n) {
  const pane=f.at(x,.15)
  pane.front(0,y,0,w+.18,h+.24,0x525866)
  pane.front(0,y+.02,.038,w,h,blueGlass,'glass')
  pane.box(0,y+h/2,.11,w+.26,.18,.28,0xeceee9)
  pane.box(0,y-h/2,.09,w+.13,.112,.18,metal)
  for(let i=0;i<=n;i++)pane.box((i/n-.5)*w,y,.049,.092,h,.129,0xb9bdb7)
  for(let i=0;i<n;i++)if(i%3===0) {
    pane.front(((i+.5)/n-.5)*w,y,.071,w/n-.1,h-.14,0x9aaaba,'glass')
  }
}

function mainWing(f,world,poly) {
  world.mass(poly,-.19,16.21,china,0xb0b7be,0xdfe4eb)
  world.b.collision.polygon(poly,'aquarium')
  // The principal facade has raised white corner blocks, with bands
  // stepping down to the left and right on a more recessed north wing.
  f.box(-25.35,17.32,-9.1,50.64,2.42,18.1,china)
  for(const x of [-44,-6.36])f.box(x,20.41,-4.68,12.56,4.47,9.26,china)
  panels(f.at(-25.39,.011),50.69,18.49,9.26,19,7,china)
  for(const x of [-44,-6.36])panels(f.at(x,.01),12.56,4.27,20.49,5,2,china)
  for (const [w,band] of [
    [50.67,.04,4.02,indigo],[48.17,4.01,7.87,indigo],[45.4,7.86,11.48,indigo],[40.55,11.46,14.02,indigo],
    [45.12,.04,4.12,ice],[41.56,4.08,6.13,ice],[37.83,5.81,10.59,lagoon],
    [35.74,4.87,6.63,0xe6f0f5],[32.97,.09,5.42,salmon]
  ].entries()) {
    // Multilayer strips are drawn at slightly different depths to keep the
    // pattern intact even looking lengthwise down the whole block.
    const [width,low,high,color]=band
    panels(f.at(-25.55,.062+w*.01),width,high-low,(low+high)/2,Math.round(width/2.67),1,color)
  }
  f.box(-25.38,.18,.12,50.74,.36,.28,0x8c969f)
  logo(f,-6.02,20.8,.343,1.06)
  logo(f.at(-74,-2.95),0,13.99,0,.83)
  for (const y of [12.52,16.07]) {
    for(let i=0;i<4;i++)windows(f,-34.53+i*5.89,y,i===3?3.67:4.94,1.64,i===3?2:3)
    windows(f,-44.28,y,1.02,1.63,1)
  }
  for(const x of [-21.46,-31.2])windows(f,x,8.91,4.82,.94,4)
  for(const x of [-22,-17.67,-13.32])windows(f,x,2.24,3.68,1.66,3)
  f.front(-26.4,2.04,.166,4.81,3.93,0x9e3152)
  f.front(-26.4,1.39,.187,4.29,2.64,0x4b233b)
  for(let i=0;i<11;i++)f.box(-26.4,1.1+i*.142,.209,4.3,.036,.082,0x9f8794)
  f.front(-24.5,8.63,.168,3.32,3.19,0x278b97)
  for(let i=0;i<5;i++)f.front(-24.5,7.36+.14*i,.181,3.31,.045,0x77b9bd)
  // Cut-out entrance and small curved blue-tiled annex.
  const kiosk=f.at(-6.63,.15)
  kiosk.box(0,1.52,1.47,9.46,3.01,2.89,0x94bad8)
  kiosk.box(0,3.37,1.52,9.88,1.19,3.06,0xa8cae1)
  panels(kiosk.at(0,3.064),9.86,1.16,3.37,26,3,0x9bc5e2)
  glazing(kiosk.at(0,2.961),8.73,.15,2.78,7,0x214959,0x9ca3a1,true)
  kiosk.sign(0,3.4,3.105,6.84,.865,'鳥羽水族館    TOBA AQUARIUM','#174777','#aacee8')
  kiosk.block(0,1.51,9.48,3,'aquarium annex')
  // Art on the facade is an original illustrated poster, not a map image.
  for(const u of [-39.55,-30.75]) {
    f.box(u,2.18,.183,2.67,3.78,.12,ink)
    f.front(u,2.18,.26,2.52,3.63,WHITE,'poster')
  }
  const wing=f.at(-78.56,-3.43)
  wing.box(0,16.31,-11.4,29,2.7,23.1,china)
  // The colour blocks meet at a single edge even at grazing angles.
  wing.front(0,3.22,0,55.25,6.22,0x93ccee)
  wing.front(0,7.66,0,55.25,2.66,0x3467ba)
  wing.front(-4.46,9.26,.054,22.68,3.17,indigo)
  for(let i=0;i<9;i++) {
    const u=i*5.8-22.7
    wing.rod([u,11.59,.018],[u,11.59,.16],.734,0xc5ccd4,20)
    wing.rod([u,11.59,.17],[u,11.59,.199],.597,0x20394a,20)
    windows(wing,u,3.44,3.38,1.68,3)
    wing.box(u,1.4,.3,3.56,.79,.88,0x7799b6)
  }
  const end=world.between(poly[4],poly[5])
  for(let i=0;i<5;i++)windows(end,-10+i*5.38,9.87,3.61,1.94,2)
  end.box(0,5.56,0,33.31,1.46,.21,indigo)
  for (const [x,z,h] of [[-37,-14,18.64],[-55,-9,16.2],[-62,-25,16.2],[-12,-28,16.2],[-20,-29,16.2]])
    rooftop(f,x,z,h)
  for(let i=0;i<5;i++)f.pole(-12+i*2.7,22.37,-2.22,.052,1.49,0xb5b8b7,6)
}

// The side seen across the channel beneath the Pearl Island bridge. The
// corners and setbacks come from the same OSM outlines as the street fronts.
function harbourSide(f,world,main,south) {
  const rose=0xe98ca3, mint=0x84c3c4
  function gallery(poly,i,paint,centres) {
    const edge=world.between(poly[i],poly[i+1])
    const width=distance(poly[i],poly[i+1])
    edge.front(0,2.92,.097,width,5.84,paint)
    edge.front(0,7.96,.097,width,4.24,0xe0ebee)
    edge.box(0,.45,.16,width,.91,.41,0x7f8583)
    edge.box(0,10.23,.07,width,.3,.42,0xc2c7ce)
    for(const u of centres) {
      edge.rod([u,8.64,.12],[u,8.64,.32],.96,0xb0b5b9,16)
      edge.rod([u,8.64,.33],[u,8.64,.53],.81,0x22374b,16)
    }
    return edge
  }
  function bay(edge,u,w,slits) {
    const frame=edge.at(u,0)
    frame.box(0,8.73,1.09,w,5.89,2.43,0xe5e8eb)
    frame.box(0,5.72,1.29,w+.14,.38,2.71,0x8f949f)
    frame.box(0,11.71,1.21,w+.24,.26,2.66,china)
    frame.front(0,4.98,.15,w,1.12,0x9d8187)
    for(let i=0;i<slits;i++)frame.front((i-(slits-1)/2)*1.49,9.1,2.38,.68,1.86,blueGlass)
    for(const k of [-1,1]) {
      frame.box(k*(w/2-.38),2.87,1.03,.65,5.68,1.28,ivory)
      frame.front(k*w*.24,2.4,.29,3.73,2.97,0xa3abb6)
    }
  }
  const hall=gallery(main,1,rose,[-37,-12,-4,35])
  bay(hall,-24,19,0)
  bay(hall,15,28,3)
  hall.box(-23,17.46,-4.63,39,3.06,9.2,china)
  hall.sign(-35,17.29,.18,12.61,1.92,'鳥羽水族館','#356593','#fffcf8')
  const end=gallery(main,3,0xf9d57f,[-8,-6])
  bay(end,4,14,0)
  const atrium=f.at(6.52,-26.03,Math.PI)
  glazing(atrium,12.29,5.23,9.6,10,blueGlass,ivory)
  atrium.box(0,4.88,.11,12.92,.61,1.24,ivory)
  for(const [i,slits] of [[5,3],[7,2]]) {
    const edge=gallery(south,i,mint,i===5?[-31,-27,28]:[-6])
    bay(edge,0,i===5?29:9,slits)
  }
}

function atrium(f) {
  // Central glazed canopy between the two large OSM footprints. A row of
  // alternating cross braces supports the projecting diamond at the front.
  f.box(6.36,6.25,-21.8,12.65,12.6,8.36,0xcdd8e1)
  f.block(6.36,-21.8,12.65,8.36,'aquarium')
  f.box(6.27,10.11,-12,12.58,.95,13.06,china)
  f.front(6.22,5.91,-17.58,12.23,7.83,0x2f4056)
  for(let j=0;j<3;j++){
    const k=f.at(2.19+j*4,-17.39)
    glazing(k,3.94,4.23,8.36,3,0x213649,metal,true)
    k.sign(0,8.87,.21,3.82,.57,'鳥羽水族館','#d2ebfb','#22588f')
  }
  for(const side of [-1,1]){
    const wall=f.at(6.23+side*6.05,-9.07,-side*Math.PI/2)
    wall.front(0,5.91,.06,17.67,11.86,indigo)
    wall.front(0,7.23,.084,17.67,2.99,china)
    wall.box(0,4.45,.56,17.67,.64,1.23,ivory)
    for(let i=-7;i<=7;i+=2) {
      wall.box(i,4.64,1.17,.055,2.32,.081,ink)
      wall.front(i+1,5.25,1.19,1.95,.98,0x94c2ca,'glass')
      wall.box(i+1,5.79,1.19,2,.071,.074,metal)
    }
  }
  const stairs=f.at(6.31,-.52)
  for(let j=0;j<24;j++) {
    const h=.148+(j+1)*.17
    stairs.box(0,h/2,-.36*j,9.1,h,.367,0xadaeb0)
    stairs.box(0,h-.023,-.36*j+.18,9.12,.05,.065,0xecebe6)
  }
  stairs.box(0,2.11,-13.12,12.41,4.22,9.31,0xf1f4ed)
  stairs.block(0,-8.87,12.47,18.14,'aquarium entrance steps')
  for (let side of [-1,0,1]) {
    const x=side*4.58
    for(let i=0;i<=6;i++)stairs.pole(x,.26+i*.68,-i*1.44,.042,1.11,metal,6)
    for(const y of [.93,1.29])stairs.rod([x,y,.27],[x,y+4.19,-8.62],.054,0xc7cece,8)
    if(side) {
      stairs.quad([x,.11,.23],[x,.12,-8.76],[x,5.29,-8.76],[x,1.19,.23],china)
      stairs.box(side*5.37,1.91,-11.33,1.49,4.23,13.56,0xfafdfe)
      stairs.front(side*5.38,2.04,-4.49,1.27,2.48,WHITE,'poster')
    }
  }
  for(const x of [1.1,11.94]){
    f.box(x,4.82,3.34,.39,9.66,.42,ivory)
    f.box(x,1.33,3.34,.68,2.66,.72,0xe9eaec)
    f.box(x,.27,3.34,.72,.54,.77,0x50687e)
    f.obstacle(x,3.34,.41,'canopy column')
    f.sign(x,1.8,3.723,.55,.85,x<6?'入場券\nTickets':'入口\nEntrance','#fff','#1161a5')
  }

  const point=(i,j)=>[[1.09,9.41],[6.52,13.88],[11.96,9.41],[6.52,4.94]][i].concat(j)
  for(const v of [4.22,1,-2.3,-5.6,-8.9,-12.2,-15.5]){
    const thick=v===4.22
    for(let i=0;i<4;i++) {
      const p=point(i,v),q=point((i+1)%4,v)
      if(i<2||thick)f.rod(p,q,thick?.171:.099,china,8)
      if(!thick&&i>=2)continue
      if(thick) {
        f.rod(p,[6.52,9.41,v],.107,china,7)
        const mid=p.map((e,j)=>(e+q[j])*.5)
        f.rod(mid,[6.52,9.41,v],.083,china,6)
      }
    }
    f.rod(point(0,v),point(2,v),.121,china,7)
    if(v===-15.5)continue
    for (const side of [0,2]) {
      const a=point(side,v),b=point(1,v),c=point(1,v-3.31),d=point(side,v-3.31)
      f.quad(a,b,c,d,0xaad7f1,'awning')
      f.rod(a,d,.147,china,7)
      f.rod(a,c,.075,ivory,5)
      f.rod(b,d,.075,ivory,5)
      for (const part of [.33,.66]) {
        const next=a.map((x,i)=>mix(x,b[i],part))
        f.rod(next,[next[0],next[1],next[2]-3.28],.045,china,5)
      }
    }
  }
  f.rod(point(1,4.24),point(1,-15.6),.169,china,8)
  // Entrance header, ticket windows and guide boards.
  f.box(6.56,4.68,2.87,10.79,1.29,.53,0x20374a)
  f.sign(6.56,4.72,3.159,10.45,1.28,'TOBA AQUARIUM','#62c9ff','#162c42')
  f.box(6.41,8.33,-10.02,10.15,2.56,.18,0x81c9d6)
  f.sign(6.41,8.36,-9.88,9.92,2.44,'鳥羽水族館\nTOBA AQUARIUM','#115e8f','#8ee2eb')
  const tickets=f.at(.42,1.45)
  tickets.front(0,1.52,0,1.96,2.86,0x204559,'glass')
  tickets.sign(0,2.83,.055,1.96,.69,'入場券売場\nTickets','#fff','#144580')
  tickets.box(0,.56,.23,2.06,1.13,.53,0xbfcbd4)
  tickets.box(0,1.17,.24,2.12,.11,.66,0x627889)
  for(const u of [-.68,.68])tickets.box(u,1.79,.12,.052,1.09,.225,metal)
  for (const x of [2.3,10.57]) {
    const b=f.at(x,4.15,x===2.3?.28:-.28)
    b.box(0,.91,0,1.16,1.66,.175,ivory)
    b.sign(0,.94,.102,1.03,1.49,x===2.3?'←\n入場券\nTickets':'↑\n入口\nEntrance','#f4faf4','#09689b')
    b.box(0,.21,.04,1.25,.26,.63,marine)
    b.block(0,0,1.25,.56,'poster stand')
  }
}

function southWing(f,world,poly) {
  world.b.collision.polygon(poly,'aquarium south wing')
  const local=poly.map(([x,z])=>[(x-f.x)*f.c-(z-f.z)*f.s,(x-f.x)*f.s+(z-f.z)*f.c])
  // A low, curved apron in front of the taller exhibit hall.
  f.mass(local,-.24,6.84,0xdde2e3,0xcaccc9,0x929baa)
  f.mass(local.slice(5,9).concat([[13.02,-1.09],[47,1.07],[69,13.1],[105,-7.62]]),
    6.81,15.3,0xf7f6f1,0xaeb3b1,0xe0e7ee)
  f.mass([[66,8.31],[105,-10.87],[128,9.63],[135.44,35.77],[102,35.34],[85,28.54]],
    6.82,13.02,0xe3eff6,0xc7c5bf)
  const wing=f.between([13.02,-1.09],[47,1.07])
  wing.front(0,10.34,.05,33.97,3.91,0x8fbfe1)
  wing.box(0,15.21,.053,34.4,.54,.64,china)
  glazing(wing.at(0,.16),29.41,9.58,12.33,18,0x5782a2,ivory)
  const far=f.between([47,1.07],[69,13.1])
  glazing(far.at(0,.14),23.84,9.58,12.33,13,blueGlass,china)
  const top=f.at(35,-16,0,15.34)
  for(let i=0;i<4;i++) {
    const side=top.at(0,0,i*Math.PI/2)
    side.tri([-10,0,10],[10,0,10],[0,7,0],0x45697e,'glass')
    side.rod([-10,0,10],[0,7,0],.19,ivory)
    for(let j=-8;j<=8;j+=2)side.rod([j,.12,10],[0,7,0],.053,metal,4)
  }
  for(const [x,z] of [[19,-18],[54,-17],[63,-19],[94,-22]])rooftop(f,x,z,15.29)
  for(let i=9;i<27;i++) {
    const a=local[i],b=local[i+1],w=distance(a,b)
    const side=f.between(a,b)
    side.front(0,2.46,.032,w,4.64,i<16?0x293c4d:0x3f555e,'glass')
    side.box(0,5.81,.224,w+.14,2.32,.69,china)
    side.box(0,4.67,.26,w+.2,.32,.79,0xc3c7cb)
    side.box(0,7.01,.28,w+.17,.22,.64,china)
    const n=Math.ceil(w/5.5)
    for(let k=0;k<n;k++){
      const u=(k/n-.5)*w
      side.box(u,2.41,.284,.64,4.86,.79,china)
      side.box(u,.31,.278,.69,.63,.84,0x728190)
      side.obstacle(u,.29,.46,'aquarium column')
      side.box(u,7.47,.53,.076,1.11,.068,metal)
    }
    side.box(0,7.94,.53,w+.1,.087,.086,metal)
    if(i===11) {
      side.sign(0,5.76,.6,w-.21,1.33,'← 鳥羽水族館   ENTRANCE','#fff','#056993')
      side.box(0,1.56,.39,1.83,3,.99,0x4f92bb)
      side.front(0,1.71,.9,1.6,1.11,0x14334b,'glass')
      side.sign(0,2.56,.92,1.54,.43,'案内所','#fff','#245884')
      side.block(0,.45,1.86,1.01,'information booth')
    } else if(i===12 || i===16 || i===23) {
      side.sign(0,5.84,.6,w-.14,1.61,'TOBA AQUARIUM','#1f73a7','#ffffff')
    } else if(w>7.5) {
      for(const x of [-1.83,1.83]){
        side.front(x,2.31,.106,2.02,2.98,WHITE,'poster')
      }
    }
  }
  // The white passage canopy follows the upper walkway around the bend.
  const passage=f.between([12.7,.32],[31.62,8.44])
  for(let i=0;i<8;i++) {
    const coord=(x,k)=>[x,9.47+1.52*Math.sin(k*Math.PI/8),2.16*Math.cos(k*Math.PI/8)]
    passage.quad(coord(-10.31,i),coord(10.31,i),coord(10.31,i+1),coord(-10.31,i+1),0xf1e7d7)
    for(let j=-10.36;j<=10.48;j+=2.08)passage.rod(coord(j,i),coord(j,i+1),.061,0x536276,5)
  }
  for(let j=-10.25;j<=10.46;j+=3.4)for(const s of [-1,1])
    passage.pole(j,6.77,s*2.17,.059,2.78,metal,6)
}

function approach(f) {
  const edge=[[-116,8.43],[-103,11.4],[-92,12.75],[-65,15.42],[-30,16.85],
    [8,18.51],[36,22.76],[54,28.7],[72,36.68],[89,46.72],[108,60.22]]
  const walk=[[-115,6.53],[-104,9.3],[-91,11.35],[-71,12.21],[-58,13.04],[-27,14.1],
    [-13,14.69],[11,16.62],[26,18.77],[40,22.06],[55,26.99],[70,32.96],[83,39.8],[92,45.64],[108,57.28]]
  f.floor([...edge,...[[109,33],[88,30],[61,10],[21,-2],[-108,-4],[-113,2]]],
    .082,0xe8c9ac,'plaza',3.86)
  f.strip(walk,.095,3.84,0xeeb99e,'plaza',0,3.28)
  f.strip(walk,.103,.295,0xf5bd44,'tactile',.49,.3)
  f.strip(edge,.112,.26,0xc6c4bc)
  railing(f,edge.slice(0,7),2.67,.72,0x646a71)
  railing(f,edge.slice(8),2.67,.72,0x646a71)
  for(const [x,z,h] of [[-103,4.2,8.3],[-76,5.52,10.74],[-55,6.35,8.67],[-43.62,7.91,10.87],
    [-32.96,8.68,9.33],[-19.68,8.82,11.32],[-11,8.19,10.41],[20.93,13.26,11.5],[38.2,17.93,9.04]]) {
    const plant=f.at(x,z)
    planter(plant,4.62,2.16)
    palm(plant,h,x*9371)
  }
  for(const [x,z,w] of [[-92,6.21,14.27],[-65,6.48,11.61],[-49.38,7.56,5.86],
    [-38.3,8.46,5.94],[-15.02,8.53,3.67],[27.9,13.49,8.65]]) {
    planter(f.at(x,z),w,1.63)
  }
  planter(f.at(-3.96,5.42),7.87,1.49)
  planter(f.at(14.04,8.31),2.51,2.29)
  for (const [x,v] of [[-84.82,-.045],[-70.11,.26],[-59.2,-.07],[-34.36,3.12],[-23.01,3.16]])
    vehicle(f.at(x,v,x< -54?0:Math.PI),x===-70.11?0x2464a1:ivory)
  const corner=f.at(-47.73,1.56)
  glazing(corner.at(0,1.26),4.76,.12,2.86,4,0x3a586c,0x7594a4,true)
  corner.box(0,3.37,0,5.59,.97,3.19,ice)
  corner.block(0,0,5.54,3.07,'side door')
  corner.sign(0,3.37,1.602,4.51,.77,'鳥羽水族館','#1d5582','#90caf1')
  // Banners set back from the sidewalk on either side of the stair.
  for(const x of [-3.56,15.26]){
    const post=f.at(x,x<0?5.43:8.27)
    post.pole(0,.08,0,.066,4.02,0x778c9b,8)
    post.box(.6,4.02,0,1.49,.069,.072,metal)
    post.front(.62,3.13,.031,1.22,1.75,WHITE,'poster')
    post.obstacle(0,0,.093,'banner')
  }
}

export function buildAquarium(g,map) {
  const world=g.frame()
  const [body,south]=aquariumIds.map(id=>map.buildings.find(b=>b[0]===id)[3])
  const f=world.at(...body[0],-Math.atan2(.744,.668))
  mainWing(f,world,body)
  harbourSide(f,world,body,south)
  southWing(f,world,south)
  atrium(f)
  approach(f)
}
