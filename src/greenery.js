// Campus greenery. The leaf atlas is drawn locally. Bamboo uses individual bent blades.
import * as T from 'three';
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const radial = (a,r,y=0) => V(Math.cos(a)*r,y,Math.sin(a)*r);
const up = V(0,1,0);
const tint = (color,f=1) => new T.Color(color).multiplyScalar(f);
function random(seed) {
  return (a=0,b=1) => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  };
}

function texture(w,h,draw,repeat=false) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'));
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

function barkTexture() {
  const r=random(620);
  return texture(256,512,c=>{
    c.fillStyle='#6d604d'; c.fillRect(0,0,256,512);
    for(let i=0;i<6100;i++){
      let x=r(0,256), y=r(0,512);
      const w=i<1300?r(1,7):r(.4,2), drift=r(-2,2), h=w*r(1,6);
      c.strokeStyle=r()>.45?'rgba(197,188,164,.24)':'rgba(24,20,22,.39)';
      c.lineWidth=w; c.beginPath();
      for(let j=0;j<4;j++) {
        const nx=x+drift+r(-1.8,1.8);
        c.moveTo(x,y); c.lineTo(nx,y+h);
        c.moveTo(x,y-512); c.lineTo(nx,y+h-512);
        x=nx; y+=h;
      }
      c.stroke();
    }
  },true);
}

function sprayTexture() {
  // Four atlas cells covering two sparse sprays, a dense distance spray and hedge leaves.
  const r=random(7189);
  return texture(1024,1024,c=>{
    function leaf(x,y,a,len,w,l) {
      c.save();
      c.translate(x,y); c.rotate(a); c.scale(len,w);
      c.fillStyle='hsl('+r(76,112)+', '+r(32,60)+'%, '+l+'%)';
      c.beginPath(); c.moveTo(0,0);
      c.bezierCurveTo(.24,-.84,.67,-.52,1,.02);
      c.bezierCurveTo(.55,.54,.21,.67,0,0); c.fill();
      c.fillStyle='rgba(247,255,187,0.13)';
      c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(.24,-.84,.67,-.52,1,.02); c.fill();
      if(len>29) {
        c.strokeStyle='rgba(248,244,180,.34)'; c.lineWidth=.025;
        c.beginPath(); c.moveTo(0,0); c.lineTo(.85,.005); c.stroke();
      }
      c.restore();
    }
    for(let k=0;k<4;k++){
      c.save(); c.translate((k%2)*512,512*Math.floor(k/2));
      c.beginPath(); c.rect(3,3,506,506); c.clip();
      const dense=k===3;
      const count=dense?94:k===2?25:14;
      if(dense){c.fillStyle='#2b4820'; c.fillRect(3,3,506,506);}
      for(let i=0;i<count;i++){
        const a=2.39996*i,dist=dense?r(47,321):r(90,207);
        const ex=256+dist*Math.cos(a), ey=244+dist*Math.sin(a);
        const sx=dense?ex+r(-97,97):256+r(-31,31);
        const sy=dense?ey+132:358+r(-22,77);
        const angle=Math.atan2(ey-sy,ex-sx), bend=r(-39,39);
        c.beginPath(); c.moveTo(sx,sy);
        c.quadraticCurveTo(.5*(sx+ex)+2*bend,.5*(sy+ey),ex,ey);
        c.strokeStyle='#665427'; c.lineWidth=2; c.stroke();
        const num=2*Math.floor(r(5,9)), l=r(15,34)+13*i/count;
        for(let j=0;j<num;j++){
          const t=.14+j*.86/num, x=sx+(ex-sx)*t+Math.sin(Math.PI*t)*bend, y=sy+(ey-sy)*t;
          const len=(k>=2?.72:.85)*r(28,54)*(j<num-2?1:.71);
          const rot=j===num-1?0:((j%2)*2-1)*r(.46,1.3);
          leaf(x,y,angle+rot,len,len*r(.3,.66),l+r(-7,9));
        }
      }
      c.restore();
    }
  });
}

