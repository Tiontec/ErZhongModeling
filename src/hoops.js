import * as T from 'three'
import {shootingCourt,shotTarget,poleOffset,boardReach} from './courts.js'
import './hoops.css'

// The basket at the north end of the court reached by map stop 06.
// Positions are in campus metres, matching the ring and board in campus.js.
const [cx,cz]=shootingCourt
const rim=new T.Vector3(...shotTarget),board=cz-poleOffset+boardReach+.04
const radius=.122,ringRadius=.225,gravity=9.81,step=1/240
const clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep
const count=5,recordKey='erzhong.five-shots.v1'

// Pebbled leather and inset channels in spherical coordinates. Generated once
// on the first visit so this game doesn't affect startup or the campus export.
function leather(){
  const canvas=document.createElement('canvas'),w=768,h=w/2
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d'),image=c.createImageData(w,h),pixels=image.data
  for(let j=0,k=0;j<h;j++){
    const angle=(.5-j/h)*Math.PI,y=Math.sin(angle),r=Math.cos(angle)
    for(let i=0;i<w;i++){
      const x=r*Math.cos(2*Math.PI*i/w),z=r*Math.sin(2*Math.PI*i/w)
      const distance=Math.min(Math.abs(y),Math.abs(x),Math.abs(Math.abs(z)-.32-.53*x*x))
      const pebble=Math.cos(i*2.4+Math.sin(j*3.5))*Math.cos(j*2.05)
      const light=.99+.15*pebble
      const stripe=smooth(distance,.008,.019)
      const tint=light*(.73+.27*smooth(distance,.01,.036))
      pixels[k++]=27+212*tint*stripe
      pixels[k++]=23+89*tint*stripe
      pixels[k++]=20+20*tint*stripe
      pixels[k++]=255
    }
  }
  c.putImageData(image,0,0)
  c.textAlign='center';c.fillStyle='#381f15'
  c.font='bold 25px sans-serif';c.fillText('竹 影',w*.17,h*.37)
  c.font='bold 11px sans-serif';c.fillText('1 9 0 5',w*.17,h*.41)
  const texture=new T.CanvasTexture(canvas)
  texture.wrapS=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace
  return texture
}

function makeBall(){
  const ball=new T.Mesh(new T.SphereGeometry(radius,40,28),
    new T.MeshStandardMaterial({map:leather(),roughness:.76}))
  ball.name='五球挑战 · 篮球'
  ball.castShadow=ball.receiveShadow=true
  return ball
}

// A knotted sleeve around the existing nine vertical strands of this rim.
// Its top stays pinned to the hoop when the ball pulls down the loose end.
function makeNet(){
  const canvas=document.createElement('canvas')
  canvas.width=864;canvas.height=256
  const c=canvas.getContext('2d')
  c.strokeStyle='#fffaf0';c.lineWidth=4
  c.beginPath()
  for(let i=-3;i<13;i++){
    c.moveTo(i*96,0);c.lineTo(i*96+288,256)
    c.moveTo(i*96,0);c.lineTo(i*96-288,256)
  }
  c.stroke()
  const net=new T.Mesh(new T.CylinderGeometry(.211,.144,.366,36,1,true).translate(0,-.183,0),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.86}))
  net.position.copy(rim)
  net.name='五球挑战 · 球网'
  return net
}

// Fixed-step swept flight, independent of display rate. Reflect only the
// inward normal velocity to allow rattles, banks, and second-chance scores.
function shot(ball,power,goal,band,sound){
  const p=ball.position,duration=1.21+(power-goal)*.16
  const delta=power-goal
  const error=delta*(.046/band+4.3*delta*delta)
  const v=new T.Vector3((rim.x-p.x)/duration,
    (rim.y-p.y)/duration+gravity*duration*.5,
    (rim.z-p.z-error)/duration)
  const normal=new T.Vector3()
  let hit=false,ground=false,touched=false,bank=false,elapsed=0,lastSound=-1
  function contact(x,y,z,r,restitution){
    normal.set(p.x-x,p.y-y,p.z-z)
    const dist=normal.length()
    if(dist>=r||dist<1e-8)return
    normal.multiplyScalar(1/dist)
    p.addScaledVector(normal,r-dist)
    const inward=v.dot(normal)
    if(inward>=0)return
    v.addScaledVector(normal,-(1+restitution)*inward)
    if(elapsed-lastSound>.085&&inward<-.38){
      sound.bounce?.(clamp(-inward/6,.25,1))
      lastSound=elapsed
    }
    return true
  }
  function integrate(){
    elapsed+=step
    const last=p.y
    p.addScaledVector(v,step)
    p.y-=gravity*step*step*.5
    v.y-=gravity*step
    if(Math.abs(p.y-rim.y)<.16&&!hit){
      const dx=p.x-rim.x,dz=p.z-rim.z
      const len=Math.hypot(dx,dz)
      if(len>1e-6&&contact(rim.x+ringRadius*dx/len,rim.y,rim.z+ringRadius*dz/len,radius+.019,.55))touched=true
      if(last>=rim.y&&p.y<rim.y&&len<ringRadius-radius&&!ground){
        sound.net?.()
        hit=true
        v.x*=.45;v.z*=.25;v.y*=.63
      }
    }
    if(p.z<board+radius&&p.z>board-.08){
      if(contact(clamp(p.x,cx-.915,cx+.915),clamp(p.y,2.92,4.06),board,radius,.64))bank=true
    }
    if(p.y<radius+.014){
      contact(p.x,.014,p.z,radius,.65)
      ground=true
    }
    ball.rotation.x+=step*8
  }
  return {integrate,get hit(){return hit},get landed(){return ground||elapsed>2.6},
    get label(){
      if(hit)return bank?'擦板入筐':touched?'颠进去了':'空心命中'
      if(touched)return '弹框而出'
      return delta>0?'力道大了':'力道小了'
    }}
}

