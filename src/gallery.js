import * as T from 'three'
import {canvasMap,random} from './terrain.js'

// Teaching wing 6, fifth-floor overlook. 555 shows the tile and railing
// treatment. 497 and 499 give the sightlines to the opposite wing and pond.
export function upperGallery(scene,solid){
  const cx=-179, floor=4*3.76
  const group=new T.Group()
  group.name='教学楼⑥ · 五层观景廊'
  group.position.set(cx,floor,0)
  scene.add(group)
  // The existing wing supplies the classroom wall and piers. Complete the
  // elevated walkway's collision envelope without extending it to ground level.
  solid(cx,-.37,40,2.78,.34,floor-.34)
  solid(cx,-.37,40,2.78,.34,floor+3.42)
  solid(cx,1,40,.18,3.42,floor)
  for(const side of [-1,1])solid(cx+side*19.74,-.37,.16,2.78,3.42,floor)

  function mesh(name,geometry,material,x,y,z){
    const o=new T.Mesh(geometry,material)
    o.position.set(x,y,z)
    o.name='教学楼⑥ · '+name
    o.receiveShadow=true
    group.add(o)
    return o
  }

  // Floor squares and the much smaller glazed tiles on the inside parapet.
  const rng=random(555)
  function ceramic(name,base,w,h,repeat,roughness,y,z,rotation){
    const tex=canvasMap(512,512,c=>{
      c.fillStyle='#918979';c.fillRect(0,0,512,512)
      for(let i=0;i<8;i++)for(let j=0;j<8;j++){
        const x=64*i+1,v=64*j+1
        c.fillStyle=base;c.fillRect(x,v,63,63)
        c.fillStyle='rgba(92,71,54,'+rng()*.08+')';c.fillRect(x,v,63,63)
        c.fillStyle='rgba(255,255,255,.5)';c.fillRect(x,v,62,1)
        c.fillRect(x,v,1,62)
      }
      for(let i=0;i<22000;i++){
        c.fillStyle='rgba(95,73,55,.10)'
        c.fillRect(rng()*512,rng()*512,1.5,1.5)
      }
    })
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.repeat.set(w/repeat,h/repeat)
    const panel=mesh(name,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({
      map:tex,bumpMap:tex,bumpScale:.003,roughness
    }),0,y,z)
    panel.rotation.x=rotation
  }
  ceramic('走廊地砖','#ecd9bf',39.4,2.56,4.8,.58,.005,-.37,-Math.PI/2)
  ceramic('护墙白瓷砖','#f2efea',39.4,.99,.78,.38,.5,.903,Math.PI)

  const steel=0xb4bec2, dark=0x464440, amber=0xc47c32
  const parts=[]
  function box(x,y,z,w,h,d,color){
    parts.push([x,y,z,w,h,d,color])
  }
  // Tube handrail above the existing continuous cap. Keep a clear central
  // view through the bars at the designated overlook.
  box(0,1.075,.989,39.35,.034,.065,dark)
  for(let i=-110;i<=110;i++)box(i*.178,1.139,.989,.018,.14,.018,steel)
  for(const side of [-1,1]){
    box(side*19.74,.52,-.37,.16,1.04,2.75,0xe4dfd3)
    box(side*19.74,1.21,-.37,.065,.054,2.75,steel)
    for(let j=0;j<14;j++)box(side*19.74,1.12,.88-j*.18,.022,.17,.022,steel)
  }
  for(const x of [-49/3,0,49/3]){
    box(x,1.71,.405,.47,3.42,.042,amber)
    for(let j=1;j<34;j++)box(x,j*.1,.381,.47,.004,.007,0x83512e)
    box(x,3.23,-.37,.46,.36,2.6,0xe2dbcc)
  }
  for(let i=1;i<11;i++){
    const x=(i-5.5)*49/12,door=i%3===1
    const w=door?2.27:49/12-.32, bottom=door?.12:.95, top=door?3.09:3.14
    for(const side of [-1,1]){
      box(x+side*(w*.5-.014),(bottom+top)/2,-1.592,.048,top-bottom,.09,steel)
      if(door)box(x+side*.129,1.19,-1.499,.035,.43,.032,0xc4ad7b)
    }
    for(const y of [bottom,top,2.58])box(x,y,-1.59,w,.051,.094,steel)
    if(!door){
      box(x,.886,-1.55,w+.05,.09,.21,0xc3bbb0)
      for(let j=-1;j<=1;j++)box(x+j*w/4,1.77,-1.596,.033,1.6,.058,0xf2efe9)
    }
    if(i%2===0){
      box(x,3.35,-.31,1.33,.095,.17,0xc6c2b8)
      box(x,3.295,-.31,1.22,.037,.122,0xfff9e4)
    }
  }
  const assembly=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
    roughness:.54,metalness:.12
  }),parts.length)
  assembly.name='教学楼⑥ · 走廊栏杆与窗框'
  assembly.receiveShadow=assembly.castShadow=true
  const matrix=new T.Matrix4(),tint=new T.Color()
  parts.forEach(([x,y,z,w,h,d,col],i)=>{
    assembly.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z))
    assembly.setColorAt(i,tint.setHex(col))
  })
  group.add(assembly)
}