class Batch {
  pos=[]; norm=[]; col=[]; uv=[]; idx=[];
  get count(){return this.pos.length/3;}
  vert(p,n,c,u,v) {
    this.pos.push(p.x,p.y,p.z); this.norm.push(n.x,n.y,n.z);
    this.col.push(c.r,c.g,c.b); this.uv.push(u,v);
  }
  quad(a,b,c,d){this.idx.push(a,b,c,a,c,d);}
  geometry() {
    const geo=new T.BufferGeometry();
    for(const [key,values,n] of [['position',this.pos,3],['normal',this.norm,3],['color',this.col,3],['uv',this.uv,2]])
      geo.setAttribute(key,new T.Float32BufferAttribute(values,n));
    geo.setIndex(this.idx); return geo;
  }
  branch(points,radii,n,color,flute=0) {
    let side=V(1,0,0),h=0;
    for(let i=0;i<points.length;i++) {
      const p=points[i];
      const dir=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize();
      if(Math.abs(dir.dot(side))>.98)side=V(0,0,1);
      const b=dir.clone().cross(side).normalize();
      side=b.clone().cross(dir);
      if(i)h+=p.distanceTo(points[i-1]);
      for(let j=0;j<=n;j++){
        const a=j*Math.PI*2/n;
        const normal=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a));
        const offset=radii[i]*(1+flute*Math.cos(a*5+.42*i));
        const c=Array.isArray(color)?color[i]:color;
        this.vert(p.clone().addScaledVector(normal,offset),normal,c,j/n,h*.54);
        const v=this.count-1;
        if(i&&j)this.quad(v-n-2,v-n-1,v,v-1);
      }
    }
  }
  // Sprays inherit their lighting normals from the parent bough.
  spray(p,sx,sy,k,col,normal) {
    const i=this.count;
    for(let q=0;q<4;q++){
      const u=q===1||q===2?1:0,v=q>=2?1:0;
      const d=sx.clone().multiplyScalar(u-.5).addScaledVector(sy,v-.5);
      const n=normal.clone().addScaledVector(d,.82/sx.length()).normalize();
      this.vert(p.clone().add(d),n,col,(k%2+.013+.974*u)*.5,(1-Math.floor(k/2)+.013+.974*v)*.5);
    }
    this.quad(i,i+1,i+2,i+3);
  }
}

function treeModel(type,low) {
  const r=random(31+1879*type),f=random(type+119);
  const wood=new Batch(), leaf=new Batch();
  const broad=[1.1,.83,1][type], base=[.24,.168,.205][type];
  const trunk=[V(0,-.09,0),V(.015,.25,0),V(.035,1.2,-.04),V(.085,2.2,.015),V(.03,3.2,.053),V(-.19,4.7,.08),V(.16,5.8,.05),V(.21,7.3,-.1)];
  wood.branch(trunk,[1.7,1.22,1,.9,.76,.57,.38,.1].map(x=>base*x),low?5:16,
    [.31,.59,.9,.9,.82,.72,.69,.6].map(x=>tint(0xffffff,x)),.11);
  if(!low)for(let i=0;i<6;i++){
    const a=i*2.4;
    wood.branch([radial(a,.05,.73),radial(a,.25,.14),radial(a+.15,.62,-.045)],[.128,.117,.062],7,tint(0xded4c2,.64));
  }
  const boughs=[12,10,11][type];
  for(let i=0;i<boughs;i++){
    const t=i/(boughs-1);
    const a=i*2.39996+r(-.18,.18);
    const len=(2.14-.53*t*t-1.5*t**7)*broad*r(.81,1.1);
    const height=4.03+t*3.63+(type===0?.41*(1-t):0)+r(-.41,.33);
    const y=2.24+3.66*t, index=trunk.findIndex(v=>v.y>=y);
    const p=trunk[index-1].clone().lerp(trunk[index],(y-trunk[index-1].y)/(trunk[index].y-trunk[index-1].y));
    const q=radial(a+.16,len*.45,p.y+(height-p.y)*.64);
    const end=radial(a,len,height);
    const thick=base*r(.37,.51)*(1-.51*t);
    wood.branch([p,q,end],[thick,thick*.71,thick*.32],low?4:8,tint(0xe4dfd5,.76));
    for(let j=0;j<4;j++) {
      const dir=a+(j-1.5)*.87+r(-.2,.2);
      const tip=end.clone().add(radial(dir,broad*r(.43,1.02),r(.35,.94)));
      const mid=q.clone().lerp(tip,.64); mid.y-=.12;
      if(!low)wood.branch([q,mid,tip],[.047,.033,.01],5,tint(0xbeb5a5));
      const groupShade=r(.68,1.32);
      for(let z=0;z<(low?2:6);z++){
        const da=dir+z*2.4;
        const off=radial(da,f(.14,low?.67:.89),f(-.64,.68));
        const center=tip.clone().add(off);
        const size=f(.98,1.57)*(low?1.67:1);
        const pitch=f(-.42,1.54);
        const az=da+f(-1,1);
        const sx=radial(az+Math.PI*.5,size,f(-.28,.28));
        const sy=radial(az,size*Math.cos(pitch),size*Math.sin(pitch));
        const n=V(center.x*.23,.24+(center.y-5.6)*.31,center.z*.23).addScaledVector(off,.82).normalize();
        const ao=T.MathUtils.clamp((center.length()-3.8)*.18+.44,.34,1.18);
        const color=tint(type===1?0xf5ffc8:type===0?0xd2f4ef:0xffefae,f(.78,1.27)*ao*groupShade);
        leaf.spray(center,sx,sy,low?2:Math.floor(f(0,2)),color,n);
      }
    }
  }
  return [wood.geometry(),leaf.geometry()];
}

