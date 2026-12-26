import * as T from 'three'

// Photos 534, 535 and 538 show the wide steps beside a tree-lined road.
// The exact offset along the sports ground is inferred from the school plan.
export function sportsTerrace({group,maps,box,put,pillar,ellip,solid,sign}){
  const edge=46.03,base=49.43,h=1.7,z=171,w=11.4
  const slab=0x6a7b88,lip=0xa8b6c0,rail=0xb2bfc1,white=0xeae7dc
  box(44.79,0,z,2.48,h,68,0x93988c)
  box(44.79,h-.052,z,2.48,.052,68,0xb0a99c)
  solid(44.79,z,2.48,68,h)
  for(let i=0;i<10;i++){
    const d=(i+.5)*.34,rise=(i+1)*.17
    box(base-d,0,z,.34,rise,w,slab)
    solid(base-d,z,.34,w,rise)
    box(base-d+.146,rise,z,.043,.006,w,lip)
    // Level with the court at the north and south ends.
    for(const s of [-1,1]){
      const v=z+s*(37.4-d)
      box(44.79,0,v,2.48,rise,.34,slab)
      solid(44.79,v,2.48,.34,rise)
    }
  }
  for(const s of [-1,1]){
    const side=z+s*(w*.5+.11)
    put('block',47.73,.996,side,3.84,.17,.22,white,0,0,-Math.atan(.5))
    for(let i=0;i<10;i++)box(base-(i+.5)*.34,0,side,.34,.98+.17*(i-4),.21,0x909899)
    solid(47.73,side,3.4,.19,1.8)
    const bank=z+s*20
    const strip=new T.Mesh(new T.PlaneGeometry(Math.hypot(3.36,h),28),
      new T.MeshLambertMaterial({map:maps.grass,color:0x9b966b}))
    const uv=strip.geometry.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*6.2)
    strip.position.set(47.71,h/2,bank)
    strip.rotation.order='ZXY'
    strip.rotation.set(-Math.PI/2,0,-Math.atan(h/3.36))
    strip.name='球场 · 植草坡';strip.receiveShadow=true;group.add(strip)
    box(47.71,0,bank,3.36,.12,28,0x79624d)
    for(let i=0;i<4;i++)solid(46.45+i*.84,bank,.84,28,h*(.875-.25*i))
    for(const u of [6,34])box(47.7,0,z+s*u,3.35,h,.107,0x928a78)
    for(const u of [8.6,13.8,20.1,26.7,32]){
      const v=z+s*u
      pillar(edge,h,v,.042,1.08,rail)
      for(let j=0;j<3;j++)ellip(48.72,.39,v+j*.49,.51,.36,.45,j%2?0x53713c:0x759143)
    }
    for(const y of [h+.55,h+1.04])box(edge,y,bank,.055,.053,28,rail)
    solid(edge,bank,.12,28,1.1,h)
    ellip(49.6,.61,side+s*.49,.57,.82,.54,0x9f8051,.28)
    sign('美',50.175,.73,side+s*.49,.54,.61,Math.PI/2,'transparent','#c0161a')
  }
  // White rails with red bands and blue posts behind the stone steps.
  for(let i=-11;i<=11;i++)pillar(43.63,h,z+i*3,.042,1.09,0x4d7483)
  for(const y of [h+.43,h+.72,h+1.07])box(43.63,y,z,.064,.06,68,white)
  for(let i=-21;i<=21;i++)box(43.63,h+.72,z+i*1.5,.068,.065,.56,0xb13d32)
  solid(43.63,z,.126,68,1.15,h)
  for(const v of [162.55,179.45]){
    pillar(49.82,0,v,.078,5.5,0xf0ecdf)
    pillar(49.82,0,v,.094,2.12,0x1d5786)
    box(50.22,5.39,v,1.02,.134,.29,0x74878a)
    solid(49.82,v,.21,.21,5.53)
  }
}