const symbol=`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><circle cx="16" cy="16" r="14"/><path d="M2 16H30M16 2V30M6 6Q19 16 6 26M26 6Q13 16 26 26"/></svg>`
function controls(){
  const root=document.createElement('section')
  root.id='fiveShots';root.hidden=true
  root.setAttribute('aria-label','篮球场五球挑战')
  root.innerHTML=`
    <div class="hoopHeader">
      <strong>${symbol}五球挑战</strong>
      <div id="hoopAttempts" aria-label="投篮记录">${'<i></i>'.repeat(count)}</div>
      <button id="hoopLeave" aria-label="退出投篮">退出</button>
    </div>
    <div id="hoopFeedback" role="status"></div>
    <div id="hoopTools">
      <div id="hoopPower">
        <div class="hoopTrack"><i id="hoopBand"></i><i id="hoopNeedle"></i></div>
        <span id="hoopHint"></span>
      </div>
      <button id="hoopShoot" aria-label="按住蓄力，松开投篮">${symbol}<b>投篮</b></button>
    </div>
    <section id="hoopFinish" hidden>
      <small>篮球场　·　五球挑战</small>
      <h2></h2><p></p>
      <div><button id="hoopDone">返回球场</button><button id="hoopAgain">再来一局</button></div>
    </section>`
  document.body.append(root)
  return root
}

