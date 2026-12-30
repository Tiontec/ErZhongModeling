import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import './arcade.css'

export const weapons=[
  {id:'pulse',name:'星脉连发器',description:'按住连续发送蓝色光球'},
  {id:'nova',name:'晴空聚能器',description:'金色大光球，充能间隔较长'}
]
const V=T.Vector3,PI=Math.PI,TAU=PI*2
const ink=0x15364b,coal=0x102537,ivory=0xf7fff9,teal=0x0c8893,amber=0xff9a2e,coral=0xfd563a
const bolt=['#6affff','#ffca62']
const currency='erzhong.light-coins.v1'
function hud(){
  const el=document.createElement('div')
  el.id='arcadeHud'
  el.hidden=true
  el.innerHTML=`
    <div id="arcadeMeter">
      <svg viewBox="0 0 24 24" aria-label="金币">
        <circle cx="12" cy="12" r="10.5" fill="#efa72e" stroke="#fff5b2" stroke-width="1.8"/>
        <path fill="#fff5ae" d="M12 4.5 14.3 9l5 .8-3.6 3.6.8 5.2-4.5-2.4-4.5 2.4.8-5.2-3.6-3.6 5-.8z"/>
      </svg><b>0</b><span></span><em></em>
    </div>
    <svg id="arcadeReticle" viewBox="-18 -18 36 36" aria-hidden="true">
      <circle r="2.2" fill="currentColor" />
      <g stroke="currentColor" fill="none" stroke-width="2.4" stroke-linecap="round">
        <path d="M-15 0h6m18 0h6M0 -15v6M0 9v6"/>
        <path class="arcHits" stroke="#ffe273" d="M-8 -8l4 4M8 -8l-4 4M-8 8l4-4M8 8l-4-4"/>
      </g>
    </svg>
    <div id="arcadeNotice" aria-live="polite"></div>`
  document.getElementById('hud').append(el)
  return {el,ret:el.querySelector('svg#arcadeReticle'),count:el.querySelector('b'),
    name:el.querySelector('span'),remaining:el.querySelector('em'),message:el.querySelector('#arcadeNotice')}
}

