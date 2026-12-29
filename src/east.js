// 360 walk 09:10–10:22, looking east before turning south towards the canteen.
import * as T from 'three'
import {eastSurface} from './woodsteps.js'
import {canvasMap,random} from './terrain.js'

const pi=Math.PI,ivory=0xe5e4d8,slate=0x273749,blue=0x215381
function panel(group,name,map,geometry,x,y,z,angle=0,pitch=0){
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map}))
  mesh.position.set(x,y,z)
  mesh.rotation.set(pitch,angle,0,'YXZ')
  mesh.name=name;mesh.receiveShadow=true;group.add(mesh)
  return mesh
}

// Draw illustrations and coloured captions into one repeating atlas. The
// small print and historical photographs on the actual wall are unresolved.
function gallery({group,box,solid,ellip}){
  const rng=random(575)
  const mural=canvasMap(2048,1024,(c,w,h)=>{
    for(let n=0;n<6;n++){
      const row=Math.floor(n/2)*326
      c.save();c.translate(n%2*1024,row)
      c.fillStyle='#eeeae1';c.fillRect(0,0,1024,326)
      c.fillStyle=['#366d9d','#cf7c4a','#228493','#4a5b8b','#4e9568','#24789d'][n]
      c.beginPath();c.moveTo(520,20);c.lineTo(1006,20);c.lineTo(1006,304)
      c.lineTo(520,304);c.lineTo(577,161);c.closePath();c.fill()
      c.fillStyle='#fbf4dc';c.font='bold 29px serif'
      c.fillText(['竹影二中','校园风光','高州府学宫','山水高州','校园四季','绿树成荫'][n],602,78)
      for(let j=0;j<7;j++)for(let i=0;i<(j===6?11:28);i++){
        c.fillStyle='rgba(255,255,251,'+(.35+rng()*.37)+')'
        c.fillRect(604+i*12,114+j*23,7+rng()*3,2+rng()*4)
      }
      c.beginPath();c.moveTo(16,20);c.lineTo(496,20);c.lineTo(555,161)
      c.lineTo(496,304);c.lineTo(16,304);c.closePath();c.clip()
      const sky=c.createLinearGradient(0,20,0,274)
      sky.addColorStop(0,n===1?'#fadcbd':'#8ac1de');sky.addColorStop(1,'#f4eece')
      c.fillStyle=sky;c.fillRect(0,0,560,326)
      for(let i=0;i<3;i++){
        c.fillStyle=['#759baa','#4e787b','#365e54'][i]
        c.beginPath();c.moveTo(0,330)
        for(let x=0;x<590;x+=5)c.lineTo(x,118+i*33+Math.sin(x*.024+i*12)*25+rng()*17)
        c.lineTo(580,330);c.fill()
      }
      if(n%2===0){
        c.fillStyle='#a3a788';c.fillRect(0,231,580,106)
        c.fillStyle='#d4cfbc';c.fillRect(99,166,333,66)
        c.fillStyle='#934643'
        for(let x=124;x<432;x+=37)c.fillRect(x,179,23,52)
        c.fillStyle='#293f48'
        c.beginPath();c.moveTo(65,176);c.lineTo(123,142);c.lineTo(410,142);c.lineTo(459,176);c.fill()
        c.fillStyle='#af4734';c.fillRect(236,153,50,17)
        c.fillStyle='#d1a79a'
        c.beginPath();c.moveTo(235,231);c.lineTo(292,231);c.lineTo(362,310);c.lineTo(94,310);c.fill()
      }else{
        c.fillStyle='#92b4af';c.fillRect(0,211,580,119)
        c.fillStyle='#c0d3ca'
        for(let i=0;i<110;i++)c.fillRect(rng()*546,217+rng()*88,8+rng()*42,1)
      }
      for(let i=0;i<270;i++){
        c.fillStyle=['#305339','#87a267','#5e8441','#537047'][i%4]
        c.beginPath();c.arc((i%2?0:429)+rng()*100,158+rng()*155,rng()*21,0,2*pi);c.fill()
      }
      c.restore()
    }
    c.fillStyle='#2b2d30';c.fillRect(0,978,w,h-978)
    c.fillStyle='#e0c548'
    for(let i=0;i<24;i++){
      const x=i*86
      c.beginPath();c.moveTo(x,978);c.lineTo(x+33,978);c.lineTo(x+66,h);c.lineTo(x+33,h);c.fill()
    }
  })
  const pos=[],uv=[],idx=[]
  function quad(x,y,z,w,h,u0,v0,u1,v1){
    const k=pos.length/3
    pos.push(x,y,z,x+w,y,z,x+w,y+h,z,x,y+h,z)
    uv.push(u0,v0,u1,v0,u1,v1,u0,v1)
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(let i=0;i<20;i++){
    const x=65+i*5.4,u=i%2*.5,v=1-326*Math.floor(i%6/2)/1024
    quad(x,.34,89.61,5.4,1.74,u+.001,v-.317,u+.499,v-.001)
    quad(x,.07,89.61,5.4,.129,0,.001,1,.042)
    const dz=i%2===0?.18:-.23
    for(let k=0;k<3;k++)ellip(x+.3+k*.18,.48,90.4+dz,.41,.39+.088*k,.39,[0x557934,0x5a892c,0x7a9b42][k])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  panel(group,'兴学东一路 · 文化宣传墙',mural,g,0,0,0)
  box(119,0,89.45,108,2.21,.309,ivory);solid(119,89.45,108,.31,2.34)
  box(119,.22,89.47,108,.09,.32,slate)
  box(119,2.15,89.45,108,.21,.58,slate)
  box(119,2.36,89.45,108,.055,.29,0x425266)
  for(let i=0;i<=20;i++)box(65+5.4*i,0,89.55,.113,2.23,.19,0xdddcd4)
}

// The stone is read right-to-left. The name of the road is on a different,
// angled plaque in front of the stone, visible at 10:14.
function marker({group,box,put,solid}){
  const rng=random(614)
  const marble=canvasMap(768,640,(c,w,h)=>{
    const img=c.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x+21*Math.sin(y*.035+x*.017)+12*Math.sin(y*.067)+5*rng()
      const a=Math.cos(u*.044)+.41*Math.sin(u*.008+y*.069)
      const vein=Math.max(0,1-Math.abs(a)*5)
      const value=190+33*a+61*(rng()-.5)-83*vein
      img.data.set([value+3,value+1,value+8,255],4*(x+y*w))
    }
    c.putImageData(img,0,0)
    c.textBaseline='middle';c.textAlign='center'
    c.font='bold 118px STKaiti,KaiTi,"Noto Serif CJK SC",serif'
    for(const [i,t] of [...'水若善上'].entries()){
      const x=233+i*120,y=[237,165,152,172][i]
      c.fillStyle='#f6b5c3';c.fillText(t,x,y+3)
      c.fillStyle='#841931';c.fillText(t,x,y-4)
      c.fillStyle='#d01231';c.fillText(t,x,y)
    }
  })
  // An irregular arched outline with a narrow crown and a wider low foot.
  const p=[],uv=[],idx=[],cols=57,rows=36
  for(let j=0;j<=rows;j++){
    const v=j/rows
    for(let i=0;i<=cols;i++){
      const a=2*pi*i/cols,side=Math.sin(a)
      const taper=Math.sqrt(1-v*v*v)
      const z=.94*taper*side+.48*v-.26
      const detail=.029*Math.sin(14*z)+.018*Math.cos(27*z+v*4)+rng()*.021
      const x=-Math.cos(a)*(.66*taper+detail)
      const y=.13+1.46*v+Math.min(1,v*4)*detail
      p.push(x,y,z);uv.push((z+1.17)/2.34,(y-.12)/1.51)
      const k=j*(cols+1)+i
      if(i&&j)idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const marker=panel(group,'清心路 · 上善若水',marble,g,176.21,0,106.53)
  marker.material.side=T.DoubleSide
  marker.material.bumpMap=marble;marker.material.bumpScale=.043;marker.castShadow=true
  put('pole',176.21,.087,106.36,.768,.174,1.291,0x534942)
  solid(176.21,106.36,1.31,2.08,1.52)
  const title=canvasMap(512,256,(c,w,h)=>{
    c.fillStyle='#3c4142';c.fillRect(0,0,w,h)
    c.strokeStyle='#b0ae9b';c.lineWidth=3;c.strokeRect(12,12,w-24,h-24)
    c.textAlign='center';c.fillStyle='#ece2cb';c.font='bold 48px serif';c.fillText('清  心  路',256,85)
    c.fillStyle='#c0c0b4';c.font='24px serif';c.fillText('上 善 若 水',256,167)
  })
  const head=panel(group,'清心路 · 说明牌',title,new T.PlaneGeometry(.86,.54),175.49,.454,106.94,-pi/2,-.934)
  head.receiveShadow=true
  box(175.5,0,106.94,.433,.296,.863,0x2d3031)
  put('block',175.541,.393,106.94,.861,.158,.546,0x343639,0,-pi/2,0)
  solid(175.5,106.94,.486,.86,.586)
}

function canopy({box,solid,sign}){
  // The far end of the canteen has a deep red-and-white porch. Keep the
  // sheltered ground floor and both returns open between the supports.
  const red=0xb45b46,stone=0xd0d0c9
  box(210.5,0,118,20,14.6,16,red);solid(210.5,118,20,16,14.6)
  for(let i=0;i<3;i++){
    const floor=i*4.77
    box(210.5,4.26+floor,109.91,20.3,.62,.33,stone)
    for(let j=0;j<4;j++){
      const x=203.11+j*4.85
      box(x,floor+.86,109.94,3.72,3.16,.19,0x385055)
      for(let k=-1;k<=1;k++)box(x+k*.89,floor+.86,109.821,.051,3.16,.061,stone)
      box(x,floor+3.11,109.821,3.74,.048,.061,stone)
    }
    box(200.43,floor+.12,118,.188,3.97,15.87,0x324049)
    for(let j=0;j<9;j++)box(200.31,floor,110.16+j*1.97,.14,4.16,.08,0xb0b4b0)
    box(196.76,floor+4.21,117.83,7.95,.45,16.34,stone)
    solid(196.76,117.83,7.95,16.34,.45,floor+4.21)
    if(i!==2)box(192.96,floor+4.18,117.83,.385,1.45,16.2,ivory)
  }
  for(const z of [110.64,125.08]){
    box(195.79,0,z,5.62,14.73,.994,red)
    solid(195.79,z,5.62,.994,14.73)
    box(192.843,0,z,.41,14.73,.994,red)
    box(192.827,0,z,.442,.43,1.009,stone)
  }
  for(const z of [115.28,120.23]){
    box(193.82,0,z,.79,14.37,.77,stone);solid(193.82,z,.79,.77,14.37)
    box(193.82,.021,z,.857,2.82,.844,0xe8b349)
  }
  sign('学生饭堂',192.745,4.89,117.83,4.65,.66,-pi/2,'transparent','#b1262e')
}

export function eastWalk(api){
  const {group,maps,box,put,pillar,ellip,solid,sign,tree,lamps}=api
  const floor=(x,z,w,d,h,color)=>{
    box(x,0,z,w,h,d,color)
    solid(x,z,w,d,h)
  }
  gallery(api)
  canopy(api)
  marker(api)

  // Approaching the intersection, the gallery is on the left. The residences
  // are above the sloping bed on the opposite side, beyond the pedestrian lane.
  for(const s of [-1,1]){
    box(119,.014,99+s*4.47,116,.013,.127,ivory)
    for(const x of [76,137,167]){
      const z=99+s*2.22
      box(x,.014,z,3.56,.012,.153,ivory)
      for(const k of [-1,1])box(x-s*1.389,.016,z+k*.331,1.21,.01,.167,ivory,-s*k*.59)
    }
  }
  box(102,.014,99,82,.012,.139,0xe5b445)
  for(const x of [146,152,158,164,170,176])box(x,.014,99,3,.012,.139,0xe5b445)
  // Alternating rubber segments and inlaid manhole covers sit nearly flush.
  for(const x of [82.2,160.8]){
    for(let i=0;i<24;i++)box(x,.008,94.63+i*.38,.285,.041,.377,i%2?0xe4b54b:0x282722)
    solid(x,99,.29,9.116,.049)
  }
  for(const [x,z] of [[88,92.77],[129.56,92.77],[164.22,105.13],[176.76,109.87]]){
    box(x,.017,z,.89,.013,.89,0x65635a)
    pillar(x,.03,z,.414,.02,0x414343)
    pillar(x,.05,z,.371,.009,0x585650)
    for(let k=-2;k<=2;k++)box(x+k*.126,.059,z,.034,.006,.61-.075*Math.abs(k),0x373b39)
  }
  for(const x of [68,79,90,101,112,123,134,145,156,167]){
    box(x,.002,91,1.33,.028,1.41,0x755741)
    for(const s of [-1,1]){
      box(x+s*.67,.015,91,.077,.084,1.49,0x927c68)
      box(x,.015,91+s*.705,1.369,.084,.077,0x927c68)
    }
    tree(x-1.11,107.44,8.95+(x%3)*.73,.99,.066)
    for(const k of [-1,1]){
      put('pole',x-1.11+k*.28,.22,107.44,.071,.784,.071,0x76503b,0,.08*k,k*1.16)
    }
  }
  // 09:56–10:10. A continuous earthen bank under exposed tree roots,
  // narrowing in height towards the brick landing beside the road sign.
  const rise=.141,deck=rise*4,edge=170.45,near=107.045,ridge=109.87,far=118.88
  const soil=eastSurface(group,'兴学东一路 · 树根土坡',maps.grass,0x896746)
  const heights=[[61.71,.96],[164,.96],[edge,deck]]
  for(let i=1;i<heights.length;i++){
    const [l,h]=heights[i-1],[r,k]=heights[i]
    soil.strip([l,0,near],[l,h,ridge],[r,k,ridge],[r,0,near])
    soil.strip([l,h,ridge],[l,h,far],[r,k,far],[r,k,ridge])
    soil.strip([l,h,far],[l,0,far],[r,0,far],[r,k,far])
  }
  const [west,h]=heights[0]
  soil.strip([west,0,near],[west,0,far],[west,h,far],[west,h,ridge])
  soil.strip([edge,0,near],[edge,deck,ridge],[edge,deck,far],[edge,0,far])
  soil.finish()
  for(let j=0;j<17;j++){
    const x=64.34+j*6.17
    ellip(x,.58,108.62,.63,.315,.46,0x58722d)
    if(j%3===0)ellip(x+1.13,.26,107.8,.49,.304,.46,0x926c52,.226)
  }
  // Street plate seen edge-on once the camera rounds the corner.
  const x=175.93,z=104.91,a=-2.44
  pillar(x,0,z,.052,2.44,ivory);pillar(x,1.59,z,.057,.69,blue)
  box(x,1.989,z,1.65,.56,.061,slate,a);solid(x,z,.16,.16,2.55)
  const board=canvasMap(768,256,(c,w,h)=>{
    c.fillStyle='#f5f2e8';c.fillRect(0,0,w,h)
    c.fillStyle='#1e5692';c.fillRect(0,0,w,186)
    c.textAlign='center';c.fillStyle='#f7f8ee';c.font='bold 84px sans-serif'
    c.fillText('兴 学 东 一 路',384,98)
    c.font='bold 32px sans-serif';c.fillText('XING XUE DONG YI LU',384,151)
    for(const [u,label] of [[75,'东'],[693,'西']]){
      c.fillStyle='#285f97';c.beginPath();c.arc(u,222,32,0,pi*2);c.fill()
      c.fillStyle='#fff';c.font='bold 43px serif';c.fillText(label,u,238)
    }
  })
  panel(group,'兴学东一路 · 蓝白路牌',board,new T.PlaneGeometry(1.645,.548),x+Math.sin(a)*.033,2.268,z+Math.cos(a)*.033,a)
  const poleX=174.084,poleZ=105.233
  pillar(poleX,0,poleZ,.072,6.8,ivory);pillar(poleX,0,poleZ,.083,1.86,blue)
  box(poleX,.003,poleZ,.36,.109,.36,blue)
  box(poleX,6.676,poleZ,.102,.104,2.55,ivory)
  box(poleX,6.598,poleZ-1.33,.279,.111,.76,0xfffeee)
  solid(poleX,poleZ,.222,.222,6.8);lamps.push([poleX,poleZ-1.33,6.59])
  // Four short worn risers wrap onto the block-paved return, then benches
  // continue south along 清心路. Leave a clear route between sign and stairs.
  const front=105.22,run=.34,lip=front+4*run,end=115.4,east=174.31
  // Mitre the steps around the corner. A tread ends where the next face
  // begins, so the pavement never bridges the lower treads or the bank.
  for(let i=0;i<4;i++){
    const h=rise*(i+1),color=i%2?0x978779:0x8c8070
    const right=east-i*run,z=front+i*run
    floor((right+edge)/2,z+run/2,right-edge,run,h,color)
    floor(right-run/2,(end+z+run)/2,run,end-z-run,h,color)
    box((right+edge)/2,h,z+.026,right-edge,.009,.052,0xb5a18e)
    box(right-.026,h,(end+z+.052)/2,.052,.009,end-z-.052,0xb5a18e)
  }
  const width=east-4*run-edge,depth=end-lip
  floor(edge+width/2,lip+depth/2,width,depth,deck,0x9b836c)
  const tiles=maps.red.clone()
  tiles.repeat.set(.94,3.57)
  const landing=panel(group,'清心路 · 红砖平台',tiles,new T.PlaneGeometry(width,depth),edge+width/2,deck+.005,lip+depth/2,0,-pi/2)
  landing.material.color.setRGB(2.93,1.76,1.36)
  for(const z of [108.22,112.26]){
    box(177.37,.359,z,.49,.153,1.549,0xaaa9a4)
    for(const k of [-.47,.47])box(177.37,.019,z+k,.368,.343,.193,0x9d9994)
    solid(177.37,z,.48,1.55,.51)
  }
}
