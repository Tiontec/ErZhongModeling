import {residences,courtSteps} from './locations.js'
import {district,lanes,gardens,hoops} from './terrain.js'
import {schoolLocation} from './school.js'
import {stops} from './motion.js'
export const $=id=>document.getElementById(id)
export const icons={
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
  ;[[-221,52,4,14],[0,0,40,6],[0,76,54,24],[-102,122,53,23],[-65,122,20,24],[218,186,45,120],[-71,230,28,13]].forEach(p=>rect(p,'#90aeb5'))
  rect([-179,12,12.2,7.6],'#548a4a')
  rect([-179,12,14.9,2.1],'#bfbbae')
  rect([-179,12,8.2,4.7],'#358998')
  rect([-111,12,2.9,2.1],'#b41927')
  rect([-9,298,2.5,43],'#dec0a1')
  rect([191,186,10,23],'#c98452')
  rect([-33,59,2,2],'#aa2831')
  rect([-45,59,2,2],'#a96940')
  for(const x of [-179,-111,-177]){
    const z=x===-177?77:-8
    for(const j of [0,x===-177?44:40])rect([x,z+j,53,18],'#e1b16b')
    rect([x+(x===-111?24:-24),z+21,5,41],'#e1b16b')
  }
  for(const [x,z] of residences){
    rect([x,z,47,41],'#d9a68a')
    rect([x,z,40.5,13],'#e2d7bf')
  }
  for(const [x,z] of hoops){
    rect([x,z,18,31],'#db9578');rect([x,z,15,28],'#75b9ac');rect([x,z,15,1],'#fffde9')
  }
  rect([6,108.5,72,8.2],'#8bae74')
  rect([courtSteps.x,108.5,courtSteps.width,8.2],'#73868b')
  rect([58.49,139.5,2.88,6.1],'#8a7972')
  c.beginPath();c.roundRect(-137,244,78,166,39);c.fillStyle='#cf7957';c.fill()
  c.beginPath();c.roundRect(-126,255,56,144,28);c.fillStyle='#82b475';c.fill()
  const arrow=(c,x,y,yaw,r=1)=>{
    c.save();c.translate(x,y);c.scale(r,r);c.rotate(-yaw)
    c.fillStyle='#194fdf';c.lineWidth=2.7;c.strokeStyle='#fff'
    c.beginPath();c.moveTo(0,-16);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);c.closePath();c.stroke();c.fill();c.restore()
  }
  const ctx=$('plan').getContext('2d'),m=$('mini').getContext('2d')
  const num=i=>(i+1+'').padStart(2,'0')
  // Separate markers sharing the same courtyard on the site plan.
  const pins=stops.map(([,x,z],i)=>({10:[-182,22],12:[-184,-11],16:[-157,-12],17:[courtSteps.x,105],18:[-205,-25],0:[-66,33],11:[-36,48]}[i]||[x,z]))
  stops.forEach(([name],i)=>{
    let b=document.createElement('button');b.innerHTML='<b>'+num(i)+'</b>'+name;b.onclick=()=>go(i);$('stops').append(b)
  })
  $('plan').onclick=e=>{
    const r=e.currentTarget.getBoundingClientRect()
    const s=Math.min(r.width/530,r.height/480)
    const x=(e.clientX-r.left-r.width/2)/s+5,z=(e.clientY-r.top-r.height/2)/s+188
    let best=24,index=-1
    pins.forEach(([a,b],i)=>{const d=Math.hypot(x-a,z-b);if(d<best){index=i;best=d}})
    if(index>=0)go(index)
  }
  let prev=0,prevX,prevZ,prevYaw,prevGoalX,prevGoalZ
  return (pos,yaw,force=false)=>{
    if(!force&&performance.now()-prev<85)return
    prev=performance.now()
    const {x,z}=pos
    let best=1e5,name=''
    stops.forEach(([n,a,b])=>{const d=Math.hypot(x-a,z-b);if(d<best){name=n;best=d}})
    const room=schoolLocation(pos)
    if(room)name=room
    else if(Math.abs(x+179)<15&&Math.abs(z-12)<10)name='教学楼⑤水池'
    else if(Math.abs(x-183)<6&&z>108&&z<261&&Math.abs(z-186)>15)name='清心路'
    else if(Math.abs(z-52)<10&&Math.abs(x+39)<9)name='树人广场'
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
    else if(z>91&&z<107&&x>34)name='兴学东路'
    else if(best>81)name='高州二中'
    if($('where').textContent!==name)$('where').textContent=name
    const point=goal()
    if(!force&&x===prevX&&z===prevZ&&yaw===prevYaw&&point?.[0]===prevGoalX&&point?.[1]===prevGoalZ)return
    prevX=x;prevZ=z;prevYaw=yaw;prevGoalX=point?.[0];prevGoalZ=point?.[1]
    m.fillStyle='#cee1bc';m.fillRect(0,0,264,264);m.drawImage(map,2*(260+x)-132,2*(z+52)-132,264,264,0,0,264,264)
    function flag(ctx,x,y,r){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fillStyle='#e2ff55';ctx.fill();ctx.strokeStyle='#163634';ctx.lineWidth=3;ctx.stroke()
    }
    if(point){
      const dx=point[0]-x,dz=point[1]-z,k=Math.min(2,110/Math.hypot(dx,dz))
      flag(m,132+dx*k,132+dz*k,12)
    }
    arrow(m,132,132,yaw,1.44)
    if(!$('atlas').hidden){
      ctx.drawImage(map,0,0);ctx.save();ctx.scale(2,2);ctx.translate(260,52)
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 12px sans-serif'
      for(const [i,[px,pz]] of pins.entries()){
        ctx.beginPath();ctx.arc(px,pz,12,0,2*Math.PI);ctx.fillStyle='#1c5348';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
        ctx.fillStyle='white';ctx.fillText(num(i),px,pz+1)
      }
      for(const [n,u,v] of [['教学区',-137,-30],['树人广场',-39,68],['永盛楼',0,76],['宿舍区',123,264],['清心路',184,215],['饭堂',218,185],['田径场',-98,322],['篮球场',10,184],['德洋楼',-102,122],['桃李园',-9,301],['正门',5,2]]){
        ctx.strokeStyle='#f7ffed';ctx.lineWidth=2.4;ctx.strokeText(n,u,v);ctx.fillStyle='#18443b';ctx.fillText(n,u,v)
      }
      if(point)flag(ctx,point[0]+11,point[1]-9,5)
      arrow(ctx,x,z,yaw);ctx.restore()
    }
  }
}
