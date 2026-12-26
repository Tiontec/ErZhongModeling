import * as T from 'three'
import {canvasMap,random} from './terrain.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Teaching wing 6, fifth-floor overlook. 555 shows the tile and railing
// treatment. 497 and 499 give the sightlines to the opposite wing and pond.
export function upperGallery(scene){
  const cx=-179, floor=4*3.76
  const group=new T.Group()
  group.name='教学楼⑥ · 五层观景廊'
  group.position.set(cx,floor,0)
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
  }
  ceramic('走廊地砖','#ecd9bf',44.25,2.56,4.8,.58,.025,-.37,-Math.PI/2)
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
  for(const x of [-17.9,0,17.9]){
    box(x,1.71,.405,.47,3.42,.042,amber)
    for(let j=1;j<34;j++)box(x,j*.1,.381,.47,.004,.007,0x83512e)
    box(x,3.23,-.37,.46,.36,2.6,0xe2dbcc)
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
  box(16.32,1.45,.314,.44,.71,.15,0xa72823)
  box(16.32,1.46,.23,.36,.54,.02,0x5b3733)
  box(16.45,1.46,.201,.024,.131,.04,steel)
  // Batch once and reuse this geometry on the other storeys in both
  // the browser and the exported GLB file.
  const geometry=mergeGeometries(parts.map(([x,y,z,w,h,d,col])=>{
    const g=new T.BoxGeometry(w,h,d).translate(x,y,z)
    const tint=new T.Color(col),array=new Float32Array(g.attributes.position.count*3)
    for(let k=0;k<array.length;k+=3)tint.toArray(array,k)
    g.setAttribute('color',new T.BufferAttribute(array,3))
    return g
  }))
  const assembly=mesh('走廊栏杆与窗框',geometry,new T.MeshStandardMaterial({
    roughness:.54,metalness:.12,vertexColors:true
  }),0,0,0)
  assembly.castShadow=true
}
