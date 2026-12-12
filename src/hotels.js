import { distance, inside, pairs } from './geo.js'

// The two headlands are seen across water, well outside the walking area.
// Keep the window groups in the same distance tier as the silhouettes.
const china=0xf3f3eb, warm=0xece2d3, ledge=0xe5e8e5, roof=0x72818b
function bank(side,width,base,stories,number,pitch=3.24,wide=false) {
  const step=width/number
  const half=step*(wide?.43:.34)
  for(let j=0;j<stories;j++){
    const low=base+j*pitch+pitch*.22,high=low+pitch*.56
    for(let k=0;k<number;k++){
      const u=(k+.5)*step-width/2
      const tone=[0x405c75,0x46687e,0x334d67,0x4d6878][(k+3*j)%4]
      const a=u-half,b=u+half
      side.quad([a,low,.2],[b,low,.2],[b,high,.2],[a,high,.2],tone)
    }
    if(wide){
      const w=width/2
      side.quad([-w,low-.24,.41],[w,low-.24,.41],[w,low+.05,.41],[-w,low+.05,.41],ledge)
    }
  }
}

function wing(f,p,base,top,paint) {
  // The footing vanishes into the green bank below the first window.
  f.wall([...p,p[0]],-.5,base+.5,0x3d5746,0x8d9180)
  f.mass(p,base,top,paint,roof,0xc4c6bf)
}

// Harbor Wing looks back towards the station. The surveyed ground drops
// from 27 to 7 m along this footprint. The long, low block steps down the hill.
function harbor(f,p,h) {
  const base=h-17.1
  wing(f,p,base,h+.55,china)
  for(const [a,b,n,tall] of [[12,13,9,false],[14,15,3,false],[16,17,6,true]]){
    const face=f.between(p[a],p[b])
    const len=distance(p[a],p[b])
    bank(face,len-1.1,base+.32,5,n,3.45,tall)
    face.box(0,h+.69,.27,len,.34,.67,china)
  }
  f.mass([p[0],p[1],p[2],p[3],p[4],p[5],p[15],p[16],p[17]],h+.5,h+3.97,china,roof)
  bank(f.between(p[16],p[17]),distance(p[16],p[17])-2,h+.64,1,6,3.2,true)
  f.between(p[16],p[17]).box(0,h+4,0,30,.48,.85,china)
}

function ocean(f,p,h) {
  const top=h+18.55
  wing(f,p,h-4.36,h+3.25,china)
  // Recessed upper storeys inside the much wider ground-floor footprint.
  const block=f.between(p[16],p[7])
  block.box(0,h+10.88,-7.6,67,15.3,13.86,china)
  block.box(0,top,-7.6,67.4,.39,14.21,ledge)
  for(const side of [block.at(0,-.67),block.at(0,-14.53,Math.PI)])
    bank(side,64.5,h+3.55,4,16,3.65,true)
  for(const edge of [-1,1]){
    const side=block.at(edge*33.5,-7.6,edge*Math.PI/2)
    for(let i=0;i<4;i++)
      side.box(0,h+4.26+i*3.65,.4,6.64,.52,1.86,ledge)
  }
  block.box(8,top+3.64,-7.6,9.3,7.24,11.9,china)
  block.box(8,top+7.25,-7.6,9.78,.46,12.3,ledge)
  bank(block.at(8,-1.65),5.6,top+.55,1,2,3.9)
}

// Toba Seaside Hotel spans several wings in one OSM polygon. Across the bay
// the low foreground wing drops towards the water below the eastern tower.
function seaside(f,p,h) {
  const base=h-13.5,top=h+10.82
  wing(f,p,base,top,warm)
  for(const [a,b] of pairs(p,true)){
    const len=distance(a,b)
    if(len<7)continue
    let side=f.between(a,b)
    if(inside(side.xy(0,.15),p))side=f.between(b,a)
    const [x,z]=side.xy(0,0),[X,Z]=side.xy(0,1)
    if((X-x)*(.54)+(Z-z)*.85>.56)continue
    bank(side,len-1.4,base+.71,7,Math.round(len/4.28),3.36)
  }
  const tower=p.slice(2,9)
  tower.push([850.24,p[2][1]])
  const cap=h+27.51
  f.mass(tower,top-.15,cap,china,roof)
  bank(f.between(p[7],p[8]),52.6,top,5,13,3.23)
  bank(f.between(p[8],tower.at(-1)),51.9,top,5,12,3.23)
  f.box(876,cap+1.77,876,12,3.54,12,china)
  f.box(792,top+1.32,848,9.22,2.64,11,china)
  f.box(723.5,top+.11,866,38.21,.59,14.56,0x96c8bb)
}

export const headlandHotels=new Map([[183706032,harbor],[183706034,ocean],[475467297,seaside]])