export function createHoops({scene,camera,walker,onExit,audio={}}){
  const root=controls(),el=id=>root.querySelector('#hoop'+id)
  const attempts=el('Attempts'),hint=el('Hint'),shoot=el('Shoot'),needle=el('Needle'),band=el('Band')
  const message=el('Feedback'),finish=el('Finish')
  let ball,net,events,prior,mode='',power=0,goal=0,width=0,n=0,score=0,held=null
  let charge=0,time=0,flight=null,carry=0,judged=false
  const aim=new T.Vector3(),track=new T.Vector3()
  function prepare(){
    mode='ready';judged=false;held=null;power=charge=carry=time=0;flight=null
    goal=[.63,.49,.71,.54,.68][n]+(Math.random()-.5)*.08
    width=.10-.009*n
    band.style.left=(goal-width)*100+'%'
    band.style.width=width*200+'%'
    needle.style.left='0%'
    attempts.children[n].className='up'
    hint.textContent=matchMedia('(pointer:coarse)').matches?'按住投篮，在绿色区松开':'按住空格，在绿色区松开'
    message.hidden=true;el('Tools').hidden=false
    net.scale.y=1
    shoot.classList.remove('hold')
    ball.rotation.set(.18,.76,-.27)
    pose()
  }
  function pose(){
    const playing=mode==='flight'||mode==='finish'
    const age=playing?time:0
    const follow=smooth(age,.05,1.4)*(1-smooth(age,2.05,2.72))
    // Vary the approach within the painted free-throw circle.
    const offset=[0,-.73,.72,-1.08,0][n]
    camera.position.set(cx+offset+follow*1.08,1.58+follow*.44,cz-8.18-follow*2.3)
    if(!playing){
      const hand=Math.min(.18,.094*camera.aspect)
      ball.position.set(cx+offset*.81+hand,1.614+power*.16+.009*Math.sin(time*4),cz-9.19)
      ball.rotation.z=-.27+power*.44
    }else if(flight.hit){
      const pull=Math.max(0,age-1.21)
      net.scale.y=1+.33*Math.sin(pull*19)*Math.exp(-pull*5)
    }
    const compact=camera.aspect<.95
    const fov=(compact?58:49)-follow*5
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    aim.copy(rim);aim.y-=.64*(1-follow)
    aim.sub(camera.position).normalize()
    if(playing){
      track.copy(ball.position).sub(camera.position).normalize()
      const factor=.61*smooth(age,.02,.23)*(1-smooth(age,.83,1.35))
      aim.lerp(track,factor)
    }
    camera.lookAt(aim.add(camera.position))
  }
  function judge(){
    if(judged)return
    judged=true
    if(flight.hit)score++
    attempts.children[n].className=flight.hit?'made':'miss'
    attempts.children[n].textContent=flight.hit?'✓':'×'
    message.textContent=flight.label+'　'+score+' / '+(n+1)
    message.classList.toggle('made',flight.hit)
    message.hidden=false
  }
  function end(){
    mode='finish';message.hidden=true;finish.hidden=false
    el('Leave').hidden=true;ball.visible=false
    let best=score
    try{
      best=Math.max(score,clamp(Number(localStorage.getItem(recordKey))||0,0,count))
      localStorage.setItem(recordKey,String(best))
    }catch{}
    finish.querySelector('h2').textContent=score===count?'五投全中！':'命中 '+score+' / '+count
    finish.querySelector('p').textContent='个人最佳　'+best+' / '+count
  }
  function update(dt){
    if(!mode||mode==='finish')return
    time+=dt
    if(mode==='charge'){
      charge+=Math.min(dt,.085)*(.8+n*.055)
      power=1-Math.abs(1-charge%2)
      needle.style.left=(100*power)+'%'
    }
    if(mode==='flight'){
      carry+=dt
      while(carry>=step){flight.integrate();carry-=step}
      if(flight.hit||flight.landed)judge()
      if(time>2.72&&judged){
        if(n===count-1)return end()
        n++;prepare();return
      }
    }
    pose()
  }
  function press(id){
    if(mode!=='ready')return
    held=id;mode='charge'
    shoot.classList.add('hold')
    hint.textContent='绿色区松开'
  }
  function release(id){
    if(held!==id||mode!=='charge')return
    held=null
    mode='flight';time=0
    el('Tools').hidden=true
    flight=shot(ball,power,goal,width,audio)
  }
  function cancel(){
    if(mode!=='charge')return
    prepare()
  }
  function stop(){
    if(!mode)return
    events.abort()
    root.hidden=true;mode='';held=null;flight=null
    ball.visible=net.visible=false
    walker.root.visible=prior.avatar
    camera.position.copy(prior.position);camera.quaternion.copy(prior.rotation)
    camera.fov=prior.fov;camera.updateProjectionMatrix()
    prior=null
  }
  function leave(replay=false){
    if(!mode)return
    const result={score,completed:mode==='finish',replay}
    stop()
    onExit(result)
  }
  function start(){
    if(mode)stop()
    if(!ball){ball=makeBall();net=makeNet();scene.add(ball,net)}
    prior={avatar:walker.root.visible,position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov}
    walker.root.visible=false
    ball.visible=net.visible=true
    n=score=0
    root.hidden=false;finish.hidden=true;el('Leave').hidden=false
    for(const item of attempts.children){item.textContent='';item.className=''}
    events=new AbortController()
    const bind=(target,event,callback)=>target.addEventListener(event,callback,{signal:events.signal})
    bind(el('Leave'),'click',()=>leave())
    bind(el('Done'),'click',()=>leave())
    bind(el('Again'),'click',()=>leave(true))
    bind(shoot,'pointerdown',e=>{
      if(e.button!==0||mode!=='ready')return
      e.preventDefault()
      shoot.setPointerCapture(e.pointerId)
      press(e.pointerId)
    })
    bind(shoot,'pointerup',e=>release(e.pointerId))
    bind(shoot,'lostpointercapture',e=>{if(held===e.pointerId)cancel()})
    bind(window,'blur',cancel)
    bind(document,'visibilitychange',()=>{if(document.hidden)cancel()})
    bind(window,'keydown',e=>{
      if(e.code==='Escape'){e.preventDefault();leave();return}
      if(e.code!=='Space'||mode==='finish'||e.metaKey||e.altKey||e.ctrlKey)return
      e.preventDefault()
      if(!e.repeat)press('Space')
    })
    bind(window,'keyup',e=>{if(e.code==='Space')release('Space')})
    prepare()
  }
  return {start,stop,update,get active(){return !!mode}}
}
