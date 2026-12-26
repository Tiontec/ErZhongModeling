import * as T from 'three'

import {courtSteps} from './locations.js'

// The road between 永盛楼 and the north ends of the courts runs east-west.
// The stair rises towards +Z. Both flights meet the walkable landing.
export function sportsTerrace({group,maps,box,put,pillar,ellip,solid,sign,tree}){
  const {x,z,width,run,landing,height}=courtSteps
  const step=run/10,rise=height/10,mid=z+run+landing/2
  const slab=0x6a7b88,lip=0xa8b6c0
  box(x,0,mid,width, height,landing,slab)
  solid(x,mid,width,landing,height)
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const v=mid+s*(landing/2+(9.5-i)*step),h=rise*(i+1)
      box(x,0,v,width,h,step,slab)
      solid(x,v,width,step,h)
      box(x,h,v+s*.145,width,.007,.042,lip)
    }
    const edge=x+s*width/2
    for(const dir of [-1,1]){
      put('block',edge,.99,mid+dir*(landing+run)/2,.23,.18,3.82,0xc3cac7,dir*Math.atan(height/run))
    }
    box(edge,0,mid,.23,height+.18,landing,0x99a1a4)
    // Grass banks on either side. A solid curb separates each from the steps.
    const length=s<0?12:48,center=edge+s*length/2
    box(center,0,mid,length,height,landing,0x909684)
    solid(center,mid,length,landing,height)
    for(const dir of [-1,1]){
      const slope=new T.Mesh(new T.PlaneGeometry(length,Math.hypot(run,height)),
        new T.MeshLambertMaterial({map:maps.grass,color:0x9b966b}))
      const uv=slope.geometry.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*length/4)
      slope.position.set(center,height/2,mid+dir*(landing+run)/2)
      slope.rotation.x=-Math.PI/2+dir*Math.atan(height/run)
      slope.name='球场 · 植草坡';slope.receiveShadow=true;group.add(slope)
      for(let i=0;i<10;i++){
        const v=mid+dir*(landing/2+(9.5-i)*step),h=rise*(i+1)
        box(edge,0,v,.22,h+.074,step,0x939998)
        solid(center,v,length,step,h-rise/2)
      }
      const end=edge+s*length
      for(let i=0;i<10;i++)box(end,0,mid+dir*(landing/2+(9.5-i)*step),.15,rise*(i+1),step,slab)
    }
    solid(edge,mid,.23,2*run+landing,height+.21)
    box(edge+s*length,0,mid,.15,height,landing,slab)
    for(let d=1.55;d<length;d+=4.6){
      const u=edge+s*d
      pillar(u,height,mid,.047,1.11,0x899596)
      for(let j=0;j<3;j++)ellip(u+j*.42,.47,z+.85,.46,.39,.49,j%2?0x53713c:0x759143)
    }
    for(const h of [.55,1.05])box(center,height+h,mid,length,.05,.05,0x899596)
    solid(center,mid,length,.1,1.1,height)
    const lamp=edge+s*2.51
    pillar(lamp,0,z-.05,.078,5.5,0xf0ecdf)
    pillar(lamp,0,z-.05,.094,2.12,0x1d5786)
    box(lamp,5.39,z-.43,.29,.134,1.02,0x74878a)
    solid(lamp,z-.05,.21,.21,5.53)
    ellip(edge+s*.67,.61,z,.57,.82,.54,0x9f8051,.28)
    sign(s<0?'義':'美',edge+s*.67,.73,z-.55,.54,.61,Math.PI,'transparent','#c0161a')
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
}
