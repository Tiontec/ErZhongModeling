import * as T from 'three'
import {random,canvasMap} from './terrain.js'
import {garage} from './garage.js'

const brick=0xad624a,ivory=0xede9e0,grey=0xa7a7a1,steel=0x566575,black=0x282c31,yellow=0xe7ac2f
const half=Math.PI/2
// Keep the repeated printed boards, captions and carved letters in a single
// texture. Local +u runs to the viewer's right when facing each wall.
export function lettering(group,name){
  const p=[],uv=[],idx=[],size=2048
  const map=canvasMap(size,1024,()=>{}),c=map.image.getContext('2d')
  let u=0,v=0,row=0
  function panel(x,y,z,w,h,yaw,draw,W=512,H=128){
    if(u+W>size){u=0;v+=row;row=0}
    if(v+H>1024)throw Error(name+'标识图集已满')
    c.save();c.translate(u,v);c.beginPath();c.rect(0,0,W,H);c.clip()
    c.textAlign='center';c.textBaseline='middle'
    draw(c,W,H);c.restore()
    const k=p.length/3
    for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=w*(i-.5)
      p.push(x+Math.cos(yaw)*dx,y+(j-.5)*h,z-Math.sin(yaw)*dx)
      uv.push((u+2+(W-4)*i)/size,1-(v+2+(H-4)*(1-j))/1024)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
    row=Math.max(row,H);u+=W
  }
  function text(msg,x,y,z,w,h,a,fg='#ffdf8d',bg='transparent',W=512){
    panel(x,y,z,w,h,a,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H)
      c.font='bold '+H*.71+'px KaiTi, STKaiti, "Noto Serif CJK SC", serif'
      c.fillStyle=fg;c.fillText(msg,W/2,H*.52,W*.91)
    },W)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const obj=new T.Mesh(g,new T.MeshLambertMaterial({map,alphaTest:.35}))
    obj.name=name;obj.receiveShadow=true;group.add(obj)
  }
  return {text,panel,finish}
}

