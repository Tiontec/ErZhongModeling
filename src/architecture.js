import {residences} from './locations.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {teachingShell,teachingFloors,floorHeight,wingPairs,bridgeX,galleryEdge,roofEdge} from './school.js'
import * as THREE from 'three';

// All facades, panes and lettering share a single texture. Each building is
// batched separately so distant wings can be frustum-culled independently.
function facadeAtlas(random,scene) {
  const N=2048, canvas=document.createElement('canvas');
  canvas.width=canvas.height=N;
  const ctx=canvas.getContext('2d');
  let x=0,y=0,row=0;
  function tile(w,h,draw,finish=0) {
    const pad=4;
    if(x+w+pad*2>N){x=0;y+=row;row=0}
    if(y+h+pad*2>N) throw new Error('Architecture atlas capacity exceeded');
    const i=x+pad,j=y+pad;
    ctx.save();ctx.translate(i,j);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    draw(ctx,w,h);
    ctx.restore();
    row=Math.max(row,h+2*pad);x+=w+pad*2;
    return [(i+.5)/N,1-(j+h-.5)/N,(i+w-.5)/N,1-(j+.5)/N,finish];
  }
  const plain=tile(32,32,c=>{c.fillStyle='white';c.fillRect(0,0,32,32)},1);
  const panes=[];
  for(let i=0;i<12;i++) panes.push(tile(256,192,(c,w,h)=>{
    const glass=c.createLinearGradient(0,0,0,h);
    const shades=[['#163535','#538d85','#283e40'],['#18272f','#3b5257','#1b2729'],['#193931','#409a73','#21483f']];
    const colors=shades[i>>2];
    colors.forEach((col,k)=>glass.addColorStop([0,.45,1][k],col));
    c.fillStyle=glass;c.fillRect(0,0,w,h);
    // Transom and blinds behind sliding window frames.
    for(let a=0;a<4;a++){
      const X=a*w/4;
      c.fillStyle='rgba(0,9,12,'+random()*.32+')';
      c.fillRect(X,0,w/4,h);
      if(random()>.31){
        const edge=14+random()*49;
        for(let q=0;q<edge;q+=2){
          c.fillStyle='rgba(225,218,161,'+(.15+random()*.37)+')';c.fillRect(X+q,50,2,h-50);
        }
      }
      c.fillStyle='rgba(0,8,14,.3)';c.fillRect(X+1,0,7,h);c.fillRect(X,47,w/4,7);
      c.fillStyle=i<8?'#abb5b4':'#52716a';c.fillRect(X,0,3,h);c.fillRect(X,45,w/4,3);
      c.fillStyle='#ffffff55';c.fillRect(X,0,1,h);c.fillRect(X,45,w/4,1);
    }
    c.fillStyle='#0b1e1c66'; c.fillRect(0,0,w,9);
    c.strokeStyle='#253936';c.lineWidth=9;c.strokeRect(0,0,w,h);
    c.strokeStyle='#8e9a99';c.lineWidth=4;c.strokeRect(3,3,w-6,h-6);
  },-1));
  // Pleated fabric behind the classroom glazing in 12.27/6.mov.
  // Use the same night emission and horizon reflections as the other panes.
  for(let i=0;i<2;i++)panes.push(tile(192,192,(c,w,h)=>{
    const backdrop=c.createLinearGradient(0,0,0,h);
    backdrop.addColorStop(0,'#504936');backdrop.addColorStop(.52,'#bba37c');backdrop.addColorStop(1,'#a39883');
    c.fillStyle=backdrop;c.fillRect(0,0,w,h);
    for(let x=0;x<w;x++){
      const t=x*.45+Math.sin(x*.13)+i*1.4;
      const opacity=.38*Math.sin(t)+.1*Math.cos(1.8*t);
      c.fillStyle=opacity>0?'rgba(251,238,211,'+opacity+')':'rgba(45,33,19,'+(-opacity)+')';
      c.fillRect(x,0,1,h);
    }
    c.fillStyle='#283838';c.fillRect(i?136:52,0,i?18:32,h);
    c.fillStyle='rgba(211,228,238,.37)';c.fillRect(0,53,w,38);
    for(let k=0;k<=4;k++){
      c.fillStyle='rgba(45,42,35,.3)';c.fillRect(k*w/4,0,6,h);
      c.fillStyle='#e3e1d8';c.fillRect(k*w/4,0,3,h);
    }
    c.fillStyle='#ddd9ca';c.fillRect(0,47,w,4);
    c.strokeStyle='#dbd9ce';c.lineWidth=5;c.strokeRect(0,0,w,h);
  },-1));
  panes.push(panes[12],panes[13]);
  const floorMark=tile(80,80,c=>{
    c.fillStyle='#114599';c.beginPath();c.arc(40,40,39,0,Math.PI*2);c.fill();
    c.strokeStyle='#ffffff';c.lineWidth=4;c.beginPath();c.arc(40,40,35,0,Math.PI*2);c.stroke();
  });
  // Thin mesh is baked into the atlas to avoid thousands of sliver triangles.
  const grille=tile(320,192,(c,w,h)=>{
    c.fillStyle='rgba(9,19,24,.17)';c.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=10){
      c.fillStyle='#41494b';c.fillRect(x,0,2.7,h)
      c.fillStyle='#d4dcda';c.fillRect(x,0,1.3,h)
    }
    for(let y=0;y<h;y+=16){
      c.fillStyle='#6c777b';c.fillRect(0,y,w,2)
      c.fillStyle='#cbd2d1';c.fillRect(0,y,w,1)
    }
  })
  const ac=tile(160,112,(c,w,h)=>{
    c.fillStyle='#dfded5';c.fillRect(0,0,w,h);
    c.fillStyle='#515f63';c.beginPath();c.arc(53,56,46,0,Math.PI*2);c.fill();
    for(let r=5;r<48;r+=4){
      c.strokeStyle='#c1c3ba';c.lineWidth=1.7;c.beginPath();c.arc(53,56,r,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#908f83';c.fillRect(108,0,2,112);
    c.fillStyle='#2a7873';c.fillRect(117,18,34,7);
  });
  const clock=tile(256,256,c=>{
    c.translate(128,128); c.fillStyle='#faf8e7'; c.strokeStyle='#806957';c.lineWidth=7;
    c.beginPath(); c.arc(0,0,122,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#363738';
    for(let i=0;i<60;i++){
      if(i%5)c.fillRect(-1.3,-112,2.6,8);
      else c.fillRect(-6,-112,12,25);
      c.rotate(Math.PI/30);
    }
    c.rotate(-1.2);c.fillRect(-5,-61,10,80);
    c.rotate(-2.17);c.fillRect(-3,-94,6,107);
    c.fillStyle='#9e3024';c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();
  });
  const emblem=tile(160,160,c=>{
    const disc=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
    const ink='#008351'
    disc(80,80,79,ink);disc(80,80,76,'#fffde9');disc(80,80,61,ink);disc(80,80,59,'#ffe634')
    disc(80,37,9,'#ed1230')
    c.fillStyle=ink;c.textAlign='center';c.font='bold 12px serif'
    for(const [text,side] of [['广东省高州市第二中学',1],['GUANGDONG GAOZHOU ERZHONG',-1]]){
      Array.from(text).forEach((ch,i)=>{
        c.save();c.translate(80,80);c.rotate((i/(text.length-1)-.5)*2.59*side)
        c.fillText(ch,0,-68*side+4);c.restore()
      })
    }
    c.beginPath();c.moveTo(37,55);c.quadraticCurveTo(51,65,78,52);c.lineTo(64,76)
    c.quadraticCurveTo(105,54,132,51);c.quadraticCurveTo(87,72,49,108)
    c.lineTo(40,101);c.lineTo(58,71);c.quadraticCurveTo(38,76,37,55);c.fill()
    c.fillText('–1905–',80,112)
    c.strokeStyle=ink;c.lineWidth=4
    for(const h of [115,121]){c.beginPath();c.moveTo(37,h);c.lineTo(80,h+14);c.lineTo(123,h);c.stroke()}
  });
  const limit=tile(120,120,c=>{
    c.beginPath();c.arc(60,60,53,0,Math.PI*2);
    c.fillStyle='white';c.fill();c.lineWidth=10;c.strokeStyle='#c5141d';c.stroke();
    c.fillStyle='#202327';c.font='bold 62px sans-serif';c.textAlign='center';
    c.fillText('15',60,82);
  });
  const glyphs=new Map();
  function glyph(ch){
    if(!glyphs.has(ch)) glyphs.set(ch,tile(80,80,(c,w,h)=>{
      c.font='bold 72px KaiTi, STKaiti, "Noto Serif CJK SC", SimSun, serif';
      c.textAlign='center'; c.textBaseline='middle';
      const metrics=c.measureText(ch);
      const baseline=h/2 + (metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
      c.shadowColor='#502210aa';c.shadowBlur=2;c.shadowOffsetX=1.5;c.shadowOffsetY=2;
      c.fillStyle='white';c.fillText(ch,w/2,baseline);
    }));
    return glyphs.get(ch);
  }
  // A low-resolution horizon for the tinted glass, with the same sky as
  // the scene. It is sampled along the reflected eye ray in world space.
  const dome=document.createElement('canvas');dome.width=1024;dome.height=512;
  const sky=dome.getContext('2d');
  sky.fillStyle='#accce7';sky.fillRect(0,0,1024,512);
  if(scene.background?.image?.width)sky.drawImage(scene.background.image,0,0,1024,512);
  sky.fillStyle='#888470';sky.fillRect(0,256,1024,256);
  for(let i=0;i<1700;i++){
    const a=random()*1024,height=20+9*Math.sin(a*.05)+7*Math.sin(a*.11);
    sky.fillStyle=i%5?'#1f3e2d':'#456850';
    sky.beginPath();sky.arc(a,268-random()*height,3+random()*8,0,Math.PI*2);sky.fill();
  }
  const reflection=new THREE.CanvasTexture(dome);
  reflection.wrapS=THREE.RepeatWrapping;reflection.colorSpace=THREE.SRGBColorSpace;
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,map,alphaTest:.28});
  const grain=new Uint8Array(256*256);
  const rain=Array.from({length:256},()=>random()**4);
  for(let b=0;b<256;b++) for(let a=0;a<256;a++){
    const edge=!(a%64)||!(b%32);
    grain[a+b*256]=Math.round(243-random()*19-rain[a]*12-(edge?29:0));
  }
  const texture=new THREE.DataTexture(grain,256,256,THREE.RedFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.dusk=scene.userData.night||{value:0};
    shader.uniforms.wallGrain={value:texture};
    shader.uniforms.campusReflection={value:reflection};
    let varying='varying vec3 archPos; varying float archFinish;\n';
    shader.vertexShader=varying+'attribute float finish;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n archPos=position; archFinish=finish;');
    shader.fragmentShader=varying+'uniform float dusk; uniform sampler2D campusReflection, wallGrain;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        if (archFinish>0.5) {
          vec3 n=abs(inverseTransformDirection(normal,viewMatrix));
          vec2 plane=n.y>.707?archPos.xz:vec2(archPos.x+archPos.z,archPos.y);
          float grain=texture2D(wallGrain,plane/2.4).r;
          float weather=texture2D(wallGrain,plane/91.).r;
          float dust=smoothstep(0.,.85,archPos.y);
          // Analytic tile joints fade to a smooth surface at distance.
          vec2 cell=plane*vec2(8.,14.);
          vec2 aa=max(fwidth(cell),vec2(.001));
          vec2 dist=min(fract(cell),1.-fract(cell));
          vec2 seam=(1.-smoothstep(vec2(.008),vec2(.024)+aa*.58,dist))*(1.-smoothstep(.12,.64,aa));
          diffuseColor.rgb*=1.-.26*max(seam.x,seam.y);
          diffuseColor.rgb*=(grain*.72+weather*.40)*(.73+.27*dust);
        }`)
      .replace('#include <opaque_fragment>',`
        if (archFinish<-.5) {
          vec3 view=normalize(vViewPosition);
          float edge=pow(clamp(1.-abs(dot(normal,view)),0.,1.),3.);
          vec3 ray=inverseTransformDirection(reflect(-view,normal),viewMatrix);
          vec2 uv=equirectUv(ray)-vec2(.4711,0.);
          vec3 reflection=texture2D(campusReflection,uv).rgb;
          outgoingLight+=reflection*vec3(.64,.88,.93)*(.14+.44*edge)*(1.-dusk*.87);
          float pane=floor((archPos.y+.15)/3.76)+floor((archPos.x+archPos.z)*.104);
          float lit=step(.29,fract(pane*.38197+.5));
          outgoingLight+=dusk*lit*vec3(1.,.74,.38)*clamp(diffuseColor.g*2.3,.018,.63);
        }else if(archFinish>.5){
          // Grazing highlights from the glaze on ceramic facade tiles.
          vec3 fromEye=normalize(vViewPosition);
          float edge=pow(1.-min(abs(dot(normal,fromEye)),1.),4.);
          outgoingLight+=edge*vec3(.038,.051,.059)*smoothstep(.02,.21,diffuseColor.g)*(1.-.86*dusk);
        }
        #include <opaque_fragment>`);
  };
  return {mat,plain,panes,ac,clock,emblem,glyph,limit,grille,floorMark};
}

