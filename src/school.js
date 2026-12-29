import {wingBoard} from './wingBoard.js'
import {wingTitle} from './term.js'
import {officeDoorOffset,officePorch,officeFront} from './officeFront.js'
import {rooms,floorRooms,furnishedRoom,classroom,washBay,washWindow} from './rooms.js'
import * as T from "three"
import {classroomLight} from './lighting.js'
// Local +Z faces the courtyard. Each opposite wing is rotated 180 degrees.
// [world X, north Z, south Z, north id, south id, bridge side].
export const wingPairs=[[-179,-8,32,6,5,-1],[-111,-8,32,1,2,1],[-177,77,121,3,4,-1]]
export const wings=wingPairs.flatMap(([x,a,b,i,j])=>[[x,a,1,i],[x,b,-1,j]])
export const galleryEdge=10.75, roofEdge=8.13, bridgeX=24.25
export const floorHeight=3.76,teachingFloors=6,roofHeight=floorHeight*teachingFloors
export const wingRooms=new Map(wings.map(([,,s,id])=>[id,
  Array.from({length:teachingFloors},(_,i)=>floorRooms(id,s,i+1))
]))
const rows=[-6.6,-1.96,2.54]
export function schoolLocation({x,y,z}){
  if(y<-.3)return ''
  for(const [cx,cz,s,id] of wings){
    if(Math.abs(x-cx)>26.6||(z-cz)*s< -9.08||(z-cz)*s>galleryEdge+.08||y>roofHeight+3.72)continue
    const floor=Math.min(teachingFloors,Math.max(1,1+Math.floor((y+.3)/floorHeight)))
    const wing=wingTitle(id)
    if(y>=roofHeight-.1)return wing+' · 七楼天台'
    const u=(x-cx)*s,v=(z-cz)*s
    const room=wingRooms.get(id)[floor-1].find(r=>Math.abs(u-r.u)<r.width/2&&v<r.front+.08)
    if(!room)return wing+' · '+floor+' 层'
    return wing+' · '+floor+'层 '+room.name
  }
  for(const [cx,a,b,,,side] of wingPairs){
    if(Math.abs(x-cx-side*bridgeX)<2.05&&z>a+galleryEdge&&z<b-galleryEdge&&y>floorHeight-.2&&y<roofHeight+2){
      return '教学区连廊 · '+(y>roofHeight-.2?'天台':(Math.floor((y+.3)/floorHeight)+1)+' 层')
    }
  }
  return ''
}
export function createSchool({scene,game}){
  const parent=new T.Group()
  parent.name='教学楼 · 开放区域'
  scene.add(parent)
  const stairs=staircase(),interior=classroom(parts,rows),doorModel=panel(),bay=washBay(parts)
  const sash=washWindow(parts),porch=officeFront(parts)
  classroomLight(interior.material,rows)
  const furnishings=new Map(['office','male','female'].map(k=>[k,furnishedRoom(k,parts)]))
  const doors=[],flights=[],moving=new Set()
  const gallery=scene.userData.galleryTemplate
  delete scene.userData.galleryTemplate
  const mat=new T.Matrix4(),local=new T.Matrix4()
  let near=null,location=''
  // Two wooden leaves swing into the classroom. Each wing has a single
  // instance batch for its doors. Only changing doors update their matrices.
  function draw(d){
    for(const side of [-1,1]){
      mat.makeRotationY((d.s===1?0:Math.PI)-side*d.f*Math.PI*.5)
      mat.setPosition(d.x+side*.81*d.s,d.y,d.z)
      if(side>0)mat.multiply(local.makeRotationY(Math.PI))
      mat.multiply(local.makeTranslation(.403,0,0))
      d.batch.setMatrixAt(d.i+(side>0?1:0),mat)
    }
    d.batch.instanceMatrix.needsUpdate=true
  }
  for(const [cx,cz,s,id] of wings){
    const batch=new T.InstancedMesh(doorModel.geometry,doorModel.material,teachingFloors*rooms.length*2)
    batch.name='教学楼'+id+' · 木门'
    batch.castShadow=batch.receiveShadow=true
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(batch)
    // One window batch per building, even from the far side of the garden.
    const windows=new T.InstancedMesh(sash.geometry,sash.material,teachingFloors*2)
    windows.name='教学楼'+id+' · 推拉窗'
    windows.castShadow=windows.receiveShadow=true
    for(let k=0;k<teachingFloors*2;k++){
      mat.makeRotationY(s===1?0:Math.PI)
      mat.setPosition(cx+(k%2?1:-1)*25.125,Math.floor(k/2)*fh,cz)
      windows.setMatrixAt(k,mat)
    }
    parent.add(windows)
    const board=wingBoard(id,parts)
    for(let l=0;l<teachingFloors;l++){
      const y=l*fh
      const index=board.clone()
      index.name=wingTitle(id)+' · '+(l+1)+'层楼层索引'
      index.position.set(cx,y,cz)
      if(s<0)index.rotation.y=Math.PI
      parent.add(index);flights.push(index)
      if(gallery){
        const balcony=id===6&&l===4?gallery:gallery.clone()
        if(balcony!==gallery){
          balcony.name='教学楼'+id+' · '+(l+1)+'层走廊'
          balcony.position.set(cx,y,cz+s*galleryEdge)
          if(s<0)balcony.rotation.y=Math.PI
          // The sixth floor is open to the sky. Ground-floor tiling sits on
          // the courtyard paving and there is no guardrail across its access.
          for(const item of [...balcony.children]){
            item.name=item.name.replace('⑥',String(id))
            if(!l&&item.userData.paving)item.position.y+=.041
            if((!l&&item.userData.raised)||(l===teachingFloors-1&&item.userData.sheltered))balcony.remove(item)
          }
          parent.add(balcony)
        }
        flights.push(balcony)
      }
      for(const side of [-1,1]){
        if(l){
          const sink=bay.mesh.clone(),x=cx+s*side*25.125
          sink.name='教学楼'+id+' · '+(l+1)+'层洗漱阳台'
          sink.position.set(x,y,cz)
          if(s<0)sink.rotation.y=Math.PI
          sink.scale.x=side
          for(const [dx,dz,w,d,h,b] of bay.colliders)game.staticBox(x+s*side*dx,cz+s*dz,w,d,h,y+b)
          flights.push(sink)
          parent.add(sink)
        }
        const flight=stairs.clone()
        flight.name='教学楼'+id+' · '+(l+1)+'层折返梯'
        flight.position.set(cx+s*side*21.25,y,cz)
        if(s<0)flight.rotation.y=Math.PI
        flight.scale.x=side
        flights.push(flight)
        parent.add(flight)
      }
      for(const [j,r] of wingRooms.get(id)[l].entries()){
        const x=cx+s*r.u,z=cz+s*r.front
        const number=r.name
        const model=furnishings.get(r.kind)
        const room=(model?.mesh||interior).clone()
        room.name=(id===4?'实验楼':'教学楼'+id)+' · '+(l+1)+'层'+(r.kind==='class'&&!r.assigned?'第'+(s>0?5-r.index:r.index)+'间':'')+number
        room.position.set(x,y,cz)
        if(s<0)room.rotation.y=Math.PI
        parent.add(room)
        if(model){
          for(const [dx,dz,w,d,h,b] of model.colliders)game.staticBox(x+s*dx,cz+s*dz,w,d,h,y+b)
        }else{
          const scale=r.width/9.4
          room.scale.x=scale
          for(const v of rows)game.staticBox(x-s*.62*scale,cz+s*v,5.57*scale,3.22,.823,y)
          game.staticBox(x+s*3.31*scale,cz-s*1.4,.85*scale,1.83,1.19,y)
        }
        const office=r.kind==='office'
        if(office){
          const facade=porch.clone()
          facade.name='教学楼'+id+' · '+(l+1)+'层办公室门廊'
          facade.position.set(x,y,z)
          if(s<0)facade.rotation.y=Math.PI
          parent.add(facade)
          flights.push(facade)
        }
        const doorX=office?x+s*officeDoorOffset:x
        const collider=game.staticBox(doorX,z,1.68,.097,2.42,y)
        const d={x:doorX,y,z,s,kind:r.kind,half:r.width*.5,room,batch,collider,number,i:(l*rooms.length+j)*2,f:0,open:false}
        doors.push(d);draw(d)
      }
    }
  }
  function update(dt,pos){
    near=null
    location=schoolLocation(pos)
    for(const flight of flights)flight.visible=Math.abs(flight.position.y-pos.y)<8&&flight.position.distanceToSquared(pos)<48*48
    for(const d of doors){
      const dx=pos.x-d.x,dz=pos.z-d.z,dy=Math.abs(pos.y-d.y)
      // Closed classroom doors and the window atlas are opaque. The
      // sliding sash at the back of each washroom has an open panel.
      const open=d.open||d.f>0
      const back=(d.kind==='male'||d.kind==='female')&&dz*d.s < -13
      d.room.visible=dy<3.4&&Math.abs(dx)<(open?15:back?6:d.half+.46)&&Math.abs(dz)<(back?31:22)&&
        (open||dz*d.s<.55)
      if(dy<1.3&&Math.abs(dx)<1.72&&Math.abs(dz)<2.15)near=d
    }
    for(const d of moving){
      d.f=T.MathUtils.clamp(d.f+(d.open?1:-1)*dt*3.5,0,1)
      draw(d)
      if(d.f===Number(d.open)){
        d.collider.setEnabled(!d.open);game.invalidate()
        moving.delete(d)
      }
    }
  }
  function use(){
    if(!near||moving.has(near))return false
    const d=near
    if(d.open&&Math.abs(game.pos.x-d.x)<1.17&&Math.abs(game.pos.z-d.z)<.32)return false
    d.open=!d.open
    if(!d.open){d.collider.setEnabled(true);game.invalidate()}
    moving.add(d)
    return true
  }
  return {
    update,use,
    get roomCount(){return doors.filter(d=>d.kind==='class').length},
    get doorCount(){return doors.length},
    get location(){return location},
    get prompt(){return near?(near.open?'关门':'开门')+' · '+near.number:''},
    showAll(){
      for(const flight of flights)flight.visible=true
      for(const d of doors)d.room.visible=true
    }
  }
}
const plaster=0xf5f2e9,brick=0xda994e,dark=0x262d32
const fh=floorHeight
// The photos establish the finishes and return staircase but not the full
// plans. Use the four repeating door bays in the exterior as a floor module.
export function teachingShell({id,box,block,windowPane,banner,bridge,floorBadge}){
  const H=roofHeight
  function wall(x,z,w,d,h,y,color){
    box(x,y,z,w,h,d,color,.84,.98)
    block(x,z,w,d,h,y)
  }
  block(0,-8.91,53,.18,H)
  box(0,0,-8.91,48,H,.18,brick,.84,.98)
  for(const s of [-1,1]){
    box(s*26.375,0,-8.91,.25,H,.18,brick)
    wall(s*26.425,-1.77,.15,14.46,H,0,brick)
    block(s*26.425,5.89,.15,.86,H)
    wall(s*23.75,1.28,.14,6.46,H,0,plaster)
    wall(s*21.25,-5.38,5,6.9,H,0,plaster)
    wall(s*18.8,-1.34,.16,15.32,H,0,plaster)
  }
  for(const x of [-11.2,-7.6,0,7.6,11.2])wall(x,-1.34,.16,15.32,H,0,plaster)
  for(let l=0;l<teachingFloors;l++){
    const y=l*fh
    // A continuous gallery with two open staircase mouths, one at each end.
    const top=l===teachingFloors-1, edge=top?roofEdge:galleryEdge
    block(0,(edge+6.18)/2,53,edge-6.18,.34,y+fh-.34)
    if(l){
      // Leave a real opening to the bridge. The outer guard prevents falls,
      // including when jumping next to the crenellated end of the balcony.
      block(-2.125*bridge,galleryEdge,48.75,.18,1.565,y)
      for(const side of [-1,1])block(side*26.42,8.53,.16,4.45,fh,y)
    }
    wall(0,-1.34,37.6,15.32,.23,y+fh-.23,plaster)
    for(const s of [-1,1]){
      box(s*25.125,y,-8.91,2.25,.82,.18,brick)
      box(s*25.125,y+3.12,-8.91,2.25,fh-3.12,.18,brick)
      wall(s*25.125,-1.34,2.75,15.32,.23,y+fh-.23,plaster)
      wall(s*21.25,5.42,5,1.84,.23,y+fh-.23,plaster)
      // A green glazed landing and a level plate, matching photos 553/554.
      {
        windowPane(s*21.25,y+2.54,-1.905,4.26,2.77,0,2,1.4)
        wall(s*21.25,-.75,5,2.3,.17,y+fh/2-.17,0xabaab2)
        block(s*21.25,2.43,.12,4.15,fh,y)
        for(const side of [-1,1]){
          const x=s*(21.25+side*1.22)
          for(let j=0;j<12;j++){
            const h=y+fh/2*(side===1?1:0)+(j+1)*fh/24
            const z=side===1?.4+(j+.5)*4.1/12:4.5-(j+.5)*4.1/12
            block(x,z,2.43,4.1/12,.25,h-.25)
          }
        }
      }
      // Ground floor has no return flight below the landing.
      if(!l)wall(s*22.48,2.42,2.45,4.14,1.87,0,plaster)
      box(s*26.33,y,5.42,.08,.98,1.84,plaster)
      if(l&&s===bridge){
        box(s*bridgeX,y+2.95,7.8,3.05,.32,.12,0x1c625b)
        banner('连廊  '+(l+1)+'F',s*bridgeX,y+3.11,7.73,2.8,.32,2,0x1c625b,0xffffff)
      }
      floorBadge(s*21.25,y+3.65,-1.683,l+2)
      banner('慢行',s*21.25,y+3.18,-1.683,.62,.24,0,0xb82424,0xffffff)
      const sign=s*21.25
      box(sign,y+2.67,4.56,4.84,.86,.23,plaster)
      banner((l===teachingFloors-1?'天台':'上楼')+'   '+(l+1)+'F',sign,y+3.05,4.7,2.2,.48,0,0x26695e,0xffffff)
      box(sign,y+2.66,4.89,1.61,.065,.23,0xfffbe4)
    }
    if(l&&l<teachingFloors-1)for(const u of [-11,6.8])block(u,galleryEdge-.41,1.29,.48,.78,y)
    for(const r of wingRooms.get(id)[l]){
      const {u:x,width:w,front:z}=r
      const office=r.kind==='office',doorX=office?x+officeDoorOffset:x
      if(office)officePorch({x,y,z,wall,block,box,windowPane})
      const color=r.kind==='male'?0x32658a:r.kind==='female'?0x94485d:r.kind==='class'?0xa8231e:0x246b5c
      wall(x,z,w,.18,fh-2.42,y+2.42,brick)
      for(const s of [-1,1]){
        const sideWidth=(w-1.68)/2-s*(doorX-x)
        const cx=doorX+s*(.84+sideWidth/2)
        wall(cx,z,sideWidth,.18,2.42,y,brick)
        box(cx,y,z+.114,sideWidth-.01,.91,.035,plaster)
        if(!office&&sideWidth>1){
          const middle=cx+s*.19,span=sideWidth-.98
          box(middle,y+.91,z+.11,span+.09,.073,.22,0xd1ccc1)
          windowPane(middle,y+.95,z+.123,span,2.09,0,3,1.22)
          windowPane(middle,y+.95,z-.115,span,2.09,2,1,1.35)
        }
        box(doorX+s*.852,y,z,.067,2.44,.26,0x743f2d)
      }
      box(doorX,y+2.4,z,1.77,.088,.26,0x713220)
      if(r.kind==='class'){
        // Behind the transom, a closed roller cover, never a hanging PVC door curtain.
        box(x,y+2.51,z+.18,1.96,.072,.08,0x49403a)
      }
      banner(r.name,doorX,y+2.84,z+.169,office?1.68:r.assigned?2.3:1.4,.39,0,color,0xfff9de)
      box(x,y+3.28,z+1.01,1.24,.07,.22,0xfffae6)
      if(w>3)for(const dx of w>4?[-1.82,1.82]:[0])windowPane(x+dx,y+1.01,-8.792,w>4?3.14:w-.5,2.11,0,2,1.75)
    }
  }
  // The final slab is the open roof. Preserve both return stair voids.
  const cap=0xbac4bf,rail=0x506162
  for(const s of [-1,1]){
    // The sixth-floor walkway has an open strip to the sky. Roof access
    // and the bridges remain sheltered on both ends of the teaching wing.
    const front=s>0, edge=front?roofEdge:-8.92, width=front?37.6:53
    const depth=galleryEdge+8.92,mid=(galleryEdge-8.92)/2
    wall(0,edge,width,.18,1.07,H,plaster)
    wall(s*26.41,mid,.18,depth,1.07,H,plaster)
    block(0,edge,width,.18,2.35,H)
    block(s*26.41,mid,.18,depth,2.35,H)
    box(0,H+1.07,edge,width,.066,.26,cap)
    box(s*26.41,H+1.07,mid,.26,.066,depth,cap)
    box(0,H+1.29,edge,width,.049,.049,rail)
    box(s*26.41,H+1.29,mid,.049,.049,depth,rail)
    for(let i=-1;i<=1;i+=.125)box(i*(width/2-.15),H+1.13,edge,.04,.16,.04,rail)
    for(let i=-4;i<=4;i++)box(s*26.41,H+1.13,mid+i*2.36,.04,.16,.04,rail)
    const span=galleryEdge-roofEdge,z=roofEdge+span/2
    wall(s*22.65,z,7.7,span,.34,H-.34,plaster)
    wall(s*18.87,z,.14,span,1.08,H,plaster)
    block(s*18.87,z,.14,span,2.35,H)
    const run=s===bridge?3.45:7.7
    wall(s*(18.8+run/2),galleryEdge,run,.18,1.08,H,plaster)
    block(s*(18.8+run/2),galleryEdge,run,.18,2.35,H)
    const x=s*21.25
    // Sheltered landing. The outer half of each stair is the exit.
    for(const dx of [-2.46,2.46])wall(x+dx,1.25,.14,6.5,3.05,H,brick)
    wall(x,-1.94,5,.16,3.05,H,plaster)
    windowPane(x,H+.81,-2.035,3.86,1.87,2,2)
    wall(s*20.03,4.46,2.47,.15,3.05,H,plaster)
    wall(x,4.46,5,.16,.57,H+2.48,brick)
    box(x,H+3.05,1.53,5.55,.24,7.6,plaster)
    banner('7F   下楼',s*22.47,H+2.76,4.56,1.65,.37,0,0x26695e,0xffffff)
    for(let j=0;j<4;j++){
      const a=s*(j*4.7+2.35)
      box(a,H+.001,-1.34,4.68,.009,15.29,j%2?0x878986:0x939592)
    }
  }
  for(let i=-4;i<=4;i++)box(0,H+.011,i*2,37.55,.003,.023,0x98998e)
}
// Reuse the same welded furniture, classroom and staircase geometry across
// floors. Each desk is still 3D but a furnished room consumes one draw call.
export function parts(){
  const pos=[],uv=[],colors=[],ids=[],unit=new T.BoxGeometry()
  const v=new T.Vector3(),tint=new T.Color()
  function box(x,y,z,w,h,d,color,rot=0,buried=-1){
    const start=pos.length/3
    tint.setHex(color)
    const ca=Math.cos(rot),sa=Math.sin(rot)
    for(let i=0;i<24;i++){
      v.fromBufferAttribute(unit.attributes.position,i)
      pos.push(x+w*v.x,y+h*v.y*ca-d*v.z*sa,z+d*v.z*ca+h*v.y*sa)
      const light=i<8?.83:i<12?1:i<16?.58:.91
      colors.push(tint.r*light,tint.g*light,tint.b*light)
      uv.push(.01,.01)
    }
    for(let i=0;i<36;i++)if((i/6|0)!==buried)ids.push(unit.index.array[i]+start)
  }
  // Coloured faces share the same batch as textured faces. The washroom
  // dividers and coiled hose need sloping edges that boxes cannot describe.
  const plain=[.01,.01,.01,.01,.01,.01,.01,.01]
  function art(vertices,texture=plain,color=0xffffff){
    const i=pos.length/3
    tint.setHex(color)
    for(const v of vertices){pos.push(...v);colors.push(tint.r,tint.g,tint.b)}
    ids.push(i,i+1,i+2,i,i+2,i+3)
    uv.push(...texture)
  }
  function finish(map=null,emission=0){
    unit.dispose()
    const g=new T.BufferGeometry()
    for(const [name,list,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(list,n))
    g.setIndex(ids);g.computeVertexNormals()
    const m=new T.MeshLambertMaterial({vertexColors:true,map,emissive:emission})
    const mesh=new T.Mesh(g,m)
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  return {box,art,finish}
}

function staircase(){
  const {box,finish}=parts()
  const step=4.1/12,rise=fh/24
  for(const side of [-1,1]){
    const x=side*1.22
    for(let j=0;j<12;j++){
      const h=(side===1?fh/2:0)+(j+1)*rise
      const z=2.45+side*(j-5.5)*step
      box(x,h-.116,z,2.42,.232,step,j%2?0xa16d62:0xaa756b)
      for(const edge of [-1,1])box(x+1.118*edge,h+.002,z,.166,.008,step,0x294940)
      box(x,h-.014,z-side*step*.46,2.39,.029,.043,0xcfb196)
      // Mid-spine balustrades, dark treads and return rails in 553/554.
      box(side*.06,h+.454,z,.039,.93,.048,dark)
      if(j===0||j===11)box(side*.06,h+.44,z,.08,.994,.071,dark)
    }
    const height=side===1?fh*.75:fh*.25,angle=-side*Math.atan2(rise,step)
    for(const z of [.45,4.43])box(side*.064,height+(z-2.45)*side*rise/step+.47,z,.074,1.02,.071,dark)
    box(side*.064,height+1,2.45,.095,.08,4.56,dark,angle)
    box(side*1.22,height-.14,2.45,2.43,.115,4.51,0xcac3ba,angle)
    box(side*.064,height+.21,2.45,.056,.055,4.49,dark,angle)
    box(side*2.396,height+.61,2.45,.042,1.36,4.48,0xf1f0ec,angle)
    box(side*2.362,height+.14,2.45,.042,.17,4.49,0x254c46,angle)
    box(side*2.4,2.48,-.74,.04,1.25,2.29,0xf1f0ec)
    box(side*2.362,1.96,-.74,.034,.16,2.29,0x254c46)
    box(side*.12,3.28,-1.77,.02,2.77,.05,0xe9ede6)
  }
  box(0,2.21,-1.81,4.85,.7,.14,0xf3eee7)
  for(let i=-10;i<=10;i++)box(i*.209,2.4,-1.66,.024,1.03,.024,dark)
  box(0,2.91,-1.66,4.3,.053,.057,dark)
  box(0,2.03,-1.66,4.3,.035,.037,dark)
  for(let i=-6;i<=6;i++)box(i*.344,3.91,-1.864,.052,2.76,.021,0x6f958a)
  box(0,3.41,-1.794,.26,3.77,.11,0xe4ded8)
  for(let i=-1;i<=1;i++)box(0,3.91+i*.84,-1.862,4.23,.054,.035,0x747e75)
  return finish(null,0x0d0c0a)
}

function panel(){
  const {box,finish}=parts()
  box(0,1.22,0,.808,2.39,.057,0x91462f)
  for(const side of [-1,1]){
    // The inner face of each raised panel is inside the solid door core.
    const z=side*.035,back=side>0?5:4
    for(let i=0;i<5;i++)box((i-2)*.146,1.216,z,.137,2.24,.017,i%2?0x993f2c:0x933a28,0,back)
    for(const h of [.16,.896,2.3])box(0,h,z,.793,.104,.031,0x85412c,0,back)
    box(.317,1.101,z*1.5,.091,.242,.064,0xbbc1b9)
    box(.248,1.117,z*3,.199,.035,.044,0xd1d3c3)
  }
  return finish(null,0x0a0705)
}