// Only the roaming cast takes part in the light-tag minigame. Keep gameplay
// effects separate from the campus, story characters and Blender export.
export function createArcade({scene,camera,game,walker,friends}){
  const root=new T.Group()
  root.name='光能游戏'
  scene.add(root)
  const ui=hud(),shapes=new Map(),surfaces=new Map()
  function group(parent,x=0,y=0,z=0){
    const o=new T.Group()
    parent.add(o);o.position.set(x,y,z)
    return o
  }
  function solid(color){
    if(!surfaces.has(color))surfaces.set(color,typeof color==='string'
      ?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.55,metalness:.07}))
    return surfaces.get(color)
  }
  function geometry(id,create){
    if(!shapes.has(id))shapes.set(id,create())
    return shapes.get(id)
  }
  function mesh(parent,color,g,x,y,z){
    const m=new T.Mesh(g,color.isMaterial?color:solid(color))
    m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial
    m.position.set(x,y,z);parent.add(m)
    return m
  }
  function box(parent,c,x,y,z,w,h,d){
    const m=mesh(parent,c,geometry('box',()=>new T.BoxGeometry()),x,y,z)
    m.scale.set(w,h,d)
    return m
  }
  function pod(parent,c,x,y,z,w,h,d,r){
    return mesh(parent,c,geometry([w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,2,r)),x,y,z)
  }
  function ball(parent,c,x,y,z,r,h=r,d=r){
    const m=mesh(parent,c,geometry('ball',()=>new T.SphereGeometry(1,18,12)),x,y,z)
    m.scale.set(r,h,d)
    return m
  }
  function disc(parent,c,x,y,z,r,h){
    const m=mesh(parent,c,geometry('tube',()=>new T.CylinderGeometry(1,1,1,24)),x,y,z)
    m.scale.set(r,h,r)
    return m
  }
  function ring(parent,c,x,y,z,r,w){
    return mesh(parent,c,geometry('ring/'+r+'/'+w,()=>new T.TorusGeometry(r,w,7,44)),x,y,z)
  }
  const rig=walker.root.children[0].skeleton
  const arm=rig.getBoneByName('UpperArmR'),elbow=rig.getBoneByName('ForearmR'),hand=rig.getBoneByName('WristR')
  const gauntlet=group(root),beams=[],motes=[],drops=[]
  function blaster(large){
    const m=group(gauntlet),accent=large?coral:teal,spark=bolt[+large]
    const radius=large?.085:.057
    const drum=(color,z,r,h)=>{
      const cylinder=disc(m,color,0,.074,z,r,h)
      cylinder.rotation.x=PI/2
    }
    pod(m,ink,0,-.003,0,.055,.161,.068,.014).rotation.x=.18
    pod(m,ivory,0,.06,-.028,.122,.108,.19,.035)
    pod(m,accent,0,.088,-.012,.105,.095,.132,.032)
    pod(m,ink,0,.087,.055,.088,.063,.036,.017)
    for(let i=-1;i<2;i++)box(m,spark,i*.018,.091,.075,.011,.026,.009)
    drum(coal,-.151,radius+.012,.118)
    drum(spark,-.158,radius+.013,.049)
    drum(amber,-.232,radius+.015,.052)
    drum(ink,-.266,radius+.004,.04)
    ball(m,spark,0,.074,-.285,radius*.75,radius*.75,.033)
    for(let n=0;n<4;n++){
      const strip=group(m,0,.074,0)
      strip.rotation.z=n*PI*.5
      pod(strip,ivory,0,radius+.014,-.166,.041,.029,.16,.012)
      box(strip,accent,0,radius+.03,-.166,.026,.007,.065)
    }
    if(large)for(const s of [-1,1]){
      pod(m,coral,s*.084,.119,-.115,.034,.097,.169,.017)
      box(m,ivory,s*.084,.162,-.083,.036,.015,.04)
    }
    m.visible=false
    return m
  }
  const toys={pulse:blaster(false),nova:blaster(true)}
  const glove=group(gauntlet)
  pod(glove,teal,0,0,-.035,.113,.106,.127,.036)
  pod(glove,ink,0,0,.024,.126,.126,.05,.016)
  pod(glove,amber,0,.005,-.087,.118,.103,.065,.029)
  ball(glove,teal,-.056,0,-.025,.038,.04,.05)
  box(glove,bolt[0],0,.066,.024,.075,.004,.025)
  const muzzle=new V(),direction=new V(),up=new V(0,1,0)
  const bracelet=ring(gauntlet,bolt[0],0,0,-.11,.075,.005)
  let weapon='hand',active=false,queued=false,cool=0,fist=0,clock=0,hit=0,notice=0,kick=0
  let coins=0
  try{
    const cached=Number(localStorage.getItem(currency))
    if(Number.isSafeInteger(cached)&&cached>0)coins=cached
  }catch{}
  ui.count.textContent=coins
  const players=friends.map(friend=>({friend,hp:3,delay:0,shine:0}))
  const starShape=new T.Shape()
  for(let i=0;i<=10;i++){
    const a=i*PI*.2,r=i%2?.051:.097
    if(i)starShape.lineTo(Math.sin(a)*r,Math.cos(a)*r)
    else starShape.moveTo(0,r)
  }
  const star=new T.ShapeGeometry(starShape)
  const sparkGeo=new T.OctahedronGeometry(1)
  const coin=group(root)
  const coinBody=disc(coin,0xffb021,0,0,0,.148,.05)
  coinBody.rotation.x=PI*.5
  for(const s of [-1,1]){
    ring(coin,'#fff28a',0,0,.025*s,.127,.012)
    const face=mesh(coin,'#fff5ae',star,0,0,.027*s)
    if(s<0)face.rotation.y=PI
  }
  coin.visible=false;gauntlet.visible=false
  function flash(message){
    notice=1.45
    ui.message.textContent=message
    ui.message.style.opacity=1
  }
  function burst(where,col,n,power){
    for(let i=0;i<n;i++){
      if(motes.length>=120)root.remove(motes.shift().m)
      const v=new V(Math.random()-.5,Math.random()*.86-.18,Math.random()-.5).multiplyScalar(power)
      const m=mesh(root,i%4?col:'#fffde6',sparkGeo,where.x,where.y,where.z)
      const life=.27+Math.random()*.31
      m.scale.setScalar(.04)
      motes.push({m,v,life,duration:life})
    }
  }
  function scatter(pos){
    const count=1+Math.floor(Math.random()*5)
    for(let i=0;i<count;i++){
      // Recycle overflow after many rounds; only a physical pickup awards coins.
      if(drops.length>=72)root.remove(drops.shift().m)
      const m=coin.clone()
      const a=i*TAU/count+clock,r=.29+Math.random()*.49
      const end=pos.clone().add(new V(Math.sin(a)*r,.003,Math.cos(a)*r))
      const start=pos.clone().addScaledVector(up,.64)
      m.position.copy(start);m.visible=true
      root.add(m)
      drops.push({m,start,end,t:0,bias:i*.78,armed:game.pos.distanceTo(end)>1.05})
    }
    flash('落下 '+count+' 枚金币，走近拾取')
  }
  function collect(dt){
    let collected=0
    for(let i=drops.length-1;i>=0;i--){
      const o=drops[i];o.t+=dt
      const p=Math.min(1,o.t/.53)
      o.m.rotation.y=o.t*3.7+o.bias
      o.m.position.lerpVectors(o.start,o.end,p)
      o.m.position.y+=4*p*(1-p)*.74+.228+.046*Math.sin(clock*3+o.bias)
      const dist=game.pos.distanceTo(o.end)
      if(dist>1.05||game.speed>.3)o.armed=true
      if(!active||!o.armed||p<1||dist>.95)continue
      collected++
      burst(o.m.position,'#fff66c',4,1.27)
      root.remove(o.m);drops.splice(i,1)
    }
    if(collected){
      coins+=collected
      ui.count.textContent=coins
      try{localStorage.setItem(currency,String(coins))}catch{}
      flash('已拾取  +'+collected+'   ·   共 '+coins+' 枚')
    }
  }
  function aim(close){
    let selected=null,best=Infinity
    const origin=camera.position
    camera.getWorldDirection(direction)
    const armStart=game.pos.clone().addScaledVector(up,1.21)
    const center=new V(),ray=new V(),toward=new V()
    for(const p of players){
      const {f,out}=p.friend
      if(out||!f.root.visible)continue
      center.copy(f.root.position).addScaledVector(up,1)
      toward.subVectors(center,armStart)
      const dist=toward.length()
      if(dist>(close?1.89:34))continue
      ray.subVectors(center,origin)
      const depth=ray.dot(direction)
      if(depth<.01)continue
      ray.addScaledVector(direction,-depth)
      const radius=.44+Math.min(.47,.026*depth)
      if(close){
        if(toward.dot(direction)<.25*dist)continue
      }else if(Math.hypot(ray.x,ray.z)>radius||Math.abs(ray.y)>.766+.02*depth)continue
      const score=close?dist:depth*.009+ray.length()/depth
      if(score>=best)continue
      if(game.clearance(armStart,toward.normalize(),dist)<dist-.08)continue
      best=score;selected=p
    }
    return selected
  }
  function tag(p,large,color){
    if(p.friend.out)return
    const where=p.friend.f.root.position
    hit=.16
    const center=where.clone().addScaledVector(up,.94)
    p.hp-=large?3:1;p.shine=.21
    burst(center,color,large?16:7,2.4)
    if(p.hp>0)return
    p.friend.out=true
    p.friend.f.root.visible=p.friend.shadow.visible=false
    p.delay=12+Math.random()*5
    burst(center,'#d8ff73',22,4.2)
    scatter(where)
  }
  function send(target,large){
    const color=bolt[+large]
    const end=target?target.friend.f.root.position.clone().addScaledVector(up,1.02):
      camera.position.clone().addScaledVector(direction,game.clearance(camera.position,direction,35))
    const point=ball(root,color,muzzle.x,muzzle.y,muzzle.z,large?.125:.074)
    const halo=ring(point,'#f9fff6',0,0,0,1.22,.081)
    halo.quaternion.copy(camera.quaternion)
    const duration=Math.min(.24,.045+muzzle.distanceTo(end)*.005)
    beams.push({point,target,start:muzzle.clone(),end,duration,large,color,t:0})
    burst(muzzle,color,4,1.04)
    kick=1
  }
  function effects(dt){
    for(let i=beams.length-1;i>=0;i--){
      const b=beams[i]
      b.t+=dt
      const t=Math.min(1,b.t/b.duration)
      if(b.target&&!b.target.friend.out)b.end.copy(b.target.friend.f.root.position).addScaledVector(up,1)
      b.point.position.lerpVectors(b.start,b.end,t)
      if(t>=1){
        if(b.target)tag(b.target,b.large,b.color)
        else burst(b.end,b.color,5,1.4)
        root.remove(b.point)
        beams.splice(i,1)
      }
    }
    for(let i=motes.length-1;i>=0;i--){
      const o=motes[i];o.life-=dt
      if(o.life<=0){root.remove(o.m);motes.splice(i,1);continue}
      o.v.y-=dt*2.49
      o.m.position.addScaledVector(o.v,dt)
      o.m.scale.setScalar(.065*o.life/o.duration)
      o.m.rotation.x+=dt*4
    }
  }
  function pose(s,first){
    const jab=fist>0?Math.sin(PI*fist/.38):0
    gauntlet.visible=active&&(weapon!=='hand'||fist>0)
    if(!gauntlet.visible)return
    glove.visible=bracelet.visible=fist>0
    for(const id of Object.keys(toys))toys[id].visible=weapon===id&&fist<=0
    walker.root.rotation.y=s.yaw
    const pitch=T.MathUtils.clamp(s.pitch,-.73,.73)
    // Work on the real avatar skeleton after its walking animation. Follow
    // the moving wrist rather than drawing a fixed sprite over the screen.
    arm.rotation.set(.97+pitch*.73+.55*jab+kick*.072,first?.07:.095,.02,'ZXY')
    elbow.rotation.set(1.19-jab*1.05,0,-.012)
    hand.rotation.x=-.34
    hand.getWorldPosition(gauntlet.position)
    gauntlet.quaternion.copy(camera.quaternion)
    gauntlet.rotateY(.06);gauntlet.rotateX(kick*.079)
    gauntlet.translateZ(-.059)
    gauntlet.translateY(.014)
    if(first){
      // Keep the toy within the small phone field of view during steep turns.
      const side=Math.min(.155,.192*camera.aspect)
      const center=new V(side,-.189-jab*.012,-.31-jab*.139+kick*.027).applyQuaternion(camera.quaternion).add(camera.position)
      gauntlet.position.lerp(center,.5+Math.min(.5,Math.abs(s.pitch)))
    }
    bracelet.scale.setScalar(.89+jab*.7)
    muzzle.set(0,.074,-.336).applyQuaternion(gauntlet.quaternion).add(gauntlet.position)
  }
  function equip(id){
    if(id!=='hand'&&!Object.prototype.hasOwnProperty.call(toys,id))return false
    weapon=id
    queued=false;fist=0;kick=0
    ui.el.style.setProperty('--plasma',bolt[+(id==='nova')])
    ui.name.textContent=weapons.find(w=>w.id===id)?.name||'空手'
    return true
  }
  function update(dt,s,first,flying){
    active=!flying
    clock+=dt;notice-=dt;cool-=dt;fist-=dt;hit-=dt;kick=Math.max(0,kick-dt*6)
    if(notice<0)ui.message.style.opacity=0
    for(const p of players){
      const f=p.friend
      if(f.out){
        f.f.root.visible=f.shadow.visible=false
        p.delay-=dt
        if(p.delay<=0){f.out=false;p.hp=3}
      }
      if(p.shine>0){
        p.shine-=dt
        if(p.shine>0&&!f.out)f.f.root.rotation.z=Math.sin(p.shine*PI/.21)*.16
        else f.f.root.rotation.z=0
      }
    }
    if(queued&&active&&fist<=0){
      fist=.38
      const actor=aim(true)
      if(actor)tag(actor,true,'#98fcff')
    }
    queued=false
    pose(s,first)
    const equipped=weapon!=='hand'
    const target=active&&equipped?aim(false):null
    if(active&&equipped&&s.fire&&cool<=0&&fist<=0){
      send(target,weapon==='nova')
      cool=weapon==='nova'?.74:.17
    }
    effects(dt);collect(dt)
    ui.el.hidden=!active||(!equipped&&notice<=0&&fist<=0)
    ui.ret.style.display=equipped?'':'none'
    ui.count.parentElement.style.display=equipped?'':'none'
    ui.ret.classList.toggle('lock',!!target)
    ui.ret.classList.toggle('hit',hit>0)
    const label=target?'◆'.repeat(target.hp):''
    if(ui.remaining.textContent!==label)ui.remaining.textContent=label
  }
  equip('hand')
  return {group:root,update,equip,punch(){if(active)queued=true},
    get coins(){return coins},get weapon(){return weapon},get dropped(){return drops.length}}
}