function clippedHedge(batch,x,z,w,d,h,r) {
  const n=Math.ceil(w/.78), m=Math.ceil(d/.78), a=w/n,b=d/m;
  const warm=r()>.5?0xffffbc:0xddffdb;
  function bud(p,size,ang) {
    const sx=radial(ang+1.57,size,r(-.07,.07));
    const sy=radial(ang,size*r(.35,.99),size*r(.19,.72));
    batch.spray(p,sx,sy,Math.floor(r(0,2)),tint(warm,r(.85,1.44)),sy.clone().add(up).normalize());
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const cx=x+(i+.5-.5*n)*a, cz=z+(j+.5-.5*m)*b;
    batch.spray(V(cx,h*.94,cz),V(a,0,0),V(0,0,b),3,tint(warm,r(.72,1.03)),up);
    for(let k=0;k<6;k++)bud(V(cx+a*r(-.47,.47),h*.99+r(-.03,.03),cz+b*r(-.47,.47)),r(.35,.68),r(0,6.28));
    for(const sign of [-1,1]){
      function wall(p,axis,normal) {
        batch.spray(p,axis,V(0,h*.94,0),3,tint(warm,.58),normal);
        for(let j=0;j<4;j++){
          const offset=p.clone().addScaledVector(axis,r(-.44,.44)).addScaledVector(up,h*r(-.19,.45));
          bud(offset,r(.48,.75),Math.atan2(normal.z,normal.x)+r(-.4,.4));
        }
      }
      if(i===(sign<0?0:n-1))wall(V(x+sign*.5*w,.47*h,cz),V(0,0,b),V(sign,0,0));
      if(j===(sign<0?0:m-1))wall(V(cx,.47*h,z+sign*.5*d),V(a,0,0),V(0,0,sign));
    }
  }
}

