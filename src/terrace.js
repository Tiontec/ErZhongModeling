import * as T from 'three'

// Photos 534, 535 and 538 show the wide steps beside a tree-lined road.
// The exact offset along the sports ground is inferred from the school plan.
export function sportsTerrace({group,maps,box,put,pillar,ellip,solid,sign,tree}){
  const edge=46.03,base=49.43,h=1.7,z=171,w=11.8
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
    sign(s<0?'義':'美',50.175,.73,side+s*.49,.54,.61,Math.PI/2,'transparent','#c0161a')
  }
  // Keep the full width of the landing open, including its collision mesh.
  // Match the lower court grade on the back edge of this terrace.
  for(let j=0;j<10;j++){
    const x=43.55-(j+.5)*.34,t=(10-j)*.17
    box(x,0,z,.34,t,w,slab)
    box(x-.146,t,z,.043,.006,w,lip)
    solid(x,z,.34,w,t)
  }
  for(const v of [162.55,179.45]){
    pillar(49.82,0,v,.078,5.5,0xf0ecdf)
    pillar(49.82,0,v,.094,2.12,0x1d5786)
    box(50.22,5.39,v,1.02,.134,.29,0x74878a)
    solid(49.82,v,.21,.21,5.53)
  }
  // 529–531, 541: the dorm approach rises from the road on a shorter,
  // earth-coloured bank. Both side paths return to grade.
  const cx=63.05,cz=139.5
  box(cx,0,cz,6.25,1.43,38,0x754e38)
  box(cx,1.43,cz,6.25,.06,38,0xaaa398)
  solid(cx,cz,6.25,38,1.49)
  // 529: facing +X up the boys’ dorm steps, north (-Z) is on the left.
  // The raised path runs between the two buildings, clear of crosswalks.
  const end=114.175
  box(90.175,0,cz,48,1.43,12.92,0x837769)
  box(90.175,1.43,cz,48,.06,12.92,0xaaa398)
  solid(90.175,cz,48,12.92,1.49)
  for(let i=0;i<24;i++)box(67.175+i*2,1.49,cz,.019,.005,12.92,0x766f68)
  for(const side of [-1,1]){
    box(90.175,1.49,cz+side*4.73,48,.046,.36,0x838782)
    for(let i=0;i<132;i++)box(66.4+i*.36,1.537,cz+side*4.73,.17,.006,.3,0x535350)
  }
  pillar(57.07,0,134.76,.077,5.55,0xe7e7db)
  pillar(57.07,0,134.76,.086,1.81,0x275375)
  solid(57.07,134.76,.17,.17,5.55)
  box(57.07,5.47,134.45,.27,.105,.88,0xe7e7db)
  for(let i=0;i<9;i++){
    const a=59.925-(8.5-i)*.32,t=1.49*(i+1)/9
    const returnX=end+(8.5-i)*.32
    box(returnX,0,cz,.32,t,12.92,0x97958d)
    solid(returnX,cz,.32,12.92,t)
    for(const side of [-1,1]){
      box(a,0,cz+side*3.14,.32,t+.17,.21,0x7e7265)
      solid(a,cz+side*3.14,.32,.21,t+.17)
    }
    box(a,0,cz,.32,t,6.1,0x827f77)
    box(a-.141,t,cz,.036,.009,6.1,0xc5b7a4)
    solid(a,cz,.32,6.1,t)
    for(const s of [-1,1]){
      const b=cz+s*(19+(8.5-i)*.32)
      box(cx,0,b,6.25,t,.32,0x98988b)
      solid(cx,b,6.25,.32,t)
    }
  }
  for(const s of [-1,1]){
    const bank=cz+11.025*s
    const soil=new T.Mesh(new T.PlaneGeometry(Math.hypot(1.49,2.88),15.95),
      new T.MeshLambertMaterial({map:maps.grass,color:0x75563b}))
    soil.rotation.order='ZXY'
    soil.rotation.set(-Math.PI/2,0,Math.atan(1.49/2.88))
    soil.position.set(58.485,.745,bank)
    const uv=soil.geometry.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*4)
    soil.receiveShadow=true;soil.name='宿舍区 · 树根土坡';group.add(soil)
    for(let j=0;j<9;j++)solid(57.205+j*.32,bank,.32,15.95,1.49*(j+.5)/9)
    box(59.95,1.49,bank,.23,.12,15.95,0x888175)
    put('block',58.485,.93,cz+s*3.1,3.39,.15,.18,0x898177,0,0,Math.atan(1.49/2.88))
    for(const offset of [6.18,10.6,16.8]){
      const v=cz+s*offset
      tree(57.54,v,10.5+Math.cos(v)*1.78)
      for(let j=-1;j<=1;j++){
        let x=57.54,y=.29,a=v
        for(let k=0;k<6;k++){
          const dx=.25+.055*Math.cos(j+k),dy=dx*1.49/2.88
          const dz=.17*j+Math.sin(v+j+k*2.14)*.077,r=.095-.012*k
          put('pole',x+dx*.5,y+dy*.5,a+dz*.5,r,Math.hypot(dx,dy,dz)+.043,r,
            0x4c392c,0,-Math.atan2(dz,dx),-Math.atan2(Math.hypot(dx,dz),dy))
          x+=dx;y+=dy;a+=dz
        }
      }
    }
  }
  // Backboard and posts beside the landing.
  box(43.85,h,176.1,.18,3.35,.16,0x306782)
  box(43.85,h+2.88,176.1,.095,1.15,1.82,0x4486a7)
  box(43.79,h+3.12,176.1,.045,.56,.85,0xcfdbd7)
  put('ring',43.52,h+3.06,176.1,1,1,1,0xa94935,Math.PI/2)
  for(let i=0;i<6;i++){
    const a=146.5+2.9*i
    pillar(44.03,h,a,.04,3.15,rail)
    box(44.03,h+3.08,a+1.45,.045,.04,2.9,rail)
  }
}
