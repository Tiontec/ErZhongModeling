import {site as fireworksSite} from './fireworks.js'
import {festival} from './festival.js'
import {initDirectory,classStop} from './directory.js'
import {createDisplay} from './display.js'
import {westLevel} from './grades.js'
import {createRenderRange} from './range.js'
import {softShadows,cullInstances} from './rendering.js'
import {createDrive} from './drive.js'
import {createHoops} from './hoops.js'
import {createSocial} from './social.js'
import {classmates} from './classmates.js'
import {createSchool} from './school.js'
import {createArcade} from './arcade.js'
import {inventory} from './inventory.js'
import {upperGallery} from './gallery.js'
import {campusLife} from './life.js'
import {afterSchool} from './afterSchool.js'
import * as T from 'three'
import {buildArchitecture} from './architecture.js'
import {environment,ground,canvasMap} from './terrain.js'
import {campus} from './campus.js'
import {createWalker} from './walker.js'
import {physics,stops,timestep} from './motion.js'
import {fieldOfView} from './fieldOfView.js'
import {viewport} from './landscape.js'
import {controls} from './inputs.js'
import {ambience} from './audio.js'
import {$,initMap,toast} from './ui.js'

const V=T.Vector3,clamp=T.MathUtils.clamp
const limited=matchMedia('(pointer:coarse)').matches
const scene=new T.Scene()
async function boot(){
  const testing=import.meta.env.DEV&&new URLSearchParams(location.search).has("testing")
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:false})
  if(!context)throw Error('WebGL 2 不可用')
  const ext=context.getExtension('WEBGL_debug_renderer_info')
  const soft=!!(ext&&/swiftshader|llvmpipe/i.test(context.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false})
  const display=createDisplay(canvas,$('view'))
  const camera=new T.PerspectiveCamera(60,viewport.width/viewport.height,.08,1660)
  camera.rotation.order='YXZ'
  const sun=new T.DirectionalLight(0xfff7e5,2.88)
  const hemi=new T.HemisphereLight(0xd7ecff,0xffdfc2,1.48)
  sun.castShadow=true;sun.shadow.normalBias=.036;sun.shadow.bias=-.00012
  sun.shadow.camera.near=1;sun.shadow.camera.far=560
  scene.add(sun,sun.target,hemi)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  const maps=await environment(scene)
  const night=scene.userData.night={value:0}
  const skyDome=new T.Mesh(new T.SphereGeometry(1380,64,32),new T.ShaderMaterial({
    uniforms:{
      tint:{value:new T.Color(0xffffff)},panorama:{value:maps.sky},
      sunDir:{value:new V()},sunColor:{value:new T.Color()},haze:{value:new T.Color()}
    },
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 sight;
      void main(){
        sight=mat3(modelMatrix)*position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w; // Background stays at the far plane at any view distance.
      }`,
    fragmentShader:`varying vec3 sight;
      uniform vec3 tint,sunDir,sunColor,haze;
      uniform sampler2D panorama;
      void main(){
        vec3 d=normalize(sight);
        vec2 st=vec2(atan(d.z,d.x)*.159155+.5-.4711,asin(clamp(d.y,-1.,1.))*.31831+.5);
        // Wrap the longitude derivatives at the atan seam. Otherwise the
        // implicit mip selection turns the seam into a bright dashed line.
        vec2 dx=dFdx(st),dy=dFdy(st);
        dx.x-=floor(dx.x+.5);
        dy.x-=floor(dy.x+.5);
        vec3 sky=textureGrad(panorama,st,dx,dy).rgb*1.25*tint;
        // Diffuse blue-grey cloud cover over the pitches, photos 527 and 540.
        float veil=.43+.13*(1.-smoothstep(.04,.72,d.y));
        float light=dot(sky,vec3(.21,.72,.07));
        sky=mix(sky,mix(haze,vec3(light)*vec3(.91,.97,1.04),.46),veil);
        float angle=max(0.,1.-dot(d,sunDir));
        vec3 sunlight=sunColor*(1.4*(1.-smoothstep(.000024,.000055,angle))+
          .55*exp(-angle*340.)+.24*exp(-angle*12.));
        gl_FragColor=vec4(mix(haze,sky,smoothstep(-.025,.215,d.y))+sunlight*.67,1.);
        #include <colorspace_fragment>
      }`
  }))
  scene.background=new T.Color(0xc9e0f3);skyDome.name='薄云与天光';skyDome.rotation.y=-2.96;skyDome.renderOrder=100;scene.add(skyDome)
  $('status').textContent='正在搭建楼宇与林荫道…'
  await new Promise(r=>requestAnimationFrame(r))
  const boxes=[]
  const solid=(x,z,w,d,h,b=0)=>boxes.push([x,z,w,d,h,b])
  scene.background=maps.sky;buildArchitecture(scene,solid);scene.background=new T.Color(0xc9e0f3)
  upperGallery(scene,solid)
  const green=campus(scene,solid,maps)
  ground(scene,maps,boxes)
  const [walker,game]=await Promise.all([createWalker(),physics(scene,boxes)])
  const school=createSchool({scene,game,boxes,solid})
  scene.add(walker.root);walker.root.name='漫游者'
  const audio=ambience()
  const contactMap=canvasMap(64,64,c=>{
    const g=c.createRadialGradient(32,32,1,32,32,31)
    g.addColorStop(0,'#171d1fde');g.addColorStop(.46,'#171d1f59');g.addColorStop(1,'#15171a00')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  function footprint(){
    const m=new T.Mesh(new T.PlaneGeometry(.82,.64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false}))
    scene.add(m);m.name='脚下阴影';return m
  }
  const shade=footprint()
  const friends=[]
  for(const [x,z,dx,dz] of [[-40.5,19,0,67],[-41.3,20,0,67],[-100,51.3,65,0],[-117,53,66,0],[-5,22,0,30],[2,54,0,-30],[-132,87,48,0],[55,129,0,101],[56,128,0,101],[-132,284,0,80],[-130.5,287,0,78],[-73,116,21,0],[-154,9.3,40,0],[-197,5,37,0],[182,217,0,-62],[182,142,0,64],[53.8,249,0,-76],[23,99,54,0]]){
    const i=friends.length
    const f=await createWalker({low:true,backpack:i%3===1,variation:classmates[i].variation,style:i,phase:i*.17})
    scene.add(f.root);f.root.name=classmates[i].name;f.root.scale.setScalar(.923+.016*(i%5))
    friends.push({f,x,z,dx,dz,len:Math.hypot(dx,dz),offset:(i*8.2)%31,shadow:footprint()})
  }
  function animateFriends(elapsed,dt){
    for(const person of friends){
      if(person.wait)person.offset-=dt*1.34
      const {f,x,z,dx,dz,len,offset,shadow,out}=person
      if(out){f.root.visible=shadow.visible=false;continue}
      let p=((elapsed*1.34+offset)/(len*2))%1
      const u=p>.5?2-2*p:p*2
      f.root.position.set(x+dx*u,.018+westLevel(x+dx*u,z+dz*u),z+dz*u)
      // Pedestrians yield laterally instead of intersecting the chassis.
      const carPos=car.root.position,rx=f.root.position.x-carPos.x,rz=f.root.position.z-carPos.z
      if(rx*rx+rz*rz<196){
        const ux=Math.cos(car.yaw),uz=-Math.sin(car.yaw),side=rx*ux+rz*uz
        const along=rx*uz-rz*ux
        const amount=Math.max(0,1.64-Math.abs(side))*(1-T.MathUtils.smoothstep(Math.abs(along),2.65,5+Math.abs(car.speed)*.34))
        f.root.position.x+=ux*amount*Math.sign(side||1);f.root.position.z+=uz*amount*Math.sign(side||1)
      }
      f.root.rotation.y=person.wait?Math.atan2(f.root.position.x-game.pos.x,f.root.position.z-game.pos.z):Math.atan2(-dx,-dz)+(p>.5?Math.PI:0)
      f.root.visible=shadow.visible=camera.position.distanceToSquared(f.root.position)<158*158
      if(f.root.visible){
        f.distance(camera.position.distanceTo(f.root.position))
        f.update(dt,person.wait?0:1.34,true,0);shadow.position.copy(f.root.position);shadow.position.y+=.016
      }
    }
  }

  let first=false,flying=false,onFoot,elapsed=0,buffer=0,then=0,boom=4.25,targetY=1.51
  const drone=new V(),droneVel=new V()
  const input=controls($('view'),action),s=input.state
  const car=createDrive({scene,game,sky:maps.sky,state:s,clear:input.clear,onImpact:audio.impact})
  const viewMode=$('viewMode'),angles=fieldOfView($)
  let preference=null
  try{preference=localStorage.getItem('erzhong.view')}catch{}
  function view(isFirst,remember=false){
    first=isFirst
    viewMode.value=first?'first':'third'
    if(remember){
      preference=viewMode.value
      try{localStorage.setItem('erzhong.view',preference)}catch{}
    }
    if(first)boom=0
  }
  viewMode.onchange=()=>view(viewMode.value==='first',true)
  const arcade=createArcade({scene,camera,game,walker,friends,onShot:audio.shot,onPunch:audio.punch})
  function syncEquipment(){
    $('punch').hidden=flying
    $('fire').hidden=flying||arcade.weapon==='hand'
    $('bag').classList.toggle('ready',arcade.weapon!=='hand')
    s.fire=false
  }
  const openBag=inventory(arcade,panel,syncEquipment)
  let doorText=null,vaultTip=false
  function syncDoor(){
    const prompt=flying||car.active?'':school.prompt||(car.nearby?'开门上车':'')
    const tip=!flying&&!car.active&&!play.riding&&!!game.canVault(s.yaw)
    if(doorText===prompt&&tip===vaultTip)return
    vaultTip=tip
    $('jump').classList.toggle('vault',tip)
    $('jump').ariaLabel=flying?'上升':tip?'翻越下楼':'跳跃'
    doorText=prompt
    $('use').hidden=!prompt
    $('doorHint').hidden=!prompt&&!tip
    $('touchHint').hidden=!!prompt||tip
    $('doorHint').textContent=tip?(limited?'点跳跃 · 翻越下楼':'空格 · 翻越下楼'):prompt?(limited?'点击门图标 · ':'E  ')+prompt:''
    if(prompt)$('use').title=prompt
  }
  const play=afterSchool(scene,walker,n=>life.reward(n))
  const life=await campusLife({scene,sun,hemi,sky:skyDome,game,play,state:s,go,panel,testing})
  let social
  const hoops=createHoops({scene,camera,game,walker,audio,onExit({score,completed,replay}){
    if(completed&&score)life.reward(score)
    if(replay){hoops.start();return}
    $('hud').hidden=false;input.clear();update(0)
    if(completed)toast('五球挑战 · 命中 '+score+' 球　饭卡 +¥'+score)
  }})
  function startHoops(){
    if(play.riding)play.toggle()
    go(5)
    $('hud').hidden=true
    shade.visible=arcade.group.visible=false
    for(const f of [...life.actors,...friends.map(p=>p.f)])f.root.visible=false
    for(const f of friends)f.shadow.visible=false
    audio.update(0,0,0)
    hoops.start()
    update(0)
  }
  const map=initMap(go,()=>play.point||social?.goal||life.goal)
  const resetDirectory=initDirectory(go)
  // One cloth shader serves all students. Use bind-space coordinates so the
  // fabric detail stays attached to the uniform through each animation.
  const weave={value:1}
  const uniform=walker.root.children[0].material
  uniform.onBeforeCompile=shader=>{
    shader.uniforms.weave=weave
    shader.vertexShader='varying vec3 garment;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n garment=position;')
    shader.fragmentShader='varying vec3 garment; uniform float weave;\n'+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float cloth=1.-smoothstep(.02,.15,diffuseColor.r-diffuseColor.b);
        float closeUp=1.-smoothstep(1.5,5.,length(vViewPosition));
        vec2 uv=vec2(garment.x+garment.z,garment.y)*870.;
        float detail=1.-smoothstep(.8,3.,length(fwidth(uv)));
        float rib=sin(uv.x+uv.y*.2)*sin(uv.y-uv.x*.2);
        diffuseColor.rgb*=1.+cloth*weave*closeUp*detail*rib*.095;
        roughnessFactor=mix(.61,.87,cloth);`)
  }
  function faceFireworks(){
    if(car.active)return toast('下车或切换无人机后可对准烟花')
    const pos=flying?drone:game.pos
    const dx=pos.x-fireworksSite.x,dz=pos.z-fireworksSite.z
    s.yaw=Math.atan2(dx,dz)
    // Leave the centre of the sky clear above the third-person character.
    const offset=flying||first?0:.15
    s.pitch=clamp(Math.atan2(88-pos.y,Math.hypot(dx,dz))-offset,-1.45,1.22)
  }
  const event=festival({scene,camera,renderer,audio,input,panel,photo:savePhoto,faceFireworks})
  const range=createRenderRange(camera,renderer,()=>event.spectating||flying||social?.active||hoops.active?camera.position:game.pos)
  const configureShadow=softShadows(scene,sun,range)
  cullInstances(scene,sun,range)
  const q=$('quality')
  const shadows=$('shadows')
  const labels={
    high:'最高画质 · 高分辨率软阴影、精细纹理与水面反光',
    mid:'保留建筑细节，适当降低分辨率和阴影精度。',
    low:'减少远处植被与阴影刷新次数，优先保证流畅度。'
  }
  // Always start at highest on both touch and desktop devices.
  q.value='high';shadows.checked=true
  function resize(){
    const ratio={low:.85,mid:1.16,high:3}[q.value]
    const res={low:soft?475000:1152000,mid:2100000,high:limited?4200000:8294400}[q.value]
    // A transient 0x0 viewport can occur as the address bar or IME moves.
    const {width,height}=viewport
    if(!width||!height)return
    const dpr=Math.min(devicePixelRatio,ratio,Math.sqrt(res/(width*height)))
    if(canvas.width!==Math.floor(width*dpr)||canvas.height!==Math.floor(height*dpr)||renderer.getPixelRatio()!==dpr){
      renderer.setDrawingBufferSize(width,height,dpr)
      display.invalidate()
    }
    angles.resize(width<height)
    camera.aspect=width/height;camera.updateProjectionMatrix()
  }
  const maxAniso=renderer.capabilities.getMaxAnisotropy()
  const textures=new Set()
  scene.traverse(o=>{
    if(o.material?.map?.generateMipmaps)textures.add(o.material.map)
  })
  function quality(){
    $('qualityNote').textContent=labels[q.value]
    weave.value=q.value==='high'?1:0
    for(const texture of textures){
      const level=Math.min(maxAniso,{low:1,mid:2,high:16}[q.value])
      if(texture.anisotropy!==level){texture.anisotropy=level;texture.needsUpdate=true}
    }
    const dim=Math.min(renderer.capabilities.maxTextureSize,
      {low:1024,mid:1536,high:limited?3072:4096}[q.value])
    if(dim!==sun.shadow.mapSize.x){
      sun.shadow.mapSize.set(dim,dim)
      if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
    }
    const filter=q.value==='high'?T.PCFSoftShadowMap:T.PCFShadowMap
    if(renderer.shadowMap.type!==filter||sun.castShadow!==shadows.checked){
      renderer.shadowMap.type=filter
      sun.castShadow=renderer.shadowMap.enabled=shadows.checked
      const affected=new Set()
      scene.traverse(obj=>{if(obj.receiveShadow&&obj.material)affected.add(obj.material)})
      for(const material of affected)material.needsUpdate=true
    }
    configureShadow(q.value==='high')
    renderer.shadowMap.needsUpdate=true
    resize()
  }
  q.onchange=shadows.onchange=quality
  quality();window.addEventListener('resize',resize)
  canvas.addEventListener('webglcontextrestored',()=>{
    sun.shadow.map?.dispose()
    sun.shadow.map=null
    quality()
  })
  function savePhoto(){
    drawFrame()
    canvas.toBlob(blob=>{
      if(!blob)return toast('照片保存失败')
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='竹影二中-'+(event.spectating?'跨年烟花':$('where').textContent)+'-'+Date.now()+'.png'
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
      if(!event.spectating)toast('已拍摄校园照片')
    })
  }
  function drawFrame(){
    renderer.render(scene,camera)
    display.present()
  }
  function panel(name){
    const close=name==='close'||!$(name).hidden
    audio.pause(!close)
    $('over').hidden=close;$('manual').hidden=close||name!=='manual';$('atlas').hidden=close||name!=='atlas'
    $('inventory').hidden=close||name!=='inventory'
    $('missions').hidden=close||name!=='missions'
    $('story').hidden=close||name!=='story'
    play.stop()
    input.clear();document.exitPointerLock?.()
    if(name==='atlas'&&!close)resetDirectory(flying?drone:game.pos)
    if(name==='manual'&&!close){
      $('about').open=false
      $('manual').scrollTop=0
    }
    map(flying?drone:game.pos,s.yaw,true)
  }
  function go(i){
    car.exit(true)
    $('garage').hidden=false
    play.cancel()
    const [name,x,z,yaw,pitch,floor=0]=Array.isArray(i)?i:stops[i]
    flying=false;droneVel.setScalar(0);input.mode(false);syncEquipment()
    s.yaw=yaw;s.pitch=pitch;s.zoom=4.25
    view(preference?preference==='first':!!floor)
    game.teleport(x,z,floor+.91)
    walker.root.rotation.y=yaw;boom=s.zoom;targetY=floor+1.52
    panel('close');update(0)
    map(game.pos,s.yaw,true)
    if(elapsed>0)toast(name)
  }
  function action(name){
    if(name==='inScene')return !!(event.spectating||hoops?.active||social?.active)
    if(event.spectating)return false
    if(hoops.active||social?.active)return false
    if(name==='contacts'&&!car.active)return social.contacts()
    if(name==='feature'&&!$('missions').hidden)return social.story()
    if(name==='freeThrow'&&!$('missions').hidden)return startHoops()
    if(name==='isDriving')return car.active
    if(car.active&&['bag','punch','pov','board','talk','jobs','use','life'].includes(name))return false
    if(name==='car'&&$('over').hidden&&!flying){
      if(car.active){car.exit();targetY=game.pos.y+1.53;boom=s.zoom}
      else{if(play.riding)play.toggle();play.stop();car.enter()}
      syncDoor();return
    }
    if(car.active&&(name==='reset'||name==='resetCar'))return car.reset()
    if(name==='canPlay')return !car.active&&!flying&&$('over').hidden
    if(name==='bag')return openBag()
    if(name==='use'){
      if(flying||!$('over').hidden)return false
      if(!school.prompt){
        if(!car.nearby)return false
        action('car');return true
      }
      if(!school.use())toast('请稍等，或往门外退一步')
      syncDoor()
      return true
    }
    if(name==='punch'){
      if(!flying&&$('over').hidden)arcade.punch()
      return
    }
    if(name==='life')return $('story').hidden?life.open():panel('close')
    if(name==='talk'&&$('over').hidden&&!flying)return social.talk()
    if(name==='jobs'){play.menu();return panel('missions')}
    if(!$('missions').hidden && ['delivery','race','cancelJob'].includes(name)){
      panel('close')
      if(name==='cancelJob')play.cancel()
      else play.start(name==='delivery'?0:1)
      return
    }
    if(name==='isFlying')return flying
    if(name==='map'||name==='help'||name==='close')return panel(name==='map'?'atlas':name==='help'?'manual':'close')
    if(name==='reset')return go(0)
    if(!$('over').hidden)return
    if(name==='board'&&!flying)play.toggle()
    if(name==='walk'||name==='air'){
      if(car.active){car.exit();if(car.active)return}
      if(name==='walk'&&!flying)return
      play.stop();flying=!flying
      if(flying){
        onFoot={yaw:s.yaw,pitch:s.pitch}
        drone.copy(game.pos);drone.y=Math.max(42,game.pos.y+33)
        droneVel.setScalar(0);s.pitch=-.53;s.fov=60
        if(event.rehearsing)faceFireworks()
        toast('无人机巡查 · '+(limited?'右下角控制升降':'Q 下降  /  E 上升'))
      }else {
        Object.assign(s,onFoot);toast('已返回步行位置')
      }
      $('garage').hidden=flying
      input.mode(flying);syncEquipment();syncDoor()
    }
    if(name==='pov'&&!flying){view(!first,true);toast(first?'第一人称':'第三人称')}
    if(name==='photo')savePhoto()
    if(name==='sound')audio.toggle()
    if(name==='full'){
      if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>toast('当前浏览器不支持全屏'))
      else document.exitFullscreen?.()
    }
  }
  let lastShadowTime=-1
  const lastLight=new V(),focus=new V(),heading=new V()
  const pivot=new V(),dir=new V(),right=new V(),goal=new V(),sweep=new V()
  let inNight=false
  function illuminate(){
    const flash=event.running?event.render():null
    if(event.night||inNight){
      life.light(event.night,flash)
      night.value=event.night?1:1-T.MathUtils.smoothstep(hemi.intensity,1.07,1.43)
    }
    inNight=event.night
    const flyingNow=event.spectating||flying
    const size=event.spectating?156:flyingNow?clamp(camera.position.y*1.67,72,285):47
    focus.copy(flyingNow?camera.position:game.pos)
    if(event.spectating)focus.copy(fireworksSite)
    else if(flyingNow&&s.pitch<=-.07)focus.addScaledVector(heading.set(-Math.sin(s.yaw),0,-Math.cos(s.yaw)),
      Math.min(190,Math.max(0,Math.tan(1.57+s.pitch))*camera.position.y*.68))
    focus.y=flyingNow?9:game.pos.y+4
    const snap=2*size/sun.shadow.mapSize.x
    for(const k of ['x','z'])focus[k]=Math.round(focus[k]/snap)*snap
    sun.target.position.copy(focus)
    sun.position.copy(skyDome.material.uniforms.sunDir.value).multiplyScalar(255).add(focus)
    const sh=sun.shadow.camera
    if(sh.right!==size){
      sh.left=sh.bottom=-size;sh.right=sh.top=size
      sh.updateProjectionMatrix()
    }
    sun.shadow.normalBias=flyingNow ? .105 : q.value==='high' ? .026 : .045
    scene.fog.density=flyingNow?.00142:.00212
    range.update(flyingNow)
    renderer.shadowMap.autoUpdate=q.value==='high'
    if(q.value!=='high'){
      const didMove=sun.position.distanceToSquared(lastLight)>.09
      if(didMove||elapsed-lastShadowTime>1/(q.value==='mid'?22:12)){
        renderer.shadowMap.needsUpdate=true
        lastShadowTime=elapsed;lastLight.copy(sun.position)
      }
    }
  }
  function update(dt){
    event.tick()
    if(event.spectating){
      event.compose()
      arcade.group.visible=false
      skyDome.position.copy(camera.position)
      illuminate()
      green.update(elapsed+performance.now()*.001,camera,q.value,true)
      return
    }
    if(social?.active){
      social.update(dt)
      skyDome.position.copy(camera.position)
      illuminate();green.update(elapsed,camera,q.value,false)
      return
    }
    elapsed+=dt
    if(hoops.active){
      hoops.update(dt)
      skyDome.position.copy(camera.position)
      illuminate();green.update(elapsed,camera,q.value,false)
      return
    }
    arcade.group.visible=true
    let [mx,my,mz]=input.poll(dt)
    if(!flying&&!play.riding&&life.boost){mx*=1.25;mz*=1.25}
    if(!flying&&!car.active)[mx,mz]=play.drive(mx,mz,dt)
    buffer+=dt
    while(buffer>=timestep){
      if(car.active)car.step(timestep)
      else game.step(flying?0:mx,flying?0:mz,!flying&&s.jump,!flying&&!play.riding?s.yaw:undefined)
      s.jump=false;buffer-=timestep
    }
    car.tick(dt)
    school.update(dt,game.pos)
    syncDoor()
    const equipped=arcade.weapon!=='hand'
    if((first||equipped||game.vaulting)&&!flying)walker.root.rotation.y=s.yaw
    else if(!flying&&Math.hypot(mx,mz)>.2){
      const a=Math.atan2(-mx,-mz)-walker.root.rotation.y
      walker.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*14))
    }
    const lift=play.riding ? .12 : 0
    walker.root.position.copy(game.pos);walker.root.position.y+=lift
    walker.update(dt,play.riding?0:game.speed,game.grounded,game.velocity.y,game.tuck)
    walker.firstPerson(first&&!flying)
    life.tick(dt,flying||car.active)
    night.value=1-T.MathUtils.smoothstep(hemi.intensity,1.07,1.43)
    play.tick(game.pos,car.active?car.yaw:s.yaw,dt,flying,car.active?Math.abs(car.speed):game.speed)
    shade.position.copy(game.pos);shade.position.y+=.022;shade.visible=game.grounded
    audio.update(dt,!play.riding&&!car.active&&!flying&&game.grounded?game.speed:0,car.active?car.speed:0)
    camera.rotation.set(s.pitch,s.yaw,0,'YXZ')
    const fov=car.active?60+Math.abs(car.speed)*.24:flying?s.fov:(first?angles.first.angle:angles.third.angle)
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    if(car.active){
      car.follow(camera,dt);walker.root.visible=shade.visible=false
    }else if(flying){
      droneVel.lerp(goal.set(mx,my,mz),1-Math.exp(-dt*13))
      goal.copy(droneVel).multiplyScalar(dt)
      // Axis-separated sweep lets the aircraft slide along a facade.
      for(const k of ['x','z','y'])game.fly(drone,sweep.setScalar(0).setComponent('xyz'.indexOf(k),goal[k]))
      camera.position.copy(drone);walker.root.visible=true
      const meter=$('telemetry').querySelector('span'),reading=drone.y.toFixed(1)+' m  ·  '+droneVel.length().toFixed(1)+' m/s'
      if(meter.textContent!==reading)meter.textContent=reading
    }else{
      targetY=T.MathUtils.lerp(targetY,game.pos.y+lift+(first?1.616:1.486),game.grounded?1-Math.exp(-dt*19):1)
      pivot.set(game.pos.x,targetY,game.pos.z)
      camera.getWorldDirection(dir).negate()
      if(equipped&&!first){
        right.set(Math.cos(s.yaw),0,-Math.sin(s.yaw))
        pivot.addScaledVector(right,game.clearance(pivot,right,.56))
      }
      let desired=first?0:game.clearance(pivot,dir,s.zoom)
      if(dir.y<0)desired=Math.min(desired,Math.max(0,(targetY-Math.min(0,game.pos.y)-.22)/-dir.y))
      boom=Math.min(desired,boom+dt*6)
      camera.position.copy(pivot).addScaledVector(dir,boom)
      if(first){
        camera.position.x-=Math.sin(s.yaw)*.24
        camera.position.z-=Math.cos(s.yaw)*.24
      }
      walker.root.visible=first||boom>.73
    }
    skyDome.position.copy(camera.position);animateFriends(elapsed,dt);social?.scan(flying||car.active,dt);arcade.update(dt,s,first,flying||car.active);illuminate();green.update(elapsed,camera,q.value,flying)
    map(flying?drone:game.pos,s.yaw)
  }
  social=createSocial({scene,camera,game,walker,shade,friends,life,arcade,go,play,panel,update,renderer,canvas,audio,s,startHoops})
  const frame=now=>{
    const delta=then?Math.min((now-then)*.001,.102):timestep
    then=now
    if(!document.hidden&&!display.lost){
      const live=$('over').hidden&&!social?.paused
      if(live)update(delta)
      else event.tick()
      if(live||display.dirty)drawFrame()
    }
    requestAnimationFrame(frame)
  }
  $('status').textContent='正在生成竹影与光照…'
  const launch=new URLSearchParams(location.search)
  const stop=Number(launch.get('stop'))
  const direct=Number.isInteger(stop)&&stop>=1&&stop<=stops.length
  const classroom=classStop(launch.get('room'))
  const rehearsal=launch.get('fireworks')==='test'&&!launch.has('story')&&!launch.has('meet')&&!launch.has('hoops')
  const courtStart=rehearsal&&!direct&&!classroom&&launch.get('drive')!=='1'
  go(classroom??(direct?stop-1:courtStart?22:0))
  if(courtStart){
    view(preference==='first')
    boom=s.zoom
    faceFireworks()
  }
  else if(!direct&&!classroom)life.restore()
  walker.root.rotation.y=s.yaw
  if(launch.get('drive')==='1')action('car')
  else if(launch.get('equip')==='ak'){
    arcade.equip('pulse')
    syncEquipment()
    view(true) // Preview in first person without overwriting the saved preference.
  }
  if(game.pos.y>.6)targetY=game.pos.y+(first?1.616:1.486)
  update(timestep*2)
  if(launch.get('story')==='1')social.story()
  else if(launch.has('meet')&&classmates[launch.get('meet')]?.name)social.meet(+launch.get('meet'))
  else if(launch.get('hoops')==='1')startHoops()
  if(!testing||!location.search.includes("skip"))drawFrame()
  $('loading').hidden=true
  // Begin the ten seconds after the first campus frame, not during loading.
  if(rehearsal){
    if(testing)event.startTest()
    else requestAnimationFrame(()=>event.startTest())
  }
  const credit=document.querySelector('.place .author')
  setTimeout(()=>{credit.style.opacity='0'},3700)
  setTimeout(()=>{credit.hidden=true},4000)
  setTimeout(()=>{$('touchHint').style.opacity=0},6500)
  if(import.meta.env.DEV){
    window.demo={event,car,school,arcade,input,life,hoops,social,play,scene,camera,renderer,game,walker,friends,update,action,go,boxes,s,drone,green,draw:()=>{update(.0167);drawFrame()}}
    window.demo.connectLobby=async onChange=>{
      const {connectLobby}=await import('./lobby.js')
      return connectLobby({onChange,readPose:()=>{
        const {x,y,z}=car.active?car.root.position:game.pos
        return {x,y,z,yaw:car.active?car.yaw:walker.root.rotation.y,mode:car.active?'drive':'walk'}
      }})
    }
    if(testing)return
  }
  requestAnimationFrame(frame)
}
boot().catch(err=>{
  console.error(err);$('status').textContent='加载失败，请用支持 WebGL 2 的新版浏览器打开。'+err.message
})
