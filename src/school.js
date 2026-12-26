import {rooms,doorName,furnishedRoom} from './rooms.js'
import * as T from "three"
import {classroomLight} from './lighting.js'
// Local +Z faces the courtyard. Each opposite wing is rotated 180 degrees.
const wings = [
  [-111,-8,1,1],[-111,32,-1,2],[-177,77,1,3],[-177,121,-1,4],
  [-179,32,-1,5],[-179,-8,1,6]
]
export const floorHeight=3.76,teachingFloors=6,roofHeight=floorHeight*teachingFloors
const rows=[-6.6,-1.96,2.54]
export function schoolLocation({x,y,z}){
  for(const [cx,cz,s,id] of wings){
    if(Math.abs(x-cx)>26.6||Math.abs(z-cz)>9.08||y>roofHeight+3.72)continue
    const floor=Math.min(teachingFloors,Math.max(1,1+Math.floor((y+.3)/floorHeight)))
    const wing=id===4?'实验楼':'教学楼'+'①②③④⑤⑥'[id-1]
    if(y>=roofHeight-.1)return wing+' · 七楼天台'
    const u=(x-cx)*s,v=(z-cz)*s
    const room=rooms.find(r=>Math.abs(u-r.u)<r.width/2&&v<r.front+.08)
    if(!room)return wing+' · '+floor+' 层'
    const name=doorName(room,floor)
    return wing+' · '+(room.kind==='class'?name+' 室':floor+'层 '+name)
  }
  return ''
}
export function createSchool({scene,game}){
  const parent=new T.Group()
  parent.name='教学楼 · 开放区域'
  scene.add(parent)
  const stairs=staircase(),interior=classroom(),doorModel=panel()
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
    for(let l=0;l<teachingFloors;l++){
      const y=l*fh
      if(gallery){
        const balcony=id===6&&l===4?gallery:l?gallery.clone():gallery.children[0].clone()
        if(balcony!==gallery){
          balcony.name='教学楼'+id+' · '+(l+1)+'层走廊'
          if(l){
            for(const item of balcony.children)item.name=item.name.replace('⑥',String(id))
            balcony.position.set(cx,y,cz+8*s)
            if(s<0)balcony.rotation.y=Math.PI
          }else balcony.position.set(cx,.041,cz+7.63*s)
          parent.add(balcony)
        }
        flights.push(balcony)
      }
      for(const side of [-1,1]){
        const flight=stairs.clone()
        flight.name='教学楼'+id+' · '+(l+1)+'层折返梯'
        flight.position.set(cx+s*side*21.25,y,cz)
        if(s<0)flight.rotation.y=Math.PI
        flight.scale.x=side
        flights.push(flight)
        parent.add(flight)
      }
      for(const [j,r] of rooms.entries()){
        const x=cx+s*r.u,z=cz+s*r.front
        const number=doorName(r,l+1)
        const model=furnishings.get(r.kind)
        const room=(model?.mesh||interior).clone()
        room.name='教学楼'+id+' · '+(model?(l+1)+'层'+number:number+'室')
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
        const collider=game.staticBox(x,z,1.68,.097,2.42,y)
        const d={x,y,z,s,kind:r.kind,half:r.width*.5,room,batch,collider,number,i:(l*rooms.length+j)*2,f:0,open:false}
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
      // The window atlas and closed door are opaque. Retain the room on
      // both sides of the threshold and throughout the entire door swing.
      const open=d.open||d.f>0
      d.room.visible=dy<3.4&&Math.abs(dx)<(open?15:d.half+.46)&&Math.abs(dz)<22&&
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
const plaster=0xf5f2e9,brick=0xd59b5b,dark=0x262d32
const fh=floorHeight
// The photos establish the finishes and return staircase but not the full
// plans. Use the four repeating door bays in the exterior as a floor module.
export function teachingShell({box,block,windowPane,banner}){
  const H=roofHeight
  function wall(x,z,w,d,h,y,color){
    box(x,y,z,w,h,d,color,.84,.98)
    block(x,z,w,d,h,y)
  }
  wall(0,-8.91,53,.18,H,0,brick)
  for(const s of [-1,1]){
    wall(s*26.425,-1.34,.15,15.32,H,0,brick)
    wall(s*23.75,1.28,.14,6.46,H,0,plaster)
    wall(s*21.25,-5.38,5,6.9,H,0,plaster)
    wall(s*18.8,-1.34,.16,15.32,H,0,plaster)
  }
  for(const x of [-11.2,-7.6,0,7.6,11.2])wall(x,-1.34,.16,15.32,H,0,plaster)
  for(let l=0;l<teachingFloors;l++){
    const y=l*fh
    // A continuous gallery with two open staircase mouths, one at each end.
    block(0,7.63,53,2.9,.34,y+fh-.34)
    if(l)block(0,9,53,.18,fh,y)
    wall(0,-1.34,37.6,15.32,.23,y+fh-.23,plaster)
    for(const s of [-1,1]){
      wall(s*25.125,-1.34,2.75,15.32,.23,y+fh-.23,plaster)
      wall(s*21.25,5.42,5,1.84,.23,y+fh-.23,plaster)
      // A green glazed landing and a level plate, matching photos 553/554.
      {
        windowPane(s*21.25,y+2.54,-1.905,4.26,2.77,0,2,1.4)
        wall(s*21.25,-.75,5,2.3,.17,y+fh/2-.17,0xb99b87)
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
      // The tiled end bay has paired stainless basins (550–552).
      if(l){
        const side=s*26.33
        box(side,y,5.42,.08,1.32,1.84,plaster)
        for(let k=1;k<13;k++)box(s*26.284,y+.1*k,5.42,.015,.005,1.84,0xadb0a8)
        for(let k=-8;k<=8;k++)box(s*26.284,y,5.42+.1*k,.015,1.32,.005,0xadb0a8)
        for(const z of [4.99,5.86]){
          box(s*26.07,y+.66,z,.44,.15,.48,0x909fa3)
          box(s*26.07,y+.81,z,.36,.008,.39,0x596b70)
          box(s*26.22,y+1.03,z,.25,.04,.037,0xbac9c6)
          box(s*26.09,y+.96,z,.038,.083,.037,0x718990)
          box(s*26.09,y+.07,z,.042,.59,.042,0x747275)
          block(s*26.06,z,.45,.48,.81,y)
        }
        box(s*26.12,y+.06,5.46,.06,.065,1.73,0x606564)
        box(s*26.24,y,6.22,.091,fh,.097,0xd2cebe)
      }
      const sign=s*21.25
      box(sign,y+2.67,4.56,4.84,.86,.23,plaster)
      banner((l===teachingFloors-1?'天台':'上楼')+'   '+(l+1)+'F',sign,y+3.05,4.7,2.2,.48,0,0x26695e,0xffffff)
      box(sign,y+2.66,4.89,1.61,.065,.23,0xfffbe4)
    }
    if(l)for(const u of [-11,6.8])block(u,8.59,1.29,.48,.78,y)
    for(const r of rooms){
      const {u:x,width:w,front:z}=r
      const sideWidth=(w-1.68)/2
      const color=r.kind==='male'?0x32658a:r.kind==='female'?0x94485d:0x246b5c
      wall(x,z,w,.18,fh-2.42,y+2.42,brick)
      for(const s of [-1,1]){
        const cx=x+s*(.84+sideWidth/2)
        wall(cx,z,sideWidth,.18,2.42,y,brick)
        box(cx,y,z+.114,sideWidth-.01,.91,.035,plaster)
        if(sideWidth>1){
          box(cx,y+.91,z+.11,sideWidth-.22,.073,.22,0xd1ccc1)
          windowPane(cx,y+.95,z+.123,sideWidth-.32,2.09,0,1,.93)
          windowPane(cx,y+.95,z-.115,sideWidth-.32,2.09,2,1,1.35)
        }
        box(x+s*.852,y,z,.067,2.44,.26,0x743f2d)
      }
      box(x,y+2.4,z,1.77,.088,.26,0x743f2d)
      banner(doorName(r,l+1),x,y+2.84,z+.15,r.kind==='office'?2.38:1.32,.39,0,color,0xfff9de)
      box(x,y+3.28,z+1.01,1.24,.07,.22,0xfffae6)
      for(const dx of w>4?[-1.82,1.82]:[0])windowPane(x+dx,y+1.01,-8.792,w>4?3.14:w-.5,2.11,0,2,1.75)
    }
  }
  // The final slab is the open roof. Preserve both return stair voids.
  const cap=0xbac4bf,rail=0x506162
  for(const s of [-1,1]){
    wall(0,s*8.92,53,.18,1.07,H,plaster)
    wall(s*26.41,0,.18,17.8,1.07,H,plaster)
    block(0,s*8.92,53,.18,2.35,H)
    block(s*26.41,0,.18,17.8,2.35,H)
    box(0,H+1.07,s*8.92,53,.066,.26,cap)
    box(s*26.41,H+1.07,0,.26,.066,17.8,cap)
    box(0,H+1.29,s*8.92,53,.049,.049,rail)
    box(s*26.41,H+1.29,0,.049,.049,17.8,rail)
    for(let i=-13;i<=13;i++)box(i*2,H+1.13,s*8.92,.04,.16,.04,rail)
    for(let i=-4;i<=4;i++)box(s*26.41,H+1.13,i*2,.04,.16,.04,rail)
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
      box(a,H+.001,-1.34,4.68,.009,15.29,j%2?0xcac9be:0xcecdc4)
    }
  }
  for(let i=-4;i<=4;i++)box(0,H+.011,i*2,37.55,.003,.023,0x98998e)
}
// Reuse the same welded furniture, classroom and staircase geometry across
// floors. Each desk is still 3D but a furnished room consumes one draw call.
function parts(){
  const pos=[],uv=[],colors=[],ids=[],unit=new T.BoxGeometry()
  const v=new T.Vector3(),tint=new T.Color()
  function box(x,y,z,w,h,d,color,rot=0){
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
    for(const index of unit.index.array)ids.push(index+start)
  }
  function art(vertices,texture){
    const i=pos.length/3
    for(const v of vertices){pos.push(...v);colors.push(1,1,1)}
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
      for(const edge of [-1,1])box(x+.99*edge,h+.002,z,.4,.008,step,0x4a4545)
      box(x,h-.014,z-side*step*.46,2.39,.029,.043,0xcfb196)
      // Mid-spine balustrades, dark treads and return rails in 553/554.
      box(side*.06,h+.454,z,.039,.93,.048,dark)
      if(j===0||j===11)box(side*.06,h+.44,z,.08,.994,.071,dark)
    }
    const height=side===1?fh*.75:fh*.25,angle=-side*Math.atan2(rise,step)
    for(const z of [.45,4.43])box(side*.064,height+(z-2.45)*side*rise/step+.47,z,.074,1.02,.071,dark)
    box(side*.064,height+1,2.45,.095,.08,4.56,dark,angle)
    box(side*1.22,height-.14,2.45,2.43,.115,4.51,0xcac3ba,angle)
    box(side*2.4,height+.92,2.45,.083,.067,4.46,0xcfc8b4,angle)
  }
  for(let i=-11;i<=11;i++)box(i*.19,3.91,-1.864,.018,2.76,.021,0x6f958a)
  for(let i=-1;i<=1;i++)box(0,3.91+i*.84,-1.862,4.23,.054,.035,0x747e75)
  return finish(null,0x0d0c0a)
}

function classroom(){
  const {box,art,finish}=parts()
  const map=document.createElement('canvas')
  map.width=1024;map.height=512
  const c=map.getContext('2d')
  c.fillStyle='white';c.fillRect(0,0,1024,512)
  c.fillStyle='#184940';c.fillRect(0,0,1024,470)
  // Inspired by the multicolour chalk, ceiling fixtures and desks in 522,
  // 523 and 558. The blackboard writing is illustrative, without names.
  for(let i=0;i<1300;i++){
    c.fillStyle='rgba(221,235,226,.025)'
    c.fillRect((i*407)%1024,(i*313)%470,35,6)
  }
  c.strokeStyle='#c2dbb3';c.lineWidth=2
  c.strokeRect(15,15,994,438)
  c.fillStyle='#fff0c2';c.textAlign='center';c.font='bold 65px "Noto Serif CJK SC",serif'
  c.fillText('海 纳 百 川    有 容 乃 大',512,119)
  c.font='italic 44px serif';c.fillStyle='#d0e6ed'
  c.fillText('sin² α + cos² α = 1',276,243)
  c.fillText('a² + b² = c²',270,347)
  c.beginPath();c.moveTo(633,189);c.lineTo(633,391);c.lineTo(909,391);c.closePath();c.stroke()
  c.strokeRect(633,367,24,24)
  for(const [ch,x,y] of [['a',607,299],['b',768,429],['c',805,262]]){
    c.fillStyle='#efa891';c.fillText(ch,x,y)
  }
  const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace
  const wood=0xca905b,metal=0x88958d,book=0xefe4cd
  // Beige ceramic floor and flush joints, as in 555.
  box(0,-.016,-1.345,9.235,.075,14.895,0xdccab0)
  for(let i=-7;i<=7;i++)box(i*.6,.022,-1.345,.009,.003,14.89,0x968672)
  for(let i=-14;i<11;i++)box(0,.022,i*.6,9.235,.003,.009,0xa09485)
  box(4.52,1.71,-1.4,.125,1.99,5.66,0x795640)
  art([[4.45,.8,-4.13],[4.45,.8,1.33],[4.45,2.62,1.33],[4.45,2.62,-4.13]],[0,.094,1,.094,1,.997,0,.997])
  box(4.39,.722,-1.4,.19,.054,5.4,0xb1b2a4)
  box(4.41,.776,-.24,.1,.053,.21,0xe7bb5c)
  box(3.91,3.02,-1.4,.19,.092,4.58,0xfff5cd)
  box(3.7,.086,-1.4,1.77,.15,6.18,wood)
  box(3.31,.65,-1.4,.77,.99,1.68,0x975f42)
  box(3.31,1.16,-1.4,.846,.07,1.83,wood)
  // Window curtains, wall-mounted air conditioners and the flag above
  // the board (521, 546). Keep the paths between the desk sets open.
  for(const z of [-8.62,5.93]){
    for(const x of [-4.21,-.51,.51,4.21])
      for(let j=-3;j<=3;j++)box(x+j*.086,1.94,z+.039*(j%2),.093,2.47,.072,j%2?0xb99b73:0xd5ba92)
    box(1.8,3.04,z,1.62,.36,.355,0xece6d6)
    box(1.8,2.9,z+(z<0?.182:-.182),1.51,.068,.032,0x454946)
  }
  box(4.56,3.02,-1.4,.074,.52,.81,0xbc2220)
  box(4.51,3.1,-1.68,.018,.1,.1,0xffce42)
  for(const z of rows){
    for(let i=0;i<5;i++){
      const x=1.79-i*1.074
      // Two pairs of school desks, steel legs and separate chair backs.
      for(let j=0;j<4;j++){
        const a=z+(j-1.5)*.81
        box(x,.78,a,.566,.055,.792,wood)
        box(x,.658,a,.482,.182,.717,0xbd8c5b)
        for(const r of [-1,1]){
          box(x,.338,a+.317*r,.071,.64,.065,metal)
          box(x,.052,a+.317*r,.5,.063,.065,metal)
          box(x-.601,.24,a+.205*r,.08,.444,.05,metal)
        }
        box(x-.561,.462,a,.387,.036,.438,0xd19b68)
        box(x-.743,.659,a,.043,.425,.444,0xb7814e)
        if((i+j)%3===0){
          box(x+.07,.85,a-.114,.33,.09,.239,book)
          box(x+.07,.9,a-.114,.339,.016,.242,(j%2)?0x548391:0xbd5a4a)
        }
      }
    }
    for(const x of [-2.41,.3,2.67]){
      box(x,3.19,z,.266,.086,2.37,0xfffafa)
      for(const side of [-1,1])box(x,3.37,z+.94*side,.021,.34,.021,0xbfb9b1)
    }
    box(-1.12,3.27,z,.071,.49,.071,0xb9aea2)
    box(-1.12,3,z,.26,.12,.26,0xc9c8bc)
    box(-1.12,3,z,.175,.033,1.69,0xe3ddcb)
    box(-1.12,3,z,1.69,.033,.175,0xe3ddcb)
  }
  for(const s of [-1,1]){
    box(s*4.565,.093,-1.4,.058,.17,14.81,0x938573)
    box(0,.137,-1.4+s*7.42,9.22,.234,.054,0x998976)
  }
  return finish(texture,0x12100d)
}

function panel(){
  const {box,finish}=parts()
  box(0,1.22,0,.808,2.39,.057,0x91462f)
  for(const side of [-1,1]){
    const z=side*.035
    for(let i=0;i<5;i++)box((i-2)*.146,1.216,z,.137,2.24,.017,i%2?0xa35a38:0x9c5132)
    for(const h of [.16,.896,2.3])box(0,h,z,.793,.104,.031,0x85412c)
    box(.317,1.101,z*1.5,.091,.242,.064,0xe0c38e)
    box(.248,1.117,z*3,.199,.035,.044,0xffdda3)
  }
  return finish(null,0x0a0705)
}
