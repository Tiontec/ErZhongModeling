import {landscapeControls,viewport} from './landscape.js'
import {$,icon,toast} from './ui.js'
import {createStick,touchEditor} from './touch.js'
import {spawn} from './motion.js'
import {MathUtils as M} from 'three'
export function controls(canvas,action){
  const held=new Set(),state={...spawn,zoom:4.25,fov:58,jump:false,joyX:0,joyY:0,fire:false}
  const keyMap={KeyT:'car',KeyI:'bag',KeyC:'life',KeyB:'board',KeyJ:'jobs',KeyF:'air',KeyM:'map',KeyH:'help',KeyV:'pov',KeyP:'photo',KeyR:'reset',KeyN:'contacts'}
  const sensitivity=$('sensitivity')
  let gain=1
  sensitivity.oninput=()=>{
    gain=Number(sensitivity.value)/100
    $('sensitivityValue').textContent=sensitivity.value+'%'
  }
  function rotate(dx,dy){
    state.yaw-=dx*gain;state.pitch=M.clamp(state.pitch-dy*gain,-1.524,1.26)
  }
  window.addEventListener('keydown',e=>{
    if(action('inScene')||e.isComposing)return
    if(layout.editing){if(e.code==='Escape')layout.cancel();return}
    if(e.code==='Escape'){action('close');return}
    if(e.ctrlKey||e.metaKey||e.target.matches?.('select,input,summary'))return
    // Let Alt work both before and after a flight key, without stealing
    // unrelated browser shortcuts or enabling shortcuts behind a panel.
    if(e.altKey){
      if(action('isFlying')&&$('over').hidden&&/^(AltLeft|AltRight|Key[WASDQE])$/.test(e.code)){
        held.add(e.code);e.preventDefault()
      }
      return
    }
    if(e.code==='KeyE'&&!action('isFlying')){
      if(!e.repeat&&$('over').hidden&&!action('use'))action('talk')
      return
    }
    if(e.code==='KeyQ'&&action('canPlay')){if(!e.repeat)action('punch');return}
    if(e.code==='KeyG'&&action('canPlay')){if(!e.repeat)startFire('KeyG');return}
    if(state.runLocked&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))stick.reset()
    if(!e.repeat&&keyMap[e.code]){action(keyMap[e.code]);e.preventDefault();return}
    if(!$('over').hidden)return
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)state.jump=true}
    held.add(e.code)
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  let drag=null,startX=0,startY=0,x=0,y=0,moved=false
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement!==canvas)return
    if(viewport.rotated)rotate(e.movementY*.0025,-e.movementX*.0025)
    else rotate(e.movementX*.0025,e.movementY*.0025)
  })
  canvas.onpointerdown=e=>{
    if(action('inScene')||document.pointerLockElement||drag!==null)return
    const p=viewport.point(e)
    canvas.setPointerCapture(e.pointerId);drag=e.pointerId;startX=x=p.x;startY=y=p.y;moved=false
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag)return
    const p=viewport.point(e)
    const r=e.pointerType==='touch'?2.7/Math.min(viewport.width,viewport.height):.0044
    if(Math.hypot(p.x-startX,p.y-startY)>4)moved=true
    rotate((p.x-x)*r,(p.y-y)*r)
    x=p.x;y=p.y
  }
  canvas.onpointerup=e=>{
    if(e.pointerId!==drag)return
    drag=null
    if(!moved&&e.pointerType==='mouse'&&canvas.requestPointerLock){
      try{canvas.requestPointerLock()?.catch(()=>toast('请拖动画面转向'))}catch{}
    }
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onwheel=e=>{
    if(action('inScene'))return
    if(action('isFlying'))state.fov=M.clamp(state.fov+e.deltaY*.024,22,84)
    else state.zoom=M.clamp(state.zoom+e.deltaY*.004,2.25,7)
    e.preventDefault()
  }
  const stick=createStick(state,action)
  let shotPending=false
  function startFire(key){
    held.add(key)
    // Deliver even a tap shorter than a single render frame.
    shotPending=true
  }
  document.addEventListener('mousedown',e=>{
    if(e.button===0&&document.pointerLockElement===canvas&&action('canPlay'))startFire('primary')
  })
  document.addEventListener('mouseup',e=>{if(e.button===0)held.delete('primary')})
  document.addEventListener('pointerlockchange',()=>held.delete('primary'))
  const fire=$('fire')
  fire.onpointerdown=e=>{
    if(!action('canPlay'))return
    fire.setPointerCapture(e.pointerId)
    fire.classList.add('on')
    startFire('fire')
  }
  fire.onlostpointercapture=()=>{fire.classList.remove('on');held.delete('fire')}
  for(const name of ['dash','jump']){
    const b=$(name)
    b.onpointerdown=e=>{
      b.setPointerCapture(e.pointerId);held.add(name);b.classList.add('on')
      if(name==='jump'&&!action('isFlying'))state.jump=true
    }
    b.onlostpointercapture=()=>{b.classList.remove('on');held.delete(name)}
  }
  function clear(){
    held.clear();stick.reset();state.jump=false;drag=null
    state.fire=shotPending=false
    for(const id of ['fire','dash','jump'])$(id).classList.remove('on')
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
  window.addEventListener('resize',clear)
  window.addEventListener('blur',clear)
  const down=(...keys)=>keys.some(k=>held.has(k))
  const poll=dt=>{
    state.fire=(shotPending||down('fire','KeyG','primary'))&&!!action('canPlay')
    shotPending=false
    rotate(dt*1.88*(down('ArrowRight')-down('ArrowLeft')),dt*1.28*(down('ArrowDown')-down('ArrowUp')))
    let mx=down('KeyD')-down('KeyA')+state.joyX,mz=down('KeyW')-down('KeyS')-state.joyY
    const n=Math.max(1,Math.hypot(mx,mz)),a=state.yaw
    const flying=action('isFlying'),fast=down('ShiftLeft','ShiftRight')||(!flying&&(down('dash')||state.sprinting))
    state.steer=M.clamp(mx,-1,1)
    state.throttle=down('jump')?1:M.clamp(mz,-1,1)
    state.braking=down('Space','dash')
    const slow=down('AltLeft','AltRight')
    const speed=(flying?(slow?13:96):(fast?4.7:1.85))/n
    return [(mx*Math.cos(a)-mz*Math.sin(a))*speed,(down('KeyE','Space','jump')-down('KeyQ','dash'))*(slow?9:58),(-mx*Math.sin(a)-mz*Math.cos(a))*speed]
  }
  function mode(flying){
    $('air').classList.toggle('active',flying);$('walk').classList.toggle('active',!flying)
    $('telemetry').hidden=!flying;$('pov').hidden=flying
    $('jump').innerHTML=icon(flying?'up':'jump');$('dash').innerHTML=icon(flying?'down':'run')
    $('jump').ariaLabel=flying?'上升':'跳跃';$('dash').ariaLabel=flying?'下降':'奔跑'
    $('guide').children[3].innerHTML=flying?'<kbd>Q / E</kbd> 升降':'<kbd>空格</kbd> 跳跃'
    $('guide').children[2].innerHTML=flying?'<kbd>Alt</kbd> 慢飞':'<kbd>Shift</kbd> 奔跑'
    clear()
  }
  for(const b of document.querySelectorAll('button:not(#jump,#dash,#fire,#sprintLock,#stops button)')){
    b.onclick=()=>{b.blur();action(b.id||'close')}
  }
  // Mobile browsers can suppress the synthetic click immediately after a
  // swipe. Commit genuine taps on release and cancel their delayed click.
  const taps=new Map()
  document.addEventListener('touchstart',e=>{
    for(const t of e.changedTouches){
      const b=t.target.closest?.('button:not(#jump,#dash,#fire,#sprintLock,.touchKey)')
      if(b)taps.set(t.identifier,{b,x:t.clientX,y:t.clientY})
    }
  },{passive:true})
  document.addEventListener('touchcancel',e=>{
    for(const t of e.changedTouches)taps.delete(t.identifier)
  },{passive:true})
  document.addEventListener('touchend',e=>{
    for(const t of e.changedTouches){
      const tap=taps.get(t.identifier)
      taps.delete(t.identifier)
      if(!tap||!e.cancelable||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>12)continue
      if(tap.b.contains(document.elementFromPoint(t.clientX,t.clientY))){
        e.preventDefault()
        tap.b.click()
      }
    }
  },{passive:false})
  landscapeControls()
  const layout=touchEditor(action)
  $('over').onclick=e=>{if(e.target===$('over'))action('close')}
  return {state,poll,mode,clear,fit:layout.resize}
}
