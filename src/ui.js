import {district,lanes,gardens,hoops} from './terrain.js'
import {stops} from './motion.js'
export const $=id=>document.getElementById(id)
export const icons={
walk:'M14 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4m-8 8 1-4 5-2 4 5 4 1m-8-5-2 7 5 2 1 5m-6-7-4 7',
drone:'M9 10 5 6m10 4 4-4M9 14l-4 4m10-4 4 4M8 6a3 3 0 1 1-3-3M16 6a3 3 0 1 0 3-3M8 18a3 3 0 1 0-3 3m11-3a3 3 0 1 1 3 3M9 10h6v4H9z',
pin:'M12 22C9 19 4 14 4 9a8 8 0 1 1 16 0c0 5-5 10-8 13Zm3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
expand:'M4 10V4h6m4 16h6v-6M4 4l6 6m4 4 6 6',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',
full:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4',
mute:'M11 4 6 9H2v6h4l5 5zm5 6 5 5m-5 0 5-5',
volume:'M11 4 6 9H2v6h4l5 5zm4 5a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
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
  rect([-179,12,15,2],'#af846d')
  rect([191,186,10,23],'#c98452')
  rect([-33,59,2,2],'#aa2831')
  rect([-45,59,2,2],'#a96940')
  for(const x of [-179,-111,-177]){
    const z=x===-177?77:-8
    for(const j of [0,x===-177?44:40])rect([x,z+j,53,18],'#e1b16b')
    rect([x+(z<0?24:-24),z+21,5,41],'#e1b16b')
  }
  for(const x of [90,148])for(const z of [126,153,213,240])rect([x,z,47,14],'#d9a68a')
  for(const [x,z] of hoops){
    rect([x,z,18,31],'#db9578');rect([x,z,15,28],'#75b9ac');rect([x,z,15,1],'#fffde9')
  }
  c.beginPath();c.roundRect(-137,244,78,166,39);c.fillStyle='#cf7957';c.fill()
  c.beginPath();c.roundRect(-126,255,56,144,28);c.fillStyle='#82b475';c.fill()
  const arrow=(c,x,y,yaw,r=1)=>{
    c.save();c.translate(x,y);c.scale(r,r);c.rotate(-yaw)
    c.fillStyle='#194fdf';c.lineWidth=2.7;c.strokeStyle='#fff'
    c.beginPath();c.moveTo(0,-16);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);c.closePath();c.stroke();c.fill();c.restore()
  }
  const ctx=$('plan').getContext('2d'),m=$('mini').getContext('2d')
  const num=i=>(i+1+'').padStart(2,'0')
  stops.forEach(([name],i)=>{
    let b=document.createElement('button');b.innerHTML='<b>'+num(i)+'</b>'+name;b.onclick=()=>go(i);$('stops').append(b)
  })
  $('plan').onclick=e=>{
    const r=e.currentTarget.getBoundingClientRect()
    const s=Math.min(r.width/530,r.height/480)
    const x=(e.clientX-r.left-r.width/2)/s+5,z=(e.clientY-r.top-r.height/2)/s+188
    let best=24,index=-1
    stops.forEach(([,a,b],i)=>{const d=Math.hypot(x-a,z-b);if(d<best){index=i;best=d}})
    if(index>=0)go(index)
  }
  let prev=0
  return (pos,yaw,force=false)=>{
    if(!force&&performance.now()-prev<85)return
    prev=performance.now()
    const {x,z}=pos
    let best=1e5,name=''
    stops.forEach(([n,a,b])=>{const d=Math.hypot(x-a,z-b);if(d<best){name=n;best=d}})
    if(z>243&&x< -49)name='田径运动场'
    else if(z>106&&z<262&&x>-33&&x<51)name='篮球场'
    else if(z>105&&z<260&&x>61&&x<179)name='宿舍区'
    else if(z>18&&Math.abs(x+39)<6)name='清华路'
    else if(x< -51&&z>45&&z<59)name='兴学西路'
    else if(z>91&&z<107&&x>34)name='兴学东路'
    else if(best>81)name='高州二中'
    $('where').textContent=name
    m.fillStyle='#cee1bc';m.fillRect(0,0,264,264);m.drawImage(map,2*(260+x)-132,2*(z+52)-132,264,264,0,0,264,264)
    const point=goal()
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
      for(const [i,[n,px,pz]] of stops.entries()){
        ctx.beginPath();ctx.arc(px,pz,12,0,2*Math.PI);ctx.fillStyle='#1c5348';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
        ctx.fillStyle='white';ctx.fillText(num(i),px,pz+1)
      }
      for(const [n,u,v] of [['教学区',-137,-30],['⑤庭院',-175,13],['树人广场',-39,68],['综合楼',0,76],['宿舍区',123,264],['饭堂',218,185],['田径场',-98,322],['篮球场',10,184],['德洋楼',-102,122],['桃李园',-9,301],['正门',5,2]]){
        ctx.strokeStyle='#f7ffed';ctx.lineWidth=2.4;ctx.strokeText(n,u,v);ctx.fillStyle='#18443b';ctx.fillText(n,u,v)
      }
      if(point)flag(ctx,point[0],point[1],8)
      arrow(ctx,x,z,yaw);ctx.restore()
    }
  }
}
