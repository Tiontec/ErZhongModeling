import {woodedSteps} from './woodsteps.js'
import {westWalk} from './west.js'
import {eastWalk} from './east.js'
import {cultureWalk} from './culture.js'
import {west,westLevel} from './grades.js'
import {pathLights} from './lighting.js'
import {sportsTerrace} from './terrace.js'
import {campusWalk} from './walkways.js'
import {courtyardPond,diningPond} from './water.js'
import {bambooPatches} from './locations.js'
import * as T from 'three'
import {gardens,hoops,field,canvasMap,random} from './terrain.js'
import {createGreenery} from './greenery.js'

export function campus(scene,solid,maps){
  const green=createGreenery(scene),rng=random(253),group=new T.Group()
  group.name='校园景观';scene.add(group)
  const batches=new Map(),dummy=new T.Object3D()
  const geometries={block:new T.BoxGeometry(), pole:new T.CylinderGeometry(1,1,1,9),ball:new T.IcosahedronGeometry(1,1),ring:new T.TorusGeometry(.225,.019,5,16)}
  function put(type,x,y,z,w,h,d,tint,a=0,b=0,c=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(a,b,c);dummy.updateMatrix()
    let k=type+'-'+Math.floor(x/125)+'-'+Math.floor(z/125)
    if(!batches.has(k))batches.set(k,{type,arr:[]})
    batches.get(k).arr.push([dummy.matrix.clone(),new T.Color(tint)])
  }
  function box(x,y,z,w,h,d,col,angle=0){put('block',x,y+h/2,z,w,h,d,col,0,angle)}
  function pillar(x,y,z,r,h,col){put('pole',x,y+h/2,z,r,h,r,col)}
  function ellip(x,y,z,w,h,d,col,a=0){put('ball',x,y,z,w,h,d,col,0,0,a)}
  const gray=0xabb0af,cream=0xece4ce,iron=0x37474a,red=0xac1d28,blue=0x1d667b
  // Text panels use the local Chinese font and are generated once.
  function sign(text,x,y,z,w,h,theta=0,bg='#981925',fg='#fff2cc',extra){
    const map=canvasMap(w>h?1024:256,w>=h?256:1024,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H)
      c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
      c.font='bold '+Math.min(W,H)*.65+'px "Noto Serif CJK SC",STKaiti,serif'
      if(w>=h)c.fillText(text,W/2,H*.54,W*.92)
      else Array.from(text).forEach((t,i)=>c.fillText(t,W*.5,H*(i+1)/(text.length+1)))
      if(extra)extra(c,W,H)
    })
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,transparent:true,alphaTest:.3}))
    m.position.set(x,y,z);m.rotation.y=theta;m.receiveShadow=true;m.name=text;group.add(m)
  }
  function tree(x,z,h=8+rng()*4,spread=1,base=0,species){
    green.tree(x,z,h,spread,base,species)
    const size=Math.max(.32,.43*spread*h/9)
    solid(x,z,size,size,h*.35,base)
  }
  function hedge(x,z,w,d,h=.66){
    green.hedge(x,z,w,d,h);solid(x,z,w,d,h)
    box(x,0,z,w+.22,.15,d+.22,0xa29c8c)
  }
  function bench(x,z){
    for(let i=0;i<5;i++)box(x,.42,z+i*.1-.2,2.2,.05,.09,0xa16942)
    for(const s of [-.86,.86]){
      box(x+s,.01,z,.08,.42,.55,iron);box(x+s,.35,z+.24,.06,.59,.06,iron)
    }
    for(let i=0;i<3;i++)box(x,.58+i*.13,z+.2,2.2,.115,.068,0x93522e)
    solid(x,z,2.2,.55,.88)
  }
  const lamps=[]
  function lamp(x,z,banner=false){
    const y=westLevel(x,z)
    lamps.push(y?[x,z,5.74+y,y]:[x,z])
    pillar(x,y,z,.074,5.45,gray);pillar(x,y,z,.16,.56,iron);pillar(x,y+.55,z,.105,1.27,iron)
    pillar(x,y+5.15,z,.14,.22,iron)
    box(x,y+5.42,z,.15,.11,1.42,iron)
    for(let s of [-.69,.69]){
      pillar(x,y+5.46,z+s,.09,.14,iron)
      ellip(x,y+5.74,z+s,.24,.26,.24,0xfffce6)
      pillar(x,y+5.96,z+s,.245,.056,iron)
      if(banner){
        box(x,y+4.63,z+s*.52,.05,.06,.78,iron)
        pillar(x,y+4.29,z+s,.013,.34,0xeeb450)
        ellip(x,y+3.99,z+s,.211,.316,.211,0xe02c1c)
        pillar(x,y+3.67,z+s,.099,.055,0xffb931)
        pillar(x,y+3.35,z+s,.032,.32,0xbf3521)
      }
    }
    solid(x,z,.24,.24,5.2,y)
  }
  for(const [x,z,v,k] of bambooPatches){
    green.bamboo(x,z,v,k);solid(x,z,1,1,3)
  }
  const flows=[diningPond(group,maps)]
  for(const [x,z,w,d] of gardens){
    // These courtyards have independent trails and planting plans.
    if(x===-177||z===184)continue
    if(x===-9&&z===298){
      const grove=random(510)
      for(let i=-3;i<=3;i++)for(let side of [-1,1])for(let k=0;k<3;k++){
        const u=side*(3+k*6+grove()*3),v=i*5.7+grove()*2
        if(Math.abs(v-side*(-12+19*(u/21)**2))>2.9)tree(x+u,z+v,6.5+grove()*4)
      }
      continue
    }
    if(x===-179){
      flows.push(courtyardPond(x,z,{group,maps,green,box,solid,put,ellip,pillar,random}))
      continue
    }
    if((z===5.7||z===18.3)&&w<4){
      // 479–481: a paved courtyard, not one continuous hedge.
      tree(x,z,9.3+(x+119)*.1+(z-5.7)*.13)
      for(const s of [-1,1]){
        box(x,0,z+s*1.7,3.6,.41,.24,0x946855)
        box(x+s*1.7,0,z,.24,.41,3.6,0x946855)
        box(x, .41,z+s*1.7,3.7,.065,.31,0xd0afa0)
        box(x+s*1.7,.41,z,.31,.065,3.6,0xd0afa0)
      }
      solid(x,z,3.6,3.6,.47)
      continue
    }
    const n=Math.ceil(w/9),m=Math.ceil(d/10)
    for(let a=0;a<n;a++)for(let b=0;b<m;b++){
      tree(x+((a+.5)/n-.5)*w+rng()-.5,z+((b+.5)/m-.5)*d+rng()-.5,7+rng()*4)
    }
    if(w<30||d<8){
      for(let i of [-1,1])hedge(x,z+(d/2-.5)*i,w-.2,.8,.46+rng()*.25)
    }else{
      for(let i of [-1,1])hedge(x+(w/2-.5)*i,z,.8,d-.2)
    }
  }
  // Shaded brick walk behind the classroom wing. Leave the road clear.
  for(let j=0;j<8;j++){
    const x=-134+j*6.7,z=-20.45+Math.sin(j)*.45
    tree(x,z,10.8+2*Math.sin(j*2))
    box(x,.012,z,1.72,.04,1.72,0x644c39)
    for(const s of [-1,1]){
      box(x+s*.88,.01,z,.11,.14,1.87,0x957565)
      box(x,.01,z+s*.88,1.76,.14,.11,0x957565)
    }
  }
  // Red dedication marker in the second courtyard.
  for(let i=0;i<3;i++)box(-111,.145*i,12,3.2-i*.35,.145,2.06-i*.34,0x776457)
  box(-111,.42,12,1.73,2.74,.42,0xbd202a)
  solid(-111,12,3.2,2.06,3.16)
  for(const [side,rot] of [[-1,Math.PI],[1,0]]){
    sign('立志成才',-111,2.2,12+side*.22,1.6,.43,rot,'#b6202a','#ffde72')
    sign('砥砺前行',-111,1.66,12+side*.22,1.6,.43,rot,'#b6202a','#ffde72')
  }
  for(let x=-209;x<=-50;x+=9.4){
    if(Math.abs(x+144)<6||Math.abs(x-west.x)<5.6)continue
    for(let z of [44.9,59.5])if(x> -206)tree(x,z,8.5+rng()*3,1,westLevel(x,z))
  }
  for(let z=17;z<=298;z+=10){
    if([52,99,140,264].some(x=>Math.abs(x-z)<7))continue
    if(z<107||z>247)tree(-46,z)
    tree(-32,z)
    if(z>105&&z<253&&Math.abs(z-171)>5)tree(51,z)
  }
  for(let x=46;x<243;x+=11)if(Math.abs(x-55)>6&&Math.abs(x-183)>6){
    tree(x,91);tree(x,271)
  }
  for(let z=8;z<143;z+=10)if(Math.abs(z-52)>6)tree(-219,z===8?4:z,11+rng())
  // 清心路: keep the canteen entrance and the east–west crossing clear.
  for(let z=114;z<=252;z+=8){
    if(Math.abs(z-171)<7||Math.abs(z-186)<15)continue
    for(const x of [176.85,189.45]){
      tree(x,z,7.7+rng()*1.8)
      box(x,.012,z,1.35,.024,1.35,0x745941)
      if(z>246)continue
      const seat=z+3.14
      box(x,.36,seat,.52,.14,1.58,0xb4b5b1)
      for(const k of [-.53,.53])box(x,0,seat+k,.39,.36,.22,0x93928c)
      solid(x,seat,.52,1.58,.5)
    }
  }
  for(let z=109;z<258;z+=6){
    if(Math.abs(z-171)>7)box(183,.016,z,.11,.009,2.8,0xebb953)
    for(const x of [178.66,187.34])if(Math.abs(z-171)>7)box(x,.016,z,.11,.009,6,0xe5e0cc)
  }
  for(const z of [122,151,209,244]){
    for(const x of [180.9,185.1])for(const s of [-1,1])for(const j of [-1,1])
      box(x+s*.31,.019,z+j*.7,.09,.009,1.54,0xeee9d5,s*j*.414)
  }
  for(const z of [130,216,236])lamp(189.65,z+2)
  // 485–487: pedestrian markings and the sides of the entrance stairs.
  for(const x of [-22,21])for(let i=0;i<9;i++)box(x+i*.88-3.52,.018,49.1,.105,.01,1.72,0xf2eee1)
  for(const x of [-22,21])for(const z of [48.25,49.95])box(x,.018,z,7.25,.01,.1,0xf2eee1)
  for(const s of [-1,1]){
    box(s*6.4,0,42,.29,.39,5.9,0xbab3a8)
    box(s*6.4,.95,42,.25,.17,5.9,0xdad6cf)
    for(let i=-2;i<=2;i++)box(s*6.4,0,42+i*1.36,.28,1.26,.32,0xdad6cf)
    solid(s*6.4,42,.32,5.9,1.12)
  }
  for(let z=160;z<400;z+=9){
    tree(-149+rng()*2,z)
    if(z<220)tree(-70+rng()*7,z)
  }
  for(let x=-207;x<-51;x+=12)if(x< -135||x> -56)tree(x,146)
  for(let x=-250;x<=245;x+=12){
    tree(x,-35);if(x>-26&&x<26)continue
    if(x>-68&&x<42)tree(x,4,11.3)
    if(x>42)tree(x,64+rng()*8,11+rng()*2)
  }
  for(let x=-198;x<-20;x+=28)if(Math.abs(x+144)>6&&Math.abs(x-west.x)>3)lamp(x,45.8,true)
  for(let z=23;z<110;z+=26)if(Math.abs(z-52)>7)lamp(-45.1,z,true)
  for(let x=-128;x<-51;x+=28)if(x!==-100)bench(x,93)
  for(let x=-29;x<32;x+=58)for(let z of [18,43]){lamp(x,z,true);bench(x+1.8,z)}
  lamp(-53,29.8,true);lamp(-53,44,true);bench(-57,42);bench(-60,24.4)
  hedge(-46.7,34,1.5,8,.64)
  hedge(-47,21,1.3,10,.76)
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const x=side*8,z=27+j*6
      hedge(x,z,1.22,5.8,.64)
      if(j%2)tree(x,z)
    }
  }
  // Tree-lined approach, wayfinding stone and traffic separators (472–478).
  ellip(-44.9,1.09,58.6,1.07,1.32,.61,0xa96940,-.12)
  solid(-44.9,58.6,1.88,1.18,2.3)
  sign('立德树人',-44.9,1.23,57.97,.52,1.87,Math.PI,'transparent','#b21612')
  box(-33,0,58.6,1.78,3.52,.27,red)
  box(-33,0,58.6,2,.22,.55,gray);solid(-33,58.6,1.97,.51,3.5)
  sign('',-33,2.91,58.45,.66,.66,Math.PI,'transparent','#fff',(c,w,h)=>{
    c.fillStyle='#fff9d7';c.beginPath();c.arc(w/2,h/2,111,0,Math.PI*2);c.fill()
    c.strokeStyle='#126843';c.lineWidth=19;c.beginPath();c.moveTo(72,107);c.lineTo(119,107);c.lineTo(93,163);c.lineTo(194,105);c.stroke()
    c.fillStyle='#e54535';c.beginPath();c.arc(125,71,13,0,Math.PI*2);c.fill()
  })
  sign('树人广场',-33,2.28,58.45,1.72,.54,Math.PI)
  sign('➤',-33,1.76,58.45,.43,.43,Math.PI)
  sign('向上 向善',-33.63,.94,58.45,.4,1.43,Math.PI,'#fcf6e7','#a32528')
  for(let i=0;i<4;i++){
    const x=-57-3.55*i,y=westLevel(x,52.25)
    box(x,y,52.25,1.58,.18,.43,0x303235)
    box(x,y+.18,52.25,1.46,.42,.25,0xf8b42b)
    for(const u of [-.55,.55])box(x+u,y+.18,52.25,.22,.43,.27,0x24231d)
    solid(x,52.25,1.58,.43,.6,y)
  }
  for(const z of [154,202])for(let i=0;i<14;i++)
    box(179.4+i*.55,.025,z,.54,.065,.4,i%2?0xeeb92c:0x34373a)
  // Red information boards and the open-book motif at the bamboo walk.
  for(const x of [-55,-49]){
    box(x,0,41,.69,3.28,.39,red);box(x,3.25,41,.75,.1,.4,0xdaa359)
    sign(x===-55?'立德树人':'高州二中',x,1.72,40.79,.6,2.52,Math.PI)
  }
  box(-52,.69,41,5.5,2.2,.25,cream);box(-52,2.89,41,6.3,.11,.48,red)
  sign('让青春在奋斗中闪光',-52,2.54,40.86,5,.44,Math.PI)
  for(let i=0;i<4;i++){
    const x=-53.86+i*1.24
    box(x,.91,40.856,1.12,1.18,.04,[0xe4d598,0xb7d9db,0xf5cfbb,0x99b7ae][i])
    for(let j=0;j<10;j++)box(x,1.08+j*.08,40.83,.9,.016,.022,0x8e7451)
  }
  solid(-52,41,6.7,.42,3)
  box(-55.6,0,39,1.3,.26,.82,gray);box(-55.6,.26,39,.94,.53,.62,cream)
  for(const i of [-1,1]){
    put('block',-55.6+i*.66,.99,39,1.35,.23,1.39,0xfff4df,0,0,-i*.22)
    put('block',-55.6+i*.66,.84,39,1.4,.059,1.43,red,0,0,-i*.22)
    for(let j=0;j<5;j++)put('block',-55.6+i*.63,1.124,38.55+j*.22,1.04,.02,.045,red,0,0,-i*.22)
  }
  solid(-55.6,39,2.6,1.36,1.1)
  // Entrance stone, borders of flowers.
  box(0,0,16,8.9,.29,4.42,0x947968);box(0,.28,16,8.6,.24,4.18,cream)
  ellip(0,1.64,16,3.93,1.58,1.59,0xbd9a7b,-.035);solid(0,16,8.8,4.5,2.75)
  sign('厚 德   博 学   笃 行',0,1.76,14.396,5.45,.66,Math.PI,'transparent','#aa1921')
  for(let s=0;s<160;s++){
    const t=s*.693,x=4*Math.cos(t),z=16+1.86*Math.sin(t)
    ellip(x,.64,z,.33,.31,.26,0x447632)
    ellip(x,.89+rng()*.1,z,.16,.11,.15,s%3?0xe33442:0xfbb6b2)
  }
  // Sculpture on a stone plinth in front of the cultural building.
  for(let n=0;n<3;n++)box(-102,n*.28,101,3.8-n*.55,.28,3.2-n*.4,gray)
  box(-102,.8,101,1.76,1.85,1.52,0x59544c);solid(-102,101,3.6,3,5.7)
  const bronze=0x554637
  ellip(-102,3.34,101,.64,1.21,.46,bronze)
  ellip(-102,4.53,101,.61,.86,.4,bronze,.13)
  ellip(-102,5.53,101,.38,.46,.39,bronze)
  for(let i of [-1,1])ellip(-102+.58*i,4.23,100.92,.23,.78,.34,bronze,.17*i)
  sign('孔 子',-102,1.8,100.21,1,.35,Math.PI,'transparent')


  sportsTerrace({group,maps,box,put,pillar,ellip,solid,sign,tree})
  // 538. Opposite the sports ground, vertical lettering on the end wall.
  sign('仰观宇宙之大',66.19,12.3,214.78,2.16,15.6,-Math.PI/2,'transparent','#9d1923')
  sign('俯察品类之盛',66.19,12.3,211.46,2.16,15.6,-Math.PI/2,'transparent','#9d1923')
  // Hoops with metal support, board and net.
  for(const [x,z0] of hoops)for(const s of [-1,1]){
    const z=z0+s*15.1
    box(x,0,z,1.09,.3,1.12,blue)
    box(x,.3,z,.23,3.12,.24,blue)
    box(x,3.17,z-s*.65,.21,.18,1.53,blue)
    put('block',x,2.67,z-s*.6,.12,.12,1.66,blue,.7*s)
    box(x,2.92,z-s*1.44,1.83,1.14,.079,0xd7efe5)
    for(const j of [-1,1]){
      box(x+.3*j,3.05,z-s*1.49,.04,.46,.02,0xcd3721)
      box(x,3.28+j*.23,z-s*1.49,.64,.04,.02,0xcd3721)
    }
    put('ring',x,3.05,z-s*1.77,1,1,1,0xef411c,Math.PI/2)
    for(let m=0;m<9;m++)pillar(x+.16*Math.cos(m*.698),2.68,z-s*1.77+.16*Math.sin(m*.698),.008,.36,cream)
    solid(x,z,.68,.75,3.4)
  }
  for(const j of [-1,1]){
    const x=field.x,z=field.z+j*45
    for(let s of [-1,1]){
      pillar(x+s*3.66,0,z,.066,2.44,cream)
      solid(x+s*3.66,z,.15,.15,2.5)
      box(x+s*3.66,0,z+j*.86,.09,.09,1.8,cream)
    }
    box(x,2.4,z,7.42,.116,.117,cream)
    for(let i=-21;i<=21;i++)put('block',x+i*.17,1.19,z+j*.9,.012,3,.012,cream,j*.65)
    for(let i=0;i<14;i++)box(x,i*.17,z+j*(1.81-i*.13),7.3,.01,.01,cream)
  }
  const survey={group,maps,box,put,pillar,ellip,solid,sign,tree,hedge,lamps,flows}
  campusWalk(survey)
  cultureWalk(survey)
  westWalk(survey)
  eastWalk(survey)
  woodedSteps(survey)
  // Track terraces and railings.
  for(let i=0;i<9;i++){
    box(-55.3+i*.84,0,326,.87,(i+1)*.26,64,0xb2ab9e)
    solid(-55.3+i*.84,326,.84,64,(i+1)*.26)
    for(let j=-3;j<=3;j++)box(-55.3+i*.84,(i+1)*.26,326+j*8,.6,.11,7,(i>>1)%2?0x829dba:0x407383)
  }
  for(let j=-4;j<=4;j++)pillar(-48,1,326+j*8,.156,6,gray)
  box(-51.4,7,326,9,.26,67,cream)
  // Athletics safety fence and wall lettering, as in D2AE.
  for(let i=0;i<=14;i++){
    const z=275+i*7
    pillar(-146.4,0,z,.052,4.05,0x356764)
    if(i<14){
      box(-146.4,3.96,z+3.5,.058,.071,7,0x356764)
      box(-146.4,1.93,z+3.5,.058,.071,7,0x356764)
    }
  }
  box(-146.2,.16,334,.12,1.7,45,0x3b6a65)
  sign('发 展 体 育 运 动    增 强 人 民 体 质',-146.12,1.05,334,42,1.5,Math.PI/2,'transparent','#fffcdf')
  for(let x=-200;x<230;x+=12)box(x,.017,-23,6,.01,.18,0xf9d459)
  for(let z=-10;z<266;z+=9)box(-236,.017,z,.14,.01,4,0xffce50)
  // Perimeter walls and the west gate.
  function fence(x,z,w,d){
    const long=w>d,N=Math.ceil(Math.max(w,d)/4)
    box(x,0,z,w,.69,d,0xbb967e);box(x,.69,z,w,.12,d,cream)
    box(x,1.86,z,w,.08,d,iron);solid(x,z,w,d,2.2)
    for(let i=0;i<N*6;i++){
      const a=i/(N*6)-.5,small=i%6
      box(x+(long?w*a:0),.8,z+(long?0:d*a),small?.048:.43,small?1.16:1.4,small?.048:.43,small?iron:0xd2bd9e)
    }
  }
  fence(-43,0,46,.42);fence(-70,-16,.42,32);fence(-145,-32,150,.42)
  fence(30,0,20,.42);fence(40,44,.42,88);fence(142,88,204,.42)
  fence(244,180,.42,184);fence(149,272,190,.42)
  fence(-221,6,.42,76);fence(-221,104,.42,88)
  fence(-139,148,164,.42);fence(-57,184,.42,72)
  fence(-102,220,90,.42);fence(-147,316,.42,192);fence(-90,412,114,.42)
  // Low forested ridges in the unbuilt areas. The silhouettes are outside the playable paths.
  const hills=new T.PlaneGeometry(2080,2080,174,174).rotateX(-Math.PI/2)
  const verts=hills.attributes.position,vcolors=[]
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),z=verts.getZ(i)+174
    const offset=Math.max(z-427,x-244,-z-240,-x-420,Math.min(z-283,x-50),Math.min(76-z,x-57,z-7),Math.min(-x-150,z-164,212+x),Math.min(-x-68,z-162,210-z,208+x))
    const h=Math.min(1,Math.max(0,offset/78))*(41+10*Math.sin(x*.029+z*.03)+9*Math.cos(x*.054)+rng()*9)
    // Keep distant terrain underneath the real opening in the school driveway.
    const cut=x< -150&&x> -225&&z<12&&z> -42?4:0
    verts.setXYZ(i,x,h-1-cut+Math.max(0,Math.max(Math.abs(x),Math.abs(z-150))-525)*.23,z)
    vcolors.push(...new T.Color(0x779956).multiplyScalar(.56+rng()*.56).toArray())
  }
  hills.setAttribute('color',new T.Float32BufferAttribute(vcolors,3));hills.computeVertexNormals()
  const terrain=new T.Mesh(hills,new T.MeshLambertMaterial({vertexColors:true,map:maps.grass}))
  maps.grass.repeat.set(1,1)
  const hilltex=maps.grass.clone();hilltex.repeat.set(82,82);terrain.material.map=hilltex
  terrain.name='远山';terrain.renderOrder=50;group.add(terrain)
  // Paved surroundings and lower floors around the residential area.
  for(let i=0;i<2;i++){
    box(-45,-.04,-61-i*93,616,.045,10,0x606668)
    box(-268-i*85,-.04,84,10,.046,485,0x606668)
  }
  // Nearby residential towers visible in the aerial footage.
  const fac=canvasMap(256,512,(c,w,h)=>{
    c.fillStyle='#d0c2b0';c.fillRect(0,0,w,h)
    for(let i=0;i<12;i++)for(let j=0;j<6;j++){
      c.fillStyle=rng()>.5?'#476074':'#678090';c.fillRect(j*42+9,i*42+7,29,29)
      c.fillStyle='#efe2d0';c.fillRect(j*42+22,i*42+7,1,29)
      c.fillRect(j*42+4,i*42+35,39,4)
    }
  })
  fac.wrapT=T.RepeatWrapping;fac.repeat.set(1,2)
  const apt=new T.MeshLambertMaterial({map:fac})
  for(let i=0;i<32;i++){
    let x=i<19?-332+i*33:-283-rng()*64,z=i<19?-81-rng()*76:-80+(i-19)*38,h=42+rng()*59
    box(x,0,z,28,.27,24,0xb9b7a9)
    box(x,.24,z,27,4.18,23,0x8d8d83)
    box(x,4.42,z,27.6,.28,23.6,cream)
    for(let a=-4;a<5;a++)for(let side of [-1,1]){
      box(x+a*2.82,.37,z+11.54*side,2.52,3.22,.11,0x47555b)
      box(x+a*2.82,3.59,z+11.77*side,2.75,.57,.58,a%2?0x77503f:0x315e66)
    }
    const tower=new T.Mesh(new T.BoxGeometry(25,h,21),apt);tower.position.set(x,h/2,z);group.add(tower)
    box(x,h,z,25.6,.85,21.5,gray);box(x,h+.8,z,10,3.4,9,gray)
    for(let s of [-1,1]){
      box(x+s*11,4.7,z,2,h-4.7,21.56,i%3?0xc7957e:0xb3a691)
      box(x+s*7.7,4.7,z,1,h-4.7,21.68,0xe2d6bd)
      box(x,4.7,z+s*4,25.6,h-4.7,1.5,0xa38778)
    }
  }
  const material=new T.MeshLambertMaterial()
  for(const {type,arr} of batches.values()){
    const m=new T.InstancedMesh(geometries[type],material,arr.length)
    arr.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)})
    m.castShadow=m.receiveShadow=true;m.name=type;group.add(m)
  }
  green.finish()
  const updateLamps=pathLights(scene,lamps,scene.userData.night)
  const updateTrees=green.update
  green.update=(time,camera,quality,aerial)=>{
    updateLamps()
    updateTrees(time,camera,quality,aerial)
    for(const flow of flows)flow(time)
  }
  return green
}