export function westWalk(api){
  const {box,solid,put,pillar,group,tree,ellip,lamps}=api
  const {text,panel,finish}=lettering(group,'西门 · 师生通道与成功门')
  const rng=random(1408)
  garage(api)
  function slab(x,y,z,w,h,d,col){
    box(x,y,z,w,h,d,col);solid(x,z,w,d,h,y)
  }
  function barrier(x,z,n,step=1.84){
    for(let i=0;i<n;i++){
      const v=z+i*step
      box(x,0,v,.52,.18,.49,yellow)
      box(x,.18,v,.45,.21,.49,black)
      box(x,.39,v,.38,.29,.49,yellow)
      for(const s of [-1,1])box(x+s*.143,.046,v,.064,.6,.48,yellow)
      if(i)for(const y of [.23,.51])put('pole',x,y,v-step/2,.032,step,.032,steel,half)
    }
    solid(x,z+(n-1)*step/2,.51,step*(n-1)+.48,.68)
  }
  // 00:44–01:05 and 13:20–14:06 are opposite views of the same lot.
  for(let i=0;i<16;i++){
    const z=-12.8+2.6*i
    box(-217.2,.019,z,5.1,.01,.087,ivory)
    box(-214.65,.019,z+.42,.087,.01,.92,ivory)
    box(-207.65,.019,z,3.11,.01,.082,ivory)
  }
  for(const x of [-206.12,-209.19])box(x,.019,6.68,.087,.01,39.05,ivory)
  for(const [z,n] of [[-12.5,10],[16,12]])barrier(-209.89,z,n)
  for(let j=0;j<3;j++){
    const x=-205.95-(2-j)*.347,h=(j+1)*.138
    slab(x,0,39.65,.348,h,2.75,grey)
  }
  // Red brick wing walls, stainless gate, flag sockets, collapsible rail.
  for(const s of [-1,1]){
    const z=52+s*7.18
    slab(-221,0,z,1.46,5.64,1.63,ivory)
    for(let j=0;j<32;j++)box(-220.23,j*.171,z,.11,.155,.76,brick)
    slab(-221,0,52+s*13.57,.59,2.26,11.16,brick)
    box(-221,2.26,52+s*13.57,.78,.12,11.34,ivory)
    for(let j=0;j<11;j++)box(-220.68,.31+.172*j,52+s*13.57,.042,.012,11.16,0xce8364)
  }
  slab(-221,5.25,52,1.69,1.03,16.01,ivory)
  text('高 州 市 第 二 中 学',-220.134,5.76,52,11,.88,half,'#9e241a',undefined,768)
  text('高州市第二中学　西门',-220.628,1.394,38.28,10.07,.73,half,'#ffda63',undefined,768)
  for(let i=0;i<7;i++){
    const z=45.47+i*2.16
    pillar(-221,6.28,z,.027,1.66,steel)
    put('block',-221.02,7.47,z+.52,.023,.72,1.04,0xc12723,0,.19,0)
  }
  // Covered pedestrian side. Clear space is left for both walking and driving.
  for(const z of [54,58.03])for(const x of [-218.45,-214.74,-211.1]){
    pillar(x,0,z,.069,2.89,steel);solid(x,z,.16,.16,2.88)
  }
  for(let j=-8;j<=8;j++){
    const a=j*.104,z=56+2.73*Math.sin(a),y=.99+2.74*Math.cos(a)
    put('block',-214.78,y,z,7.88,.068,.31,0x2279b4,a,0,0)
    for(const x of [-218.57,-214.74,-210.99])put('block',x,y-.053,z,.074,.065,.31,steel,a,0,0)
  }
  solid(-214.78,56,7.9,4.13,.69,2.98)
  for(const z of [53.9,58.1])slab(-210.31,0,z,.67,3,.45,0xd58c68)
  for(let j=-9;j<=9;j++){
    const a=j*.069
    put('block',-210.31,.49+3.41*Math.cos(a),56+3.41*Math.sin(a),.68,.51,.26,0xe8ce8f,a)
  }
  text('高 一 必 胜',-209.94,3.88,56,2.8,.48,half,'#a1261c')
  // Booth, window frames, desk, small stools and reflector posts.
  slab(-216.95,0,52.64,2.88,1.03,1.74,0x798695)
  box(-216.95,1.03,52.64,2.82,1.29,1.7,0x36596b)
  solid(-216.95,52.64,2.82,1.7,1.36,1)
  for(const s of [-1,1])for(let j=-1;j<=1;j++)box(-216.95+1.4*j,1.01,52.64+s*.854,.062,1.39,.074,ivory)
  box(-216.95,2.32,52.64,3.24,.23,2.02,0x30485c)
  text('值 班 室',-215.29,2.42,52.64,1.79,.23,half,'#ffcb88','#132637')
  slab(-215.5,0,54.7,1.35,.71,.6,0x765847)
  box(-215.5,.71,54.7,1.47,.055,.69,0xc6b89c)
  for(let j=0;j<4;j++){
    const z=54.76+j*.88
    pillar(-216.92,0,z,.104,.93,steel)
    pillar(-216.92,.81,z,.11,.06,0xb72421)
    solid(-216.92,z,.2,.2,.94)
  }
  for(let j=0;j<9;j++){
    const z=45.76+j*.284
    box(-220.49,.22,z,.22,1.07,.078,steel)
    put('block',-220.33,.675,z,.054,1.05,.069,ivory,.475)
    put('block',-220.29,.675,z,.054,1.05,.069,steel,-.475)
    pillar(-220.48,.16,z,.052,.13,black)
  }
  solid(-220.49,46.96,.53,2.84,1.34)
  for(const s of [-1,1])for(let j=0;j<7;j++)
    box(-198.84,.015,52+s*(.59+j*.735),.402,.066,.727,j%2?yellow:black)
  // Weathered sandstone landmark. The inscription is indistinct on film.
  const x=-218.48,z=24.78
  slab(x,0,z,3.19,.31,4.25,0x676259)
  for(let i=0;i<8;i++)ellip(x-.35+rng()*.51,.997,z+rng()-.45,.7+rng()*.57,1+rng()*.89,1+rng()*.35,0xad8064,.22*rng())
  solid(x,z,2.65,3.26,2.45)
  for(let i=0;i<16;i++)ellip(x+1.14*Math.cos(i),.52,z+1.72*Math.sin(i),.41,.34,.42,0x57793e)
  // Motorbike shelter and yellow spaces along the back of the east wing.
  for(let j=0;j<6;j++){
    const u=-128+6.5*j
    pillar(u,0,-31.38,.065,2.63,steel);solid(u,-31.38,.14,.14,2.6)
    put('block',u,2.5,-29.99,.089,.098,3.14,steel,.08)
    if(j===5)continue
    put('block',u+3.25,2.63,-29.94,6.52,.09,3.31,0x78827d,.08)
    solid(u+3.25,-29.94,6.52,3.3,.1,2.57)
    for(let i=0;i<5;i++)box(u+i*1.3,.02,-29.87,.038,.01,2.62,yellow)
  }
  for(const u of [-126.2,-123.7,-116,-104.5,-103.2]){
    for(const s of [-1,1]){
      put('pole',u,.255,-29.87+s*.62,.225,.151,.225,black,0,0,half)
      put('pole',u,.255,-29.87+s*.62,.123,.162,.123,grey,0,0,half)
    }
    box(u,.31,-29.87,.53,.29,1.45,steel)
    box(u,.57,-30,.52,.14,.94,black)
    box(u,.4,-29.26,.49,.66,.27,0x6c858d)
    box(u,1.03,-29.27,.79,.06,.08,black)
    solid(u,-29.87,.51,1.58,1.06)
  }
  for(const u of [-120,-111,-102])lamps.push([u,-28.98,2.35])
  success(api,{text,panel})
  finish()
}

