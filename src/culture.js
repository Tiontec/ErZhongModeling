import * as T from 'three'
import {random} from './terrain.js'

// The little pond faces the hall on the upper walk. The lower plaza and
// Confucius statue are on the other side of the slotted stone screen.
function koiPool(group,maps,flows){
  const t={value:0}
  const mat=new T.MeshLambertMaterial({color:0x2a6456,transparent:true,opacity:.37,depthWrite:false})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pondTime=t
    shader.uniforms.hallSky={value:maps.sky}
    shader.fragmentShader='uniform float pondTime; uniform sampler2D hallSky;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec2 p=cameraPosition.xz-inverseTransformDirection(normalize(vViewPosition),viewMatrix).xz*length(vViewPosition);
      vec2 slope=vec2(.06*sin(p.x*7.+p.y*4.+pondTime*1.7),.04*cos(p.y*15.-p.x*6.-pondTime*2.5));
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 reflection=reflect(-eye,n);
      float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.);
      vec3 sky=texture2D(hallSky,equirectUv(reflection)-vec2(.4711,0.)).rgb;
      outgoingLight=mix(outgoingLight,sky*clamp(outgoingLight.g*5.,.12,1.),.35+.49*grazing);
      diffuseColor.a+=.54*grazing;
      #include <opaque_fragment>`)
  }
  const pond=new T.Mesh(new T.PlaneGeometry(10.96,1.89).rotateX(-Math.PI/2),mat)
  pond.name='德洋楼 · 锦鲤池水面'
  pond.position.set(-102,1.874,104.88);pond.receiveShadow=true;group.add(pond)

  // One small school of koi, each on a different elongated loop. Body and
  // fins have actual depth so the fish remain visible in the Blender model.
  const vertices=[],colors=[]
  const paint=new T.Color()
  function part(geometry,x,y,z,w,h,d,shade,angle=0){
    const mesh=geometry.index?geometry.toNonIndexed():geometry
    mesh.scale(w,h,d).rotateY(angle).translate(x,y,z)
    vertices.push(...mesh.attributes.position.array)
    paint.setHex(shade)
    for(let i=0;i<mesh.attributes.position.count;i++)colors.push(paint.r,paint.g,paint.b)
  }
  const ball=new T.SphereGeometry(1,10,7)
  part(ball,0,0,0,.23,.064,.075,0xff612b)
  part(new T.SphereGeometry(1,8,5),.114,.021,0,.107,.048,.067,0xffeee1)
  for(const s of [-1,1]){
    part(new T.SphereGeometry(1,6,4),.159,.029,s*.054,.014,.014,.014,0x15120c)
    part(new T.SphereGeometry(1,6,4),-.252,0,s*.04,.095,.017,.033,0xff7845,s*.44)
    part(new T.SphereGeometry(1,6,4),.025,-.001,s*.076,.082,.009,.034,0xffd6a4,s*.48)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const fish=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true}),9)
  fish.name='德洋楼 · 锦鲤'
  fish.position.set(-102,1.72,104.88)
  fish.instanceMatrix.setUsage(T.DynamicDrawUsage)
  fish.boundingSphere=new T.Sphere(new T.Vector3(),5.8)
  const m=new T.Object3D()
  group.add(fish)
  function swim(time){
    t.value=time
    for(let i=0;i<fish.count;i++){
      const a=time*(.21+i*.014)+i*2.417,r=1.62+i*.094,b=.34+(i%3)*.099
      m.position.set(Math.sin(a)*r+(i%4-1.5)*1.68,.048*Math.cos(1.6*a),b*Math.cos(a)+.15*Math.sin(2*a))
      m.rotation.y=Math.atan2(b*Math.sin(a)-.3*Math.cos(2*a),r*Math.cos(a))+.095*Math.sin(time*9+i)
      m.scale.setScalar(.79+(i%5)*.086)
      m.updateMatrix();fish.setMatrixAt(i,m.matrix)
    }
    fish.instanceMatrix.needsUpdate=true
  }
  swim(0);flows.push(swim)
}

