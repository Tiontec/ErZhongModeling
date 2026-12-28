import * as T from 'three'
import {shuren} from './locations.js'
import {canvasMap} from './terrain.js'

// The lower paving continues around the east end of the hall. The ramp
// runs parallel to it, from the crosswalk up to the covered colonnade.
function approach({group,maps,solid,box,put}){
  const {head,foot,front,back,rise}=shuren.ramp
  const run=foot-head,slope=Math.atan2(-rise,run)
  const vertices=[head,rise,front,head,rise,back,foot,0,front,foot,0,back,head,0,front,head,0,back]
  const indices=[0,1,2,2,1,3,0,2,4,1,5,3]
  group.parent.userData.hallRamp={vertices,indices}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,1,0,0,run/5,1,run/5,0,0,.63,0,.37],2))
  g.setIndex(indices)
  const pavement=g.toNonIndexed();pavement.computeVertexNormals()
  const road=new T.Mesh(pavement,new T.MeshLambertMaterial({map:maps.grit,color:new T.Color(1.64,1.61,1.56)}))
  road.name='树人广场 · 德洋楼坡道'
  road.receiveShadow=true
  group.add(road)
  // Granite coping with a continuous slot under the rail, 04:48.
  const z=front+.125,stone=0xb4b6b3,cap=0xd9dad4
  const railEnd=foot-3.2,span=railEnd-head
  const height=x=>rise*(foot-x)/run
  for(const [y,h,w,c] of [[.25,.5,.25,stone],[.535,.07,.28,cap],[.827,.128,.25,cap]]){
    const x=head+span/2
    put('block',x,height(x)+y,z,span/Math.cos(slope),h,w,c,0,0,slope)
  }
  for(let i=1;i<=10;i++){
    const x=head+i*span/10,y=height(x)
    box(x,y-.06,z,.31,1.05,.33,stone)
    box(x,y+.97,z,.33,.075,.35,cap)
    box(x,y+.76,z,.34,.065,.36,cap)
    solid(x-span/20,z,span/10,.32,y+1)
  }
  // Small curb at the tree beds on the other side of the drive.
  put('block',head+run/2,rise/2+.055,back-.08,Math.hypot(run,rise),.14,.18,stone,0,0,slope)
}

// Photo 472. A single die-cut, double-sided panel instead of four separate
// labels. It faces the incoming walker, with the arrow toward the lower level.
function marker({group,maps,box,sign,solid}){
  const x=-50.2,z=111.62
  const map=canvasMap(512,1024,(c,w,h)=>{
    c.fillStyle='#ae202d'
    c.beginPath()
    c.moveTo(15,0);c.lineTo(361,72)
    c.bezierCurveTo(386,220,501,211,501,352)
    c.bezierCurveTo(501,514,230,597,402,h)
    c.lineTo(15,h);c.fill()
    c.save();c.clip()
    c.strokeStyle='#f5efda';c.lineWidth=4
    for(let i=0;i<24;i++){
      c.beginPath();c.ellipse(12,719,145,36,i*Math.PI/24,0,Math.PI*2);c.stroke()
    }
    c.restore()
    c.fillStyle='#f7f5eb';c.beginPath();c.arc(255,249,65,0,Math.PI*2);c.fill()
    c.strokeStyle='#17633e';c.lineWidth=10;c.beginPath();c.moveTo(219,242);c.lineTo(245,242)
    c.lineTo(229,271);c.lineTo(290,239);c.stroke()
    c.fillStyle='#dc3e32';c.beginPath();c.arc(251,223,7,0,Math.PI*2);c.fill()
    c.fillStyle=c.strokeStyle='#fff9ea';c.textAlign='center'
    c.font='bold 59px STKaiti,serif';c.fillText('树人广场',255,401)
    c.lineWidth=5;c.beginPath();c.arc(255,477,34,0,Math.PI*2);c.stroke()
    c.beginPath();c.moveTo(248,461);c.lineTo(264,477);c.lineTo(248,493);c.stroke()
    c.fillStyle='#9b1c23';c.font='bold 42px serif'
    Array.from('向上向善').forEach((letter,i)=>c.fillText(letter,395,656+i*60))
  })
  box(x,0,z,.48,.15,1.94,0x9c9c96)
  box(x,.15,z-.39,.16,3.02,.68,0xf7f4eb)
  box(x,.15,z+.38,.168,3.12,.82,0xa7202a)
  const m=new T.Mesh(new T.PlaneGeometry(1.8,3.32),new T.MeshLambertMaterial({map,alphaTest:.45,side:T.DoubleSide}))
  m.name='树人广场 · 导视牌';m.position.set(x+.09,1.81,z);m.rotation.y=Math.PI/2
  m.receiveShadow=m.castShadow=true;group.add(m)
  solid(x,z,.48,1.94,3.4)
  const boulder=new T.DodecahedronGeometry(1,2)
  const pos=boulder.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const r=1+.06*Math.sin(z*6+x*5)*Math.cos(y*7)
    pos.setXYZ(i,Math.min(.49,x*.68*r),y*1.36*r,z*.88*r+.095*y)
  }
  boulder.computeVertexNormals()
  const stone=new T.Mesh(boulder,new T.MeshLambertMaterial({map:maps.stone,color:new T.Color(2.8,1.48,.77)}))
  stone.name='树人广场 · 立德树人'
  stone.position.set(-50.2,1.085,104.58);stone.receiveShadow=stone.castShadow=true;group.add(stone)
  solid(-50.2,104.58,1.04,1.52,2.3)
  sign('立德树人',-49.705,1.15,104.58,.48,1.75,Math.PI/2,'transparent','#a31514')
}

