import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
const V=T.Vector3
const clamp=T.MathUtils.clamp
import {roofHeight,galleryEdge} from './school.js'
import {vaultEdge,vaultAdvance} from './vault.js'
import {hoopStop} from './courts.js'
import {west} from './grades.js'
import {spawn,courtSteps,shuren,podium} from './locations.js'
export {spawn}
export const stops=[
  ['竹影小径',spawn.x,spawn.z,spawn.yaw,spawn.pitch],
  ['学校正门',1,-25,Math.PI,.13],
  ['永盛楼',0,30,Math.PI,.235],
  ['教学区中庭',-145,12,1.57,.155],
  ['常青文化广场',-102.35,62,3.11,.155],
  ['篮球场',...hoopStop,-2.9,.025],
  ['田径运动场',-132.5,350,0,-.065],
  ['宿舍区',123,173,.96,.13],
  ['饭堂',182,183.8,-1.69,.32],
  ['西门',-200,50.1,1.68,.045],
  ['教学楼⑤水池',-188.8,12,-Math.PI/2,-.035],
  ['树人广场',...shuren.stop],
  ['⑥号楼五层',-182.7,galleryEdge-8.41,Math.PI+.30,-.78,15.04],
  ['教学楼②庭院',-122,7,-2.12,.22],
  ['清心路',183,247,-.32,.08],
  ['桃李园',-9,279,Math.PI,-.09],
  ['⑥号楼一层',-159.2,3.4,0,.015],
  ['球场台阶',courtSteps.x,99,Math.PI,.059],
  ['⑥号楼天台',-179,-5,Math.PI,-.09,roofHeight],
  ['男生宿舍台阶',52,140,-1.52,.13],
  ['林间小道',-144.7,6.3,0,-.05],
  ['兴学东二路',-40,260,1.51,.016],
  ['羽毛球场',5.15,253,-.127,-.16,.49],
  ['⑥号楼六层外廊',-163,1.56,Math.PI/2-.06,-.11,18.8],
  ['田径场大榕树',-46.1,224.9,2.27,.04],
  ['高三楼旁台阶',west.x,30.5,Math.PI,.053],
  ['清华路林荫道',-46.81,179.6,Math.PI,.012],
  ['⑥ 高二（25）班',-167.13,-6.965,-1.57,-.18,3.76],
  ['⑤⑥号楼连廊',-203.25,7.1,Math.PI,-.094,3.76],
  ['西门停车场',-211.84,15.31,.37,-.08],
  ['教学楼⑥地库',-208.44,-20.69,-1.58,-.202],
  ['成功门',-140.49,99,Math.PI/2,.052],
  ['德洋楼石阶',-91.4,98.28,2.965,.27],
  ['德洋楼后巷',-76.4,139.48,1.51,-.052],
  ['兴学东一路',173.32,101.91,-2.335,-.068],
  ['林荫石阶',34,70,Math.PI,.134],
  ['德洋楼锦鲤池',-98.8,106.76,.459,-.56,1.76],
  ['连廊看鱼塘',-201.83,12,-Math.PI/2,-.57,roofHeight],
  ['田径场主席台',...podium.stop]
]
export const timestep=1/60
export async function physics(scene,boxes) {
  await R.init()
  const world=new R.World({x:0,y:-9.81,z:0})
  world.timestep=timestep
  let dirty=true,fixedVersion=0
  function invalidate(){dirty=true;fixedVersion++}
  const staticBox=(x,z,w,d,h,bottom=0)=>{
    invalidate()
    return world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,bottom+h/2,z).setFriction(.82))
  }
  if(!scene.userData.apron)world.createCollider(new R.ColliderDesc(new R.HalfSpace({x:0,y:1,z:0})).setFriction(.82))
  boxes.forEach(arg=>staticBox(...arg))
  for(const road of [scene.userData.plazaApron,scene.userData.hallRamp,scene.userData.westRoad,scene.userData.bank,scene.userData.ramp,scene.userData.apron,scene.userData.eastStairs]){
    if(!road)continue
    const desc=R.ColliderDesc.trimesh(new Float32Array(road.vertices),new Uint32Array(road.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES)
    world.createCollider(desc.setFriction(.82))
  }
  staticBox(186.02,181.2,.74,2.14,1)
  // Playable region, leaving enough room for a view back from the main road.
  ;[[0,-32,650,.2],[-230,120,.2,460],[249,200,.2,520],[0,413,600,.2],
    [54,350,.3,158],[150,273,192,.3],[42,37,.2,104],[-32,363,.22,100]].forEach(p=>staticBox(...p,4))
  const player=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x,.9,spawn.z))
  const capsule=world.createCollider(R.ColliderDesc.capsule(.574,.287).setMass(67),player)
  const motor=world.createCharacterController(.016)
  motor.enableAutostep(.235,.18,false);motor.enableSnapToGround(.28)
  motor.setApplyImpulsesToDynamicBodies(true);motor.setCharacterMass(67)
  motor.setMaxSlopeClimbAngle(.79)
  const balls=[]
  for(const [x,z] of [[-1,125],[-17,166],[39,202],[-98,330]]){
    const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,.3,z).setCcdEnabled(true).setAngularDamping(1.09).setLinearDamping(.62))
    world.createCollider(R.ColliderDesc.ball(.122).setRestitution(.74).setMass(.62).setFriction(.74),b)
    const mesh=new T.Mesh(new T.SphereGeometry(.122,24,18),new T.MeshStandardMaterial({color:z>300?0xf5f3eb:0xd45c20}))
    for(const dir of ['x','y','z']){
      const ring=new T.Mesh(new T.TorusGeometry(.122,.0028,5,32),new T.MeshBasicMaterial({color:0x29232a}))
      if(dir!=='z')ring.rotation[dir]=Math.PI/2
      mesh.add(ring)
    }
    scene.add(mesh); mesh.castShadow=mesh.receiveShadow=true
    balls.push([b,mesh])
  }
  let vault=null,grounded=true,velocity=new V(),jumpTime=0,travel=0
  const pos=new V()
  // Door changes and active balls need the full dynamics solver. A controller
  // against sleeping/static bodies can instead use the existing spatial index.
  function active(){
    return dirty||balls.some(([b])=>!b.isSleeping())
  }
  function integrate(){
    world.step();dirty=false
    for(const [b,m] of balls){m.position.copy(b.translation());m.quaternion.copy(b.rotation())}
  }
  function stepParked(){
    if(active())integrate()
  }
  function teleport(x,z,y=.91){
    player.setTranslation({x,y,z},true);player.setNextKinematicTranslation({x,y,z})
    vault=null;grounded=false;velocity.set(0,0,0);jumpTime=0;travel=0;integrate();read()
  }
  function read(){
    pos.copy(player.translation());pos.y-=.866
  }
  const movement=new V(),next=new V()
  function canVault(yaw){
    return !vault&&grounded&&Number.isFinite(yaw)?vaultEdge(pos,yaw):null
  }
  function step(dx,dz,jump=false,yaw){
    if(!jump&&!dx&&!dz&&jumpTime<=0&&grounded&&velocity.x===0&&velocity.z===0&&!active())return
    if(jump&&!vault){
      const edge=canVault(yaw)
      if(edge){
        vault={...edge,t:0}
        velocity.y=5.77
        grounded=false
        jumpTime=0
      }else jumpTime=.15
    }
    const response=grounded?.245:.052
    velocity.x+=(dx-velocity.x)*response;velocity.z+=(dz-velocity.z)*response
    if(!dx&&Math.abs(velocity.x)<.00001)velocity.x=0
    if(!dz&&Math.abs(velocity.z)<.00001)velocity.z=0
    if(jumpTime>0&&grounded){velocity.y=4.57;grounded=false;jumpTime=0}
    if(vault){
      const speed=(vaultAdvance(vault.t+timestep,vault.gap)-vaultAdvance(vault.t,vault.gap))/timestep
      velocity.x=speed*vault.x
      velocity.z=speed*vault.z
      vault.t+=timestep
    }
    jumpTime-=timestep
    velocity.y=Math.max(-30,velocity.y-9.81*timestep)
    const v=movement.copy(velocity).multiplyScalar(timestep)
    motor.computeColliderMovement(capsule,v)
    grounded=motor.computedGrounded()
    const d=motor.computedMovement()
    if(grounded&&velocity.y<0){
      velocity.y=-.4
      vault=null
    }
    if(vault&&(vault.t>3.8||d.y<v.y-.001&&velocity.y>0))vault=null
    if(d.y<v.y-.001&&velocity.y>0)velocity.y=0
    next.copy(player.translation()).add(d)
    player.setNextKinematicTranslation(next)
    if(active()||balls.some(([,m])=>m.position.distanceToSquared(next)<2)){
      integrate()
    }else{
      player.setTranslation(next,true)
      world.propagateModifiedBodyPositionsToColliders()
    }
    read()
    travel=Math.min(Math.hypot(d.x,d.z)/timestep,Math.hypot(velocity.x,velocity.z))
    if(pos.y< -4)teleport(spawn.x,spawn.z)
  }
  // Center and four near-plane rays pull the boom clear of walls and stair rails.
  const probes=[[0,0],[-.12,.09],[.12,.09],[.12,-.09],[-.12,-.09]]
  const right=new V(),probe=new R.Ray(new V(),new V())
  const previous={origin:new V(),dir:new V(),version:-1}
  function clearance(start,dir,length){
    // These five queries see only fixed colliders. Cache an exact repeat
    // until a door, parking space, camera position or direction changes.
    if(previous.version===fixedVersion&&previous.max===length&&
      previous.origin.equals(start)&&previous.dir.equals(dir))return previous.result
    previous.origin.copy(start);previous.dir.copy(dir)
    previous.version=fixedVersion;previous.max=length
    right.set(dir.z,0,-dir.x).normalize()
    probe.dir.copy(dir)
    for(const [side,up] of probes){
      probe.origin.copy(start).addScaledVector(right,side);probe.origin.y+=up
      const hit=world.castRay(probe,length,true,R.QueryFilterFlags.ONLY_FIXED,undefined,capsule)
      if(hit)length=Math.max(.06,hit.timeOfImpact-.14)
    }
    previous.result=length
    return length
  }
  const flightRay=new R.Ray(new V(),new V())
  function fly(origin,delta){
    const distance=delta.length()
    if(distance>.0001){
      flightRay.origin.copy(origin)
      const dir=flightRay.dir.copy(delta).normalize()
      const hit=world.castRay(flightRay,distance+.42,true,R.QueryFilterFlags.ONLY_FIXED)
      origin.addScaledVector(dir,hit?clamp(hit.timeOfImpact-.42,0,distance):distance)
    }
    origin.x=clamp(origin.x,-312,310);origin.y=clamp(origin.y,1.8,210);origin.z=clamp(origin.z,-116,475)
  }
  integrate();read()
  return {world,step,canVault,get vaulting(){return !!vault},
    get tuck(){return vault?Math.max(0,1-((vault.t-.58)/.41)**2):0},
    stepParked,invalidate,teleport,clearance,fly,pos,velocity,staticBox,get grounded(){return grounded},get speed(){return travel}}
}