export function cultureWalk({group,maps,box,put,pillar,ellip,solid,sign,tree,hedge,lamps,flows}){
  const rand=random(428),stone=0xb5b5af,ink=0x323530,white=0xeae6d9,earth=0x684934
  const dark=0x273233,gold=0xbc924f
  const slab=(x,z,w,d,h,c,y=0)=>{box(x,y,z,w,h,d,c);solid(x,z,w,d,h,y)}
  // 04:32–04:44. Stratified cloud pines on both sides of the stairs.
  function pine(x,z,base,h,flip){
    const bark=0x4e3c2e
    pillar(x,base,z,.084,h,bark)
    for(const s of [-1,1])put('pole',x+s*.099,base+.22,z,.044,.53,.044,bark,0,0,-s*.45)
    for(let j=0;j<4;j++){
      const r=(4-j)*.098,dx=flip*(j%2?1:-1)*r
      const y=base+h*(.35+.21*j)
      put('pole',x+dx*.5,y-.086,z,.044,Math.hypot(dx,.25),.044,bark,0,0,-Math.atan2(dx,.25))
      for(let k=-1;k<=1;k++)ellip(x+dx+k*.087,y+.069+rand()*.07,z+k*.123,.28+r*.54,.132+rand()*.043,.25+r*.42,[0x335829,0x486d32,0x59813f][k+1],.09*flip)
    }
  }
  function lantern(x,z){
    slab(x,z,1.18,1.18,2.01,stone)
    box(x,2.01,z,1.32,.099,1.32,white)
    pillar(x,2.102,z,.315,.26,dark);pillar(x,2.35,z,.194,.75,dark)
    pillar(x,3.1,z,.108,2.3,dark)
    for(const y of [2.58,3.12,4.51,4.98])pillar(x,y,z,.166,.085,y===3.12?gold:ink)
    for(let k=-1;k<=1;k++){
      const u=x+k*.62,y=k?5.36:5.97
      if(k)put('pole',x+k*.31,4.83,z,.051,.72,.051,ink,0,0,-k*1.16)
      pillar(u,y-.41,z,.09,.28,ink)
      pillar(u,y-.236,z,.164,.47,0xfffbdb)
      for(let i=0;i<4;i++)pillar(u+.161*Math.sin(i*Math.PI/2),y-.232,z+.161*Math.cos(i*Math.PI/2),.017,.464,dark)
      for(let j of [-1,1])pillar(u,y+j*.241,z,.204,.068,ink)
      ellip(u,y+.29,z,.198,.101,.198,ink)
      pillar(u,y+.35,z,.039,.103,gold)
      lamps.push([u,z,y])
    }
  }
  for(const s of [-1,1]){
    lantern(-102+s*18.03,105.24)
    for(let i=0;i<3;i++)for(const a of [6.33,14.86]){
      const x=-102+s*a,z=102.62+i*1.32,h=1.02+i*.59
      slab(x,z,1.32,1.325,h,0xb99c88)
      box(x,h,z,1.37,.096,1.36,white);box(x,h+.096,z,1.21,.024,1.22,earth)
      for(let j=0;j<7;j++)ellip(x+rand()-.5,h+.125,z+rand()-.5,.105,.065,.13,j%2?0x807667:stone)
      pine(x,z,h+.12,1.68+rand()*.64,s)
    }
    box(-102+s*20.8,1.53,105.4,10.8,.15,.98,0x993a2b)
    for(let j=0;j<45;j++)put('pole',-102+s*(15.56+j*.241),1.716,105.325,.128,1.19,.128,j%2?0xb74927:0xb83e26,1.43)
    slab(-102+s*20.8,105.61,10.81,.63,1.49,0x9e9691)
  }
  const X=-102
  slab(X,104.76,11.33,2.44,1.43,0x7b6d61)
  box(X,1.43,104.83,11.2,.024,2.08,0x2d4a43)
  slab(X,105.86,11.34,.24,.57,stone,1.43)
  for(const s of [-1,1])slab(X+s*5.55,104.81,.26,2.3,.57,stone,1.43)
  slab(X,103.685,11.33,.36,3.54,0x454744)
  for(let i=-20;i<=20;i++){
    const x=X+i*.27
    box(x,1.46,103.88,.198,2.11,.37,i%2?0xaeadab:0xbebfbf)
    box(x,1.46,103.45,.198,2.11,.16,0xbebfbb)
  }
  box(X,1.77,106.14,11.33,.022,.26,ink)
  for(let i=-53;i<=53;i++)box(X+i*.105,1.794,106.14,.037,.006,.26,0x777870)
  koiPool(group,maps,flows)

  // 11:18–11:42. The small detached utility room is on the right entering
  // from the tree-lined road, leaving the vehicle lane open for through traffic.
  slab(-51.6,131.3,5.73,6.58,4.15,0xbbb5a2)
  box(-51.6,4.13,131.3,6.05,.17,6.87,stone)
  box(-51.6,4.3,131.3,5.9,.29,6.78,0xd4ccbc)
  box(-51.6,0,134.6,1.76,2.36,.103,0x857e6c)
  box(-51.6,2.47,134.87,2.07,.126,.78,0x817f72)
  for(const s of [-1,1]){
    box(-51.6+s*.431,.04,134.663,.839,2.26,.064,0xaaa28c)
    box(-51.6+s*.104,.95,134.715,.041,.25,.061,dark)
    for(const y of [.63,3.26]){
      box(-51.6+s*2,y,134.61,.9,.53,.052,ink)
      for(let k=0;k<6;k++)box(-51.6+s*2,y+.036+k*.079,134.664,.93,.036,.081,0x8a8272)
    }
  }
  sign('电房',-50.1,1.94,134.667,.662,.336,0,'#e7e8dc','#1b393d')
  for(let i=0;i<2;i++)slab(-51.6,135.18-.341*i,1.91,.34,.126*(i+1),stone)
  for(let k=0;k<3;k++){
    const x=-60.2-k*1.71
    pillar(x,.09,135.081,.493,1.03,0x383741)
    for(const y of [.03,1.1])pillar(x,y,135.081,.76,.088,0x86563a)
    for(let i=0;i<5;i++)pillar(x,.13+i*.21,135.081,.504,.048,ink)
    solid(x,135.081,1.49,1.49,1.21)
  }
  // Green-glazed bay at the turn into the back lane (11:42).
  slab(-68.99,134.07,8,.106,3.54,0x297052)
  slab(-68.99,134.97,8,1.94,.168,stone)
  box(-68.99,3.41,134.96,8,.25,2.07,white)
  for(const s of [-1,1]){
    pillar(-68.99+s*3.65,.164,135.51,.241,3.32,white)
    solid(-68.99+s*3.65,135.51,.46,.46,3.32)
  }
  for(let i=-4;i<=4;i++)box(-68.99+i*.984,.17,134.15,.061,3.22,.078,white)
  box(-68.99,2.814,134.15,8,.063,.071,white)
  box(-68.99,.17,134.23,2.01,2.57,.138,0x77756a)
  for(let s of [-1,1]){
    box(-68.99+s*.5,.19,134.32,.974,2.476,.055,0xa7a293)
    box(-68.99+s*.115,1.07,134.36,.036,.26,.059,dark)
  }
  sign('监控室',-68.99,2.979,134.23,1.78,.423,0,'#16568d','#fff')
  // Roadside bays, west end. The drivable cars are separate scene objects.
  for(const z of [122.5,125.5,128.5])box(-132.4,.015,z,5.9,.01,.077,white)
  for(const s of [-1,1])box(-132.4+s*2.95,.015,125.5,.078,.01,6.02,white)
  tree(-131,134.8,9.3)
  tree(-137,110.4,11.1)
  for(const x of [-126.5,-109.5,-90.1,-75.2,-59.3])tree(x,146.51,8+rand()*2.4)
  for(const x of [-136,-125.5,-107,-90,-73,-56]){
    box(x,.019,135.74,1.55,.028,.46,ink)
    for(let k=0;k<12;k++)box(x-.685+k*.124,.048,135.74,.065,.012,.438,0x818381)
  }
  // A pair of work shoes drying upside down against the tiled wall.
  for(const x of [-117.45,-117.65]){
    put('ball',x,.241,133.68,.074,.171,.09,0x423229,.29)
    put('ball',x,.24,133.75,.079,.177,.051,0x926044,.29)
  }
  kitchenGarden({group,box,put,pillar,ellip,solid,flows,rand})
}