export function shurenPlaza(parts){
  const {box,pillar,tree,hedge,solid}=parts
  approach(parts)
  marker(parts)
  forecourt(parts)
  // Round stone seat edges, dark soil and clipped planting. Reuse the
  // campus instance batches for every part, including the stored desks.
  for(const [x,z,r,h] of shuren.beds){
    pillar(x,0,z,r,.38,0x916751)
    pillar(x,.38,z,r+.05,.082,0xd3b9a3)
    pillar(x,.462,z,r-.21,.018,0x694a34)
    solid(x,z,r*1.46,r*1.46,.46)
    for(const s of [-1,1]){
      solid(x+s*r*.75,z,r*.45,r*.97,.46)
      solid(x,z+s*r*.75,r*.97,r*.45,.46)
    }
    if(z===82.9){
      parts.ellip(x,1.82,z,1.38,1.92,.61,0xa7633f,.16)
      solid(x,z,2.5,1.1,3.5)
    }else tree(x,z,h,1.08,.47)
    for(let i=0;i<12;i++){
      const a=Math.PI*i/6
      parts.ellip(x+Math.sin(a)*(r-.76),.63,z+Math.cos(a)*(r-.76),.59,.33,.59,i%2?0x51732c:0x41632d)
    }
  }
  for(const [x,z] of [[-72.6,112.5],[-61,112.5],[-53.2,112.5],[-70,130.3],[-60.4,130.3],[-55.5,101]]){
    box(x,.005,z,1.44,.021,1.44,0x594535)
    tree(x,z,9.25,.88)
  }
  for(const z of [113.1,124.9])hedge(-50.1,z,1.11,2.65,.81)
  // The sightline at z=116 stays open from the sidewalk to the hall.
  for(let i=0;i<6;i++){
    const x=-50.07,z=98.86+i*.68,metal=0x434548,wood=i%2?0xb07a4c:0x996238
    box(x,.7,z,.47,.061,.655,wood)
    box(x,.581,z,.415,.119,.619,0x825232)
    for(const s of [-1,1])for(const t of [-1,1]){
      box(x+s*.166,0,z+t*.25,.031,.7,.031,metal)
      if(i%3!==2)box(x+s*.154,1.052,z+t*.164,.027,.404,.027,metal)
    }
    if(i%3!==2){
      box(x,1.011,z,.386,.045,.388,wood)
      box(x-.176,.762,z,.04,.257,.37,wood)
    }
  }
  solid(-50.07,100.56,.49,4.06,1.42)
}

// 360.2 00:37–01:03. This broad flight faces the teaching wings across
// the street. It is independent of the senior courtyard and hall stairs.
function forecourt({group,maps,box,solid,pillar}){
  const {x,front,width,rise,run,count}=shuren.steps
  const top=front+run*count,h=rise*count,end=76
  for(let i=0;i<count;i++){
    const z=front+(i+.5)*run,y=rise*(i+1)
    box(x,0,z,width,y,run,i%2?0xb6afa6:0xaaa69f)
    box(x,y-.036,z-run/2+.028,width,.039,.085,0xd3cfc7)
    solid(x,z,width,run,y)
  }
  // Carry the landing back into the square. Same triangles for feet and tiles.
  const a=x-width/2,b=x+width/2
  const vertices=[a,h,top,a,0,end,b,h,top,b,0,end,a,0,top,b,0,top]
  const indices=[0,1,2,2,1,3,0,4,1,2,3,5]
  group.parent.userData.plazaApron={vertices,indices}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,2.56,4.25,0,4.25,2.56,.21,0,4.04,0],2))
  g.setIndex(indices)
  const deck=g.toNonIndexed();deck.computeVertexNormals()
  const mesh=new T.Mesh(deck,new T.MeshLambertMaterial({map:maps.tile,color:new T.Color(2.26,2.30,2.29)}))
  mesh.name='树人广场 · 宽阶平台';mesh.receiveShadow=true;group.add(mesh)
  for(const s of [-1,1]){
    const u=x+s*(width/2+4.6)
    box(u,0,top,9.2,.71,.52,0xb18b6b)
    box(u,.71,top,9.2,.063,.56,0xe2c9ad)
    solid(u,top,9.2,.56,.78)
    for(let i=1;i<5;i++)box(u,.14*i,top-.26,9.2,.012,.015,0x85604c)
    box(x+s*(width/2+.35),0,front+1.03,.7,.69,2.16,0xc79772)
    box(x+s*(width/2+.35),.69,front+1.03,.76,.082,2.21,0xe4d8bd)
    solid(x+s*(width/2+.35),front+1.03,.75,2.21,.78)
    // Glazed notice panels under the existing red tile eaves.
    for(let i=0;i<4;i++){
      const u=-102+s*(16.84+i*2.64)
      box(u,.28,105.24,2.6,1.22,.13,0x353834)
      box(u,.347,105.16,2.47,1.068,.041,0xeee9d8)
      box(u,1.163,105.132,2.38,.2,.026,0x9a2022)
      for(let j=0;j<4;j++){
        box(u-.873+j*.582,.448,105.134,.535,.62,.024,j%2?0xa8c2bf:0xcab891)
        box(u-.873+j*.582,.794,105.113,.453,.21,.021,j%2?0x497282:0x944e32)
      }
    }
  }
  const tx=-61.4,tz=91.6
  pillar(tx,0,tz,.26,.73,0x948377);pillar(tx,.73,tz,.80,.105,0xd5c6b8)
  solid(tx,tz,1.42,1.42,.83)
  for(let i=0;i<6;i++){
    const u=tx+1.29*Math.sin(i*Math.PI/3),v=tz+1.29*Math.cos(i*Math.PI/3)
    pillar(u,0,v,.167,.38,0x928376);pillar(u,.38,v,.245,.115,0xcabba8)
    solid(u,v,.45,.45,.495)
  }
}
