import {schoolEmblem} from './emblem.js'
import {hoops,coralCourt,badminton,volleyball,practicePad} from './courts.js'
export {hoops,coralCourt,badminton,volleyball,practicePad}
import {ramp} from './garage.js'
import {west,westPaving,westLevel} from './grades.js'
import {courtSteps,shuren} from './locations.js'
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
  [-127,140,184,7],[-144,75,8,84],[-214,52,8,178],
  [-166,-29,111,8],[0,-23,628,16],[-236,95,23,635]
]
export const gardens=[
  [-179,12,14.9,7.6],...[-119,-103].flatMap(x=>[5.7,18.3].map(z=>[x,z,3.6,3.6])),[-177,99,39,18],
  [-65,2,15,45],[21,31,18,26],[-20,31,15,26],
  [-66.8,22,11.6,10],[-65.4,40,9.6,9],[-51,69,7,12],[-50,92,8,11],
  [-90,79,14,4],[-117,79,14,4],[-113,60.8,12,3.6],[-130,61,15,4],
  [-92,95,9,3],[-114,95,9,3],[88,184,45,13],[147,184,45,13],
  [147,139,30,6],[87,226,30,6],[147,226,30,6],
  [-9,298,41,43]
]
export const field={x:-98,z:327,r:39,half:44}
// Red precast paving used on the walk from the teaching wings to the track.
// Each quadrant is a pair of nested channels with a quarter-circle bend.
function patternedTile(){
  const rand=random(279)
  const tex=canvasMap(512,512,(c,w,h)=>{
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.save()
      c.translate((i+.5)*128,(j+.5)*128)
      c.fillStyle=['#b07b6d','#a87368','#a9796c','#af7e73'][Math.floor(rand()*4)]
      c.fillRect(-64,-64,128,128)
      c.strokeStyle='#664f45';c.lineWidth=2;c.strokeRect(-64,-64,128,128)
      for(let k=0;k<4;k++){
        for(const radius of [9,19,29]){
          for(const light of [false,true]){
            const u=light?1.3:0
            c.beginPath()
            c.moveTo(0,32-radius+u)
            c.arc(32,32+u,radius,-Math.PI/2,Math.PI)
            c.lineTo(32-radius,0)
            c.strokeStyle=light?'#ce9685':'#6d4841'
            c.lineWidth=1.2;c.stroke()
          }
        }
        c.rotate(Math.PI/2)
      }
      c.restore()
    }
    const img=c.getImageData(0,0,w,h)
    for(let i=0;i<img.data.length;i+=4){
      const v=.85+rand()*.3
      for(let k=0;k<3;k++)img.data[i+k]*=v
    }
    c.putImageData(img,0,0)
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
}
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
    tileApron:[maps.tile,2.7,[2.65,2.58,2.4]],
    grass:[maps.grass,4.5,[.32,.69,.19]],stone:[maps.stone,3.6,[1.49,1.67,1.85]],
    forecourt:[maps.tile,3.2,[2.26,2.3,2.29]], sidewalk:[maps.red,3.5,[3.7,1.97,1.49]],
    street:[maps.road,7.4,[1.24,1.38,1.59]],path:[maps.grit,6,[1.22,1.36,1.62]],
    inset:[patternedTile(),1.6,[1.1,1.04,1.05]],
    soil:[maps.grass,5,[1.26,.73,.39]],
    court:[maps.grit,6,[.021,.53,3.05]],run:[maps.grit,2.8,[4.3,1.09,.87]],
    green:[maps.grit,3,[.04,1.49,1.16]],sky:[maps.grit,3,[.20,2.05,4.4]]
  }
  const group=new T.Group();group.name='道路、广场、运动场';scene.add(group)
  scene.userData.westRoad=westPaving(group,maps,materials.inset[0])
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
        if(!p||p.key==='opening')continue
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
    mesh.receiveShadow=true;mesh.position.set(x,.002*layer+westLevel(x,z),z);mesh.rotation.x=-Math.PI/2;mesh.renderOrder=layer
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
  plane(...shuren.paving,'forecourt',1,1.06)
  plane(-106.5,62.85,10,5.7,'inset',6)
  plane(-61,32,32,9,'sidewalk',1)
  plane(-55,36,18,6,'sidewalk',1)
  plane(8,182,83,151,'court',1)
  plane(-2,-8,47,24,'path',1)
  for(const [x,z,w,d] of lanes){
    const tall=d>w,external=w>=600||d>=600
    plane(x,z,w+(tall?5:0),d+(tall?0:5),'sidewalk',2)
    plane(x,z,w,d,external?'street':'path',3)
    if(external)continue
    for(const j of [-1,1])plane(x+(tall?j*(w/2+.1):0),z+(tall?0:j*(d/2+.1)),tall?.19:w,tall?d:.19,'stone',4,1.08)
  }
  for(const p of gardens)plane(...p,'grass',4)
  // 12.27, video F23B. End the road in the plaza. The brick trail
  // continues under the canopy between the two classroom ends.
  plane(-144,18,16,44,'tileApron',4,.92)
  plane(west.x,25,13.2,30,'tileApron',4,.92)
  plane(-144.6,-12.9,14,26.2,'grass',5,.83)
  plane(-144.7,-11.5,2.39,24,'inset',6,.86)
  plane(-144.5,1.62,14.5,3.64,'inset',6)
  plane(-144.7,.5,2.41,5.6,'inset',7,.96)
  plane(-177,99,2.4,18,'sidewalk',5,.81)
  plane(-165,99,26,2.4,'sidewalk',5,.81)
  // Broad steps down to the track and the shaded red pedestrian path.
  plane(-46.87,181,5.1,248,'inset',5,.91)
  plane(-32.66,180,2.82,151,'inset',5,.91)
  plane(-39,52,11.1,10.6,'path',5,1.11)
  plane(-39,99,11.1,10.6,'path',5,1.11)
  plane(-52.73,188,6.43,66,'soil',5,.67)
  plane(-54,242,9,36,'path',5,1.09)
  plane(-51.9,327,12.1,88,'inset',4,.94)
  plane(-56.34,321,3.24,23.38,'path',5,1.18)
  plane(-39,264,12,10,'path',6,1.02)
  plane(-35,262,11.5,5.2,'inset',5,.95)
  plane(-10.5,260.65,39,6.6,'inset',5,.95)
  plane(23,257.96,48,2.3,'inset',5,.95)
  plane(49.7,181,2.4,151,'inset',5,.91)
  plane(55,180,8.8,147,'path',5,1.17)
  // 04:06–05:11, a concrete walk through the trees between the residences.
  plane(119,181.65,113.4,33.1,'soil',5,.91)
  plane(118,176.47,111,16.5,'grass',6,.86)
  plane(118,184.5,119.68,8.2,'path',7,1.21)
  plane(118,170.8,120,9,'path',7,1.21)
  plane(119,184.5,8.1,52,'path',7,1.21)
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
  // Use the same footprint as the physics ground and garage mesh.
  plane((ramp.west+ramp.east)/2,(ramp.north+ramp.south)/2,ramp.east-ramp.west,ramp.south-ramp.north,'opening',99)
  plane(-214,10,14,64,'path',5)
  plane(-208,8,3.95,49,'stone',6)
  plane(-214,72,9,20,'inset',5)
  plane(34,68,5.5,43,'street',5)
  plane(29,67,3,38,'grass',4)
  plane(-177,99,41,21,'grass',4)
  pave()
  const crossing=canvasMap(1024,512,(c,w,h)=>{
    c.fillStyle='#faf6df'
    for(let i=0;i<11;i++)c.fillRect(i*w/11,0,w/21,h)
  })
  for(const [x,z,w,d] of [[-39,52,10,4],[-144,52,8,4],[west.x,52,8,4],[55,99,8,4],[55,171,8,4],[courtSteps.x,99,9,9],[183,99,9,4],[-39,99,10,4],[-39,264,10,4]])decal(x,z,w,d,crossing)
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
    if(['stone','forecourt','path','sidewalk','street','inset'].includes(b.key)){
      m.bumpMap=m.map
      m.bumpScale=b.key==='sidewalk'||b.key==='inset'?.024:.016
    }
    m.onBeforeCompile=s=>{
      // Paving uses the exact same texture and transform for diffuse and
      // height. Reuse the centre sample, retaining both derivative samples.
      if(m.bumpMap===m.map){
        const bump=T.ShaderChunk.bumpmap_pars_fragment
          .replace('dHdxy_fwd()', 'dHdxy_fwd(float heightSample)')
          .replace('texture2D( bumpMap, vBumpMapUv ).x','heightSample')
        const normals=T.ShaderChunk.normal_fragment_maps.replace('dHdxy_fwd()', 'dHdxy_fwd(sampledDiffuseColor.r)')
        s.fragmentShader=s.fragmentShader.replace('#include <bumpmap_pars_fragment>',bump)
          .replace('#include <normal_fragment_maps>',normals)
      }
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
    // Keep the crest and stripes transparent over both colour schemes.
    for(let i=0;i<2;i++){
      c.strokeRect(6.55,1,4.9,5.8)
      arc(9,6.8,1.8)
      const angle=Math.acos(6.6/6.75)
      c.beginPath();c.moveTo(15.6,1)
      c.arc(9,2.575,6.75,angle,Math.PI-angle)
      c.lineTo(2.4,1);c.stroke()
      c.translate(18,30);c.rotate(Math.PI)
    }
    c.beginPath();c.moveTo(1.5,15);c.lineTo(16.5,15);c.stroke()
    arc(9,15,1.8)
    c.translate(9-1.77,15-1.77);c.scale(3.54/160,3.54/160)
    schoolEmblem(c)
  })
  for(const court of hoops){
    const [x,z]=court,reverse=court===coralCourt
    if(reverse)plane(x,z,15,28,'run',2)
    for(const side of [-1,1])plane(x,z+side*11.1,4.9,5.8,reverse?'court':'run',reverse?3:2)
    decal(x,z,18,30,courtLines)
  }
  // Reuse one texture per line pattern. The repeated decals are instanced
  // in rendering.js, while all coloured infills use the shared grit tiles.
  const lines=canvasMap(256,512,(c,W,H)=>{
    c.translate(W/2,H/2);c.scale(W/7,H/14)
    c.lineWidth=.055;c.strokeStyle='#ebfff9'
    c.strokeRect(-3.05,-6.7,6.1,13.4)
    c.strokeRect(-2.59,-6.7,5.18,13.4)
    c.strokeRect(-3.05,-5.94,6.1,11.88)
    c.strokeRect(-3.05,-1.98,6.1,3.96)
    c.beginPath();c.moveTo(-3.05,0);c.lineTo(3.05,0)
    for(const side of [-1,1]){c.moveTo(0,side*1.98);c.lineTo(0,side*6.7)}
    c.stroke()
  })
  for(const [x,z] of badminton){
    plane(x,z,6.1,13.4,'sky',3)
    decal(x,z,7,14,lines)
  }
  const small=canvasMap(352,672,(c,W,H)=>{
    c.translate(W/2,H/2);c.scale(W/10,H/19)
    c.lineWidth=.062;c.strokeStyle='#ebfff9'
    c.strokeRect(-4.5,-9,9,18)
    for(const offset of [-3,0,3]){
      c.beginPath();c.moveTo(-4.5,offset);c.lineTo(4.5,offset);c.stroke()
    }
    for(const x of [-4.5,.45])c.strokeRect(x,5.9,4.05,2.3)
  })
  for(const [x,z] of volleyball){
    plane(x,z,9,18,'sky',3)
    decal(x,z,10,19,small)
  }
  plane(...practicePad,'green',3)
  const {x,z,r,half}=field
  const track=canvasMap(1280,2560,(c,W,H)=>{
    c.translate(W/2,H/2);c.scale(W/88,H/176)
    c.strokeStyle='#fff9e8';c.lineWidth=.085
    function loop(R){c.beginPath();c.arc(0,-half,R,Math.PI,2*Math.PI);c.arc(0,half,R,0,Math.PI);c.closePath()}
    // 360.2, 02:29. Grating alongside the track, in the same decal.
    for(const s of [-1,1]){
      const edge=s*(r+.75)-.2
      c.fillStyle='#43494a';c.fillRect(edge,-half,.40,half*2)
      c.fillStyle='#d0c6b9'
      for(let i=0;i<half*16;i++)c.fillRect(edge,-half+i/8,.40,i%8?.057:.09)
      for(const dx of [0,.18,.36])c.fillRect(edge+dx,-half,.04,half*2)
    }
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