// 11:54–12:12. Vegetable rows below the bank. Keep an aisle around
// the large trunks and the lane clear all the way to the parking bays.
function kitchenGarden({group,box,put,pillar,ellip,solid,flows,rand}){
  const greens=[0x427239,0x5f9d44,0x419044,0x78a03d]
  const verts=[],tints=[],base=new T.Color()
  function point(angle,rise,distance,width,tone,color){
    const c=Math.cos(angle),s=Math.sin(angle)
    verts.push(c*distance-s*width,rise,s*distance+c*width)
    tints.push(...base.setHex(color).multiplyScalar(tone).toArray())
  }
  // Cupped leaves with a lighter midrib and overlapping inner whorl.
  for(let n=0;n<11;n++){
    const a=2.4*n,h=.13+.014*n,r=.194-.013*n,col=greens[n%greens.length]
    for(const side of [-1,1]){
      const root=()=>point(a,0,.014,0,.44,col)
      const centre=()=>point(a,h*.6,r*.64,0,.91,col)
      const edge=()=>point(a,h*.85,r*.72,side*.061,.76,col)
      const tip=()=>point(a,h,r,side*.032,1.17,col)
      root();edge();centre();centre();edge();tip();centre();tip();point(a,h*1.1,r*1.04,0,1.35,col)
    }
  }
  const sprout=new T.BufferGeometry()
  sprout.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  sprout.setAttribute('color',new T.Float32BufferAttribute(tints,3));sprout.computeVertexNormals()
  const beds=[-118,-101.1,-81.99]
  const patch=new T.InstancedMesh(sprout,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),beds.length*5*22)
  patch.name='德洋楼后巷 · 菜地'
  const m=new T.Object3D()
  let idx=0
  for(const x of beds){
    box(x,.027,145.66,13.2,.086,3.37,0x69432c)
    for(let j=0;j<5;j++){
      const u=x+(j-2)*2.62
      box(u,.101,145.66,2.34,.106,3.04,j%2?0x764e38:0x7c5439)
      for(const s of [-1,1])box(u+s*1.157,.119,145.66,.049,.094,3.05,0x9c7651)
      for(let i=0;i<22;i++){
        const scale=.59+rand()*.85
        m.position.set(u+(i%4-1.5)*.574+.1*rand(),.203,144.33+Math.floor(i/4)*.48+rand()*.21)
        m.rotation.y=rand()*Math.PI;m.scale.set(scale,scale*(j%2?.77:1.26),scale)
        m.updateMatrix();patch.setMatrixAt(idx++,m.matrix)
      }
    }
    solid(x,145.66,13.2,3.37,.197)
  }
  patch.receiveShadow=true;group.add(patch)
  for(const [x,color] of [[-109.52,0x567988],[-91.45,0x9d5450]]){
    const z=144.91,trousers=0x324552,skin=0xb47c58
    for(const s of [-1,1]){
      const u=x+s*.156,v=z+s*.16
      put('ball',u,.124,v-.07,.086,.113,.17,0x29282a)
      put('pole',u,.34,v,.094,.372,.106,trousers,.24*s)
      put('ball',u,.565,v+.048,.105,.281,.138,trousers,.35)
    }
    ellip(x,.761,z+.048,.221,.173,.175,trousers)
    solid(x,z,.68,.79,1.32)
    // The torso, elbows, hat and hoe share one pivot at the waist. This
    // keeps the grips fixed to the handle even at the end of a stroke.
    const vertices=[],colors=[]
    const a=new T.Vector3(),b=new T.Vector3(),q=new T.Quaternion(),normal=new T.Vector3(0,1,0)
    function part(g,c){
      const points=(g.index?g.toNonIndexed():g).attributes.position
      vertices.push(...points.array)
      base.setHex(c)
      for(let j=0;j<points.count;j++)colors.push(base.r,base.g,base.b)
    }
    function oval(u,y,v,w,h,d,c){
      part(new T.SphereGeometry(1,10,7).scale(w,h,d).translate(u,y,v),c)
    }
    function strut(start,end,r,c){
      a.fromArray(start);b.fromArray(end)
      const len=a.distanceTo(b)
      q.setFromUnitVectors(normal,b.sub(a).normalize())
      part(new T.CylinderGeometry(r,r*1.08,len,8).applyQuaternion(q).translate(...a.addScaledVector(b,len/2).toArray()),c)
    }
    oval(0,.255,0,.238,.35,.157,color)
    strut([0,.51,0],[0,.59,-.02],.078,skin)
    oval(0,.676,-.043,.116,.151,.136,skin)
    oval(0,.714,-.008,.122,.117,.122,0x352c27)
    oval(0,.754,-.029,.327,.041,.322,0xd9b46c)
    part(new T.CylinderGeometry(.045,.174,.146,12).translate(0,.833,-.029),0xba9149)
    for(const s of [-1,1]){
      const elbow=[s*.206,.253,-.224],hand=[.018,.199-s*.121,-.443-s*.098]
      strut([s*.174,.467,0],elbow,.071,color)
      strut(elbow,hand,.051,skin);oval(...hand,.066,.061,.068,skin)
    }
    strut([.018,.74,-.003],[.018,-.47,-.986],.019,0x9b6d42)
    part(new T.BoxGeometry(.216,.183,.028).translate(.018,-.53,-.974),0x505657)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals()
    const torso=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}))
    torso.name='菜地 · 耕作'
    torso.castShadow=torso.receiveShadow=true;torso.position.set(x,.736,z+.049)
    torso.rotation.order='YXZ';torso.rotation.y=x< -100?1.95:-1.91
    group.add(torso)
    function till(time){
      torso.rotation.x=-.175+.112*Math.sin(time*2.17+x)
      torso.updateMatrix()
    }
    till(0);flows.push(till)
  }
}
