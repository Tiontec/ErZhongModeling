import {viewport} from './landscape.js'
import {$,toast,icon} from './ui.js'
import './touch.css'

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))

function sprintReach(center,scale,safeTop){
  const target=viewport.width>=viewport.height?Math.max(safeTop+97,viewport.height/4):center-184*scale
  return clamp((center-target)/scale,108,(center-safeTop)/scale-24)
}

// The speed and the lock target are both relative to the rendered stick,
// including any scale chosen by the player.
export function createStick(state,action){
  const el=$('stick'),knob=el.firstElementChild
  let pointer=null,reach=160,originX,originY,scale
  const latch=document.createElement('button')
  latch.id='sprintLock'
  latch.hidden=true
  latch.innerHTML=icon('run')+'<span></span>'
  el.append(latch)
  function show(ready,locked=false){
    state.sprinting=locked
    state.runLocked=locked
    latch.hidden=!ready
    el.classList.toggle('auto-run',locked)
    const hint=locked?'解除疾跑':'锁定疾跑'
    if(latch.ariaLabel!==hint){
      latch.ariaLabel=hint
      latch.lastChild.textContent=hint
      latch.setAttribute('aria-pressed',String(locked))
    }
  }
  function point(x,y){
    state.joyX=x;state.joyY=y
    knob.style.transform='translate('+40*x+'px,'+40*y+'px)'
  }
  function reset(){
    pointer=null
    show(false)
    point(0,0)
  }
  function lock(){
    show(true,true)
    point(0,-1)
  }
  function drag(e){
    if(pointer!==e.pointerId||state.runLocked)return
    const p=viewport.point(e)
    const x=(p.x-originX)*scale
    const y=(p.y-originY)*scale
    const len=Math.hypot(x,y)
    const magnitude=clamp((len-3)/37,0,1)
    const slope=magnitude/Math.max(len,.01)
    point(x*slope,y*slope)
    const forward=!action('isDriving')&&!action('isFlying')&&y<-43&&-y/len>.77
    // Test a swept target to accommodate flicks that skip over the badge.
    if(forward&&-y>=reach-22.5&&Math.abs(x)<=34)return lock()
    show(forward)
  }
  latch.onpointerdown=e=>{e.stopPropagation();if(state.runLocked)reset();else lock()}
  latch.onclick=e=>{if(!e.detail){if(state.runLocked)reset();else lock()}}
  el.onpointerdown=e=>{
    if(pointer!==null)return
    reset();pointer=e.pointerId;el.setPointerCapture(pointer)
    // Use the same coordinates for the visible target and its swept hit area.
    const r=viewport.rect(el)
    originX=r.left+r.width/2;originY=r.top+r.height/2;scale=116/r.width
    const safeTop=viewport.rect($('touchScreen')).top
    reach=sprintReach(originY,1/scale,safeTop)
    el.style.setProperty('--reach',reach+'px')
    drag(e)
  }
  el.onpointermove=drag
  el.onlostpointercapture=e=>{
    if(e.pointerId!==pointer)return
    if(!state.runLocked)reset()
    pointer=null
  }
  el.onpointercancel=e=>{if(pointer===e.pointerId)reset()}
  reset()
  return {reset}
}

const buttons={
  stick:['摇杆',116,116],dash:['疾跑',54,54],jump:['跳跃',64,64],
  pov:['视角',40,40],photo:['拍照',40,40],jobs:['任务',66,38],
  board:['滑板',56,38],bag:['背包',42,42],use:['互动',52,52],
  fire:['射击',60,60],punch:['挥拳',50,50],
}
const keys=Object.keys(buttons)
const storageKey='erzhong.touch.v1'
function read(){
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey))
    const result={wide:{},tall:{}}
    for(const orientation in result)for(const key of keys){
      const entry=saved?.[orientation]?.[key]
      if(Array.isArray(entry)&&entry.length===3&&entry.every(Number.isFinite))result[orientation][key]=entry
    }
    return result
  }catch{return {wide:{},tall:{}}}
}

