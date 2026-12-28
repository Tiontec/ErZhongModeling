import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {canvasMap} from './terrain.js'
import {createWalker} from './walker.js'

// Rounded panels and wheel tubes are expanded before material batching.
// Re-index identical vertex attributes, preserving every triangle, seam,
// normal and colour in both the sun and camera passes.
function indexedParts(parts){
  const g=mergeGeometries(parts)
  const attrs=Object.entries(g.attributes)
  const n=g.attributes.position.count,index=[],seen=new Map()
  const slots=[]
  for(let i=0;i<n;i++){
    let key=''
    for(const [,a] of attrs){
      const start=i*a.itemSize
      for(let j=0;j<a.itemSize;j++)key+=a.array[start+j]+','
    }
    let id=seen.get(key)
    if(id===undefined){
      id=slots.length
      seen.set(key,id)
      slots.push(i)
    }
    index.push(id)
  }
  for(const [name,a] of attrs){
    const size=a.itemSize,data=new a.array.constructor(size*slots.length)
    for(let i=0;i<slots.length;i++)for(let j=0;j<size;j++)data[i*size+j]=a.array[slots[i]*size+j]
    g.setAttribute(name,new T.BufferAttribute(data,size,a.normalized))
  }
  g.setIndex(index)
  return g
}

