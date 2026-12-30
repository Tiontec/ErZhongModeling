import {createFireworks,site} from './fireworks.js'
import {midnight,end,timeLeft,phaseAt} from './newYear.js'
import {$} from './ui.js'
import './newYear.css'

// Rehearsal supplies a simulated Beijing timestamp to the ordinary show.
// Spectator cameras are a separate, optional feature of the public event.
export function festival({scene,camera,renderer,audio,input,panel,photo,faceFireworks}){
  const banner=$('newYearBanner'),screen=$('skyView'),count=$('skyCount'),sound=$('skySound')
  const test=$('skyTest'),exit=$('skyExit'),replay=$('skyReplay'),final=$('finalCount')
  let watching=false,previewStart=null,now=0,angle=0,anchor=0,show
  let lastSecond=-1,lastRealSecond=-1,realPhase='',phase='',showingRibbon=false

  function leave(){
    if(!watching)return
    watching=false
    screen.hidden=true
    $('hud').hidden=false
    input.clear()
    audio.update(0,0,0)
  }
  function syncSound(){
    sound.innerHTML=$('sound').innerHTML
    sound.setAttribute('aria-pressed',$('sound').getAttribute('aria-pressed'))
    sound.ariaLabel=$('sound').ariaLabel
  }
  function watch(){
    if(watching||banner.hidden)return
    if(previewStart!==null){
      banner.blur()
      faceFireworks()
      return
    }
    panel('close')
    watching=true
    angle=0
    anchor=performance.now()
    screen.hidden=false
    $('hud').hidden=true
    exit.focus({preventScroll:true})
    syncSound()
    audio.update(0,0,0)
    lastSecond=-1
    tick()
  }
  function setTest(start){
    previewStart=start
    const testing=start!==null
    replay.hidden=$('testHint').hidden=!testing
    test.lastElementChild.textContent=testing?'结束测试':'测试烟花'
    test.classList.toggle('testing',testing)
    banner.querySelector('i').hidden=!testing
    banner.classList.toggle('rehearsal',testing)
    lastSecond=-1
  }
  function startTest(){
    if(!$('over').hidden)panel('close')
    setTest(performance.now()+$('skyDuration').value*1000)
    tick()
  }
  function tick(){
    const real=Date.now(),realSecond=Math.floor(real/1000)
    if(lastRealSecond!==realSecond){
      lastRealSecond=realSecond
      const previous=realPhase
      realPhase=phaseAt(real)
      // Even a tab resumed after midnight joins the actual performance.
      if(realPhase==='live'&&previous&&previous!=='live')setTest(null)
      const live=realPhase==='live',ended=realPhase==='ended'
      $('yearLabel').textContent=live?'距结束':ended?'元旦烟花':'距元旦'
      $('yearClock').textContent=ended?'已结束':timeLeft((live?end:midnight)-real)
    }
    now=previewStart===null?real:midnight+(performance.now()-previewStart)
    if(previewStart!==null&&now>=end){setTest(null);now=real}
    const second=Math.floor(now/1000)
    if(lastSecond===second)return
    lastSecond=second
    const testing=previewStart!==null
    phase=phaseAt(now)
    const live=phase==='live',countdown=phase==='countdown',visible=live||countdown
    if(!visible)leave()
    if(visible!==showingRibbon){
      showingRibbon=visible
      banner.hidden=!visible
      document.body.classList.toggle('yearRibbon',visible)
      input.fit()
    }
    const n=Math.ceil((midnight-now)/1000)
    final.hidden=!countdown||n>10
    if(!final.hidden)final.textContent=n
    banner.classList.toggle('live',live)
    banner.classList.toggle('finalSeconds',!final.hidden)
    const left=timeLeft((live?end:midnight)-now)
    banner.firstElementChild.textContent=testing?(live?'烟花测试':'测试倒计时'):(live?'2027 新年快乐':'跨年倒计时')
    banner.querySelector('b').textContent=live&&!testing?'看烟花':left
    banner.title=testing?'转向烟花 · 在设置中结束测试':live?'观看跨年烟花':'北京时间 · 点击进入跨年观赏机位'
    if(watching){
      $('skyStatus').textContent=live?'2027 新年快乐':'北京时间 · 跨年夜'
      count.hidden=!countdown
      count.lastElementChild.textContent=n>10?left:String(n)
      count.classList.toggle('long',n>10)
    }
  }
  test.onclick=()=>{
    if(previewStart===null)return startTest()
    setTest(null)
    panel('close')
    tick()
  }
  replay.onclick=startTest
  banner.onclick=watch
  exit.onclick=leave
  $('skyAngle').onclick=()=>{angle=(angle+1)%3;anchor=performance.now()}
  sound.onclick=()=>{audio.toggle();syncSound()}
  $('skyPhoto').onclick=photo
  window.addEventListener('keydown',e=>{
    if(!watching)return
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
    tick,compose,startTest,
    get rehearsing(){return previewStart!==null},
    get spectating(){return watching},
    get night(){return watching||previewStart!==null||phase==='live'},
    get running(){return phase==='live'||show?.visible},
    render(){
      if(phase==='live'){
        show??=createFireworks(scene,renderer,audio)
        return show.draw((now-midnight)*.001,camera,watching)
      }
      if(show?.visible)show.hide()
      return null
    }
  }
}
