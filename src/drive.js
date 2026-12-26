import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {model3} from './model3.js'
import {$,toast,icon} from './ui.js'

const {sin,cos,atan2,tan,abs,PI}=Math,{clamp,damp}=T.MathUtils
// Recovery positions along through roads, away from stairs and mission gates.
const bays=[[-39,70,PI],[-39,138,PI],[-39,246,0],[55,121,PI],[55,188,0],[55,247,0],
  [183,138,PI],[183,226,0],[113,171,-PI/2],[-142,52,-PI/2],[-195,52,-PI/2],[129,99,-PI/2]]
export function createDrive({game,scene,sky,state,clear,onImpact}){
  const {root,body,wheels,brake}=model3(sky)
  scene.add(root)
  const p=root.position,world=game.world,fixed=R.QueryFilterFlags.ONLY_FIXED
  const hull=new R.Cuboid(.944,.569,2.345),person=new R.Capsule(.58,.298)
  const parking=game.staticBox(-42.12,70,1.89,4.72,1.47)
  const ray=new R.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0})
  const rot=new T.Quaternion(),up=new T.Vector3(0,1,0)
  let driving=false,yaw=PI,speed=0,steer=0,vy=0,orbit=0,prevYaw=0
  p.set(-42.12,.015,70);root.rotation.order='YXZ';root.rotation.y=yaw
  const ground=(x,z,y)=>{
    Object.assign(ray.origin,{x,z,y:y+.355})
    const hit=world.castRay(ray,5,true,fixed,undefined,parking)
    return hit?ray.origin.y-hit.timeOfImpact:0
  }
  function blocked(x,z,y,a,foot=false){
    return world.intersectionWithShape({x,z,y:y+(foot ? .9 : .936)},rot.setFromAxisAngle(up,a),foot?person:hull,fixed,undefined,parking)
  }
  function recover(origin=p){
    const dist=([x,z])=>(origin.x-x)**2+(origin.z-z)**2
    const [x,z,a]=bays.slice().sort((a,b)=>dist(a)-dist(b)).find(([x,z,a])=>!blocked(x,z,0,a))||bays[0]
    p.set(x,.015,z);yaw=a;sync()
  }
  function sync(){
    speed=steer=vy=orbit=0;state.pitch=-.244;prevYaw=state.yaw=yaw
    root.rotation.set(0,yaw,0,'YXZ');body.rotation.set(0,0,0)
    for(const {wheel} of wheels){wheel.position.y=.341;wheel.rotation.y=0}
    game.pos.copy(p);clear()
  }
  function hud(){
    $('hud').classList.toggle('driving',driving)
    $('carLabel').textContent=driving?'下车':'开车'
    $('car').ariaPressed=String(driving)
    $('jump').innerHTML=driving?'油门':icon('jump')
    $('dash').innerHTML=driving?'刹车':icon('run')
    $('jump').ariaLabel=driving?'油门':'跳跃'
    $('dash').ariaLabel=driving?'刹车':'奔跑'
  }
  function enter(){
    driving=true;parking.setEnabled(false);game.invalidate()
    if(game.pos.distanceTo(p)>9)recover(game.pos)
    else sync()
    hud();toast('上推前进 · 下拉倒车')
  }
  function exit(teleport=false){
    if(!driving)return
    let spot
    if(!teleport){
      for(const [u,v] of [[-1.51,0],[1.51,0],[0,3.08],[0,-3.08]]){
        const x=p.x+u*cos(yaw)+v*sin(yaw),z=p.z-u*sin(yaw)+v*cos(yaw)
        const y=ground(x,z,p.y)
        if(!blocked(x,z,y,0,true)){spot=[x,z,y+.91];break}
      }
      if(!spot){toast('车门被挡住了，请先重置车辆');return}
    }
    driving=false;speed=0;body.rotation.set(0,0,0)
    brake.emissive.setHex(0x640306)
    parking.setTranslation({x:p.x,y:p.y+.735,z:p.z})
    parking.setRotation(rot.setFromAxisAngle(up,yaw));parking.setEnabled(true);game.invalidate()
    if(spot)game.teleport(...spot)
    state.pitch=-.115;clear();hud()
  }
  function step(dt){
    const throttle=state.throttle||0,braking=state.braking
    const old=speed,opposite=speed*throttle<0
    const target=braking?0:throttle*(throttle<0?7:23)
    const rate=braking?18:opposite?14:throttle?7.6:3.7
    speed+=clamp(target-speed,-dt*rate,dt*rate)
    steer=damp(steer,(state.steer||0)*.59/(1+.008*speed*speed),9.4,dt)
    const a=yaw-speed*tan(steer)*dt/2.875
    const x=p.x-sin(a)*speed*dt,z=p.z-cos(a)*speed*dt
    // Fixed 60 Hz. Maximum displacement is 38 cm, smaller than the
    // hull's short half-axis. Reject any overlapping translation or turn.
    if(blocked(x,z,p.y,a)){onImpact(Math.abs(speed));speed=0}
    else{p.x=x;p.z=z;yaw=a}
    let heights=0,front=0,left=0
    for(const w of wheels){
      const {x,z}=w.wheel.position
      w.ground=ground(p.x+cos(yaw)*x+sin(yaw)*z,p.z-sin(yaw)*x+cos(yaw)*z,p.y)
      heights+=w.ground
      front+=w.front?w.ground:-w.ground
      left-=w.side*w.ground
    }
    vy-=dt*12
    p.y=Math.max(heights*.25+.01,p.y+vy*dt)
    if(p.y<=heights*.25+.011)vy=0
    if(!Number.isFinite(p.x+p.y+p.z+yaw)||p.y< -1){recover();return}
    const pitch=clamp(atan2(front,5.75),-.31,.31),roll=clamp(-atan2(left,3.232),-.29,.29)
    root.rotation.set(damp(root.rotation.x,pitch,13,dt),yaw,damp(root.rotation.z,roll,13,dt),'YXZ')
    // The wheels follow the road, the sprung body leans independently.
    // Yaw is the only unbounded angle, so there is no inverted rest state.
    body.rotation.z=damp(body.rotation.z,clamp(steer*speed*speed*.0032,-.094,.094),7,dt)
    body.rotation.x=damp(body.rotation.x,clamp((speed-old)/dt*.004,-.063,.04),8,dt)
    for(const w of wheels){
      const q=w.wheel.position
      const ride=w.ground-p.y-q.x*root.rotation.z+q.z*root.rotation.x
      q.y=.341+clamp(ride,-.09,.09)
      w.hub.rotation.x-=speed*dt/.338
      if(w.front)w.wheel.rotation.y=-steer
    }
    brake.emissive.setHex(braking||opposite?0xff3824:0x640306)
    game.pos.copy(p)
    game.stepParked()
  }
  function follow(camera,dt){
    if(abs(state.yaw-prevYaw)>.0001)orbit=1.3
    orbit-=dt
    if(orbit<=0&&abs(speed)>.3){
      const delta=yaw-state.yaw
      state.yaw+=atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*6.1))
    }
    prevYaw=state.yaw
    state.pitch=clamp(state.pitch,-1.19,.06)
    camera.rotation.set(state.pitch,state.yaw,0,'YXZ')
    const pivot=p.clone();pivot.y+=1.22
    const dir=camera.getWorldDirection(new T.Vector3()).negate()
    const reach=game.clearance(pivot,dir,state.zoom+2.04+abs(speed)*.043)
    camera.position.copy(pivot).addScaledVector(dir,reach)
    const kmh=String(Math.round(abs(speed)*3.6)),gear=speed<-.04?'R':speed>.04?'D':'P'
    if($('carSpeed').textContent!==kmh)$('carSpeed').textContent=kmh
    if($('gear').textContent!==gear)$('gear').textContent=gear
  }
  return {root,enter,exit,step,follow,reset(){recover();toast('车辆已回正 · 已移至最近校道')},
    get active(){return driving},get speed(){return speed},get yaw(){return yaw}}
}