function bambooGrove(x,z,dx,dz,r) {
  const stems=new Batch(), foliage=new Batch();
  const along=V(dx,0,dz).normalize(), side=V(-along.z,0,along.x);
  const base=V(x,-.02,z), az=Math.atan2(dz,dx);
  function blade(p,a,scale) {
    const len=scale*r(.22,.44), width=len*r(.043,.081);
    const fall=r(-.72,.24),curl=r(.25,.89),twist=r(-.86,.86);
    const c=tint(r()<.29?0xaac745:0x709f28,r(.31,1.25));
    for(let j=0;j<=4;j++){
      const t=j/4;
      const w=width*[.13,1,.91,.6,.01][j];
      const slope=fall-2*t*curl;
      const center=p.clone().add(radial(a,len*t*(1-.25*t*curl),len*t*(fall-t*curl)));
      const tangent=radial(a+1.57,Math.cos(twist+t*.5),Math.sin(twist+t*.5));
      const normal=tangent.clone().cross(radial(a,1,slope)).normalize();
      const shade=c.clone().multiplyScalar(.73+.4*t);
      foliage.vert(center.clone().addScaledVector(tangent,-w),normal,shade,0,t);
      foliage.vert(center.clone().addScaledVector(tangent,w),normal,shade,1,t);
      const k=foliage.count-1;
      if(j)foliage.quad(k-3,k-2,k,k-1);
    }
  }
  function shoot(p,a,s,scale=1) {
    const rise=r(.08,.42),drop=r(.19,.57);
    const point=t=>p.clone().add(radial(a,t*s,(rise-drop*t)*s*t));
    stems.branch([p,point(.5),point(1)],[.009,.006,.0018],4,tint(0x687135));
    for(let j=0;j<4;j++){
      const t=.19+j*.25;
      const start=point(t);
      const aa=a+(j%2?1:-1)*r(.46,1.23);
      const tip=start.clone().add(radial(aa,r(.12,.29),r(-.12,.13)));
      stems.branch([start,tip],[.004,.002],3,tint(0x777330));
      for(let k=0;k<6;k++){
        const ang=aa+(k%2?1:-1)*(1.09-k*.16);
        blade(start.clone().lerp(tip,.22+.156*k),ang,scale);
      }
    }
  }
  for(let i=0;i<7;i++){
    const root=base.clone().add(radial(i*2.4,r(.11,.56)));
    const arch=i<4;
    const reach=arch?r(2.64,3.61):r(-1.1,1.08);
    const sway=arch?(i-1.5)*.86:r(-1.7,1.7);
    const peak=arch?r(3.24,4.09):r(4.51,6.02);
    const step=arch?14:16;
    const col=tint(i%2?0x93a748:0x627e39,r(.7,1.17));
    const points=[root],radii=[.041],colors=[col];
    function arc(t) {
      const height=arch?peak*Math.sin(1.89*t):peak*t;
      return root.clone().addScaledVector(along,reach*t**1.88).addScaledVector(side,sway*t).addScaledVector(up,height);
    }
    for(let j=1;j<=step;j++){
      const t=j/step;
      const width=.043*(1-t*.89);
      points.push(arc(t-.007),arc(t-.004),arc(t));
      radii.push(width,width*1.19,width);
      colors.push(col,tint(0xb6bd73),col);
      if(j>4&&j%2===0){
        const a=az+j*2.4+i*1.34;
        shoot(arc(t),a,r(.31,.75),.89);
        if(arch&&j>8)shoot(arc(t),a+2.75,r(.46,.84),1.16);
      }
    }
    stems.branch(points,radii,7,colors);
    if(i===3){
      // Drooping twigs frame a view from beneath the arc without crossing eye level.
      const center=base.clone().addScaledVector(up,2.99).addScaledVector(along,3.03).addScaledVector(side,1.11);
      stems.branch([arc(.79),center],[.016,.007],5,tint(0x637836));
      for(let k=-2;k<=2;k++){
        const end=center.clone().addScaledVector(along,k*.44).addScaledVector(side,r(-.21,.33));
        end.y-=Math.abs(k)*.085;
        stems.branch([center,end],[.007,.0045],4,tint(0x54682c));
        shoot(end,az+1.57+r(-.81,.81),r(.29,.58),1.29);
        shoot(end,az-1.57+r(-.62,.62),r(.29,.51),1.11);
      }
    }
  }
  return [stems.geometry(),foliage.geometry()];
}

function foliageMaterial(map,wind,bamboo=false) {
  const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:bamboo?0:.36,side:T.DoubleSide});
  // Preserve outward-facing bough normals when seeing the underside of a spray.
  m.onBeforeCompile=shader=>{
    shader.uniforms.uWind=wind;
    shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 site = position;
      #ifdef USE_INSTANCING
        site = (instanceMatrix * vec4(position,1.)).xyz;
      #endif
      float phase=site.x*.82+site.z*.61+uWind*1.7;
      float sway=sin(phase)*.68+sin(phase*1.89+site.y*3.)*.28;
      float flex=${bamboo?'(.001+uv.y*.021)':'min(.046,.0065*position.y)'};
      transformed.xz+=vec2(sway,.43*sway)*flex;
      transformed.y+=sin(phase*1.46+position.y)*flex*.54;
    `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*${bamboo?'.102':'.04'};
        #include <opaque_fragment>
      `);
  };
  m.customProgramCacheKey=()=>bamboo?'campus-bamboo':'campus-sprays';
  return m;
}

function bladeTexture() {
  const r=random(72);
  return texture(128,256,c=>{
    const g=c.createLinearGradient(0,0,128,0);
    for(const [x,color] of [[0,'#e3eeab'],[.08,'#c8d9ae'],[.46,'#b4c89c'],[.5,'#fbffcd'],[.54,'#e2eecf'],[.96,'#f9ffdb'],[1,'#b6c799']])
      g.addColorStop(x,color);
    c.fillStyle=g; c.fillRect(0,0,128,256);
    for(let i=0;i<38;i++){
      c.fillStyle='rgba(55,71,10,.12)'; c.fillRect(r(0,128),0,r(.35,1.9),256);
    }
  });
}