// Original procedural Model 3 Highland. Metres, front toward local -Z.
export function model3(sky){
  const root=new T.Group(),body=new T.Group()
  root.name='特斯拉 Model 3 · 焕新版'
  root.add(body)
  const {cos,sin,PI}=Math
  const paint=(color,reflectivity=0,shininess=45,emissive=0)=>new T.MeshPhongMaterial({
    color,shininess,emissive,specular:reflectivity?0xe0edf8:0x282a30,side:T.DoubleSide,
    envMap:reflectivity?sky:null,reflectivity,combine:T.MixOperation
  })
  const red=paint(0xb60b1c,.16,98),glass=paint(0x081221,.33,110),seal=paint(0x12151a),tire=paint(0x121316),
    silver=paint(0xc8ced2,.35),graphite=paint(0x363a40,.16),white=paint(0xeffaff,0,70,0xaff0ff),
    black=paint(0x03050b),tail=paint(0xc30612,0,80,0xcf0010),brake=paint(0x741019,0,45,0x640306)
  // Front left skin, frameless glass, mirror and handle rotate on a shared hinge.
  const door=new T.Group(),driver=new T.Group(),tint=glass.clone()
  door.name='Model 3 · 驾驶门';door.position.set(-.877,0,-.986)
  driver.name='Model 3 · 驾驶人';driver.visible=false
  body.add(door,driver)
  tint.transparent=true;tint.opacity=.46;tint.depthWrite=false
  const fixed=new Map(),moving=new Map()
  let groups=fixed
  function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    if(!groups.has(m))groups.set(m,[])
    const a=g.index?g.toNonIndexed():g
    if(!a.attributes.uv)a.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(a.attributes.position.count*2),2))
    groups.get(m).push(a)
  }
  function batch(parent){
    for(const [m,parts] of groups){
      const g=indexedParts(parts)
      if(parent===door)g.translate(-door.position.x,0,-door.position.z)
      const o=new T.Mesh(g,m)
      o.name='Model 3 · '+(m===red?'车漆':m===glass?'玻璃':m===tire?'轮胎':'配件')
      o.castShadow=m!==tint;o.receiveShadow=true
      parent.add(o)
    }
    groups.clear()
  }
  const box=(m,x,y,z,w,h,d,r=.012,rx=0,ry=0,rz=0)=>add(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z,rx,ry,rz)
  function line(m,points,r=.008){
    const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
    add(new T.TubeGeometry(path,Math.max(5,points.length*2),r,6),m)
  }
  function loft(m,rings){
    const xyz=[],idx=[],n=rings[0].length
    rings.forEach((ring,j)=>ring.forEach((p,i)=>{
      xyz.push(...p)
      const k=j*n+i
      if(i&&j)idx.push(k-n-1,k-n,k,k-n-1,k,k-1)
    }))
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals()
    add(g,m)
  }
  // Longitudinal stations: Z, half beam, beltline, top of the roof, roof width.
  const stations=[
    [-2.36,.42,.49,.55,.35],[-2.31,.68,.58,.627,.52],[-2.19,.824,.65,.69,.6],
    [-1.96,.891,.723,.756,.695],[-1.5,.932,.825,.835,.745],[-1.14,.913,.852,.901,.762],
    [-.98,.907,.854,.973,.757],[-.65,.909,.863,1.185,.705],[-.26,.914,.874,1.36,.668],
    [.17,.919,.886,1.437,.647],[.49,.925,.901,1.43,.629],[.92,.934,.926,1.361,.627],
    [1.28,.944,.956,1.244,.648],[1.65,.938,.966,1.106,.682],[1.97,.917,.966,1.014,.722],
    [2.215,.855,.935,.978,.72],[2.32,.754,.852,.964,.714],[2.36,.62,.68,.7,.54]]
  function profile(z){
    const i=T.MathUtils.clamp(stations.findIndex(a=>a[0]>=z),1,stations.length-1)
    const a=stations[i-1],b=stations[i]
    return a.map((v,k)=>T.MathUtils.lerp(v,b[k],(z-a[0])/(b[0]-a[0])))
  }
  const sample=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+i*(b-a)/n))
  const axles=[-1.445,1.43]
  function shell(z,s){
    const [,w,b,h,t]=profile(z),d=Math.min(...axles.map(v=>Math.abs(z-v)))
    const y=d<.378?.343+Math.sqrt(.378**2-d*d):.168
    const edge=h-Math.min(.072,(h-b)*.45)
    const pt=(x,y)=>[s*x,y,z]
    return [pt(w-.116,y),pt(w-.035,y),pt(w-.011,y+.022),
      pt(w-.018,Math.max(y+.035,b*.65)),pt(w,Math.max(y+.044,b-.107)),pt(w-.012,b-.046),pt(w-.042,b),
      pt(t,edge),pt(t*.89,h-.021),pt(t*.55,h-.004),pt(0,h)]
  }
  for(const s of [-1,1]){
    for(const [lo,hi] of [[-2.36,-.986],[-.986,.32],[.32,2.36]]){
      groups=s<0&&lo===-.986?moving:fixed
      const sides=sample(lo,hi,Math.ceil(43*(hi-lo)),z=>shell(z,s))
      loft(red,sides.map(r=>r.slice(0,7)))
    }
    for(const [lo,hi,m] of [[-2.36,-1.12,red],[-1.12,1.804,glass],[1.804,2.36,red]]){
      const strip=sample(lo,hi,60,z=>shell(z,s))
      loft(m,strip.map(r=>r.slice(7)))
      if(s>0||m!==glass)loft(red,strip.map(r=>r.slice(6,8)))
      else{
        for(const [a,b] of [[lo,-.986],[.32,hi]]){
          loft(red,sample(a,b,36,z=>shell(z,s).slice(6,8)))
        }
      }
    }
    for(const [lo,hi] of [[-.977,.29],[.348,1.5]]){
      const windows=sample(lo,hi,32,z=>{
        const [,w,b,h,t]=profile(z),k=Math.min(1,(z+.988)*5,(1.51-z)*3.2)
        const p=(v)=>[s*T.MathUtils.lerp(w-.031,t+.012,v),T.MathUtils.lerp(b,h-.066,v),z]
        return [p(.075),p(Math.max(.09,k*.915))]
      })
      const hinged=s<0&&lo<0
      groups=hinged?moving:fixed
      loft(hinged?tint:glass,windows)
      for(const i of [0,1])line(seal,windows.map(q=>q[i]),.015)
    }
    line(seal,shell(.32,s).slice(6,8),.031)
    for(const z of [-.986,.32,1.332]){
      const [,w,b]=profile(z)
      const a=z>1?.976:z
      line(graphite,[[s*(w-.043),b,z],[s*w,b-.113,z],[s*(w-.014),.522,a],[s*(w-.028),.206,a-.07]],.005)
    }
    box(seal,s*.925,profile(1.119)[2]-.127,1.119,.023,.032,.195)
    box(graphite,s*.893,.175,-.004,.087,.065,2.11)
    if(s<0)groups=moving
    box(seal,s*.925,profile(.117)[2]-.127,.117,.023,.032,.195)
    line(seal,[[s*.86,.868,-.805],[s*.979,.946,-.746]],.036)
    box(seal,s*.997,.96,-.76,.205,.096,.155,.047)
    box(red,s*.998,.992,-.769,.213,.059,.15,.029)
    box(silver,s*.993,.964,-.681,.166,.054,.019)
    groups=fixed
    for(const z of axles){
      const arch=sample(0,PI,34,t=>[s*(profile(z+.38*cos(t))[1]-.014),.343+.383*sin(t),z+.38*cos(t)])
      line(red,arch,.017)
      line(black,arch.map(([x,y,z])=>[x-.033*s,y-.018,z]),.026)
    }
    const light=[ [s*.433,.591,-2.328],[s*.688,.631,-2.284],[s*.805,.666,-2.198],[s*.869,.72,-1.987] ]
    line(seal,light,.051)
    line(white,light.map(([x,y,z])=>[x*1.028,y+.028,z-.033]),.017)
    line(black,[[s*.741,.28,-2.283],[s*.782,.476,-2.242],[s*.745,.55,-2.267]],.026)
    const rear=[[s*.413,.792,2.354],[s*.717,.805,2.342],[s*.84,.84,2.244],[s*.914,.855,2.012]]
    line(seal,rear,.059)
    line(tail,rear.map(([x,y,z])=>[x*1.023,y+.019,z+.052]),.022)
    line(tail,[[s*.794,.835,2.344],[s*.763,.715,2.344],[s*.57,.674,2.361]],.021)
    box(tail,s*.649,.347,2.328,.225,.021,.029)
    line(red,[[s*.688,.959,2.317],[s*.48,.98,2.34],[0,.991,2.356]],.022)
    for(const z of [-.18,1.061])line(seal,shell(z,s).slice(7),.01)
  }
  groups=moving
  box(seal,-.85,.537,-.333,.08,.613,1.253,.032)
  box(graphite,-.782,.587,-.301,.088,.076,.71,.024)
  line(silver,[[-.805,.731,-.478],[-.783,.709,-.438],[-.805,.712,-.289]],.009)
  batch(door)
  groups=fixed
  const leather=paint(0xb9bcb9)
  for(const x of [-.417,.417]){
    box(leather,x,.361,.002,.532,.157,.525,.071)
    box(leather,x,.726,.242,.517,.732,.148,.072,.161)
    box(leather,x,1.092,.284,.295,.241,.14,.063,.161)
  }
  box(seal,0,.647,-.784,1.578,.239,.399,.053)
  box(seal,0,.388,-.012,.227,.194,.953,.041)
  box(black,0,.768,-.562,.354,.229,.022,.011,-.12)
  box(silver,0,.768,-.55,.33,.209,.01,.004,-.12)
  add(new T.TorusGeometry(.165,.017,8,36),seal,-.417,.808,-.415,-.239)
  box(seal,-.417,.797,-.416,.313,.067,.055,.019,-.239)
  box(red,0,.372,-2.269,1.363,.355,.197,.089)
  box(seal,0,.231,-2.34,1.235,.123,.075,.036)
  box(black,0,.166,-2.281,1.526,.044,.175)
  box(red,0,.539,2.252,1.491,.706,.198,.089)
  box(seal,0,.239,2.248,1.44,.157,.199,.058)
  box(brake,0,1.124,1.644,.599,.023,.036)
  box(black,0,.158,0,1.58,.066,4.2)
  line(silver,[[-.082,.637,-2.314],[0,.651,-2.304],[.082,.637,-2.314]],.011)
  line(silver,[[0,.65,-2.312],[0,.584,-2.364]],.009)
  function plate(text,y,z,w,h,bg,fg){
    const t=canvasMap(512,96,c=>{
      if(bg){c.fillStyle=bg;c.fillRect(0,0,512,96)}
      c.font='bold 72px sans-serif';c.fillStyle=fg;c.textAlign='center';c.fillText(text,256,75,495)
    })
    const m=new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.28})
    add(new T.PlaneGeometry(w,h),m,0,y,z,0,z<0?PI:0)
  }
  plate('T  E  S  L  A',.827,2.369,.585,.09,null,'#f4f7fc')
  for(const z of [-2.392,2.371])plate('MODEL  3',z<0?.384:.495,z,.488,.146,'#0c1320','#f4f5f6')
  batch(body)
  const wheels=[]
  for(const side of [-1,1])for(const z of axles){
    const wheel=new T.Group(),hub=new T.Group()
    wheel.position.set(side*.808,.341,z)
    root.add(wheel);wheel.add(hub)
    const disc=(m,x,r,w)=>add(new T.CylinderGeometry(r,r,w,40),m,x*side,0,0,0,0,PI/2)
    disc(tire,0,.338,.215);disc(black,.112,.268,.018);disc(graphite,.125,.212,.016)
    for(const r of [.258,.311])add(new T.TorusGeometry(r,.008,6,44),r<.3?silver:tire,side*.121,0,0,0,PI/2)
    for(let j=0;j<10;j++){
      const a=j*PI/5
      box(graphite,side*.14,.146*cos(a),.146*sin(a),.025,.213,.069,.009,a+.21)
      box(silver,side*.155,.159*cos(a),.159*sin(a),.009,.19,.021,.003,a+.12)
    }
    disc(seal,.162,.071,.019)
    disc(silver,.174,.023,.012)
    batch(hub);wheels.push({wheel,hub,front:z<0,side})
  }
  // Use the same uniform and skeleton as the walker, hands on the wheel.
  createWalker({low:true,backpack:false}).then(({root})=>{
    const set=(name,x,z=0)=>root.getObjectByName(name).rotation.set(x,0,z)
    root.getObjectByName('Hips').position.set(0,.499,0)
    set('Spine',.127);set('Head',-.133)
    for(const side of [-1,1]){
      const suffix=side<0?'L':'R'
      set('UpperLeg'+suffix,1.65,.072*side)
      set('LowerLeg'+suffix,-1.09)
      set('Ankle'+suffix,-.55)
      set('UpperArm'+suffix,.897,.05*side)
      set('Forearm'+suffix,1.127,-.26*side)
    }
    root.scale.setScalar(.932);driver.add(root)
  })
  return {root,body,wheels,brake,door,driver,paint:red,parked}

  // A single vertex-coloured draw per distant car. Keep the body stations,
  // wheel arches, window silhouette, headlamps and both tail lights.
  function parked(color){
    const finish=new T.MeshPhongMaterial({vertexColors:true,shininess:44,
      side:T.DoubleSide,envMap:sky,reflectivity:.092,combine:T.MixOperation})
    const parts=[]
    for(const s of [-1,1]){
      const strips=sample(-2.36,2.36,68,z=>shell(z,s))
      loft(red,strips.map(r=>[r[0],r[2],r[3],r[4],r[6],r[7]]))
      for(const [a,b,m] of [[-2.36,-1.12,red],[-1.12,1.804,glass],[1.804,2.36,red]]){
        loft(m,sample(a,b,13,z=>shell(z,s).slice(7)))
      }
      for(const [a,b] of [[-.977,.29],[.348,1.5]]){
        loft(glass,sample(a,b,10,z=>{
          const [,w,y,h,t]=profile(z)
          const k=Math.min(1,(z+.988)*5,(1.51-z)*3.2)
          return [[s*(w-.029),y,z],[s*(t+.022),y+k*(h-y-.066),z]]
        }))
      }
      for(const z of axles){
        add(new T.CylinderGeometry(.338,.338,.215,18),tire,s*.808,.341,z,0,0,PI/2)
        add(new T.CylinderGeometry(.232,.232,.025,16),silver,s*.926,.341,z,0,0,PI/2)
        add(new T.CylinderGeometry(.102,.102,.03,12),graphite,s*.933,.341,z,0,0,PI/2)
      }
      add(new T.BoxGeometry(.183,.092,.157),graphite,s*.983,.951,-.756)
      line(white,[[s*.43,.63,-2.353],[s*.727,.674,-2.289],[s*.889,.751,-2.01]],.031)
      line(tail,[[s*.434,.812,2.378],[s*.757,.832,2.348],[s*.927,.889,2.016]],.046)
      line(tail,[[s*.807,.843,2.34],[s*.774,.716,2.356],[s*.563,.666,2.367]],.023)
    }
    add(new T.BoxGeometry(1.36,.36,.18),red,0,.372,-2.269)
    add(new T.BoxGeometry(1.49,.67,.18),red,0,.534,2.25)
    add(new T.BoxGeometry(1.48,.106,4.33),black,0,.17,0)
    add(new T.BoxGeometry(.5,.147,.038),black,0,.487,2.36)
    for(const [m,geometries] of groups){
      const g=mergeGeometries(geometries)
      const a=new Float32Array(g.attributes.position.count*3)
      const tint=m===red?new T.Color(color):m.color
      for(let i=0;i<a.length;i+=3)tint.toArray(a,i)
      g.setAttribute('color',new T.BufferAttribute(a,3))
      parts.push(g)
    }
    groups.clear()
    const mesh=new T.Mesh(indexedParts(parts),finish)
    mesh.name='Model 3 · 路边停车'
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
}
