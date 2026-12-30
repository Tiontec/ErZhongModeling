import {$,toast} from './ui.js'

// All effects use short envelopes or reusable loops. No external assets or
// downloads, and only one AudioContext for the lifetime of the page.
export function ambience(){
  const button=$('sound'),key='erzhong.sound',Audio=window.AudioContext||window.webkitAudioContext
  let enabled=true,ctx,bus,noise,motor,tyres,drive,whine,paused=false
  let nextBird=3,step=0,lastImpact=-1,previous=-1
  try{enabled=localStorage.getItem(key)!=='off'}catch{}
  function reflect(){
    button.setAttribute('aria-pressed',String(enabled))
    button.title=button.ariaLabel=enabled?'关闭声音':'开启声音'
  }
  function level(){
    if(!bus)return
    const gain=bus.gain
    gain.cancelScheduledValues(ctx.currentTime)
    gain.setTargetAtTime(enabled&&!paused&&!document.hidden?.44:0,ctx.currentTime,.012)
  }
  function layer(source,output=bus){
    const gain=ctx.createGain()
    gain.gain.value=0
    source.connect(gain);gain.connect(output)
    return gain.gain
  }
  function rumble(cutoff){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    filter.type='lowpass';filter.frequency.value=cutoff
    source.buffer=noise;source.loop=true
    source.connect(filter);source.start()
    return layer(filter)
  }
  function create(){
    ctx=new Audio({latencyHint:'interactive'})
    bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2),ctx.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    rumble(320).value=.14
    tyres=rumble(1020)
    motor=ctx.createGain();motor.gain.value=0;motor.connect(bus)
    drive=ctx.createOscillator();drive.type='triangle'
    whine=ctx.createOscillator()
    layer(drive,motor).value=.76;layer(whine,motor).value=.13
    drive.start();whine.start()
    level()
  }
  function unlock(){
    if(!enabled||document.hidden)return
    try{
      if(!ctx)create()
      if(ctx.state!=='running')ctx.resume().catch(unavailable)
    }catch{unavailable()}
  }
  function unavailable(){
    enabled=false;reflect()
    toast('声音暂不可用，请再点一次扬声器')
  }
  reflect()
  for(const event of ['pointerdown','touchend','keydown','click'])
    document.addEventListener(event,unlock,{capture:true,passive:true})
  document.addEventListener('visibilitychange',()=>{
    level()
    if(document.hidden)ctx?.suspend().catch(()=>{})
    else unlock()
  })
  window.addEventListener('blur',()=>{if(bus)bus.gain.setTargetAtTime(0,ctx.currentTime,.015)})
  window.addEventListener('focus',level)
  function envelope(node,source,duration,volume,delay,attack=.004){
    const t=ctx.currentTime+delay,g=layer(node)
    g.setValueAtTime(0,t);g.linearRampToValueAtTime(volume,t+attack)
    g.exponentialRampToValueAtTime(.0001,t+duration)
    source.start(t);source.stop(t+duration+.01)
  }
  function voice(from,to,duration,volume,delay=0,type='sine'){
    const osc=ctx.createOscillator(),t=ctx.currentTime+delay
    osc.type=type
    osc.frequency.setValueAtTime(from,t)
    osc.frequency.exponentialRampToValueAtTime(to,t+duration)
    envelope(osc,osc,duration,volume,delay)
  }
  function hiss(hz,duration,volume,delay=0){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    source.buffer=noise
    source.playbackRate.value=.92+Math.random()*.16
    filter.type='lowpass';filter.frequency.value=hz
    source.connect(filter)
    envelope(filter,source,duration,volume,delay,.001)
  }
  function engine(speed){
    if(speed===previous)return
    previous=speed
    const t=ctx.currentTime,f=Math.abs(speed),moving=Math.min(1,f*.9)
    drive.frequency.setTargetAtTime(56+6.5*f,t,.08)
    whine.frequency.setTargetAtTime(222+24*f,t,.08)
    motor.gain.setTargetAtTime((.085+.004*f)*moving,t,.055)
    tyres.setTargetAtTime(.021*f,t,.095)
  }
  return {
    toggle(){
      enabled=!enabled
      if(enabled)unlock()
      reflect();level()
      // Let the short fade finish, then stop processing the continuous
      // wind and motor graph. Re-check the switch after rapid double taps.
      if(!enabled&&ctx)setTimeout(()=>{if(!enabled)ctx.suspend().catch(()=>{})},90)
      try{localStorage.setItem(key,enabled?'on':'off')}catch{}
    },
    pause(value){paused=value;level()},
    firework(size){
      if(!enabled||!ctx||paused||document.hidden||ctx.state!=='running')return
      const gain=.09+.23*size
      hiss(3600,.18,gain,.12)
      hiss(390,1.05,gain*1.6,.14)
      voice(96,33,.66,gain*.64,.15)
      hiss(830,.72,gain*.4,.33)
      hiss(4300,.27,gain*.12,.52)
    },
    bounce(power=1){
      if(!enabled||!ctx)return
      voice(168,64,.155,.58*power)
      hiss(1250,.065,.26*power)
    },
    net(){
      if(!enabled||!ctx)return
      hiss(6600,.19,.29);hiss(2500,.15,.2,.07)
    },
    shutter(){
      if(!enabled||!ctx)return
      hiss(3600,.057,.32);hiss(5500,.06,.26,.09)
    },
    message(){
      if(enabled&&ctx)voice(815,578,.11,.16)
    },
    shot(id){
      if(!enabled||!ctx)return
      const heavy=id==='nova'
      hiss(heavy?3900:6900,heavy?.23:.14,.88)
      voice(heavy?204:305,heavy?42:87,heavy?.52:.24,.59,0,'triangle')
      hiss(heavy?760:1180,heavy?.68:.31,.74,.024)
      voice(1300,472,.063,.11,heavy?.145:.079,'triangle')
      hiss(2350,.083,.19,heavy?.15:.084)
    },
    punch(){
      if(!enabled||!ctx)return
      hiss(680,.22,.47);voice(174,48,.17,.26,.054)
    },
    impact(speed){
      if(!enabled||!ctx||speed<.65||ctx.currentTime-lastImpact<.24)return
      lastImpact=ctx.currentTime
      const gain=Math.min(1,.25+speed/18)
      voice(167,34,.38,gain*.75,0,'triangle')
      hiss(3100,.19,.86*gain);hiss(720,.5,gain,.03)
      voice(340,155,.21,.23*gain,.044,'triangle')
    },
    update(dt,speed,carSpeed){
      if(!enabled||!ctx||paused)return
      engine(carSpeed)
      nextBird-=dt
      if(nextBird<0){
        nextBird=2.6+Math.random()*5
        for(let j=0;j<3;j++)voice(1730+Math.random()*450,3260-j*330,.17,.04,j*.17)
      }
      if(speed>.25){
        step+=dt*speed/(speed>3?1.29:.8)
        if(step>=1){step=0;voice(135,42,.14,.14,0,'triangle');voice(335,132,.065,.034,.009,'triangle')}
      }
    }
  }
}