export function createGreenery(scene) {
  const rb=random(197), r=random(870),wind={value:0},last=V(1e6,1e6,1e6);
  const bark=new T.MeshLambertMaterial({map:barkTexture(),vertexColors:true});
  const stalk=new T.MeshLambertMaterial({vertexColors:true});
  const leaves=foliageMaterial(sprayTexture(),wind);
  const blades=foliageMaterial(bladeTexture(),wind,true);
  const trees=[[],[],[]],batches=[],shadows=[];
  const hedges=new Map();

  function add(mesh,name) {
    mesh.name=name;
    if(name==='树冠'||name==='绿篱')mesh.renderOrder=12;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    return mesh;
  }
  function tree(x,z,height=9,spread=1,base=0,species) {
    const type=species??Math.floor(r(0,3));
    const q=new T.Quaternion().setFromAxisAngle(up,r(0,6.28));
    const s=height/9,width=s*r(.87,1.1)*spread;
    const p=V(x,base,z);
    const transform=new T.Matrix4().compose(p,q,V(width,s,width));
    trees[type].push({transform,p});
    shadows.push([x,z,width*7,width*7]);
  }
  function hedge(x,z,width,depth,height=.85) {
    const cell=Math.floor(x/68)+','+Math.floor(z/68)
    if(!hedges.has(cell))hedges.set(cell,new Batch())
    clippedHedge(hedges.get(cell),x,z,width,depth,height,r);
    shadows.push([x,z,width*1.52+.51,depth*1.52+.51]);
  }
  function bamboo(x,z,dirX,dirZ) {
    const [stems,bladesGeo]=bambooGrove(x,z,dirX,dirZ,rb);
    add(new T.Mesh(stems,stalk),'竹竿');
    add(new T.Mesh(bladesGeo,blades),'竹叶');
    shadows.push([x,z,4.5,4.5]);
  }
  function finish() {
    for(const hedge of hedges.values())add(new T.Mesh(hedge.geometry(),leaves),'绿篱')
    hedges.clear()
    // Two instanced sets per species, updated only when the camera travels.
    trees.forEach((list,type)=>{
      if(!list.length)return;
      const levels=[false,true].map(low=>treeModel(type,low).map((g,i)=>{
        const mesh=add(new T.InstancedMesh(g,i?leaves:bark,list.length),i?'树冠':'树干');
        mesh.frustumCulled=false;
        mesh.castShadow=!low;
        mesh.count=low?list.length:0;
        list.forEach((item,j)=>mesh.setMatrixAt(j,item.transform));
        return mesh;
      }));
      batches.push({list,levels});
    });
    if(shadows.length){
      const map=texture(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);
        for(const [pos,a] of [[0,.64],[.09,.5],[.21,.27],[.63,.106],[1,0]])g.addColorStop(pos,'rgba(19,23,15,'+a+')');
        c.fillStyle=g; c.fillRect(0,0,128,128);
      });
      const material=new T.MeshBasicMaterial({transparent:true,map,depthWrite:false});
      const shade=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),material,shadows.length);
      shade.name='树荫';
      shadows.forEach(([x,z,w,d],i)=>shade.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,.035,z)));
      scene.add(shade);
    }
  }
  let previousMode=''
  function update(elapsedSeconds,camera,quality='high',aerial=false) {
    wind.value=elapsedSeconds;
    const mode=quality+(aerial?'air':'')
    if(last.distanceToSquared(camera.position)<4&&mode===previousMode)return;
    previousMode=mode
    const near=quality==='high'?48:quality==='mid'?34:25
    const far=aerial||quality==='high'?1e6:quality==='mid'?199:137
    last.copy(camera.position);
    for(const {list,levels} of batches) {
      const counts=[0,0],changed=[false,false];
      for(const item of list){
        const dist=last.distanceToSquared(item.p)
        if(dist>far*far){item.level=-1;continue}
        const level=dist<near*near?0:1;
        const slot=counts[level]++
        if(item.slot===slot&&item.level===level)continue
        item.slot=slot;item.level=level
        changed[level]=true
        for(const mesh of levels[level])mesh.setMatrixAt(slot,item.transform)
      }
      for(let i=0;i<2;i++)for(const mesh of levels[i]){
        if(mesh.count===counts[i]&&!changed[i])continue
        mesh.count=counts[i];
        mesh.visible=!!counts[i];
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  }
  return {tree,hedge,bamboo,finish,update};
}
