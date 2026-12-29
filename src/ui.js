import {west} from './grades.js'
import {ramp} from './garage.js'
import {viewport} from './landscape.js'
import {residences,courtSteps,shuren,podium} from './locations.js'
import {district,lanes,gardens,hoops,badminton,volleyball,practicePad,coralCourt} from './terrain.js'
import {schoolLocation,wingPairs,galleryEdge,bridgeX} from './school.js'
import {stops} from './motion.js'
export const $=id=>document.getElementById(id)
export const icons={
rotate:'M2 8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM18.5 11v2M7 2h6l-1.6 1.6M17 22h-6l1.6-1.6',
bag:'M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 12a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zm4 7v-4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4m-8-4h8M11 9h2',
use:'M2 21h10m6 0h4M5 21V3h14v18M5 3l10 3v16l-10-1m7-7v-2',
punch:'M6 11V6a2 2 0 0 1 4 0v3-5a2 2 0 0 1 4 0v5-4a2 2 0 0 1 4 0v5-3a2 2 0 0 1 4 0v7l-4 5v3H8v-3l-5-5v-3a1.7 1.7 0 0 1 1.7-1.7H11a2 2 0 0 1 0 4H8l2 2',
fire:'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M12 1v6m0 10v6M1 12h6m10 0h6m-12 0h2',
layout:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zm11 4h8m-4-4v8',
coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6l4 6-4 6-4-6z',
walk:'M14 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4m-8 8 1-4 5-2 4 5 4 1m-8-5-2 7 5 2 1 5m-6-7-4 7',
drone:'M9 10 5 6m10 4 4-4M9 14l-4 4m10-4 4 4M8 6a3 3 0 1 1-3-3M16 6a3 3 0 1 0 3-3M8 18a3 3 0 1 0-3 3m11-3a3 3 0 1 1 3 3M9 10h6v4H9z',
pin:'M12 22C9 19 4 14 4 9a8 8 0 1 1 16 0c0 5-5 10-8 13Zm3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
expand:'M4 10V4h6m4 16h6v-6M4 4l6 6m4 4 6 6',
settings:'M10.5 2h3l.5 2.5 2 .83 2.16-1.46 2.12 2.12-1.48 2.16.81 1.9L22 10.5v3l-2.4.5-.8 1.9 1.48 2.16-2.12 2.12L16 18.7l-2 .8-.5 2.5h-3l-.5-2.5-2-.8-2.16 1.48-2.12-2.12L5.2 15.9l-.8-1.9-2.4-.5v-3l2.4-.45.8-1.9-1.48-2.16 2.12-2.12L8 5.33l2-.83zM15.35 12a3.35 3.35 0 1 1-6.7 0 3.35 3.35 0 1 1 6.7 0z',
full:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4',
mouse:'M12 2a7 7 0 0 1 7 7v6a7 7 0 0 1-14 0V9a7 7 0 0 1 7-7Zm0 5v3',
camera:'M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
run:'M16 5a2 2 0 1 0 0-4 2 2 0 1 0 0 4M3 13l5-5 5-1 2 5h6m-8-4-4 6 6 2-2 6M9 14l-3 4H2',
jump:'M12 18V3M5 10l7-7 7 7M4 21h16',
reset:'M3 4v6h6M3 10a9 9 0 1 1 1.4 7',
up:'M5 10l7-7 7 7m-14 9 7-7 7 7',
down:'M5 5l7 7 7-7M5 14l7 7 7-7',
close:'M5 5l14 14M5 19 19 5'}
export const icon=key=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(n=>n.innerHTML=icon(n.dataset.i))
let timer
export function toast(text){
  clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=text
  timer=setTimeout(()=>$('toast').hidden=true,2100)
}
export function initMap(go,goal){
  const map=document.createElement('canvas')
  map.width=1060;map.height=960
  const c=map.getContext('2d')
  c.scale(2,2);c.translate(260,52)
  function rect([x,z,w,d],color){
    c.fillStyle=color;c.fillRect(x-w/2,z-d/2,w,d)
  }
  rect([0,150,1000,900],'#cee1bc')
  district.forEach(p=>rect(p,'#f3edda'));lanes.forEach(p=>rect(p,'#fffdf7'))
  gardens.forEach(p=>rect(p,'#94c594'))
  rect([-144.6,-12.9,14,26.2],'#7db585')
  rect([-144.7,-11.5,2.39,24],'#e0ba9c')
  rect([-177,99,2.4,18],'#e0ba9c')
  rect([-165,99,26,2.4],'#e0ba9c')
  rect([118,184.5,119.68,8.2],'#fffdf7')
  rect([119,184.5,8.1,52],'#fffdf7')
  ;[[-221,52,4,14],[0,0,40,6],[0,76,54,24],[-102,122,53,23],[218,186,45,120],[-71,230,28,13]].forEach(p=>rect(p,'#90aeb5'))
  rect([-216,9,9,52],'#9ea7ae')
  rect([(ramp.east+ramp.west)/2,(ramp.north+ramp.south)/2,ramp.east-ramp.west,ramp.south-ramp.north],'#686e73')
  rect([-149.58,99,1.5,21],'#a54b37')
  rect(shuren.paving,'#f4ead2')
  const {head,foot,front:lip,back}=shuren.ramp
  rect([(head+foot)/2,(lip+back)/2,foot-head,back-lip],'#d9c8ad')
  rect([-51.6,131.3,5.73,6.58],'#90aeb5')
  rect([-84.6,134.47,8,1.94],'#90aeb5')
  for(const [x,z,r] of shuren.beds){
    c.beginPath();c.arc(x,z,r,0,2*Math.PI);c.fillStyle='#6da267';c.fill()
  }
  for(const u of [-112.6,-91.4])rect([u,104,7.18,3.96],'#b58b82')
  rect([-102,105,11,3],'#499dad')
  rect([-98,145,33,5],'#789a48')
  rect([34,79.5,4.8,11],'#b8aa99')
  rect([29.4,77.76,4.4,2.4],'#b8aa99')
  rect([-179,12,12.2,7.6],'#548a4a')
  rect([-179,12,14.9,2.1],'#bfbbae')
  rect([-179,12,8.2,4.7],'#358998')
  rect([-111,12,2.9,2.1],'#b41927')
  rect([-9,298,2.5,43],'#dec0a1')
  rect([191,186,10,23],'#c98452')
  rect([-50.2,111.62,1.4,2],'#aa2831')
  const {x,front,width,run,count}=shuren.steps
  rect([x,front+run*count/2,width,run*count],'#9e9889')
  rect([-45,59,2,2],'#a96940')
  for(const [x,a,b,,,side] of wingPairs){
    const shift=(galleryEdge-9)/2
    for(const z of [a+shift,b-shift])rect([x,z,53,galleryEdge+9],'#e1b16b')
    rect([x+side*bridgeX,(a+b)/2,4.04,b-a-2*galleryEdge],'#db9b4c')
  }
  for(const [x,z] of residences){
    rect([x,z,47,41],'#d9a68a')
    rect([x,z,40.5,13],'#e2d7bf')
  }
  rect([8,182,83,151],'#5187c1')
  rect(practicePad,'#26bdac')
  for(const [x,z] of volleyball)rect([x,z,9,18],'#34b9df')
  for(const [x,z] of badminton)rect([x,z,6.1,13.4],'#95dcff')
  for(const [x,z] of hoops){
    const reverse=x===coralCourt[0]&&z===coralCourt[1]
    rect([x,z,15,28],reverse?'#ef9378':'#347ac1');rect([x,z,15,.46],'#fffde9')
    for(const s of [-1,1])rect([x,z+s*11.1,4.9,5.8],reverse?'#347ac1':'#ef7753')
  }
  rect([-53.04,187,7.4,66],'#749d65')
  rect([-46.87,184,3.9,144],'#e6b19b')
  rect([west.x,43,13.2,6.1],'#e6b19b')
  const seniorSteps=west.front-west.steps*west.run/2
  rect([west.x,seniorSteps,5.01,west.steps*west.run],'#ae7f76')
  rect([-53.91,230,6.2,19.5],'#d6d6c5')
  c.beginPath();c.arc(-54.07,233.7,2.48,0,2*Math.PI);c.fillStyle='#62954e';c.fill()
  rect([7.5,250,23.5,12],'#ebe8d8')
  rect([6,108.5,72,8.2],'#8bae74')
  const span=courtSteps.run*2+courtSteps.landing
  rect([courtSteps.x,courtSteps.z+span/2,courtSteps.width,span],'#73868b')
  rect([58.49,139.5,2.88,6.1],'#8a7972')
  c.beginPath();c.roundRect(-137,244,78,166,39);c.fillStyle='#cf7957';c.fill()
  c.beginPath();c.roundRect(-126,255,56,144,28);c.fillStyle='#82b475';c.fill()
  rect([podium.front+4.63,podium.z,9.26,22],'#d5b58c')
  rect([podium.front-1.87,podium.z,3.74,12.36],'#cb4353')
  rect([-55.88,podium.flagZ,2.95,8.2],'#d5b58c')
  const arrow=(c,x,y,yaw,r=1)=>{
    c.save();c.translate(x,y);c.scale(r,r);c.rotate(-yaw)
    c.fillStyle='#194fdf';c.lineWidth=2.7;c.strokeStyle='#fff'
    c.beginPath();c.moveTo(0,-16);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);c.closePath();c.stroke();c.fill();c.restore()
  }
  const plan=$('plan'),ctx=plan.getContext('2d'),m=$('mini').getContext('2d')
  const num=i=>(i+1+'').padStart(2,'0')
  // Public stop numbers, including floors sharing one footprint. Offset only
  // the printed badge, keeping the destination tied to the actual stop.
  const offsets={
    1:[-43,14],4:[-132,33],5:[-109,59],11:[-183,28],12:[-49,127],13:[-229,-11],
    16:[-9,277],17:[-156,-15],18:[courtSteps.x,courtSteps.z],19:[-208,-32],
    21:[-132,-32],23:[8,219],24:[-181,1],26:[west.x,seniorSteps],28:[-181,-31],
    29:[-214,12],30:[-242,26],31:[-242,-37],32:[-144,98],33:[-91,78],
    34:[-91,152],35:[177,100],36:[38,78],37:[-116,102],38:[-156,13],39:[-53,309]
  }
  const pins=stops.map(([,x,z],i)=>offsets[i+1]||[x,z])
  // A label can be much closer to another badge than to its own entrance.
  // Use the same type size, position and destination for painting and taps.
  const labels=[
    ['教学区',-91,-23,4],['树人广场',-58,101,12],['永盛楼',0,76,3],
    ['宿舍区',123,264,8],['清心路',184,215,15],['饭堂',218,185,9],
    ['田径场',-98,322,7],['羽毛球场',6,208,23],['篮球场',10,149,6],
    ['德洋楼',-102,127,33],['桃李园',-9,301,16],['正门',5,2,2]
  ]
  const labelFont='bold 15px sans-serif'
  ctx.font=labelFont
  const widths=labels.map(([name])=>ctx.measureText(name).width/2)
  const buttons=stops.map(([name],i)=>{
    const b=document.createElement('button')
    b.innerHTML='<b>'+num(i)+'</b>'+name;b.onclick=()=>go(i);$('stops').append(b)
    return b
  })
  const zoom=document.createElement('button')
  zoom.id='planZoom';zoom.textContent='放大地图';zoom.setAttribute('aria-controls','plan')
  $('atlas').querySelector('.close').before(zoom)
  let scale=1,cx=5,cz=188,drag=null,moved=false
  function center(x,z){
    const dx=265*(1-1/scale),dz=240*(1-1/scale)
    cx=Math.max(5-dx,Math.min(5+dx,x))
    cz=Math.max(188-dz,Math.min(188+dz,z))
  }
  function magnify(on){
    scale=on?2.5:1
    center(prevX,prevZ)
    zoom.textContent=on?'返回全图':'放大地图'
    plan.classList.toggle('zoomed',on)
    drag=null;moved=false
  }
  zoom.onclick=()=>{magnify(scale===1);drawPlan()}
  function local(e){
    const r=viewport.rect(plan),p=viewport.point(e)
    const s=Math.min(r.width/530,r.height/480)*scale
    return [(p.x-r.left-r.width/2)/s,(p.y-r.top-r.height/2)/s]
  }
  plan.onpointerdown=e=>{
    if(!e.isPrimary)return
    moved=false
    if(scale===1)return
    const [x,z]=local(e)
    drag={id:e.pointerId,x:x+cx,z:z+cz,u:e.clientX,v:e.clientY}
    plan.setPointerCapture(e.pointerId)
  }
  plan.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    if(!moved&&Math.hypot(drag.u-e.clientX,drag.v-e.clientY)<5)return
    moved=true
    const [x,z]=local(e)
    center(drag.x-x,drag.z-z);drawPlan()
  }
  plan.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
  plan.onclick=e=>{
    if(moved)return
    const [u,v]=local(e),x=u+cx,z=v+cz
    if(Math.abs(u)>265/scale||Math.abs(v)>240/scale)return
    for(const [i,[,a,b,no]] of labels.entries()){
      if(Math.abs(x-a)<=widths[i]+3&&Math.abs(z-b)<=12)return go(no-1)
    }
    let best=22,index=-1
    pins.forEach(([a,b],i)=>{const d=Math.hypot(x-a,z-b);if(d<best){index=i;best=d}})
    if(index>=0)go(index)
  }
  function flag(ctx,x,y,r){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI)
    ctx.fillStyle='#e2ff55';ctx.fill();ctx.strokeStyle='#163634';ctx.lineWidth=3;ctx.stroke()
  }
  function drawPlan(){
    ctx.save();ctx.translate(530,480);ctx.scale(2*scale,2*scale);ctx.translate(-cx,-cz)
    ctx.drawImage(map,-260,-52,530,480)
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 14px sans-serif'
    for(const [i,[px,pz]] of pins.entries()){
      if(!offsets[i+1])continue
      const [,x,z]=stops[i]
      if(Math.hypot(px-x,pz-z)<13)continue
      ctx.strokeStyle='#265246';ctx.lineWidth=1.3
      ctx.beginPath();ctx.moveTo(px,pz);ctx.lineTo(x,z);ctx.stroke()
      ctx.beginPath();ctx.arc(x,z,2.4,0,2*Math.PI);ctx.fillStyle='#265246';ctx.fill()
    }
    for(const [i,[px,pz]] of pins.entries()){
      ctx.beginPath();ctx.arc(px,pz,12,0,2*Math.PI);ctx.fillStyle='#1c5348';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
      ctx.fillStyle='white';ctx.fillText(num(i),px,pz+.8)
    }
    ctx.font=labelFont;ctx.lineJoin='round'
    for(const [i,[n,u,v]] of labels.entries()){
      ctx.strokeStyle='#f7ffed';ctx.lineWidth=3.5;ctx.strokeText(n,u,v)
      ctx.fillStyle='#123d35';ctx.fillText(n,u,v)
    }
    if(prevGoalX!=null)flag(ctx,prevGoalX+11,prevGoalZ-9,5)
    // The player often stands directly on a badge. Show a bearing on its
    // rim instead of painting over the number at the centre.
    const occupied=pins.find(([x,z])=>Math.hypot(prevX-x,prevZ-z)<14)
    if(occupied){
      ctx.save();ctx.translate(...occupied);ctx.rotate(-prevYaw)
      ctx.beginPath();ctx.arc(0,0,12.5,0,2*Math.PI)
      ctx.lineWidth=2.5;ctx.strokeStyle='#194fdf';ctx.stroke()
      arrow(ctx,0,-15,0,.43);ctx.restore()
    }else arrow(ctx,prevX,prevZ,prevYaw,.72)
    ctx.restore()
  }
  let prev=0,prevX,prevZ,prevYaw,prevGoalX,prevGoalZ
  return (pos,yaw,force=false)=>{
    if(!force&&performance.now()-prev<85)return
    prev=performance.now()
    const {x,z}=pos
    let best=1e5,name=''
    stops.forEach(([n,a,b])=>{const d=Math.hypot(x-a,z-b);if(d<best){name=n;best=d}})
    const room=schoolLocation(pos)
    if(x>ramp.west-6&&x<ramp.east&&z>ramp.north&&
      (z<ramp.south&&pos.y<.3||z<-7&&pos.y<-.2))name='教学楼⑥地库'
    else if(room)name=room
    else if(Math.abs(x+149.6)<6&&Math.abs(z-99)<11)name='成功门'
    else if(x<-206&&z<39)name='西门停车场'
    else if(x<-195&&Math.abs(z-52)<11)name='西门'
    else if(x>28&&x<40&&z>62&&z<95)name='林荫石阶'
    else if(Math.abs(x+102)<7&&Math.abs(z-105)<4)name='德洋楼锦鲤池'
    else if(Math.abs(Math.abs(x+102)-10.6)<3.7&&z>96&&z<106.3)name='德洋楼石阶'
    else if(z>97&&z<135&&x>-130&&x<-76)name='德洋楼'
    else if(z>134&&z<148&&x>-136&&x<-57)name='德洋楼后巷'
    else if(Math.abs(x+144.6)<7&&z>-26&&z<7)name='林间小道'
    else if(Math.abs(x-west.x)<7&&z>27&&z<46)name='高三楼旁台阶'
    else if(Math.abs(x)<5.2&&z>=65&&z<76)name='综合楼 · 永盛楼门厅'
    else if(Math.abs(x+46.8)<2&&z>152&&z<219)name='清华路林荫道'
    else if(Math.abs(x+54)<11&&z>220&&z<242)name='田径场大榕树'
    else if(Math.abs(z-264)<6&&x>-58&&x<177)name='兴学东二路'
    else if(x>-5&&x<20&&z>178&&z<258)name='羽毛球场'
    else if(Math.abs(x+179)<15&&Math.abs(z-12)<10)name='教学楼⑤水池'
    else if(Math.abs(x-183)<6&&z>108&&z<261&&Math.abs(z-186)>15)name='清心路'
    else if(z>=96&&z<134&&x>=-76&&(x< -46||Math.abs(z-108.25)<2.5&&x< -43))name='树人广场'
    else if(x> -70&&x< -45&&z>293&&z<333)name='田径场主席台'
    else if(z>243&&x< -49)name='田径运动场'
    else if(x>=57&&x<117&&z>132.9&&z<146.1)name=x<60?'男生宿舍台阶':z<139.5?'学生公寓3栋':'男生宿舍'
    else if(z>=98&&z<=113&&Math.abs(x-courtSteps.x)<7)name='球场台阶'
    else if(z>106&&z<262&&x>-33&&x<51)name='篮球场'
    else if(z>105&&z<260&&x>61&&x<179){
      const block=residences.find(([u,v])=>Math.abs(x-u)<24&&Math.abs(z-v)<21)
      name=block?'学生公寓'+block[2]+'栋':'宿舍区'
    }
    else if(z>18&&Math.abs(x+39)<6)name='清华路'
    else if(x< -51&&z>45&&z<59)name='兴学西路'
    else if(z>91&&z<107&&x>34)name='兴学东一路'
    else if(best>81)name='高州二中'
    if($('where').textContent!==name)$('where').textContent=name
    const point=goal()
    if(!force&&x===prevX&&z===prevZ&&yaw===prevYaw&&point?.[0]===prevGoalX&&point?.[1]===prevGoalZ)return
    prevX=x;prevZ=z;prevYaw=yaw;prevGoalX=point?.[0];prevGoalZ=point?.[1]
    m.fillStyle='#cee1bc';m.fillRect(0,0,264,264);m.drawImage(map,2*(260+x)-132,2*(z+52)-132,264,264,0,0,264,264)
    if(point){
      const dx=point[0]-x,dz=point[1]-z,k=Math.min(2,110/Math.hypot(dx,dz))
      flag(m,132+dx*k,132+dz*k,12)
    }
    arrow(m,132,132,yaw,1.44)
    if(!$('atlas').hidden){
      magnify(false)
      buttons.forEach((b,i)=>{
        const [label,a,bz,,,floor=0]=stops[i]
        const here=label===name||(Math.hypot(x-a,z-bz)<2&&Math.abs(pos.y-floor)<1)
        b.classList.toggle('here',here)
        if(here)b.setAttribute('aria-current','location')
        else b.removeAttribute('aria-current')
      })
      drawPlan()
    }
  }
}