const chalk=0xf4f1e7, stone=0xc9c2b3, ivory=0xfffcf2, gold=0xefa832,
 amber=0xe39724, red=0xb92224, iron=0x626966, dark=0x273a39,
 mint=0x417c68, cream=0xe1dccd, blue=0xdbeced, white=0xffffff;
const school='高州市第二中学';
const sin=[0,1,0,-1], cos=[1,0,-1,0];

export function buildArchitecture(scene,solid) {
  let seed=814;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const {mat,plain,panes,ac,clock,emblem,glyph,limit,grille,floorMark}=facadeAtlas(random,scene);
  const colorTable=new Map();
  const group=new THREE.Group();group.name='校园建筑';scene.add(group);
  let pos,uvs,colors,indices,finish,ox,oz,turn;
  function begin(x,z,dir=0) {
    pos=[];uvs=[];colors=[];indices=[];finish=[];ox=x;oz=z;turn=dir;
  }
  function end(name) {
    const mesh=new THREE.BufferGeometry();
    for(const [attr,data,size] of [['position',pos,3],['uv',uvs,2],['color',colors,3],['finish',finish,1]])
      mesh.setAttribute(attr,new THREE.Float32BufferAttribute(data,size));
    mesh.setIndex(indices);mesh.computeVertexNormals();mesh.computeBoundingSphere();
    const obj=new THREE.Mesh(mesh,mat);obj.name=name;
    obj.position.set(ox,0,oz);obj.rotation.y=turn*Math.PI/2;
    obj.castShadow=obj.receiveShadow=true;obj.updateMatrix();obj.matrixAutoUpdate=false;
    group.add(obj);return obj;
  }
  // Building-local coordinates use +z as the front. Y denotes bottom height.
  function block(x,z,w,d,h,y=0) {
    solid(ox+cos[turn]*x+sin[turn]*z,oz-sin[turn]*x+cos[turn]*z,
      turn%2?d:w,turn%2?w:d,h,y);
  }
  function quad(a,b,c,d,tint,texture=plain,bottom=1,top=1){
    const i=pos.length/3;
    pos.push(...a,...b,...c,...d);indices.push(i,i+1,i+2,i,i+2,i+3);
    if(!colorTable.has(tint))colorTable.set(tint,new THREE.Color(tint));
    const {r,g,b:B}=colorTable.get(tint);
    for(const shade of [bottom,bottom,top,top])colors.push(r*shade,g*shade,B*shade);
    const [u,v,s,t,f]=texture;
    uvs.push(u,v,s,v,s,t,u,t);finish.push(f,f,f,f);
  }
  function face(x,y,z,w,h,tint=white,dir=0,texture=plain,bottom=1,top=1) {
    const a=.5*w*cos[dir],b=-.5*w*sin[dir];
    quad([x-a,y,z-b],[x+a,y,z+b],[x+a,y+h,z+b],[x-a,y+h,z-b],tint,texture,bottom,top);
  }
  function box(x,y,z,w,h,d,tint,bottom=1,top=1){
    face(x,y,z+d*.5,w,h,tint,0,plain,bottom,top);
    face(x+w*.5,y,z,d,h,tint,1,plain,bottom,top);
    face(x,y,z-d*.5,w,h,tint,2,plain,bottom,top);
    face(x-w*.5,y,z,d,h,tint,3,plain,bottom,top);
    const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5,v=y+h;
    quad([l,v,b],[r,v,b],[r,v,a],[l,v,a],tint);
    if(y>.01)quad([l,y,a],[r,y,a],[r,y,b],[l,y,b],tint,plain,.73,.73);
  }
  function column(x,y,z,r,h,tint,count=12){
    const p=i=>[x+r*Math.sin(i*2*Math.PI/count),z+r*Math.cos(i*2*Math.PI/count)];
    for(let i=0;i<count;i++){
      const [a,b]=p(i),[c,d]=p(i+1);
      quad([a,y,b],[c,y,d],[c,y+h,d],[a,y+h,b],tint,plain,.68,1);
    }
  }
  function label(text,x,y,z,size,space,tint=red,dir=0,vertical=false){
    [...text].forEach((letter,i)=>{
      if(letter===' ')return;
      const dx=vertical?0:(i-(text.length-1)*.5)*space,dy=vertical?-i*space:0;
      face(x+dx*cos[dir],y+dy-size*.5,z-dx*sin[dir],size,size,tint,dir,glyph(letter));
    });
  }
  function banner(text,x,y,z,w,h,dir=0,base=red,ink=0xffe165){
    face(x,y-h*.5,z,w,h,base,dir);
    const cell=Math.min(h*.83,(w-.3)/text.length);
    label(text,x+sin[dir]*.028,y,z+cos[dir]*.028,cell,Math.min(cell*1.48,(w-.24)/text.length),ink,dir);
  }
  function windowPane(x,y,z,w,h,dir=0,kind=0,lum=1){
    const texture=panes[kind*4+Math.floor(random()*4)];
    face(x,y,z,w,h,white,dir,texture,lum*(.84+random()*.16),lum*.81);
  }
  function unit(x,y,z,w=1,dir=0) {
    box(x,y,z,dir%2?.43:w,w*.64,dir%2?w:.43,0xdbd9ce);
    face(x+sin[dir]*.22,y,z+cos[dir]*.22,w,w*.64,white,dir,ac);
  }
  function roof(w,d,H,plant=true){
    const W=w-.5,D=d-.5;
    box(0,H,0,w+.18,.22,d+.18,0xafaea6);
    for(const i of [-1,1]){
      box(0,H+.22,i*D/2,w,.63,.26,chalk);
      box(i*W/2,H+.22,0,.26,.63,d-.5,chalk);
      box(0,H+.85,i*D/2,w,.08,.34,stone);
      box(i*W/2,H+.85,0,.34,.08,d-.5,stone);
      if(plant){
        box(i*(w/2-4),H+.22,-d/4,5.4,2.45,4.3,cream);
        box(i*(w/2-4),H+2.67,-d/4,5.8,.22,4.7,chalk);
        windowPane(i*(w/2-4),H+.64,-d/4+2.16,3.7,1.5,0,1);
      }
    }
    if(plant) {
      const n=Math.max(3,Math.floor(w/4));
      for(let i=0;i<n;i++)unit((i-(n-1)/2)*2.05,H+.22,1.35,1.7);
      box(0,H+.22,.7,n*2.08,.3,.38,0x909696);
      for(let s of [-1,1]){
        box(0,H+.22,s*d*.26,w-12,.06,.09,0xd2d0c9);
        box(s*(w/2-6),H+.22,0,.09,.06,d*.52,0xd2d0c9);
        box(s*(w/2-3),H+2.89,-d/4,.14,1.66,.14,0x858784);
      }
    }
  }
  function staircase(x,z,w,count=12,step=.48,rise=.16) {
    for(let i=0;i<count;i++){
      const a=z+step*(count-i-.5), h=(i+1)*rise;
      box(x,h-rise,a,w,rise,step,i%2?0xb6b2a9:0xc7c2b6,.68,.93);
      box(x,h-.026,a+step*.5,w,.026,.045,0xe4ded2);
      block(x,a,w,step,h);
    }
    for(const s of [-1,1]){
      const a=x+s*(w/2+.21);
      for(let i=0;i<count;i+=2){
        const h=(i+2)*rise+.34,b=z+step*(count-i-1);
        box(a,0,b,.42,h,step*2,cream);
        box(a,h,b,.48,.09,step*2,chalk);block(a,b,.42,step*2,h+.09);
        if(i%4===0||i===count-2)box(a,h+.09,b,.18,.43,.18,ivory);
      }
      const h0=.96,h1=h0+rise*count,l=a-.105,r=a+.105,b=z+step*count;
      quad([l,h0,b],[r,h0,b],[r,h1,z],[l,h1,z],ivory);
      quad([l,h0,b],[l,h1,z],[l,h1-.14,z],[l,h0-.14,b],chalk);
      quad([r,h1,z],[r,h0,b],[r,h0-.14,b],[r,h1-.14,z],chalk);
      quad([l,h0-.14,b],[r,h0-.14,b],[r,h0,b],[l,h0,b],chalk);
      quad([r,h0-.14,b],[l,h0-.14,b],[l,h1-.14,z],[r,h1-.14,z],cream);
    }
  }

  // Clock tower, guard room, canopy, folded entrance barriers.
  function gate(){
    begin(0,0,2);
    const brick=0xc8957f;
    box(17.9,0,0,4.2,18.1,4.8,brick,.76,1);block(17.9,0,4.2,4.8,18.1);
    box(17.9,18.1,0,4.4,.23,5.1,stone);
    box(15.85,0,-.55,1.6,16.8,2.7,0xc3896a);block(15.85,-.55,1.6,2.7,16.8);
    box(15.85,16.8,-.55,1.8,.26,3,cream);
    for(let d of [0,2]){
      const s=cos[d];
      face(17.9,12.05,s*2.43,3.05,3.05,white,d,clock);
      for(let x=16.7;x<19.4;x+=1.2){
        face(x,16.85,s*2.426,.37,1.2,dark,d);
        face(x,11.1,s*2.426,.36,.38,dark,d);
      }
      box(18,3.7,s*2.63,4.22,2.96,.36,0xa29c90);
      face(18,3.85,s*2.83,3.97,2.66,0x494747,d,plain,.74,1);
      windowPane(17.75,.69,s*2.42,2.02,1.92,d,1);
    }
    for(let i=0;i<4;i++)windowPane(15.03,1+i*3.87,-.53,2.2,2.88,3,1);
    box(-15.92,0,.1,8.7,3.28,5.2,0xd9c9b0,.66,1);block(-15.92,.1,8.7,5.2,6.9);
    box(-15.92,3.28,.1,9.24,.32,5.75,chalk);
    box(-14.24,3.6,.1,4.81,3.44,4.1,0x86a696);
    for(const d of [0,2]){
      const s=cos[d];
      windowPane(-14.22,.8,.1+s*2.63,4.72,2.41,d,1);
      banner('高州二中  门卫室',-14.24,3.3,.1+s*2.95,4.9,.59,d,0x24637b,white);
      banner('立德树人',-18.43,1.84,.1+s*2.64,3.06,1.94,d,0x9d3228);
      windowPane(-14.24,3.6,.1+s*2.07,4.74,3.39,d);
    }
    windowPane(-11.55,.18,.04,4.45,2.96,1,1);
    windowPane(-11.81,3.6,.1,3.99,3.4,1);
    box(-.11,7,0,36.94,1.04,5.08,chalk,.82,1);
    block(-.11,0,36.94,5.08,1.04,7);
    for(const h of [7,7.94,8.06])box(-.1,h,0,37.12,.103,5.26,h===7.94?stone:ivory);
    for(let x of [-17,-8.48,10.63])for(let z of [-1.81,1.81]){
      column(x,0,z,.426,7,ivory);block(x,z,.85,.85,7);
      column(x,6.67,z,.482,.33,stone);
      column(x,.01,z,.438,.28,stone);
    }
    face(-8.48,2.54,2.29,.72,.72,white,0,limit);
    banner('减速慢行',-8.48,2.25,2.28,.81,.32,0,0x24637b,white);
    box(-11.51,.02,2.2,.34,1.91,.4,0x215075);
    label('来访登记',-11.51,1.58,2.42,.26,.28,white,0,true);
    for(let i=-3;i<=3;i++){
      const x=i*3.72-1.16;
      for(const s of [-1,1])box(x+.45*s,8.07,1.38,.068,2.27,.07,0xb7b9b5);
      box(x,8.43,1.38,1.78,.066,.07,0xb7b9b5);
      const a=x+.24;
      box(a,8.06,-1.8,.07,4.48,.07,stone);
      for(let k=0;k<4;k++) {
        const p=t=>[a+.4*t,-1.8+.18*Math.sin(t*1.6+i*.81)];
        const [l,j]=p(k),[r,b]=p(k+1),m=12.46-k*.09;
        const q=[[l,m-1.04,j],[r,m-1.15,b],[r,m-.09,b],[l,m,j]];
        quad(...q,0xe21e25);quad(...q.reverse(),0xcd1318);
      }
    }
    label(school,-1.16,9.57,1.55,2.54,3.72,0xbf1821);
    label(school,-1.16,9.57,1.26,2.54,3.72,0xbf1821,2);
    for(const x of [-4.55,8.52,13.16]){
      const width=x===13.16?3.48:2.73;
      block(x,.05,width,.69,1.56);
      box(x,.18,.05,width,.13,.59,iron);
      box(x,1.29,.05,width,.14,.59,iron);
      for(let i=-6;i<=6;i++){
        const j=x+i*width/13;
        box(j,.21,.05,.075,1.32,.52,i%2?iron:stone);
        if(i%3===0)box(j,.02,.05,.21,.21,.54,dark);
      }
      const edge=x+width*.5;
      box(edge,.09,.05,.26,1.51,.7,0x979d98);
      box(edge,1.58,.05,.22,.08,.44,0xf1aa16);
      for(let s of [-1,1]){
        box(edge,.45,.05+s*.36,.19,.96,.04,0x353839);
        for(let k=0;k<4;k++)box(edge,.51+k*.21,.05+s*.39,.19,.095,.026,0xffca37);
      }
    }
    for(let x of [-10.44,-9.11,-7.06]){
      box(x,0,.1,.4,1.07,.5,gold);block(x,.1,.4,.5,1.07);
      box(x,.8,.1,.41,.12,.51,dark);
    }
    end('正门 · 钟楼');
  }
  gate();

  function admin(){
    begin(0,76,2);
    const H=26.4;
    // The portico faces decreasing world Z. The foyer depth and furnishings
    // behind the central pair of doors are estimates, not surveyed dimensions.
    const sill=1.92,soffit=5.04;
    function shell(x,z,w,d,h,y=0){
      box(x,y,z,w,h,d,stone,.77+.23*y/H,.77+.23*(y+h)/H);
      block(x,z,w,d,h,y);
    }
    shell(0,-6,54,12,H);
    shell(0,4.4,10,8.8,H-soffit,soffit);
    box(0,0,4.325,10,sill,8.65,cream);block(0,4.325,10,8.65,sill);
    for(let s of [-1,1]){
      const dir=s>0?1:3;
      shell(s*16,4.4,22,8.8,H);
      block(s*16.6,10.3,20.8,3,H);
      box(s*26.43,0,10.41,1.14,H,3.22,chalk,.8,1);
      box(s*15.62,0,9.27,20.1,H,.94,0x978f81,.79,.95);
      for(let i=0;i<6;i++){
        const h=i*4.14+.75;
        for(let j=0;j<8;j++){
          const x=s*(7.22+2.39*j);
          windowPane(x,h,9.76,2.35,3.26,0,i>2?2:1);
          if(j<4)windowPane(s*27.02,h,-5.45+j*3.3,2.47,3.28,dir,1);
        }
        box(s*15.9,h-.28,9.83,19.5,.18,.41,0xb1a798);
        box(s*15.9,h+3.23,10.18,19.5,.16,.91,cream);
      }
      box(s*16.05,4.52,11.21,19.7,.65,1.4,chalk);
      box(s*16.05,20.59,11.21,19.7,.96,1.4,chalk);
      for(let k=0;k<7;k++){
        box(s*(8.68+2.42*k),4.94,11.25,.54,15.66,1.26,chalk);
        if(!(k%2))box(s*(8.68+2.42*k),0,11.25,.56,4.52,1.26,chalk,.64,.97);
      }
      box(s*6.06,0,11.27,1.84,H,1.49,chalk);
      box(s*5.94,0,11,1.15,11.14,5.3,chalk,.67,.86);block(s*5.94,11,1.15,5.3,11);
      box(s*27,0,-1.55,.15,H,1.45,cream);
      label(s>0?'为国育才':'为党育人',s*27.12,22.88,5.69,1.82,2.55,red,dir,true);
    }
    box(0,24.74,10.93,53.97,1.66,2.14,chalk);
    box(0,11.19,9.43,10.4,13.53,1.24,0x8b877f);
    box(0,8.96,11.15,12.98,2.23,5.07,chalk);
    box(0,22.98,11.3,10.63,1.99,1.39,chalk);
    for(let k=-2;k<=2;k++){
      for(let j=0;j<3;j++)windowPane(k*1.95,11.23+j*3.91,10.12,1.93,3.77,0,2);
      box(k*1.95-.95,11.21,10.51,.145,11.76,.93,0xa19687);
      windowPane(k*1.97,5.94,8.84,1.89,2.98,0,1);
      if(!k)continue;
      windowPane(k*1.97,1.95,8.84,1.89,3.12,0,1);
      face(k*1.97,1.95,8.77,1.89,3.12,white,2,panes[4+k+2]);
      box(k*1.97,1.96,8.94,.055,3.05,.13,0x806647);
      for(let s of [-1,1])box(k*1.97+s*.13,2.73,8.96,.041,1.22,.18,0xb89458);
      box(k*1.97,3.35,9.015,1.95,.078,.015,0xad423a);
      box(k*1.97,1.92,8.99,1.95,.14,.08,0x908777);
    }
    box(0,5.04,8.96,10.31,.88,.24,0x2d2727);
    banner('与时代同行  与祖国共进',0,5.48,9.13,10.1,.8,0,0x2e2020,0xff6547);
    box(0,0,10.87,10.65,1.92,4.44,cream);block(0,10.87,10.65,4.44,1.92);
    staircase(0,13.09,10.65,12,.52);
    for(const s of [-1,1]){
      box(s*4,1.92,10.8,1.07,1.79,.14,red);
      block(s*4,10.8,1.07,.14,1.79,sill);
      banner('公示栏',s*4,3.42,10.89,1,.35);
      face(s*4,2.03,10.9,.94,1.16,cream);
      for(let i=0;i<10;i++)face(s*4,2.13+i*.1,10.92,.76,.021,iron);
    }
    // Open centre leaves, fixed sidelights and brushed metal jambs.
    const brass=0xb5976d,walnut=0x84583e,trim=0x5b5550;
    for(const s of [-1,1]){
      block(s*3,8.83,4,.21,3.12,sill);
      for(let i=0;i<3;i++)box(s*(.985+i*1.97),sill,8.82,.087,3.12,.11,brass);
      for(const z of [8.89,9.78])box(s*.985,sill,z,.066,3.12,.065,brass);
      for(const [y,h,tint] of [[sill,.13,iron],[3.35,.08,red],[4.94,.1,brass]])
        box(s*.985,y,9.34,.067,h,.94,tint);
      box(s*.903,2.73,9.66,.042,1.22,.042,brass);
      for(const y of [2.82,3.86])box(s*.943,y,9.66,.09,.03,.039,brass);
      block(s*.975,9.34,.124,.94,3.12,sill);
    }
    box(0,sill,8.83,1.9,.016,.16,iron);
    // Inlaid floor border, recessed light panels and lobby benches.
    for(const s of [-1,1]){
      box(s*3.5,sill,4.44,.083,.008,7.41,trim);
      box(0,sill,4.44+s*3.7,7.12,.009,.085,trim);
      for(const z of [2.1,4.42,6.74]){
        box(s*1.88,soffit-.062,z,1.25,.063,.48,iron);
        box(s*1.88,soffit-.075,z,1.18,.018,.425,white);
      }
      box(s*4.95,sill,4.41,.11,.18,8.82,trim);
      for(const z of [2.38,6.19]){
        const dir=s>0?3:1;
        box(s*4.94,2.95,z,.13,1.6,2.68,walnut);
        face(s*4.86,3.02,z,2.55,1.46,cream,dir);
        banner(z<4?'为党育人':'为国育才',s*4.84,3.72,z,2.4,.51,dir,cream,red);
        for(const v of [-.92,.92])box(s*4.46,sill,z+v,.49,.42,.096,trim);
        for(let i=0;i<4;i++)box(s*(4.25+i*.14),2.34,z,.122,.072,2.46,walnut);
        block(s*4.46,z,.55,2.46,.49,sill);
      }
    }
    box(0,sill,.08,10,soffit-sill,.16,0x90372d);
    block(0,.08,10,.16,soffit-sill,sill);
    for(let i=0;i<11;i++)for(const s of [-1,1])
      box(s*(3.44+.139*i),sill,.185,.071,soffit-sill,.072,walnut);
    box(0,2.12,.179,10,.047,.05,brass);
    face(0,3.42,.19,1.28,1.28,white,0,emblem);
    label(school,0,2.86,.21,.54,.69,0xffdc89);
    // 488 shows the name above the portico, with the hall below it.
    label('永盛楼',0,12.48,13.71,1.95,3.26,0xe4b14d);
    label('常青报告厅',0,10.14,13.72,1.24,1.88,0x8a5a27);
    for(const s of [-1,1]){
      box(s*5.94,.04,13.68,1.23,8.95,.1,chalk);
      label(s>0?'常年累月':'青出蓝中',s*5.94,8.02,13.76,.86,1.35,0x946321,0,true);
    }
    for(let j=0;j<6;j++){
      for(let k=-7;k<=7;k++)
        windowPane(k*3.4,.85+4.14*j,-12.023,3.11,3.1,2,j>3?2:1);
      box(0,4.03+4.14*j,-12.13,54,.23,.31,cream);
    }
    for(let k=-7;k<=7;k+=2)box(k*3.4-1.7,0,-12.17,.49,26.4,.38,chalk);
    roof(54,24,H);
    box(0,H+1,11.37,38,.08,.12,iron);
    label('为党育人 为国育才',0,H+2.02,11.48,1.93,4.18);
    label('为党育人 为国育才',0,H+2.02,11.28,1.93,4.18,red,2);
    for(let i=-4;i<=4;i++)if(i)for(let s of [-1,1])box(i*4.18+s*.45,H+.29,11.36,.068,1.62,.067,iron);
    end('综合楼');
  }
  admin();

  function wing(X,Z,rotation,name,index,bridge){
    begin(X,Z,rotation);
    const w=53,A=w/2,B=galleryEdge,storey=floorHeight,n=teachingFloors,H=storey*n;
    const band=gold,pillar=amber,plaster=chalk;
    const mottos=['海纳百川 有容乃大','学高为师 德高为范','厚德载物 自强不息','志存高远 脚踏实地','勤学善思 明辨笃行','天道酬勤 厚积薄发'];
    const banners=['弘扬优良传统 建设文明校园','读书须有水滴石穿之功','勤奋学习 立志成才','博学之 审问之 慎思之 明辨之 笃行之'];
    function floorBadge(x,y,z,floor){
      face(x,y-.31,z,.62,.62,white,0,floorMark);
      label(String(floor),x,y,z+.012,.34,.34,white);
    }
    teachingShell({box,block,windowPane,banner,bridge,floorBadge});
    for(let j=0;j<n;j++){
      const h=j*storey;
      const edge=j===n-1?roofEdge:B;
      const rear=-9;
      for(let k=0;k<12;k++){
        const x=(k-5.5)*(w-6)/12;
        windowPane(x,h+.87,rear-.024,(w-6)/12-.66,storey-1.24,2,j%3?0:1);
        if(!(k%3))unit(x-1.27,h+.23,rear-.25,.86,2);
      }
      box(0,h+storey-.34,(edge+6.18)/2,w,.34,edge-6.18,plaster,.84,1);
      box(0,h+storey-.3,rear-.26,w,.65,.65,plaster,.87,1);
      box(0,h+.76,rear-.19,w,.12,.46,cream);
      for(const s of [-1,1]){
        box(s*(A-.045),h+.44,-1.77,.2,1.6,14.46,plaster,.96,.93);
        const direction=s===1?1:3;
        {
          // 527: warm orange tile alternates with white horizontal bands.
          box(s*(A+.067),h+2.04,-4.98,.14,storey-1.6,7.96,0xd88d52,.88,1)
          // Recessed side landing, coping and weather hood.
          face(s*(A+.16),h+1.33,2.83,5.17,2.33,0x967b54,direction,plain,.55,.29);
          windowPane(s*(A+.18),h+1.44,1.02,1.08,1.89,direction,1,.7);
          box(s*(A+.18),h+.02,2.76,.61,1.02,5.47,plaster,.83,1);
          box(s*(A+.18),h+1.04,2.76,.67,.081,5.47,stone);
        }
      }
      if(j){
        const x=-2.125*bridge,span=48.75;
        box(x,h,B,span,1,.18,plaster,.89,1);
        box(x,h+1,B,span,.06,.25,stone);
        box(x,h+1.15,B,span,.055,.066,0x252c30);
        box(x,h+1.54,B,span,.045,.062,0xcdd6d7);
        for(let k=-9;k<=9;k++)box(x+k*(span-.4)/18,h+1,B,.049,.57,.054,iron);
        for(const s of [-1,1]){
          box(s*(A-.07),h,(B+6.2)/2,.17,1,B-6.2,plaster);
          box(s*(A-.07),h+1.52,(B+6.2)/2,.06,.053,B-6.2,iron);
          for(let k=0;k<4;k++)box(s*(A-.07),h+1,6.34+k*1.43,.041,.54,.04,iron);
        }
      }
    }
    for(let k=-2;k<=2;k++){
      const x=[-18.54,-11.2,0,11.2,18.54][k+2];
      const depth=.43,z=6.35+depth/2;
      box(x,0,z,.33,H,depth,0xe0d6bd,.59,.77);
      block(x,z,.33,depth,H);
      box(x,0,-9.27,.49,H,.8,band);
      if(Math.abs(k)!==1){
        box(x,0,B-.33,.46,H-storey,.49,plaster,.63,1);
        block(x,B-.33,.46,.49,H-storey);
      }
    }
    for(const s of [-1,1]){
      const a=s*bridgeX;
      if(bridge!==s){
        // Enclose the projecting end pane only. The opposite end is a through route.
        box(a,0,B-.85,4.25,H+1.79,2.32,plaster,.73,.95);
        block(a,B-.85,4.25,2.32,H+1.79);
        box(a,0,B+.34,.36,H+2.88,.65,pillar,.73,1);
        box(a,H+1.71,B-.03,5.04,1.49,.37,band);
        for(let j=0;j<n;j++){
          for(let t of [-1,1])windowPane(a+t*.91,.31+j*storey,B+.343,1.19,storey-.7,0,2);
          windowPane(a+s*2.15,j*storey+.14,B-.69,1.49,storey-.47,s===1?1:3,2);
        }
      }else{
        for(let j=1;j<=n;j++)box(a,j*storey-.55,B,4.35,.23,.4,plaster);
        for(const k of [-1,1]){
          box(a+1.98*k,0,B,.36,H+1,.48,pillar);
          block(a+1.98*k,B,.36,.48,H+1);
        }
      }
      const b=s*w*.239;
      box(b,0,B+.18,.57,H-storey,.57,band,.73,1);block(b,B+.18,.57,.57,H-storey);
      {
        const x=s*(A-5.61);
        const side=['千学万学 学做真人','学以致用','明辨笃行','知行合一','求实创新','壁立千仞 无欲则刚'][index%6];
        label(side,s*(A+.23),H-1.49,-4.24,1.68,2.61,red,s>0?1:3,true);
        box(s*(A+.14),0,B-.78,.39,H+(s===bridge?1:3.11),.34,band,.75,1);
        if(s!==bridge)box(s*(A+.14),H+1.63,B-2.39,.39,1.48,3.41,band);
        label(name,s*(A+.55),storey+.69,3.16,.79,1.16,0x91642b,s>0?1:3);
        box(x,storey-.34,B,2.6,H+1.46-storey,.79,plaster,.71,.99);
        block(x,B,2.6,.79,H+1.46-storey,storey-.34);
        box(x+s*.57,0,B,1.25,storey-.34,.79,plaster,.71,.99);
        block(x+s*.57,B,1.25,.79,storey-.34);
        if(s===-bridge)label(index===4?'海纳百川 有容乃大':mottos[index%6],x,H-1.07,B+.46,1.44,2.68,red,0,true);
        else if(index<4)label(name,x,H-2.3,B+.46,1.53,2.44,red,0,true);
      }
    }
    {
      // Dark weatherproof roof, condenser bank and paired white supply runs.
      for(const side of [-1,1]){
        for(let j=0;j<3;j++){
          const u=side*(4.18+j*6.54);
          unit(u,H+.08,-7.66,1.28,0);
          block(u,-7.66,1.28,.43,.89,H);
          box(u,H,-7.66,1.45,.08,.66,stone);
        }
        box(0,H+.131,-7.02+side*.092,41,.087,.089,0xe6e4d9);
      }
      for(let i=-10;i<=10;i++)box(i*2,H,-7.02,.12,.094,.42,stone);
      for(let i=-3;i<=3;i++){
        box(i*5.5,n*storey-storey+1.13,B,.05,1.84,.05,iron);
        box(i*5.5,n*storey-storey+2.95,(B+roofEdge)/2,.055,.052,B-roofEdge+.04,iron);
        box(i*5.5,n*storey-storey+2.95,roofEdge-.03,.055,.52,.055,iron);
      }
      if(index===4||index===5){
        // 497/499: the two wings carry different roof inscriptions.
        box(0,H-.16,roofEdge+.12,36,1.34,.21,chalk);
        label(index===4?'天命之谓性 率性之谓道 修道之谓教':'人法地 地法天 天法道 道法自然',
          0,H+.49,roofEdge+.263,.98,1.67,red);
      }else if(index===1){
        box(0,H-.16,roofEdge+.12,36,1.34,.21,chalk);
        label('为天地立心 为生民立命',0,H+.49,roofEdge+.26,.99,1.8,red);
        banner('志之所趋 无远弗届',0,storey*5+.29,B+.14,24,1.08);
        banner('策马扬鞭争在前 自古英雄出少年',0,storey*4+.29,B+.14,24,1.08);
      }else banner(banners[index%4],0,storey*4+.29,B+.14,w*.455,1.11);
      if(index<4)banner(banners[(index+1)%4],0,storey*3+.29,B+.14,w*.455,1.11,0,0xb52125,ivory);
      label(index===3?name:'教学楼'+'①②③④⑤⑥'[index],0,storey+.45,B+.16,.9,1.32,0x754f28);
    }
    end(name);
  }

  function gallery(x,z,d,side){
    begin(x,z,side===1?1:3);
    const floor=floorHeight,n=teachingFloors;
    for(let i=1;i<=n;i++){
      const y=i*floor;
      box(0,y-.34,0,d,.34,4.04,stone);
      block(0,0,d,4.04,.34,y-.34);
      box(0,y,0,d,.018,3.76,0xe3cdae);
      for(let s of [-1,1]){
        box(0,y-.25,s*1.93,d,1.2,.18,chalk);
        box(0,y+.95,s*1.93,d,.055,.21,iron);
        box(0,y+1.14,s*1.93,d,.039,.056,iron);
        const rail=i===n?1.34:1.46;
        box(0,y+rail,s*1.93,d,.045,.059,0xc6d0d0);
        block(0,s*1.93,d,.18,2.35,y);
        for(let j=-5;j<=5;j++)box(j*d/11,y+.97,s*1.93,.04,rail-.97,.04,iron);
      }
    }
    // Top crossing, 00:32. Brushed tube on black brackets over tile.
    for(const s of [-1,1]){
      const z=s*1.93,y=n*floor
      box(0,y+1.12,z,d,.075,.086,0x2e3438)
      for(let k=0;k<Math.floor(d/.168);k++)box(-d/2+.13+k*.168,y+1.14,z,.019,.2,.019,0xcbd4d5)
      for(let k=0;k<d-1;k+=1.66)box(-d/2+.22+k,y+.93,z,.068,.209,.068,dark)
    }
    const cols=Math.ceil(d/5);
    for(let i=0;i<=cols;i++)for(let s of [-1,1]){
      const a=(i/cols-.5)*(d-.5);
      box(a,0,s*1.9,.46,floor*n+.88,.47,chalk,.64,1);
      block(a,s*1.9,.46,.47,floor*n+.88);
    }
    {
      banner('走稳高中教育高质量发展道路',0,n*floor+.23,-2.18,d-.93,1.06,2,chalk,red);
      banner('读书须有水滴石穿之功',0,n*floor+.23,2.18,d-.93,1.06,0,0xc42945,white);
    }
    end('连廊');
  }
  for(const [x,a,b,i,j,side] of wingPairs){
    wing(x,a,0,'教学楼'+i,i-1,side);
    wing(x,b,2,j===4?'实验楼':'教学楼'+j,j-1,-side);
    gallery(x+side*bridgeX,(a+b)/2,b-a-2*galleryEdge,side);
  }
  // Residential blocks have recessed, fully grilled loggias. The central
  // stair shaft and the end walls are independent of the teaching section.
  function residentialWing(X,Z,rotation,index,base){
    begin(X,Z,rotation)
    const story=3.34,H=story*6+base
    const tile=0xc59680,band=0xe3e8e7,metal=0x727576,shaft=0xb08271
    const name='学生公寓'+index+'栋'
    block(0,0,47,14,H)
    box(0,0,0,47,base+.13,14,0x928880)
    box(0,base,0,46.9,H-base,11.66,tile)
    for(const s of [-1,1]){
      const dir=s>0?0:2,side=s>0?1:3
      box(s*23.44,base,0,.18,H-base+.52,13.96,band)
      box(s*23.56,base,-1.92,.23,H-base+.76,2.64,shaft)
      box(s*23.71,base+.27,-1.92,.08,H-base+.13,1.78,0x6d8e99)
      for(let l=0;l<6;l++){
        const y=base+l*story
        box(0,y,s*6.46,47,.2,1.5,band)
        box(0,y+.2,s*6.94,47,.42,.37,band)
        box(0,y+.62,s*6.97,47,.45,.24,tile,.79,.96)
        box(0,y+1.07,s*6.98,47,.067,.265,band)
        windowPane(s*23.77,y+.66,-1.92,1.66,2.4,side,2)
        box(s*23.78,y+.32,-1.92,.075,.34,1.8,shaft)
        // Wrapped steel enclosure at the exposed end.
        windowPane(s*23.57,y+1.13,-5.13,3.13,2.04,side,1)
        face(s*23.65,y+1.07,-5.13,3.29,2.14,white,side,grille)
        box(s*23.56,y,-5.12,.25,.95,3.65,tile)
        box(s*23.62,y+.75,-5.12,.27,.28,3.71,band)
        for(let j=0;j<12;j++){
          const w=47/12,x=(j-5.5)*w
          box(x-w/2+.085,y,s*6.43,.17,story,1.17,band)
          windowPane(x+.49,y+.93,s*5.86,2.11,1.84,dir,1,.7)
          face(x-1.16,y+.17,s*5.86,.92,2.59,0x4f6264,dir)
          if(j%3===0)unit(x+.91,y+1.19,s*6.28,.78,dir)
          if((j+l+index)%3===0)box(x-.25,y+1.75,s*6.54,.58,1.04,.055,[0x596c81,0xb2cad1,0xddd7c1][l%3])
          face(x,y+1.08,s*7.03,w,2.24,white,dir,grille)
          box(x,y+2.251,s*7.081,w,.047,.075,metal)
          box(x,y+1.08,s*7.081,.044,2.26,.075,metal)
          if(j%3===1){
            box(x,y+.61,s*7.101,1.14,2.66,.19,tile)
            for(let k=1;k<=3;k++)box(x,y+.61+k*.64,s*7.21,1.15,.052,.02,band)
          }
        }
      }
      for(const x of [-22.8,-8.1,8.1,22.8])box(x,base,s*7.22,.097,H-base,.104,0x909796)
      box(0,base,s*7.26,3.21,H-base+.84,.63,shaft)
      for(let l=0;l<6;l++)windowPane(0,base+l*story+.33,s*7.59,2.4,2.81,dir,2)
      box(0,H-.14,s*6.85,47,.39,1.02,band)
      if(!rotation)label(name,s*23.61,base+4.14,3.47,.783,.988,0x94622c,side)
      banner('文明宿舍  共同创建',s*23.62,base+1.91,3.51,5.86,1.94,side,0xa0504a,0xf7eae1)
    }
    roof(47,14,H,false)
    // Short white roof housings and the central ventilator spine visible
    // above each residential wing in the aerial reference.
    for(const side of [-1,1]){
      box(side*20.84,H+.22,3.92,3.63,1.45,3.74,0xe5e4da)
      box(side*20.84,H+1.67,3.92,3.92,.16,4,0xf8f8e9)
      face(side*20.84,H+.56,5.82,1.83,.83,0x485863)
      for(let i=0;i<4;i++)box(side*20.84,H+.58+i*.212,5.86,1.91,.047,.09,0xb3b6b6)
    }
    box(0,H+.22,0,39,.2,.64,0x939991)
    for(let i=-8;i<=8;i++){
      box(i*2.29,H+.42,0,.48,.37,.48,0xb2b6b2)
      box(i*2.29,H+.79,0,.62,.078,.62,0xe0e1db)
    }
    return end(name)
  }
  // Each building has two residential wings and full-height gallery returns.
  // Leave the ground-level archways open on axis with the approach steps.
  for(const [x,z,id] of residences){
    const base=id===3?1.49:0,story=3.34
    const wings=[residentialWing(x,z-13.5,0,id,base),residentialWing(x,z+13.5,2,id,base)]
    begin(x,z)
    for(const side of [-1,1]){
      const u=side*21.88,plaster=0xe3e8e7
      for(const v of [-6.26,-3.57,3.57,6.26]){
        box(u,base,v,3.22,story*6,.32,0xba8871)
        block(u,v,3.22,.32,story*6,base)
        box(u+side*1.63,base,v,.09,story*6,.41,plaster)
      }
      for(let floor=1;floor<=6;floor++){
        const y=base+floor*story
        box(u,y-.17,0,3.29,.39,13.15,plaster)
        block(u,0,3.29,13.15,.39,y-.17)
        for(const sign of [-1,1]){
          const edge=u+sign*1.53
          box(edge,y+.22,0,.19,.62,13.08,0xc89a81)
          box(edge,y+.84,0,.22,.1,13.08,plaster)
          box(edge,y+1.01,0,.056,.056,13.08,0x687679)
          if(floor<6){
            face(edge+sign*.114,y+.94,0,13,2.23,white,sign>0?1:3,grille)
            for(const v of [-1.74,0,1.74])box(edge,y+.91,v,.081,2.26,.05,0x748182)
          }
        }
      }
      // A continuous roof edge around the open well.
      for(const v of [-6.48,6.48])box(u,base+story*6+.19,v,3.26,.73,.18,plaster)
    }
    const building=end('学生公寓'+id+'栋 · 六层围网宿舍')
    const parts=[building.geometry]
    for(const wing of wings){
      parts.push(wing.geometry.applyMatrix4(wing.matrix).translate(-x,0,-z))
      group.remove(wing)
    }
    building.geometry=mergeGeometries(parts)
    for(const g of parts)g.dispose()
  }

  // Curved east/west wings, high screen and raised loggia in the plaza photo.
  function hall(){
    begin(-102,122,2);
    // 04:14–04:52. A raised walk links the ends of the building. The
    // staircases flank a long fish pool and lead into the covered arcade.
    const ice=0xbfdde3,deck=1.76,ceiling=5.74
    const slab=(x,z,w,d,h,tint=stone,y=0)=>{
      box(x,y,z,w,h,d,tint,.7,1)
      block(x,z,w,d,h,y)
    }
    // A through passage, with a stair down to the rear service lane.
    slab(0,-4.36,38,14.24,17.55-ceiling,blue,ceiling)
    slab(0,9.39,36.8,13.26,deck,0xbdb9ac)
    slab(0,-.12,6.5,5.76,deck,0xbcb7ae)
    for(let i=0;i<11;i++){
      const h=deck-(i+1)*.16,a=-3.19-i*.38
      if(i<10)slab(0,a,6.5,.38,h,i%2?stone:0xb6b2ac)
      box(0,h,a-.165,6.49,.008,.04,ivory)
    }
    for(const s of [-1,1]){
      // A solid wing on either side of the open ground floor, clear of
      // the central bay. Glazing and security bars on the service side.
      slab(s*10.86,-4.36,15.22,14.24,ceiling,blue)
      slab(s*22.45,13.75,8.1,4.54,deck,0xbdb9ac)
      for(let i=0;i<3;i++){
        const u=s*(5.8+i*5)
        windowPane(u,2.53,2.79,4.53,2.4,0,1)
        box(u,2.46,2.85,4.67,.09,.26,stone)
        windowPane(u,.76,-11.52,4.62,3.72,2,2)
        face(u,.76,-11.56,4.62,3.72,white,2,grille)
        unit(u+.56*s,.29,-11.84,1.14,2)
        block(u+.56*s,-11.84,1.14,.48,1.03)
        unit(u-.74*s,4.08,-11.84,1.04,2)
        unit(u+.56*s,7.53,-11.84,1.06,2)
      }
      for(let i=0;i<3;i++){
        const z=1.19-i*4.31
        windowPane(s*3.217,2,z,2.67,2.63,s>0?3:1,2)
        box(s*3.12,0,z-1.85,.26,ceiling,.57,chalk)
        block(s*3.12,z-1.85,.26,.57,ceiling)
      }
      for(let j=0;j<2;j++){
        const u=s*(4.5+j*12.8)
        column(u,0,-11.71,.058,17.46,ivory)
        for(let k=0;k<7;k++)column(u,1+k*2.55,-11.71,.073,.072,iron)
        box(u,0,-11.74,.18,.29,.22,stone)
      }
      for(let n=0;n<2;n++){
        const a=s*(7.66+n*.09)
        box(a,.114+n*.068,-12.277,19.31,.054,.061,n===0?chalk:mint)
      }
      // 11:24–12:27. Lower side stair and upper edge of the balustrade.
      for(let i=0;i<11;i++){
        const u=s*(26.5+(i+.5)*.364),h=deck-i*.16
        slab(u,13.75,.364,4.54,h,i%2?stone:0xaea799)
        box(u+s*.152,h,13.75,.044,.008,4.54,cream)
      }
      for(let i=0;i<11;i++){
        const a=16.02+(10.5-i)*.36,h=(i+1)*.16
        slab(s*10.6,a,7.18,.36,h,i%2?0xc1c0bc:0xb7b7b1)
        box(s*10.6,h,a+.125,7.18,.013,.111,0xc3354c)
        box(s*10.6,h-.032,a+.182,7.18,.036,.011,0xb82839)
      }
      slab(s*21.47,15.898,10.06,.242,.68,blue,deck)
      box(s*21.47,deck+.68,15.898,10.1,.107,.276,chalk)
      for(let k=0;k<5;k++){
        const u=s*(16.56+2.44*k)
        box(u,deck,15.898,.3,.979,.32,ivory)
        box(u,deck+.969,15.898,.34,.045,.36,chalk)
        box(u,deck+.775,15.898,.33,.086,.34,stone)
      }
      // Cream square columns, gilded vertical motto, dark tiled plinths.
      const words=['勤奋进取','团结求实','立德树人','为国育才']
      for(let i=0;i<4;i++){
        const u=s*(2.65+4.55*i)
        slab(u,11.01,.66,.68,ceiling-deck,chalk,deck)
        box(u,deck,11.01,.73,.29,.75,0x8e8880)
        box(u,ceiling-.16,11.01,.77,.16,.75,cream)
        label(words[i],u,5.17,11.36,.39,.63,0x956a33,0,true)
      }
    }
    for(let i=0;i<4;i++){
      const a=8.9-5.81*i
      box(0,ceiling-.225,a,a>0?36.79:6.5,.23,.23,cream)
      box(0,ceiling-.132,a-1.32,1.35,.084,.28,0xfffbdb)
    }
    for(const x of [-16,-8,8,16]){
      box(x,ceiling-.143,7.58,1.33,.09,.29,0xfffae7)
      box(x,ceiling-.143,4.18,1.33,.09,.29,0xfffae7)
    }
    for(let s of [-1,1]){
      const x=s*22.45,dir=s>0?1:3
      slab(x,0,8.1,22.96,19.9,blue)
      box(x,19.9,0,8.21,.33,23,chalk)
      box(x,20.23,-4.46,6.13,1.44,6,0xf4efe6)
      box(x,0,11.49,.13,19.92,.11,0x97b7be)
      for(let i=0;i<5;i++){
        const h=.85+3.77*i
        for(let k=-2;k<=2;k++)windowPane(s*26.53,h,k*4.36,3.58,2.71,dir,2)
        windowPane(s*18.36,h,7.56,6.21,2.22,s>0?3:1,2)
        if(i>0)windowPane(x-s*2.39,h+.2,11.51,2.51,.98,0,2)
        windowPane(x,h,-11.52,5.61,2.69,2,1)
        if(i<3)face(x,h,-11.54,5.61,2.69,white,2,grille)
      }
      unit(x-.81,.34,-11.86,1.08,2)
      block(x-.81,-11.86,1.11,.45,1.04)
      label(s===1?'德洋楼':'高州二中',x+s*1.83,18.08,11.59,1.38,2.65,0x9e581b,0,true)
      for(let j=0;j<4;j++)unit(x-s*1.4,20.26,-.03+j*1.96,1.12,dir)
      // Framed public notices at both ends of the walkway.
      box(x,2.54,11.56,6.91,1.79,.18,iron)
      face(x,2.61,11.66,6.74,1.62,s===1?ivory:0x971b1c)
      banner('立德树人　为国育才',x,4,11.69,6.74,.48)
      for(let j=-2;j<=2;j++){
        const px=x+j*1.293
        face(px,2.72,11.69,1.23,.996,s===1?0xe1e7df:0xb72a25)
        for(let n=0;n<7;n++)face(px,2.82+n*.106,11.71,n===6?.7:1,.02,s===1?iron:cream)
      }
    }
    for(let j=1;j<3;j++)for(let k=-4;k<=4;k++){
      windowPane(k*4.04,2.09+j*5.62,2.78,3.83,3.64,0,2)
      windowPane(k*4.04,1.72+j*5.62,-11.5,3.81,3.63,2,1)
    }
    for(let j of [6,11.67,17.45])box(0,j,3.55,37,.52,2.23,blue)
    box(0,6,8.27,37.2,4.93,6.26,blue)
    block(0,8.27,37.2,6.26,4.93,6)
    slab(0,8.18,37.13,6.72,.37,chalk,ceiling)
    box(0,6.76,11.43,37.12,.24,.21,ice)
    box(0,9.85,11.43,37.12,.24,.21,ice)
    box(0,6.13,11.72,9.43,5.68,.67,stone)
    box(0,6.38,12.06,8.89,5.18,.09,0x393d3f,.76,1)
    for(let k=0;k<25;k++)face(0,6.46+k*.2,12.11,8.89,.022,0x545553)
    // Round portholes in the horizontal frieze at 04:28–04:46.
    for(let s of [-1,1])for(let i=0;i<4;i++){
      const u=s*(11.58+1.93*i)
      const rim=(k,r,d)=>[u+r*Math.cos(Math.PI*k/12),8.27+r*Math.sin(Math.PI*k/12),d]
      for(let k=0;k<24;k++){
        const a=rim(k,.696,11.56),b=rim(k+1,.696,11.56)
        quad(a,b,rim(k+1,.588,11.63),rim(k,.588,11.63),ivory)
        quad([u,8.27,11.51],rim(k,.624,11.51),rim(k+1,.624,11.51),[u,8.27,11.51],0x36574f)
      }
      for(let j=-1;j<=1;j++)box(u+.31*j,7.75-.06*(1-Math.abs(j)),11.595,.047,1.04+.12*(1-Math.abs(j)),.071,chalk)
      box(u,7.938,11.59,1,.046,.068,cream)
    }
    const couplets=['勤奋进取','团结求实','锐意创新','为党育人','为国育才','立德树人'];
    couplets.forEach((words,i)=>label(words,i<3?-8.23:8.23,9.45-i%3*1.19,11.54,.76,1.35,0x922e26));
    // Swept parapet. Build the bowed facade as physical ribbons.
    function ribbon(curve,y,h,c,back) {
      for(let i=0;i<36;i++){
        const [x0,z0]=curve(i/18-1),[x1,z1]=curve((i+1)/18-1);
        const a=[x0,y,z0],b=[x1,y,z1],d=[x0,y+h,z0],e=[x1,y+h,z1];
        quad(a,b,e,d,c,plain,.75,1);quad(b,a,d,e,back);
      }
    }
    const front=t=>[18.62*t,5.1+6.21*t*t], crown=t=>[26.44*t,-11.48+4.86*t*t];
    ribbon(front,10.89,2.17,ice,blue);ribbon(front,13.04,.17,ivory,cream);
    ribbon(crown,17.56,4.02,ice,0x8db6c9);ribbon(crown,21.58,.18,ivory,cream);
    for(let k=-8;k<=8;k++){
      const [x,z]=crown(k/8);box(x,17.53,z,.1,4.12,.13,0x94b7c6);
    }
    box(0,17.96,4.26,27.1,.13,.21,iron);
    for(let k=-3;k<=3;k++)box(k*3.65,17.86,4.22,.15,1.12,.21,iron);
    label(school,0,18.99,4.47,1.64,3.65,red);
    label(school,0,18.99,4.01,1.64,3.65,red,2);
    face(0,19.32,-8.85,3.18,3.18,white,0,emblem);
    end('德洋楼');
  }
  hall();

  function garden(){
    begin(-65,122,2);
    const wall=0xf3eedf;
    box(0,0,-1.56,20,7.78,20.88,wall,.66,1);block(0,-1.56,20,20.88,7.78);
    for(let s of [-1,1]){
      const d=s===1?1:3;
      box(s*9.66,0,10.38,.67,7.78,3.24,wall);block(s*9.66,10.38,.67,3.24,7.78);
      box(s*4.97,0,11.53,.57,7.78,.57,wall);block(s*4.97,11.53,.57,.57,7.78);
      for(let k=-2;k<=2;k++){
        for(let j=0;j<2;j++)windowPane(s*10.017,.81+3.93*j,-1.49+k*4.03,3.5,2.5,d);
      }
    }
    for(let j=0;j<2;j++){
      const y=j*3.91;
      for(let i=-2;i<=2;i++){
        windowPane(i*3.68,y+.14,8.94,3.2,3.29,0,1);
        windowPane(i*3.68,y+.77,-12.04,3.1,2.62,2);
      }
      box(0,y+3.59,10.49,20.12,.29,3.2,chalk);
      box(0,y+3.63,11.96,20.1,1.13,.28,blue);
    }
    label('仁学园',0,4.21,12.14,.92,1.71,0x6a2f1f);
    roof(20,24,7.78,false);
    end('仁学园');
  }
  garden();

  function dining(){
    begin(218,186,3);
    const H=14.7, brick=0xc56540, tile=0xe3e4df, steel=0x505359;
    box(0,0,-2.26,120,H,40.48,0xf1e4cf,.71,1);
    block(0,-2.26,120,40.48,H);
    roof(120,45,H);
    for(let j=0;j<3;j++){
      const h=j*4.91;
      for(let i=-12;i<=12;i++)windowPane(i*4.56,h+.87,-22.53,4.16,3.24,2,1);
      box(0,h+4.55,-22.63,120,.36,.44,0xc29e7c);
    }

    // 502–503 look along the right wing toward the doors. 513–515 look
    // across the road at the left wing, including its flared end wall.
    const front=24.65;
    function arch(x){
      const base=10.06, radius=3.57, rise=3.13;
      const curve=t=>base+rise*(1-t*t);
      windowPane(x,base,front+.032,2*radius,rise,0,1,.64);
      // Mask the upper corners of a single continuous sheet of glass.
      // The return between the glass and the brickwork gives the arch depth.
      for(let i=-12;i<12;i++){
        const l=x+i*radius/12,r=x+(i+1)*radius/12;
        const yl=curve(i/12),yr=curve((i+1)/12),z=front+.16;
        quad([l,yl,z],[r,yr,z],[r,13.23,z],[l,13.23,z],brick);
        quad([l,yl,front],[r,yr,front],[r,yr,z],[l,yl,z],steel);
      }
      face(x,13.23,front+.16,radius*2,2.47,brick);
      box(x,13.2,front+.12,1.09,2.5,.14,tile);
      for(let i=-2;i<=2;i++){
        const h=curve((Math.abs(i)+.03)/3)-base;
        box(x+i*radius/3,base,front+.06,.059,h,.052,iron);
      }
      for(let i=1;i<3;i++){
        const half=radius*Math.sqrt(1-i/3);
        box(x,base+rise*i/3,front+.065,2*half,.05,.053,iron);
      }
    }
    for(const side of [-1,1]){
      const dir=side===1?1:3;
      box(side*40.5,0,21.3,39,15.7,6.7,brick,.87,1);
      block(side*40.5,21.3,39,6.7,15.7);
      for(let j=0;j<3;j++){
        for(let k=0;k<8;k++)windowPane(side*60.03,j*4.91+.92,-19+k*5.43,4.49,3.01,dir,1);
      }
      for(const y of [4.26,9.1]){
        box(side*40.5,y,front+.1,39,.95,.26,tile);
        box(side*40.5,y,front+.22,39,.07,.11,stone);
      }
      box(side*40.5,0,front+.07,39,.26,.19,stone);
      for(let i=0;i<4;i++){
        const x=side*(26+i*8.6);
        arch(x);
        for(const delta of [-1.98,1.98]){
          windowPane(x+delta,1.1,front+.037,3.91,3.16,0,1,.92);
          windowPane(x+delta,5.21,front+.037,3.91,3.89,0,1,.84);
        }
        box(x,5.18,front+.064,1.08,3.97,.13,tile);
        box(x,.26,front+.05,1.08,.84,.12,tile);
        const acX=x+side*2.97;
        box(acX,.36,front+.27,1.39,.095,.58,steel);
        unit(acX,.455,front+.23,1.24);
        for(const offset of [-.46,.46])box(acX+offset,.18,front+.12,.08,.19,.26,iron);
      }
      for(const u of [31,56.4]){
        box(side*u,.2,front+.31,.16,15.5,.2,iron);
        for(const y of [1,6,11,15])box(side*u,y,front+.15,.22,.12,.32,steel);
      }
      // Tapered orange parapet over the cross street, with a finished edge.
      const l=side*60,r=side*63.2,z=front+.07;
      const panel=[[l,9.09,z],[r,15.7,z],[l,15.7,z],[l,9.09,z]];
      quad(...(side===1?panel:panel.reverse()),brick);
      quad(...panel.map(([x,y])=>[x,y,z-.46]).reverse(),brick);
      const rim=[[l,9.09,z],[l,9.09,z-.46],[r,15.7,z-.46],[r,15.7,z]];
      quad(...(side===1?rim:rim.reverse()),brick);
      box(side*61.6,15.67,z-.23,3.21,.055,.48,brick);

      // Return walls and recessed entrances alongside the main staircase.
      const inward=side===1?3:1, sx=side*20.96;
      box(side*21.25,0,26.53,.5,14.68,4.28,brick);
      block(side*21.25,26.53,.5,4.28,14.68);
      box(side*21.25,14.68,25.4,.6,.24,6.65,tile);
      for(const h of [5.58,10.26])windowPane(sx,h,25.91,5.35,3.91,inward,1);
      windowPane(sx,.32,25.91,5.35,3.27,inward,1,.72);
      face(side*20.92,0,25.91,1.78,3.12,dark,inward);
      box(side*20.61,3.51,25.91,.98,.13,5.57,steel);
      banner(side>0?'共享食安':'文明用餐',sx,4.48,25.91,5.52,1.64,inward,tile,red);
      face(side*20.90,1.71,25.91,.69,.69,white,inward,emblem);
    }
    box(0,0,20.61,42,H,5.3,tile);
    block(0,20.61,42,5.3,H);
    // Curved eave and exposed underside ribs.
    for(let i=-22;i<22;i++){
      const y=x=>16.55-.0036*x*x
      for(const d of [0,.28]){
        const q=[[i,y(i)+d,27],[i+1,y(i+1)+d,27],[i+1,y(i+1)+d,16],[i,y(i)+d,16]]
        quad(...(d?q:q.reverse()),d?tile:0x8e8c85)
      }
      quad([i,y(i),27],[i+1,y(i+1),27],[i+1,y(i+1)+.28,27],[i,y(i)+.28,27],tile)
      if(i>=-21&&i<21){
        quad([i,14,23.31],[i+1,14,23.31],[i+1,y(i+1),23.31],[i,y(i),23.31],dark);
        box(i,14,23.34,.058,y(i)-14,.08,iron);
      }
      if(i%2===0)box(i,y(i)-.19,21,.13,.2,11.8,steel)
    }
    for(let i=-10;i<=10;i++){
      const x=i*1.8
      windowPane(x,5.82,23.32,1.79,6.53,0,1)
      box(x-.9,5.78,23.37,.064,6.61,.07,steel)
      if(Math.abs(i)<5){
        face(x,.9,23.33,1.81,3.9,0x202728)
        box(x,4.19,23.38,.89,.064,.12,0xe4ffff)
        windowPane(x,1.02,23.36,1.69,2.78,0,1,.78)
        box(x,3.87,23.44,1.8,.12,.12,0x999e98)
        for(const u of [-.14,.14])box(x+u,1.75,23.48,.046,.64,.07,0xdad3c4)
        box(x,1.95,23.4,1.76,.11,.05,0x96643c)
        if(i%2===0)box(x,.84,23.57,.45,3.95,.6,brick)
      }
    }
    for(const x of [-13.5,-6.3,6.3,13.5])box(x,5.82,23.41,.57,6.46,.31,brick)
    box(0,4.78,23.32,38,1.04,.15,tile)
    for(const h of [7.1,10.2])box(0,h,23.39,37.8,.08,.08,steel)
    box(0,12.3,23.37,38,1.73,.31,tile)
    label('学生饭堂',0,13.13,23.57,1.19,2.31,0xc18c33)
    label('吃好饭 读好书',0,5.29,23.44,.79,1.85,0xba1821)
    banner('光盘行动  拒绝浪费',0,10.74,23.5,12,1.23,0,0xa4232c,white)
    face(0,8.5,23.51,1.48,1.48,white,0,emblem)
    // Broad shallow front stairs with matching walkable risers.
    for(let i=0;i<6;i++){
      const d=6.4-i*.47,h=.15*(i+1)
      box(0,.15*i,23.24+d/2,23,.15,d,0xcac7be)
      block(0,23.24+d/2,23,d,.15,.15*i)
      box(0,h-.05,23.25+d,23,.04,.026,0x68696a)
    }
    // 506: tiled basin set on the entrance landing. The water is a
    // separate animated surface at world (192.6, 1.23, 186).
    const poolZ=25.4;
    const ring=(i,r,y)=>[r*Math.sin(i*Math.PI/24),y,poolZ+r*Math.cos(i*Math.PI/24)];
    for(let i=0;i<48;i++){
      quad(ring(i,1.6,.90),ring(i+1,1.6,.90),ring(i+1,1.6,1.34),ring(i,1.6,1.34),tile,plain,.66,1);
      quad(ring(i+1,1.48,.90),ring(i,1.48,.90),ring(i,1.48,1.34),ring(i+1,1.48,1.34),stone);
      quad(ring(i,1.6,1.34),ring(i+1,1.6,1.34),ring(i+1,1.48,1.34),ring(i,1.48,1.34),chalk);
      const y=1+(i*7%5)*.053;
      quad(ring(i,1.604,y),ring(i+.33,1.604,y),ring(i+.33,1.604,y+.064),ring(i,1.604,y+.064),steel);
    }
    for(const [w,d] of [[1.66,3.05],[2.66,2.46],[3.06,1.59]])block(0,poolZ,w,d,.44,.9);
    // 557: low stone divider and the white inlet on the mosaic rim.
    box(0,1.08,poolZ-.73,2.57,.41,.35,0xd4c2aa)
    box(1.08,1.27,poolZ-.43,.077,.076,.47,0xe7e5d9)
    box(1.08,1.196,poolZ-.22,.076,.124,.077,0xe7e5d9)
    for(let k=1;k<6;k++)for(let i=0;i<48;i++){
      const y=.9+k*.073
      quad(ring(i,1.602,y),ring(i+1,1.602,y),ring(i+1,1.602,y+.005),ring(i,1.602,y+.005),0x9aadae)
    }
    // Irregular facets lean toward the central limestone peak.
    for(const [x,z,r,h] of [[-.21,-.18,.51,1.58],[.36,.07,.41,.97],[-.61,.16,.34,.8],[.02,.33,.33,.59]]){
      const contour=(scale,t)=>Array.from({length:8},(_,i)=>{
        const angle=i*Math.PI/4,rad=scale*r*(.74+random()*.46);
        return [x*(1-t*.33)+rad*Math.sin(angle),1.08+h*t*(.92+random()*.13),poolZ+z+rad*Math.cos(angle)];
      });
      const levels=[contour(1,0),contour(.86,.36),contour(.59,.74),contour(.23,1),Array(8).fill([.67*x,1.08+h*1.06,poolZ+z])];
      for(let j=0;j<4;j++){
        const a=levels[j],b=levels[j+1];
        for(let i=0;i<8;i++){
          const k=(i+1)%8;
          quad(a[i],a[k],b[k],b[i],j===0?0x4b5d3c:0x767770,plain,.56+random()*.23,.82+random()*.36);
        }
      }
    }
    block(0,poolZ,.98,.84,1.28,1.34);
    for(const side of [-1,1]){
      const x=side*14.7
      box(x,0,27.9,4.4,11.4,1.6,brick,.63,1)
      block(x,27.9,4.4,1.6,11.4)
      for(let n=0;n<36;n++)box(x,n*.315,28.71,4.4,.018,.02,0x713927)
      for(let n=-9;n<=9;n++)box(x+n*.22,0,28.71,.016,11.4,.02,0x713927)
      label(side>0?'得食':'惜食',x,8.5,28.76,2.5,3.3,0xffcf73,0,true)
      for(let j=0;j<27;j++){
        const u=side*(6.8+j*.37),h=.91+j*.18
        box(u,0,25.09,.37,h,3.62,0xb9b3aa)
        block(u,25.09,.37,3.62,h)
        block(u,26.99,.37,.16,h+1.11)
        box(u,0,26.99,.38,h+1,.16,tile)
        box(u,h+1,26.99,.38,.11,.21,brick)
      }
      box(side*18.8,5.31,25.09,4.44,.28,3.62,tile)
      block(side*18.8,25.09,4.44,3.62,.28,5.31)
    }
    end('饭堂');
  }
  dining();
  return group;
}
