import {createFireworks,site} from './fireworks.js'
import {midnight,end,timeLeft,phaseAt} from './newYear.js'
import {$} from './ui.js'
import './newYear.css'

// The public calendar never reads the preview clock. The fixed camera is an
// optional spectator view: neither the player nor their drone is teleported.
export function festival({scene,camera,renderer,audio,input,panel,photo}){
  const banner=$('newYearBanner'),screen=$('skyView'),count=$('skyCount'),sound=$('skySound')
  const test=$('skyTest'),exit=$('skyExit'),replay=$('skyReplay')
  let mode='',now=Date.now(),start=0,angle=0,lastSecond=-1,phase='',show
  let anchor=0,showingRibbon=false
  const seconds=()=>mode==='test'?(performance.now()-start)*.001:(now-midnight)*.001
  function syncSound(){
    sound.innerHTML=$('sound').innerHTML
    sound.setAttribute('aria-pressed',$('sound').getAttribute('aria-pressed'))
    sound.ariaLabel=$('sound').ariaLabel
  }
  function leave(){
    if(!mode)return
    mode=''
    screen.hidden=true
    $('hud').hidden=false
    input.clear()
    audio.update(0,0,0)
    lastSecond=-1
  }
  function enter(preview){
    if(mode)return
    panel('close')
    mode=preview?'test':'watch'
    angle=0
    anchor=performance.now()
    start=anchor
    screen.hidden=false
    $('hud').hidden=true
    replay.hidden=!preview
    exit.lastElementChild.textContent=preview?'退出测试':'返回校园'
    exit.focus({preventScroll:true})
    syncSound()
    audio.update(0,0,0)
    lastSecond=-1
    tick()
  }
  function tick(){
    now=Date.now()
    const second=Math.floor(now/1000)
    if(second!==lastSecond){
      const previous=phase
      phase=phaseAt(now)
      if(mode==='watch'&&(phase==='early'||phase==='ended'))leave()
      if(mode==='test'&&phase==='live'&&previous==='countdown'){
        mode='watch';replay.hidden=true;exit.lastElementChild.textContent='返回校园'
      }
      lastSecond=second
      const live=phase==='live',ended=phase==='ended'
      banner.hidden=phase==='early'||ended
      if(showingRibbon!==!banner.hidden){
        showingRibbon=!banner.hidden
        document.body.classList.toggle('yearRibbon',showingRibbon)
        input.fit()
      }
      banner.classList.toggle('live',live)
      banner.classList.toggle('finalSeconds',phase==='countdown'&&now>=midnight-10000)
      const left=timeLeft((live?end:midnight)-now)
      banner.firstElementChild.textContent=live?'2027 新年快乐':'跨年倒计时'
      banner.lastElementChild.textContent=live?'看烟花':left
      banner.title=live?'观看跨年烟花':'北京时间 · 点击进入跨年观赏机位'
      $('yearLabel').textContent=live?'距结束':ended?'元旦烟花':'距元旦'
      $('yearClock').textContent=ended?'已结束':left
      if(mode)$('skyStatus').textContent=mode==='test'?'烟花测试':live?'2027 新年快乐':'北京时间 · 跨年夜'
    }
    if(mode){
      const t=seconds(),n=Math.ceil(-t)
      if(count.hidden!==(t>=0))count.hidden=t>=0
      if(t<0){
        const label=n>10?timeLeft(-t*1000):String(n)
        if(count.lastElementChild.textContent!==label)count.lastElementChild.textContent=label
        count.classList.toggle('long',n>10)
      }
      if(mode==='test'){
        const label=t<0?'跳过倒数':'模拟倒数'
        if(replay.textContent!==label)replay.textContent=label
      }
    }
  }
  test.onclick=()=>enter(true)
  banner.onclick=()=>enter(false)
  exit.onclick=leave
  replay.onclick=()=>{start=performance.now()+(seconds()<0?0:10000);tick()}
  $('skyAngle').onclick=()=>{angle=(angle+1)%3;anchor=performance.now()}
  sound.onclick=()=>{audio.toggle();syncSound()}
  $('skyPhoto').onclick=photo
  window.addEventListener('keydown',e=>{
    if(!mode)return
    if(e.code==='Escape'){e.preventDefault();leave()}
    if(e.code==='KeyP'&&!e.repeat)photo()
  })
  function compose(){
    const orbit=(performance.now()-anchor)*.0001
    const bearing=[0,-1.23,2.56][angle]+.048*Math.sin(orbit)
    const distance=[218,245,209][angle]+Math.max(0,.87-camera.aspect)*95
    const height=[35,18,55][angle]
    camera.position.set(site.x+distance*Math.sin(bearing),height,site.z+distance*Math.cos(bearing))
    camera.rotation.set(Math.atan2(80-height,distance),bearing,0,'YXZ')
    const fov=Math.min(98,Math.max(52,2*Math.atan(.76/camera.aspect)*180/Math.PI))
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  tick()
  return {
    tick,compose,
    get active(){return !!mode},
    get night(){return !!mode||phase==='live'},
    get running(){return !!mode||phase==='live'||show?.visible},
    render(){
      const t=seconds()
      if((mode==='test'||phase==='live')&&t>=0){
        show??=createFireworks(scene,renderer,audio)
        return show.draw(t,camera,!!mode)
      }
      if(show?.visible)show.hide()
      return null
    }
  }
}