// Store normalised centres in the safe rectangle. Untouched controls keep
// their edge anchors even when the browser toolbar changes the viewport.
export function touchEditor(action){
  const media=matchMedia('(pointer:coarse), (max-width:840px)')
  const screen=document.createElement('div')
  screen.id='touchScreen'
  document.body.append(screen)
  const editor=document.createElement('section')
  editor.id='touchEditor'
  editor.hidden=true
  editor.role='dialog'
  editor.setAttribute('aria-modal','true')
  editor.ariaLabel='自定义手机键位'
  editor.innerHTML=`<div id="touchKeys"></div>
  <div id="touchTools">
    <div id="touchHandle"><strong id="touchOrientation"></strong><span>拖动按键</span><button id="touchCancel" aria-label="取消编辑">${icon('close')}</button></div>
    <label for="touchScale"><span id="touchSelected"></span><input type="range" min="75" max="155" step="5" id="touchScale"><output id="touchPercent"></output></label>
    <div class="touchChoices"><button id="touchReset">恢复默认</button><button id="touchUndo">撤销</button><button id="touchSave">保存</button></div>
  </div>`
  document.body.append(editor)
  const tools=$('touchTools'),slider=$('touchScale')
  const ghosts={}
  for(const key of keys){
    const ghost=document.createElement('button')
    ghost.textContent=buttons[key][0]
    ghost.ariaLabel='调整'+buttons[key][0]
    ghost.id='move-'+key
    ghost.className='touchKey'
    ghost.onclick=()=>choose(key)
    $('touchKeys').append(ghost)
    ghosts[key]=ghost
    $(key)?.classList.add('positionable')
  }
  let saved=read(),draft=null,selected='stick',rect,orientation,defaults
  const history={wide:[],tall:[]}
  function measure(){
    rect=viewport.rect(screen)
    const {width:w,height:h}=rect
    orientation=w>=h?'wide':'tall'
    const compact=w<385?.85:1
    const pad=h<340?10:14
    const gap=compact*46
    const right=w-pad
    defaults={
      jobs:[right-149,68,1],board:[right-81,68,1],bag:[right-24,68,1],
      photo:w>530?[right-256,68,1]:[right-20,h-317,1],
      pov:w>530?[right-210,68,1]:[right-20,h-268,1],
      stick:[pad+compact*(w>520?83:66),h-compact*89,compact],
      jump:[right-compact*38,h-compact*82,compact],
      dash:[right-compact*107,h-compact*38,compact],
      use:[right-compact*126,h-compact*117,compact],
      fire:[right-compact*42,h-compact*162,compact],
      punch:w>530?[right-194,h-71,1]:[right-compact*113,h-compact*190,compact]
    }
    if(w<=530&&h<440){
      defaults.photo=[right-24,h-225,.9]
      defaults.pov=[right-24-gap,h-225,.9]
    }
  }
  function fit(key,x,y,scale){
    const [,w,h]=buttons[key]
    scale=clamp(scale,.75,1.55)
    const a=w*scale/2+4,b=h*scale/2+4,head=key==='stick'?scale*81:0
    x=clamp(x,a,rect.width-a)
    y=clamp(y,b+head,rect.height-b)
    // Leave the map and the settings button reachable in every layout.
    if(x-a<95&&y-b<90)y=b+90
    if(x+a>rect.width-260&&y-b<43)y=b+43
    return [x,y,scale]
  }
  function position(key){
    const value=(draft||saved)[orientation][key]
    if(!value)return fit(key,...defaults[key])
    const [x,y,s]=value
    return fit(key,x*rect.width,y*rect.height,s)
  }
  function draw(key){
    const [x,y,s]=position(key)
    const [,w,h]=buttons[key]
    for(const node of [$(key),ghosts[key]])if(node){
      node.style.setProperty('--cx',rect.left+x+'px')
      node.style.setProperty('--cy',rect.top+y+'px')
      node.style.setProperty('--cw',w+'px')
      node.style.setProperty('--ch',h+'px')
      node.style.setProperty('--cs',s)
      if(key==='stick')node.style.setProperty('--reach',sprintReach(rect.top+y,s,rect.top)+'px')
    }
    if(selected===key){
      slider.value=Math.round(s*100)
      $('touchPercent').value=slider.value+'%'
    }
  }
  function choose(key){
    selected=key
    for(const id in ghosts)ghosts[id].setAttribute('aria-pressed',String(id===key))
    $('touchSelected').textContent=buttons[key][0]
    draw(key)
  }
  function refresh(){
    measure()
    for(const key of keys)draw(key)
    $('touchOrientation').textContent=orientation==='wide'?'横屏键位':'竖屏键位'
    $('touchUndo').disabled=!history[orientation].length
  }
  function record(){
    const items=history[orientation]
    items.push({...draft[orientation]})
    if(items.length>50)items.shift()
    $('touchUndo').disabled=false
  }
  function change(key,x,y,s){
    const [px,py,scale]=fit(key,x,y,s)
    draft[orientation][key]=[px/rect.width,py/rect.height,scale]
    draw(key)
  }
  function locateTools(x,y){
    const dx=tools.offsetWidth/2,dy=tools.offsetHeight/2
    tools.style.left=rect.left+clamp(x,dx+3,rect.width-dx-3)+'px'
    tools.style.top=rect.top+clamp(y,dy+3,rect.height-dy-3)+'px'
  }
  function centreTools(){
    locateTools(rect.width/2,rect.height*(orientation==='wide'?.51:.38))
  }
  function setupDrag(node,key){
    let active=null
    node.onpointerdown=e=>{
      if(active||e.target.closest('#touchCancel'))return
      if(key)choose(key)
      const bounds=viewport.rect(key?node:tools),p=viewport.point(e)
      active={id:e.pointerId,offsetX:p.x-bounds.left-bounds.width/2,
        offsetY:p.y-bounds.top-bounds.height/2,dir:orientation,start:true}
      node.setPointerCapture(e.pointerId)
    }
    node.onpointermove=e=>{
      if(!active||active.id!==e.pointerId||orientation!==active.dir)return
      const p=viewport.point(e)
      const x=p.x-rect.left-active.offsetX,y=p.y-rect.top-active.offsetY
      if(key){
        if(active.start){record();active.start=false}
        change(key,x,y,position(key)[2])
      }else locateTools(x,y)
    }
    node.onlostpointercapture=()=>{active=null}
  }
  for(const key of keys)setupDrag(ghosts[key],key)
  setupDrag($('touchHandle'))
  slider.onpointerdown=record
  slider.onkeydown=e=>{if(e.key.startsWith('Arrow'))record()}
  slider.oninput=()=>{
    const [x,y]=position(selected)
    change(selected,x,y,Number(slider.value)/100)
  }
  $('touchReset').onclick=()=>{record();draft[orientation]={};refresh()}
  $('touchUndo').onclick=()=>{
    const last=history[orientation].pop()
    if(last)draft[orientation]=last
    refresh()
  }
  function finish(save){
    if(!draft)return
    if(save){
      saved=draft
      try{localStorage.setItem(storageKey,JSON.stringify(saved));toast('键位已保存')}
      catch{toast('键位仅在本次游戏中生效')}
    }
    draft=null
    editor.hidden=true
    document.body.classList.remove('editingTouch')
    refresh()
    action('close')
  }
  $('touchCancel').onclick=()=>finish(false)
  $('touchSave').onclick=()=>finish(true)
  if($('editControls'))$('editControls').onclick=()=>{
    draft={wide:{...saved.wide},tall:{...saved.tall}}
    history.wide.length=history.tall.length=0
    document.body.classList.add('editingTouch')
    editor.hidden=false
    refresh()
    choose('stick')
    centreTools()
    $('touchSave').focus({preventScroll:true})
  }
  function resize(){
    refresh()
    if(draft)centreTools()
  }
  window.addEventListener('resize',resize)
  media.addEventListener?.('change',resize)
  refresh()
  return {resize,get editing(){return !!draft},cancel:()=>finish(false)}
}
