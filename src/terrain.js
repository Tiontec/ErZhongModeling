import {courtSteps} from './locations.js'
import * as T from 'three'
const urls=import.meta.glob('./assets/*.jpg',{eager:true,query:'?url',import:'default'})
export function canvasMap(width,height,paint) {
  const c=document.createElement('canvas'); c.width=width;c.height=height
  paint(c.getContext('2d',{willReadFrequently:true}),width,height)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}
export function random(seed) {return ()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
export const district=[
  [-130,54,182,164],[0,53,83,106],[107,183,276,174],
  [-40,207,13,227],[-95,317,109,189],[0,-20,92,46]
]
export const lanes=[
  [-39,165,10.5,294],[-130,52,184,11],[99,99,286,10],
  [55,184,9,175],[183,183,10,170],[147,171,191,9],[99,264,286,10],
  [-127,140,184,7],[-144,40,8,154],[-214,52,8,178],
  [-166,-29,111,8],[0,-23,628,16],[-236,95,23,635]
]
export const gardens=[
  [-179,12,14.9,7.6],...[-119,-103].flatMap(x=>[5.7,18.3].map(z=>[x,z,3.6,3.6])),[-177,99,33,10],
  [-65,2,15,45],[21,31,18,26],[-20,31,15,26],
  [-68,22,16,10],[-67,40,15,9],[-51,69,7,12],[-50,92,8,11],
  [-90,79,14,4],[-117,79,14,4],[-78,61,15,4],[-130,61,15,4],
  [-92,95,9,3],[-114,95,9,3],[88,184,45,13],[147,184,45,13],
  [147,139,30,6],[87,226,30,6],[147,226,30,6],
  [-9,298,41,43]
]
export const hoops=[-19,10,34].flatMap(x=>[128,164,200,236].map(z=>[x,z]))
export const field={x:-98,z:327,r:39,half:44}
export async function environment(scene) {
  const loader=new T.TextureLoader()
  const files=await Promise.all('sky concrete_pavement concrete_tiles_02 brick_pavement_02 leafy_grass asphalt_02 brushed_concrete_2'.split(' ').map(k=>loader.loadAsync(urls['./assets/'+k+'.jpg'])))
  for(const m of files){m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=3}
  const [sky,stone,tile,red,grass,road,grit]=files
  sky.mapping=T.EquirectangularReflectionMapping
  scene.background=sky;scene.backgroundIntensity=1.22;scene.backgroundRotation.y=2.96
  scene.fog=new T.FogExp2(0xc9e0f3,.00228)
  return {sky,stone,tile,red,grass,road,grit}
}

export function ground(scene,maps,boxes){
  const shade=canvasMap(2048,2048,c=>{
    c.fillStyle='white';c.fillRect(0,0,2048,2048)
    c.translate(1024,1024-175*3.5);c.scale(3.5,3.5)
    for(const [x,z,w,d,h,b] of boxes){
      if(b>.1||w>480||d>470||h<.16) continue
      const build=w>6&&d>6&&h>4
      c.shadowBlur=build?14:0
      c.shadowColor=build?'#06101bae':'#26222c70'
      c.fillStyle=build?'#999':'#b1afab'; c.fillRect(x-w*.5,z-d*.5,w,d)
      if(build){
        c.save(); c.shadowBlur=10;c.shadowColor='#23313035';c.fillStyle='#52637a46'
        c.beginPath(); c.moveTo(x-w*.5,z-d*.5)
        c.lineTo(x-w*.5-h*.53,z-d*.5+h*.45);c.lineTo(x-w*.5-h*.53,z+d*.5+h*.45)
        c.lineTo(x+w*.5-h*.53,z+d*.5+h*.45);c.lineTo(x+w*.5,z+d*.5);c.closePath();c.fill();c.restore()
      }
    }
  })
  shade.colorSpace=T.NoColorSpace
  const batches=new Map()
  const materials={
    grass:[maps.grass,4.5,[.32,.69,.19]],stone:[maps.stone,3.6,[1.49,1.67,1.85]],
    forecourt:[maps.tile,3.2,[2.26,2.3,2.29]], sidewalk:[maps.red,3.5,[3.7,1.97,1.49]],
    street:[maps.road,7.4,[1.24,1.38,1.59]],path:[maps.grit,6,[1.22,1.36,1.62]],
    court:[maps.grit,6,[1.34,1.43,1.49]],run:[maps.grit,2.8,[1.8,.28,.16]],
    teal:[maps.grit,3,[.28,1.,1.33]]
  }
  const group=new T.Group();group.name='道路、广场、运动场';scene.add(group)
  const surfaces=[]
  function plane(x,z,w,d,key,layer=0,tint=1){
    surfaces.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,key,layer,tint})
  }
  // Cut nonoverlapping paving strips. At grazing camera angles a stack
  // of coplanar surfaces can otherwise flicker and hide court markings.
  function pave(){
    surfaces.sort((a,b)=>b.layer-a.layer)
    const unique=arr=>Array.from(new Set(arr)).sort((a,b)=>a-b)
    const zs=unique(surfaces.flatMap(p=>[p.z0,p.z1]))
    // Merge adjacent cells of the same material before uploading. Texture
    // coordinates, contact shadows and detail masks are in world space.
    const spans=[]
    let previous=new Map()
    for(let i=1;i<zs.length;i++){
      const u=zs[i-1],v=zs[i]
      const row=surfaces.filter(p=>p.z1>=v&&p.z0<=u)
      const xs=unique(row.flatMap(p=>[p.x0,p.x1]))
      const line=[]
      for(let j=1;j<xs.length;j++){
        const l=xs[j-1],r=xs[j],p=row.find(p=>p.x0<=l&&p.x1>=r)
        if(!p)continue
        const last=line.at(-1)
        if(last&&last.r===l&&last.key===p.key&&last.tint===p.tint&&last.layer===p.layer)last.r=r
        else line.push({l,r,u,v,key:p.key,layer:p.layer,tint:p.tint})
      }
      const current=new Map()
      for(const cell of line){
        const key=[cell.l,cell.r,cell.key,cell.layer,cell.tint].join('/')
        const above=previous.get(key)
        if(above)above.v=v
        else spans.push(cell)
        current.set(key,above||cell)
      }
      previous=current
    }
    for(const {l,r,u,v,key,layer,tint} of spans)tile((l+r)*.5,(u+v)*.5,r-l,v-u,key,layer,tint)
  }
  function tile(x,z,w,d,key,layer,tint){
    let name=key+'_'+layer
    if(!batches.has(name))batches.set(name,{position:[],uv:[],index:[],color:[],key,layer})
    const {position,uv,index,color}=batches.get(name)
    const [,size,gain]=materials[key],j=position.length/3
    for(const [X,Z] of [[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]]){
      position.push(X,0,Z)
      uv.push(X/size,-Z/size);color.push(...gain.map(k=>k*tint))
    }
    index.push(j,j+1,j+2,j,j+2,j+3)
  }
  function decal(x,z,w,d,map,layer=8){
    const mat=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-layer,polygonOffsetFactor:-layer*.125})
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat)
    mesh.receiveShadow=true;mesh.position.set(x,.002*layer,z);mesh.rotation.x=-Math.PI/2;mesh.renderOrder=layer
    group.add(mesh)
  }
  plane(0,120,1900,1900,'grass',-3)
  for(const p of district)plane(...p,'stone',0)
  plane(0,30,74,53,'forecourt',1)
  plane(-145,12,120,22,'forecourt',1)
  // 526, 547, 556: shaded strip of red paving and a granite apron.
  plane(-111,-19.8,55,5.5,'sidewalk',4,.81)
  plane(-111,12,53,21.9,'stone',2,.88)
  plane(-111,2.25,53,2.5,'stone',3,.74)
  plane(-111,21.75,53,2.5,'stone',3,.74)
  plane(183,186,18,121,'sidewalk',1)
  plane(-100,81,88,51,'forecourt',1)
  plane(-61,32,32,9,'sidewalk',1)
  plane(-55,36,18,6,'sidewalk',1)
  plane(8,181,83,151,'court',1)
  plane(-2,-8,47,24,'path',1)
  for(const [x,z,w,d] of lanes){
    const tall=d>w,external=w>=600||d>=600
    plane(x,z,w+(tall?5:0),d+(tall?0:5),'sidewalk',2)
    plane(x,z,w,d,external?'street':'path',3)
    if(external)continue
    for(const j of [-1,1])plane(x+(tall?j*(w/2+.1):0),z+(tall?0:j*(d/2+.1)),tall?.19:w,tall?d:.19,'stone',4,1.08)
  }
  for(const p of gardens)plane(...p,'grass',4)
  // 493, 510 and 511: brick walk with a fork under the trees.
  plane(6,courtSteps.z+4.1,71.8,8.2,'grass',4,.66)
  plane(56.04,139.5,2.05,12.6,'sidewalk',5,.86)
  plane(-9,294,2.46,56,'sidewalk',5,.77)
  for(let i=0;i<90;i++){
    const t=i/89
    plane(-9+21*t,286+19*t*t,2.49,2.4,'sidewalk',5,.77)
    plane(-9-21*t,308-19*t*t,2.49,2.4,'sidewalk',5,.77)
  }
  // Canteen apron, brick verge and white hatching along the dorms (502, 512, 513).
  plane(191.21,186,6.4,22.98,'stone',5)
  plane(175.22,186,5.16,121,'sidewalk',3)
  paintCourts(decal,plane)
  pave()
  const crossing=canvasMap(1024,512,(c,w,h)=>{
    c.fillStyle='#faf6df'
    for(let i=0;i<11;i++)c.fillRect(i*w/11,0,w/21,h)
  })
  for(const [x,z,w,d] of [[-39,52,10,4],[-144,52,8,4],[55,99,8,4],[55,171,8,4],[courtSteps.x,99,9,9],[183,99,9,4],[-39,99,10,4],[-39,264,10,4]])decal(x,z,w,d,crossing)
  const hatch=canvasMap(1024,512,(c,w,h)=>{
    c.strokeStyle='#ffd775';c.lineWidth=3
    for(let i=-5;i<15;i++){
      c.beginPath();c.moveTo(i*98,0);c.lineTo(i*98+520,h);c.stroke()
      c.beginPath();c.moveTo(i*98,0);c.lineTo(i*98-520,h);c.stroke()
    }
    c.strokeRect(1,1,w-2,h-2)
  })
  decal(1,-8,22,10,hatch)
  for(const b of batches.values()){
    const g=new T.BufferGeometry()
    for(const k of ['position','uv','color'])g.setAttribute(k,new T.Float32BufferAttribute(b[k],k==='uv'?2:3))
    g.setIndex(b.index);g.computeVertexNormals()
    const m=new T.MeshLambertMaterial({map:materials[b.key][0],vertexColors:true})
    if(['stone','forecourt','path','sidewalk','street'].includes(b.key)){
      m.bumpMap=m.map
      m.bumpScale=b.key==='sidewalk'?.024:.016
    }
    m.onBeforeCompile=s=>{
      s.uniforms.contactMap={value:shade}
      s.vertexShader='varying vec2 contact;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncontact=vec2(.5)+vec2(position.x,175.-position.z)*(3.5/2048.);')
      s.fragmentShader='varying vec2 contact; uniform sampler2D contactMap;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb*=texture2D(contactMap,contact).rgb;
        vec3 variation=texture2D(map,vMapUv*.157).rgb;
        diffuseColor.rgb*=.93+variation*.4;
        // Near-field aggregate and contact shading across the paving.
        vec2 micro=vMapUv*3.75;
        float fade=1.-smoothstep(6.,29.,length(vViewPosition));
        if(fade>0.){
          float rough=texture2D(map,micro).g-texture2D(map,micro+vec2(.005,.002)).g;
          diffuseColor.rgb*=clamp(1.+rough*.65*fade,.78,1.22);
        }
      `)
    }
    const mesh=new T.Mesh(g,m);mesh.name=b.key;mesh.receiveShadow=true;mesh.renderOrder=b.layer;group.add(mesh)
  }
}

function paintCourts(decal,plane){
  const courtLines=canvasMap(768,1280,(c,W,H)=>{
    c.scale(W/18,H/30);c.lineWidth=.072;c.strokeStyle='#fffce8'
    c.strokeRect(1.5,1,15,28)
    function arc(x,y,r,a=0,b=Math.PI*2){c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
    arc(9,15,1.8);c.fillStyle='#b05a41c0'
    for(let i=0;i<2;i++){
      c.strokeRect(6.55,1,4.9,5.8);c.fillRect(6.55,1,4.9,5.8)
      arc(9,6.8,1.8);arc(9,2.575,6.75,-.233,Math.PI+.233)
      c.beginPath();c.moveTo(1.5,15);c.lineTo(16.5,15);c.stroke()
      c.translate(18,30);c.rotate(Math.PI)
    }
  })
  for(const [x,z] of hoops){
    plane(x,z,19,31,'run',2,.85)
    plane(x,z,15.2,28.2,'teal',3,.83)
    decal(x,z,18,30,courtLines)
  }
  const {x,z,r,half}=field
  const track=canvasMap(1280,2560,(c,W,H)=>{
    c.translate(W/2,H/2);c.scale(W/88,H/176)
    c.strokeStyle='#fff9e8';c.lineWidth=.085
    function loop(R){c.beginPath();c.arc(0,-half,R,Math.PI,2*Math.PI);c.arc(0,half,R,0,Math.PI);c.closePath()}
    loop(r+.5);c.fillStyle='#c44b2b';c.fill()
    loop(r-8*1.19-.2);c.fillStyle='#549044';c.fill()
    for(let n=0;n<8;n++){c.fillStyle=n%2?'#41853f':'#478c44';c.fillRect(-28,-46+n*11.5,56,11.5)}
    for(let i=0;i<=8;i++){const R=r-i*1.19;loop(R);c.stroke()
      if(i>0){
        c.save();c.translate(0,-half);c.rotate(-(8-i)*.20)
        c.fillStyle='white';c.font='bold .9px sans-serif';c.textAlign='center'
        c.fillText(String(9-i),-R-.58,1)
        c.fillRect(-R-1.19,0,1.19,.09);c.restore()
      }
    }
    c.strokeRect(-27.5,-45,55,90)
    c.beginPath();c.arc(0,0,8,0,2*Math.PI);c.stroke()
    for(let i=0;i<2;i++){
      c.strokeRect(-17,-45,34,14);c.strokeRect(-8,-45,16,5.5)
      c.beginPath();c.arc(0,-35,7.4,.57,Math.PI-.57);c.stroke()
      c.beginPath();c.moveTo(-27.5,0);c.lineTo(27.5,0);c.stroke()
      c.rotate(Math.PI)
    }
    const img=c.getImageData(0,0,W,H),arr=img.data,rand=random(99)
    for(let i=0;i<arr.length;i+=4){const v=.85+rand()*.30;arr[i]*=v;arr[i+1]*=v;arr[i+2]*=v}
    c.putImageData(img,0,0)
  })
  decal(x,z,88,176,track)
}
