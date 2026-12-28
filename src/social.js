import {viewport} from './landscape.js'
import {westLevel} from './grades.js'
import {Vector3,MathUtils} from 'three'
import {$,icon,toast} from './ui.js'
import {classmates as cast,reply} from './classmates.js'
import {notebook} from './notebook.js'
import {conversationRig} from './cinema.js'
import {feature,locations} from './feature.js'
import {phone} from './phone.js'
import './social.css'

// Only one overlay can own the camera and input. Walking, driving and time
// are suspended while a conversation, the phone or a photo is on screen.
export function createSocial({scene,camera,game,walker,shade,friends,life,arcade,go,play,panel,update,renderer,canvas,audio,s,startHoops}){
  document.body.insertAdjacentHTML('beforeend',`
  <div id="dialogue" hidden>
    <div class="cineTop"><span id="chapter"></span><button id="angle">${icon('camera')} 换镜头</button>
    <button id="writeDM">发消息</button><button class="bye" aria-label="结束对话">${icon('close')}</button></div>
    <div id="lines" aria-live="polite"><div><strong id="speaker"></strong><span id="relation"></span></div><p id="subtitle"></p></div>
    <div id="answers"></div>
  </div>
  <div id="phone" hidden></div>
  <div id="lens" hidden>
    <div class="cineTop"><span id="frameNote"></span><button class="bye" aria-label="退出取景">${icon('close')}</button></div>
    <div id="reticle"></div><div id="subject"></div>
    <div class="photoBar"><button id="aim">自动对准</button><button id="snap">${icon('camera')} 拍照</button></div>
  </div>
  <div id="print" hidden>
    <article><header><strong>竹 影</strong><span id="printTag"></span><button class="bye" aria-label="关闭照片">${icon('close')}</button></header>
    <img id="negative" alt="我拍摄的校园"><h2 id="printTitle"></h2><p id="caption"></p>
    <footer><button id="again"></button><a id="download" download="竹影二中.jpg">保存照片</a><button id="approve"></button></footer></article>
  </div>`)
  $('hud').insertAdjacentHTML('beforeend','<button class="glass" id="trail" hidden></button>')
  const rig=conversationRig({camera,game,walker,shade})
  const book=notebook(cast,reply,()=>({location:$('where').textContent,day:life.day,time:life.time}),id=>dm.incoming(id))
  const dm=phone({book,cast,openMeet:id=>arrive(id,false),back:leave,updateBadge,audio})
  const task=feature({book,life,say,arrive,leave,shoot,issue,hoops(){leave();startHoops()}})
  const story=book.story
  const from=new Vector3(),toward=new Vector3()
  let mode='',near=-1,id=-1,wait,elapsed=0,drag,pan=0,tilt=0,photo='',camZoom=0
  const actor=k=>k===18?life.actors[0]:k===19?life.actors[2]:friends[k]?.f
  function updateBadge(){
    $('contacts').classList.toggle('newDM',book.unread>0)
    $('featureStatus').textContent=task.label
    $('trail').textContent='◇  '+task.label
    $('trail').hidden=!task.goal
  }
  updateBadge()
  function scan(away,dt){
    elapsed-=dt
    if(dt>0&&!away&&elapsed>0&&(!wait||!wait.out))return
    elapsed=.095
    let next=away?-1:([18,20,19][life.near]??-1)
    if(!away&&next<0&&game.pos.y<1.8){
      let closest=3.55
      from.copy(game.pos);from.y+=1.25
      for(const [i,person] of friends.entries()){
        const {root}=person.f
        if(person.out||!root.visible)continue
        toward.subVectors(root.position,game.pos);toward.y=0
        const d=toward.length()
        if(d>=closest||d>.05&&game.clearance(from,toward.normalize(),d)<d-.1)continue
        closest=d;next=i
      }
    }
    if(near===next)return
    if(wait)wait.wait=false
    near=next;wait=friends[near]
    if(wait)wait.wait=true
    $('talk').hidden=near<0
    if(near>=0)$('talk').textContent=near===20?'饭堂 · 取餐 / 购买':'对话 · '+cast[near].name
  }
  function overlay(next){
    for(const key of ['dialogue','lens','print','phone'])$(key).hidden=key!==next
    $('hud').hidden=!!next
    mode=next
    if(next){
      $('toast').hidden=true
      arcade.group.visible=false
      audio.update(0,0,0)
    }
  }
  function leave(){
    rig.release()
    document.activeElement?.blur()
    drag=null
    for(const a of life.actors)a.badge.visible=true
    overlay('')
    elapsed=0;updateBadge();update(0)
  }
  function contacts(k){
    if(mode)leave()
    panel('close');overlay('phone');dm.open(k)
  }
  function say(title,text,choices,gesture='talk',angle='shoulder'){
    const person=cast[id],hero=angle==='player'
    $('chapter').textContent=title
    $('speaker').textContent=hero?'我':person.name
    $('relation').textContent=hero?'':person.club+'　♥ '+book.entries[id].bond
    $('subtitle').textContent=text
    const buttons=$('answers')
    buttons.replaceChildren()
    for(const [label,fn] of choices.filter(Boolean)){
      const b=document.createElement('button')
      b.textContent=label;b.onclick=fn
      buttons.append(b)
    }
    rig.cue(angle,gesture,MathUtils.clamp(text.length*.124,1.6,6))
    updateBadge()
  }
  function greet(first=false){
    const p=cast[id]
    const errand=id===18&&life.stage===0?'接下委托 · 奖励 ¥8':id===19&&life.stage===2?'递上打包餐 · 领取 ¥8':null
    const finish=()=>{const n=id;leave();life.errand(n)}
    const extra=p.tip
    const chat=()=>{
      book.bond(id,'chat',6)
      say('课间闲聊',p.topic,[
        ['后来呢？',()=>{
          book.bond(id,'story',6)
          say('课间闲聊',p.story,[['还有什么小窍门？',tip],['回到话题',()=>greet()]],'smile','wide')
        }],['有什么小窍门？',tip],['回头聊',leave]
      ],'talk','close')
    }
    const tip=()=>say('同学手记',extra,[['再聊点别的',()=>greet()],['下次见',leave]],'nod','close')
    const intro=first?p.hello:id===19&&life.stage===2?'是给我带的饭吗？刚训练完，我正饿着呢。':p.hello
    say(first?'初次见面':'放学以后',intro,[task.current(id),errand&&[errand,finish],[p.question,chat],['下次见',leave]],first?'wave':'smile')
  }
  function begin(n,auto=false){
    id=n
    if(play.riding)play.toggle()
    panel('close')
    const first=book.meet(id)
    overlay('dialogue')
    rig.enter(actor(id))
    const beat=auto&&task.current(id)
    if(beat)beat[1]()
    else greet(first)
  }
  function arrive(n,auto=true){
    if(mode)leave()
    if(friends[n]?.out)return toast('这位同学暂时不在，稍后再找吧')
    go(n===19?5:0)
    const pos=actor(n).root.position
    from.copy(pos);from.y+=1.2
    for(const [x,z] of [[0,1],[1,0],[0,-1],[-1,0]]){
      if(game.clearance(from,toward.set(x,0,z),2)<1.85)continue
      game.teleport(pos.x+x*1.62,pos.z+z*1.62,.91+westLevel(pos.x+x*1.62,pos.z+z*1.62))
      s.yaw=Math.atan2(x,z);break
    }
    update(0);begin(n,auto)
  }
  function talk(){
    if(near===20)return life.talk()
    if(near>=0&&!friends[near]?.out)begin(near)
  }
  $('trail').onclick=task.continueStory
  $('writeDM').onclick=()=>contacts(id)
  $('angle').onclick=rig.cycle
  for(const b of document.querySelectorAll('.bye'))b.onclick=leave
  function shoot(){
    if(mode)leave()
    const loc=locations[story.route]
    const floor=loc.floor??0
    go(loc.stop);game.teleport(...loc.spot,floor+.91);update(0)
    walker.root.visible=shade.visible=false
    for(const a of life.actors)a.badge.visible=false
    overlay('lens')
    camera.position.set(loc.spot[0],floor+1.64,loc.spot[1])
    pan=.27*Math.min(1,camera.aspect);tilt=.03;camZoom=0
    $('frameNote').textContent=''
    update(0)
  }
  function point(){
    const loc=locations[story.route]
    camera.fov=49-camZoom
    camera.updateProjectionMatrix()
    camera.lookAt(loc.target)
    camera.rotateY(pan);camera.rotateX(tilt);camera.updateMatrixWorld()
    const ndc=toward.copy(loc.target).project(camera)
    // Compare in screen space so the 24vmin square works equally in both orientations.
    const ok=Math.max(Math.abs(ndc.x)*viewport.width,Math.abs(ndc.y)*viewport.height)<.24*Math.min(viewport.width,viewport.height)
    const marker=$('subject')
    marker.style.left=MathUtils.clamp(50+ndc.x*50,3,97)+'%'
    marker.style.top=MathUtils.clamp(50-ndc.y*50,4,96)+'%'
    $('reticle').classList.toggle('ready',ok)
    if($('snap').disabled===ok||!$('frameNote').textContent){
      $('snap').disabled=!ok
      $('frameNote').textContent=ok?'对焦完成 · '+loc.name:'拖动画面，让'+loc.prompt+'落入中央'
    }
  }
  $('lens').onpointerdown=e=>{
    if(e.target.closest('button'))return
    drag=e; $('lens').setPointerCapture(e.pointerId)
  }
  $('lens').onpointermove=e=>{
    if(drag?.pointerId!==e.pointerId)return
    const a=viewport.point(drag),b=viewport.point(e)
    pan=MathUtils.clamp(pan+(b.x-a.x)/viewport.height,-.58,.58)
    tilt=MathUtils.clamp(tilt+(a.y-b.y)/viewport.height,-.38,.38)
    drag=e;point()
  }
  $('lens').onlostpointercapture=()=>{drag=null}
  $('lens').onwheel=e=>{camZoom=MathUtils.clamp(camZoom-e.deltaY*.04,-12,19);point()}
  $('aim').onclick=()=>{pan=tilt=0;point()}
  $('snap').onclick=()=>{
    point()
    if($('snap').disabled)return
    // Read immediately after rendering. No permanent preserveDrawingBuffer.
    renderer.render(scene,camera)
    const img=document.createElement('canvas'),scale=Math.min(1,1120/Math.max(canvas.width,canvas.height))
    img.width=canvas.width*scale;img.height=canvas.height*scale
    img.getContext('2d').drawImage(canvas,0,0,img.width,img.height)
    photo=img.toDataURL('image/jpeg',.9)
    printPhoto(false)
  }
  function issue(){
    if(mode)leave()
    panel('close');photo=story.picture
    printPhoto(true)
  }
  function printPhoto(final){
    overlay('print')
    $('negative').src=$('download').href=photo
    $('printTag').textContent=final?'校刊　／　封底':'摄影　／　选片'
    $('printTitle').textContent=final?story.ending:locations[story.route].name
    $('caption').textContent=final?story.caption:'确认这张照片，交给小禾排版。'
    $('again').textContent=final?'重玩故事':'重新取景'
    $('again').onclick=()=>{if(final){book.restart();task.continueStory()}else shoot()}
    $('approve').textContent=final?'回到校园':'交给小禾'
    $('approve').onclick=()=>{
      if(final)return leave()
      story.picture=photo;story.stage=3;book.save()
      arrive(18)
    }
  }
  window.addEventListener('keydown',e=>{
    if(!mode||e.isComposing)return
    if(e.key==='Escape'){e.preventDefault();mode==='phone'?dm.escape():leave();return}
    if(mode==='phone'||e.repeat)return
    if(mode==='dialogue'&&/^[1-4]$/.test(e.key))$('answers').children[+e.key-1]?.click()
    if(e.key==='Enter'&&!e.target.closest('button,a')){
      e.preventDefault()
      if(mode==='dialogue')$('answers').firstElementChild?.click()
      else $(mode==='print'?'approve':'snap').click()
    }
    if(mode==='lens'&&e.key.startsWith('Arrow')){
      pan=MathUtils.clamp(pan+(e.key==='ArrowLeft'?.05:e.key==='ArrowRight'?-.05:0),-.58,.58)
      tilt=MathUtils.clamp(tilt+(e.key==='ArrowUp'?.05:e.key==='ArrowDown'?-.05:0),-.38,.38)
      point()
    }
  })
  return {book,contacts,talk,scan,story:task.continueStory,meet:n=>arrive(n,false),
    get active(){return !!mode},get paused(){return mode==='print'||mode==='phone'},
    get goal(){return task.goal},get mode(){return mode},
    update(dt){if(mode==='dialogue')rig.frame(dt);else if(mode==='lens')point()}}
}
