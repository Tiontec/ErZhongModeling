import * as T from 'three'

const V=T.Vector3,clamp=T.MathUtils.clamp
// Face marks in real world space. Direction goes from the other student to
// the player. Keep all cameras on the same side of their eyeline.
export function conversationRig({camera,game,walker,shade}){
  const target=new V(),eye=new V(),view=new V(),dir=new V(),side=new V()
  const a=new V(),b=new V(),middle=new V(),p=new V(),q=new V()
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let actor,saved,pose,shot,t,gesture,speaking,hold
  function clear(look,cam){
    view.subVectors(cam,look)
    const distance=view.length()
    view.normalize()
    return Math.min(distance,game.clearance(look,view,distance))
  }
  function enter(person){
    actor=person
    const hero=walker.root,npc=actor.root
    saved={pos:hero.position.clone(),r:hero.rotation.clone(),v:hero.visible,shade:shade.visible,shadow:shade.position.clone(),
      npcRot:npc.rotation.clone(),npcVisible:npc.visible,cam:camera.position.clone(),rot:camera.quaternion.clone(),fov:camera.fov}
    dir.subVectors(hero.position,npc.position);dir.y=0
    if(dir.length()<.08){camera.getWorldDirection(dir);dir.y=0;dir.negate()}
    dir.normalize()
    side.set(dir.z,0,-dir.x)
    hero.visible=npc.visible=shade.visible=true
    if(actor.badge)actor.badge.visible=false
    npc.rotation.set(0,Math.atan2(-dir.x,-dir.z),0)
    hero.rotation.set(0,Math.atan2(dir.x,dir.z),0)
    a.copy(npc.position);a.y+=1.596*npc.scale.y
    const dist=clamp(game.pos.distanceTo(npc.position),1.36,1.69)
    hero.position.copy(npc.position).addScaledVector(dir,clamp(game.clearance(a,dir,dist),.84,dist))
    hero.position.y=game.pos.y
    b.copy(hero.position);b.y+=1.596
    shade.position.copy(hero.position);shade.position.y+=.02
    middle.lerpVectors(a,b,.5)
    p.copy(middle).addScaledVector(side,2.5)
    q.copy(middle).addScaledVector(side,-2.5)
    if(clear(middle,p)<clear(middle,q))side.negate()
    walker.firstPerson(false)
    actor.portrait(true);walker.portrait(true)
    cue('shoulder','wave')
  }
  function cue(angle,emotion='talk',duration=2.5){
    shot=angle;gesture=emotion;speaking=duration;t=0;hold=false
    frame(0)
  }
  function frame(dt){
    if(!actor)return
    t+=dt
    const reverse=shot==='player',tall=camera.aspect<1
    const dolly=reduce.matches||hold?0:T.MathUtils.smoothstep(t,0,3.15)
    actor.update(dt)
    walker.update(dt)
    pose={gesture,speaking:t<speaking,time:t}
    const quiet={gesture:'listen',speaking:false,time:t}
    actor.converse(dt,reverse?quiet:pose)
    walker.converse(dt,reverse?pose:quiet)
    if(shot==='wide'&&!tall){
      target.copy(middle)
      eye.copy(middle).addScaledVector(side,2.35-.15*dolly).addScaledVector(dir,.52)
      eye.y+=.076
      camera.fov=36
    }else{
      target.copy(reverse?b:a)
      const shoulder=shot==='shoulder'&&!tall
      const depth=shoulder?2.02:reverse?1.07:1.16
      eye.copy(target).addScaledVector(dir,(depth-.085*dolly)*(reverse?-1:1))
        .addScaledVector(side,shoulder?.7+.055*dolly:.30+.05*dolly)
      eye.y+=.04
      camera.fov=tall?49:shoulder?32:34
    }
    // Keep walls and trees out of the lens. Compose via a lens shift in
    // camera space, leaving clear space for the subtitle and replies.
    let distance=clear(target,eye)
    if(distance<.69){
      target.copy(a)
      eye.copy(a).addScaledVector(dir,.97).addScaledVector(side,.085)
      distance=clear(target,eye)
    }
    camera.position.copy(target).addScaledVector(view,distance)
    camera.lookAt(target)
    const height=2*distance*Math.tan(T.MathUtils.degToRad(camera.fov*.5))
    const lateral=tall?0:shot==='wide'?.086:shot==='shoulder'?.071:.122
    camera.translateX(height*Math.min(2.2,camera.aspect)*lateral)
    camera.translateY(-height*(tall?.245:.16))
    camera.updateProjectionMatrix()
  }
  function release(){
    if(!actor)return
    actor.portrait(false);walker.portrait(false)
    if(actor.badge)actor.badge.visible=true
    actor.root.rotation.copy(saved.npcRot);actor.root.visible=saved.npcVisible
    walker.root.position.copy(saved.pos);walker.root.rotation.copy(saved.r)
    shade.visible=saved.shade;shade.position.copy(saved.shadow);walker.root.visible=saved.v
    camera.position.copy(saved.cam);camera.quaternion.copy(saved.rot);camera.fov=saved.fov;camera.updateProjectionMatrix()
    actor=null
  }
  function cycle(){shot=shot==='shoulder'?'close':shot==='close'?'wide':'shoulder';hold=true;frame(0)}
  return {enter,cue,frame,release,cycle,get shot(){return shot}}
}
