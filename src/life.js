import {playerSpot} from './courts.js'
import {ramp,rampLevel} from './garage.js'
import {westLevel} from './grades.js'
import * as T from 'three'
import {createWalker} from './walker.js'
import {$,toast} from './ui.js'
import {schoolLocation} from './school.js'
import {stops} from './motion.js'
import {canvasMap} from './terrain.js'

const key='erzhong.life.v2'
const people=[
  ['小禾',0,-54.3,33.6],['饭堂窗口',8,186.7,181.2],['阿远',5,...playerSpot]
]
const prompts=['找小禾接委托','到饭堂取餐','给阿远送餐','今日委托已完成']
const schedules=[[0,'夜间'],[375,'晨读'],[480,'上课'],[710,'午休'],[860,'下午课'],[1005,'放学'],[1140,'晚自习'],[1290,'晚休']]
const pad=v=>String(Math.floor(v)).padStart(2,'0')
export async function campusLife({scene,sun,hemi,sky,game,play,state,go,panel,testing}){
  const data={time:1005,day:1,money:12,stage:0,boost:0,position:null}
  let writable=true,saveTime=0,near=-1,air=false
  if(!testing)try{
    const d=JSON.parse(localStorage.getItem(key))
    if(d&&Number.isFinite(d.time)&&d.time>=0&&d.time<1440&&Number.isInteger(d.stage)&&prompts[d.stage]&&
       [d.day,d.money,d.boost].every(v=>Number.isFinite(v)&&v>=0))Object.assign(data,d)
  }catch{writable=false}
  function save(){
    if(testing)return
    if(game.grounded&&!air)data.position=[game.pos.x,game.pos.z,state.yaw,game.pos.y]
    try{localStorage.setItem(key,JSON.stringify(data));writable=true}catch{writable=false}
  }
  window.addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  const group=new T.Group()
  group.name='校园生活'
  scene.add(group)
  const actors=[]
  for(const [i,[name,stop,x,z]] of people.entries()){
    const actor=await createWalker({variation:[2,1,1][i],style:[18,1,19][i],low:true,backpack:i!==1})
    actor.root.position.set(x,.02,z)
    actor.root.rotation.y=Math.PI/2
    group.add(actor.root)
    actors.push(actor)
    const texture=canvasMap(256,76,c=>{
      c.fillStyle='#102f2d';c.beginPath();c.roundRect(3,3,250,70,35);c.fill()
      c.strokeStyle='#e1ffaa';c.lineWidth=4;c.stroke()
      c.fillStyle='#f1ffda';c.font='bold 38px sans-serif';c.textAlign='center';c.textBaseline='middle'
      c.fillText(name,128,40)
    })
    const badge=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}))
    badge.position.y=2.1;badge.scale.set(1.49,.44,1)
    actor.root.add(badge)
    actor.badge=badge
    if(stop===8){
      for(const [w,h,d,y,color] of [[.65,.9,2,.46,0x176052],[.74,.08,2.14,.94,0xffd486],[.91,.12,2.45,2.52,0xffa449]]){
        const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
        part.position.set(x-.68,y,z);part.castShadow=true;group.add(part)
      }
    }
  }
  const blue=new T.Color(0xc9e0f3),orange=new T.Color(0xffb37d),night=new T.Color(0x30466c)
  const noon=new T.Color(0xfff7e5),lamp=new T.Color(0xff9448)
  const paleSky=new T.Color(0xdbefff),blueHour=new T.Color(0x859bd5)
  const warmGround=new T.Color(0xffdfc2),nightGround=new T.Color(0x9d89aa)
  const lunar=new T.Color(0xb0ceff)
  const atmosphere=sky.material.uniforms,glow=new T.Color()
  function light(festival=false,flash=null){
    if(festival){
      // Retain the running game clock, including its save and day rollover.
      // Light the campus from the show and colour the haze in the same pass.
      atmosphere.sunDir.value.set(-.38,.89,-.46).normalize()
      atmosphere.sunColor.value.setScalar(0)
      atmosphere.tint.value.setRGB(.006,.009,.039)
      scene.fog.color.setHex(0x233359)
      hemi.intensity=.85
      hemi.color.setHex(0x718ed1)
      hemi.groundColor.setHex(0x7b688f)
      sun.intensity=.48
      sun.color.setHex(0xb2cbff)
      if(flash){
        sun.color.add(glow.copy(flash).multiplyScalar(1.43))
        hemi.color.add(glow.copy(flash).multiplyScalar(.15))
        scene.fog.color.add(glow.copy(flash).multiplyScalar(.028))
        atmosphere.tint.value.add(glow.copy(flash).multiplyScalar(.008))
      }
      atmosphere.haze.value.copy(scene.fog.color)
      return
    }
    const altitude=Math.sin((data.time-360)*Math.PI/780)
    const day=T.MathUtils.smoothstep(altitude,-.17,.36)
    const sunset=1-Math.min(1,Math.abs(altitude-.1)*3.8)
    // Keep the glow and projected shadows aligned from morning to evening.
    // Below the horizon, the same source becomes a soft cool moonlight.
    const phase=(data.time-360)*Math.PI/780
    const azimuth=phase-Math.PI/2
    const height=.19+.93*Math.max(0,altitude)+.26*(1-day)
    atmosphere.sunDir.value.set(Math.sin(azimuth)*.81,height,-.55).normalize()
    sun.intensity=.38+day*2.55
    hemi.intensity=1.06+day*.47
    hemi.color.copy(blueHour).lerp(paleSky,day)
    hemi.groundColor.copy(nightGround).lerp(warmGround,day)
    sun.color.copy(noon).lerp(lamp,sunset*.79).lerp(lunar,1-day)
    atmosphere.sunColor.value.copy(sun.color).multiplyScalar(.14+.86*day)
    scene.fog.color.copy(night).lerp(blue,day).lerp(orange,sunset*.48)
    atmosphere.haze.value.copy(scene.fog.color)
    atmosphere.tint.value.setRGB(.06+.94*day,.115+.885*day,.25+.75*day).lerp(lamp,.52*sunset)
  }
  let lastMinute=-1,lastMoney,lastBoost
  function tick(dt,flying){
    air=flying
    data.time+=dt*2
    if(data.time>=1440){
      data.day++;data.time-=1440
      if(data.stage===3)data.stage=0
      toast('新的一天 · 第 '+data.day+' 天')
    }
    data.boost=Math.max(0,data.boost-dt)
    light()
    saveTime+=dt
    if(saveTime>3){saveTime=0;save()}
    near=-1
    for(const [i,actor] of actors.entries()){
      const p=actor.root.position,dx=p.x-game.pos.x,dz=p.z-game.pos.z,d=Math.hypot(dx,dz)
      actor.root.visible=d<60
      if(d<60)actor.update(dt)
      if(d<9)actor.root.rotation.y=Math.atan2(dx,dz)
      if(!air&&d<5.6&&game.pos.y<2.2)near=i
    }
    const minute=Math.floor(data.time),boost=Math.ceil(data.boost)
    if(minute===lastMinute&&data.money===lastMoney&&boost===lastBoost)return
    lastMinute=minute;lastMoney=data.money;lastBoost=boost
    const time=pad(data.time/60)+':'+pad(data.time%60)
    const schedule=schedules.filter(([start])=>start<=data.time).at(-1)[1]
    const txt=time+' '+schedule+'　¥'+data.money+(data.boost>0?' ⚡'+Math.ceil(data.boost):'')
    if($('life').textContent!==txt)$('life').textContent=txt
  }
  function errand(id){
    if(id===18&&data.stage===0){
      data.stage=1;toast('去饭堂取餐 · 点时钟可直达')
    }else if(id===19&&data.stage===2){
      data.money+=8;data.stage=3;toast('送餐完成 · 饭卡 +¥8')
    }
    save()
  }
  function open(i){
    const page=$('story'),options=$('choices')
    if(page.hidden)panel('story')
    options.replaceChildren()
    $('who').textContent=i<0?'校园生活':people[i][0]
    $('balance').textContent='第 '+data.day+' 天　·　饭卡 ¥'+data.money
    function button(label,fn){
      const b=document.createElement('button')
      b.textContent=label;b.onclick=fn;options.append(b)
    }
    function end(msg){
      save();panel('close');toast(msg)
    }
    const step=data.stage
    let line=prompts[step]
    if(i<0){
      line+='。完成速递或环校计时也可以赚饭钱。'
      if(step<3)button('前往 · '+people[step][0],()=>go(people[step][1]))
      button('去饭堂买点吃的',()=>go(8))
      button('休息到次日晨读',()=>{
        data.day++;data.time=375;data.boost=0
        if(data.stage===3)data.stage=0
        end('早上好 · 06:15 晨读')
      })
      button('保存进度',()=>{save();panel('close');toast(writable?'已保存到本机':'当前浏览器无法保存')})
      $('note').textContent=(writable?'每 3 秒自动保存。':'存储不可用。')+'传送会结束计时任务，保留同学委托。'
    }else{
      $('note').textContent='同学委托　·　'+prompts[step]
      if(i===0){
        line=['阿远在篮球场练球，错过了晚饭。能帮我去饭堂拿份打包餐，再送给他吗？我已经付过钱了。','到饭堂窗口说是小禾订的就好。','饭菜还热着呢，阿远就在篮球场。','谢谢你，明天见！'][step]
        if(!step)button('接下委托 · 奖励 ¥8',()=>{data.stage=1;end('去饭堂取餐 · 点时钟可直达')})
      }
      if(i===1){
        line=step===1?'小禾的打包餐好了，趁热带去篮球场吧！':'今天有冰柠茶和鸡蛋面。吃喝后步行、跑步提速 25%，时长可累加。'
        if(step===1)button('领取打包餐 · 已付款',()=>{data.stage=2;end('去篮球场找阿远')})
        for(const [name,cost,seconds] of [['冰柠茶',3,45],['鸡蛋面',6,120]]){
          button(name+'　¥'+cost+'　⚡'+seconds+' 秒',()=>{
            if(data.money<cost){$('line').textContent='余额不够，完成任务可以赚饭钱。';return}
            data.money-=cost;data.boost+=seconds;end(name+' · 提速 '+seconds+' 秒')
          })
        }
      }
      if(i===2){
        line=step===2?'是小禾订的那份吗？刚训练完，正饿着呢！':step===3?'谢谢你送来的饭！下回一起打球吧。':'我再练几个罚球。竹影小径的小禾好像在找人帮忙。'
        if(step===2)button('递上打包餐 · 领取 ¥8',()=>{data.money+=8;data.stage=3;end('送餐完成 · 饭卡 +¥8')})
      }
      button('查看校园生活',()=>open(-1))
    }
    $('line').textContent=line
  }
  function restore(){
    const p=data.position
    if(Array.isArray(p)&&[3,4].includes(p.length)&&p.every(Number.isFinite)&&Math.abs(p[0])<250&&p[1]>-32&&p[1]<413){
      const inside=schoolLocation({x:p[0],y:p[3]||0,z:p[1]})
      const height=T.MathUtils.clamp(p[3]||0,0,inside?22.6:6)
      const basement=p[3]<-1&&p[0]>ramp.foot&&p[0]<ramp.east&&p[1]>=ramp.south&&p[1]<-7
      const slope=rampLevel(p[0],p[1])
      const floor=basement?-ramp.depth:slope<0?slope:Math.max(height,westLevel(p[0],p[1]))
      game.teleport(p[0],p[1],floor+.91);state.yaw=p[2]
      if(inside)state.pitch=-.12
    }
  }
  return {tick,light,restore,errand,actors,open:()=>open(-1),talk:()=>{if(near>=0)open(near)},
    get near(){return near},get stage(){return data.stage},get day(){return data.day},get time(){return data.time},
    reward:amount=>{data.money+=amount;save()},get boost(){return data.boost>0},
    get goal(){return data.stage<3?people[data.stage].slice(2):null}}
}
