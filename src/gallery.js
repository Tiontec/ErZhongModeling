import * as T from 'three'
import {canvasMap,random} from './terrain.js'
import {floorHeight,galleryEdge,parts} from './school.js'
import {rooms} from './rooms.js'

// Teaching wing 6, fifth-floor overlook. 555 shows the tile and railing
// treatment. 497 and 499 give the sightlines to the opposite wing and pond.
export function upperGallery(scene){
  const cx=-179, floor=4*floorHeight
  const group=new T.Group()
  group.name='教学楼⑥ · 五层观景廊'
  group.position.set(cx,floor,galleryEdge-8)
  scene.userData.galleryTemplate=group
  scene.add(group)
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
    panel.userData.paving=rotation===-Math.PI/2
    panel.userData.raised=!panel.userData.paving
  }
  const depth=galleryEdge-6.35
  ceramic('走廊地砖','#efdcbd',52.58,depth,4.8,.39,.022,-depth/2,-Math.PI/2)
  ceramic('护墙白瓷砖','#f6f3ed',39.4,.99,.75,.35,.5,-.096,Math.PI)

  const steel=0xc4cdd0, dark=0x29292b, trim=0xe8e8df
  // Draw all close-up metalwork and recessed aluminium sashes once per
  // storey. The sixth floor remains clear of lower-storey beams and crates.
  const detail=parts()
  const add=(source,name,{sheltered=false,raised=true}={})=>{
    const mesh=source.finish(null,0x0c0b0a)
    mesh.name='教学楼⑥ · '+name
    mesh.userData.sheltered=sheltered
    mesh.userData.raised=raised
    group.add(mesh)
  }
  detail.box(0,1.151,-.021,39.35,.059,.064,dark)
  for(let i=-110;i<=110;i++)detail.box(i*.178,1.352,-.019,.018,.367,.018,steel)
  // The return railing continues the double bar at each washbasin bay.
  for(const s of [-1,1]){
    detail.box(26.4*s,1.146,-depth/2,.061,.06,depth,dark)
    for(let i=0;i<28;i++)detail.box(26.4*s,1.272,-i*depth/28,.024,.534,.024,steel)
  }
  add(detail,'走廊金属栏杆')
  const frames=parts()
  for(const room of rooms){
    if(room.kind!=='class')continue
    const z=room.front-galleryEdge+.163
    for(const side of [-1,1]){
      const x=room.u+side*2.51
      for(const y of [1,2.43,3.02])frames.box(x,y,z,1.99,.052,.053,trim)
      for(let k=-2;k<=2;k++)frames.box(x+k*.488,2,z,.04,2.06,.047,trim)
      const u=room.u+1.195*side
      frames.box(u,1.67,z-.017,.429,.563,.044,0xa42e21)
      frames.box(u,1.63,z+.011,.368,.406,.012,0xfbf6e6)
      for(let i=0;i<5;i++)frames.box(u,1.775-i*.068,z+.021,.273-.01*i,.024,.016,i===0?0xb73228:0x716a63)
    }
  }
  frames.box(0,3.21,-depth+.036,37.4,.037,.047,trim)
  add(frames,'窗框与班牌',{raised:false})

  const covered=parts()
  const box=(x,y,z,w,h,d,color)=>covered.box(x,y,z-1,w,h,d,color)
  for(const x of [-18.54,0,18.54]){
    box(x,1.71,.405,.47,3.42,.042,0xc47c32)
    for(let j=1;j<34;j++)box(x,j*.1,.381,.47,.004,.007,0x83512e)
    box(x,3.23,1-depth/2,.46,.36,depth,0xe2dbcc)
  }
  // 549: stackable blue bins and revision books against the tiled parapet.
  for(const x of [-11.35,-10.65,6.46,7.13]){
    box(x,.244,.59,.604,.426,.46,0x376c9e)
    box(x,.47,.59,.633,.055,.49,0x86b0c9)
    box(x,.369,.351,.14,.036,.018,0x182b46)
    for(let j=-3;j<=3;j++)box(x+j*.076,.223,.353,.016,.28,.015,0x5084af)
    for(let j=0;j<(x<0?6:3);j++){
      const u=x+.022*Math.sin(8*j)
      box(u,.52+j*.049,.57,.3,.042,.211,0xeee1c3)
      box(u,.544+j*.049,.57,.308,.008,.217,j%2?0x8d4948:0x35686b)
    }
  }
  box(18.54,1.45,.314,.44,.71,.15,0xa72823)
  box(18.54,1.46,.23,.36,.54,.02,0x5b3733)
  box(18.67,1.46,.201,.024,.131,.04,steel)
  add(covered,'走廊梁柱与书箱',{sheltered:true})
}