// The camera descends towards the mural, turns through 成功门, crosses
// the grass courtyard, then leaves via the roofed link towards the west gate.
function success({box,put,solid,pillar,ellip,tree},{text,panel}){
  const x=-149.58,z=99
  for(const s of [-1,1]){
    const v=z+s*1.56
    box(x,0,v,.55,2.94,.44,0xa6c96b)
    box(x,2.83,v,.63,.4,.54,0xffe49c)
    solid(x,v,.55,.48,3.27)
    const m=z+s*6.14
    box(x,0,m,.28,2.57,8.86,brick)
    box(x,0,m,.47,.27,8.86,grey)
    box(x,2.57,m,.99,.17,8.86,0x646c68)
    for(let k=0;k<3;k++)box(x,2.49-k*.133,m,.76,.09,8.86,0x8e4c3e)
    solid(x,m,.42,8.86,2.65)
    for(let k=0;k<2;k++){
      const a=m+k*4.2-2.1
      box(x+.15,.47,a,.11,1.62,3.99,0x68291b)
      panel(x+.22,1.27,a,3.84,1.45,half,(c,w,h)=>{
        c.fillStyle=s<0?'#e3e8db':'#e1e4eb';c.fillRect(0,0,w,h)
        c.fillStyle=s<0?'#166392':'#af2d28';c.fillRect(0,0,w,45)
        c.fillStyle='#fff4d7';c.font='bold 33px serif'
        c.fillText((s<0?['校园文化','学海拾贝']:['光 荣 榜','风 采 栏'])[k],w/2,24)
        for(let i=0;i<8;i++){
          const u=14+i*61
          for(let j=0;j<2;j++){
            const v=55+j*95
            c.fillStyle=i%2?'#7dabb0':'#bdd0d6';c.fillRect(u,v,53,67)
            c.fillStyle='#99634e';c.beginPath();c.arc(u+26,v+29,16,0,7);c.fill()
            c.fillStyle='#ebeee2';c.fillRect(u+8,v+46,37,21)
            c.fillStyle='#787878';c.fillRect(u+7,v+74,39,4)
          }
        }
      },512,256)
    }
    for(let i=-1;i<=1;i++){
      const a=i*.475+1.45
      pillar(x+1.05,0,z+s*(a+3.63),.133,.35,steel)
    }
  }
  for(let j=-8;j<=8;j++){
    const a=j*.085
    put('block',x,1.44+2.35*Math.cos(a),z+2.35*Math.sin(a),.57,.472,.22,0xffe3aa,a)
  }
  for(const [i,t] of [...'成功门'].entries())text(t,x+.301,3.804-Math.abs(i-1)*.119,z+(1-i)*.705,.49,.46,half,'#ab2020',undefined,128)
  solid(x,z,.59,2.7,.41,3.27)
  for(const v of [89.11,108.82])tree(-154,v,9.37,.89)
  // The stone path between the opening and the older broad-canopied tree.
  for(let i=0;i<7;i++)box(-150.7-i*2,.016,z,.025,.004,2.38,0x848077)
  for(const s of [-1,1])box(-156.98,.007,z+s*1.21,14,.052,.11,0x907458)
  // Raised lane with a separate flight on each side.
  for(const v of [93.08,105.12]){
    const x=-136
    for(let j=0;j<8;j++){
      const u=x+(.5+j)*.365,h=(j+1)*.15
      box(u,0,v,.365,h,3.9,0xb3b5ae);solid(u,v,.365,3.9,h)
      box(u-.169,h,v,.026,.007,3.88,0xe5e4d6)
    }
    box(x+4.16,0,v,2.49,1.2,3.9,0xb3b5ae);solid(x+4.16,v,2.49,3.9,1.2)
    for(let j=0;j<8;j++){
      const u=x+5.406+(.5+j)*.355,h=(8-j)*.15
      box(u,0,v,.355,h,3.9,0xb3b5ae);solid(u,v,.355,3.9,h)
    }
    for(const s of [-1,1]){
      const a=v+s*1.97
      put('block',x+1.46,1.51,a,3.16,.081,.082,0x574032,0,0,.39)
      for(let k=0;k<=4;k++)box(x+.73*k,.3*k,a,.086,.89,.084,0x554030)
      solid(x+1.46,a,2.93,.096,1.54)
    }
  }
  tree(-131.86,98.91,8.85,.88)
  for(const s of [-1,1]){
    box(-131.86,0,98.91+s*1.67,3.52,.41,.15,grey)
    box(-131.86+s*1.67,0,98.91,.15,.41,3.52,grey)
  }
  solid(-131.86,98.91,3.52,3.52,.41)
  // Red and yellow queue markers on the corridor tiles.
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const u=-196+j*6.4,v=99+s*12.37
    pillar(u,.071,v,.205,.009,j%2?0xeebb43:0xb73132)
    for(const k of [-1,1])for(const t of [-1,1])
      ellip(u+k*.056,.082,v+t*.045,.035,.005,t>0?.046:.068,0xfcf6e8)
  }
}
