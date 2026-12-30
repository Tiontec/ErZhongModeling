import * as T from 'three'
import { $,toast } from './ui.js'

// Checkpoints are on the existing road centre lines, in campus metres.
const routes=[
  {title:'放学速递',points:[
    [-39,35,'清华路取件'],[-39,99,'兴学路口'],[55,99,'篮球场北侧'],[55,171,'宿舍区路口'],[183,171,'送达饭堂']
  ]},
  {title:'环校计时',points:[
    [-39,99,'清华路起点'],[-39,264,'桃李园'],[55,264,'宿舍南路'],[183,264,'饭堂南侧'],[183,99,'饭堂北侧'],[55,99,'篮球场'],[-39,99,'冲线']
  ]}
]
export function afterSchool(scene,walker,reward){
  const board=new T.Group()
  walker.root.add(board)
  function part(geometry,color,x,y,z){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color}))
    mesh.position.set(x,y,z)
    mesh.castShadow=true
    board.add(mesh)
    return mesh
  }
  part(new T.BoxGeometry(.33,.046,.93),0xff833b,0,-.026,0)
  part(new T.BoxGeometry(.32,.01,.92),0x123436,0,0,0)
  const wheels=[]
  for(const side of [-1,1]){
    part(new T.BoxGeometry(.33,.043,.16),0xff833b,0,-.004,side*.53).rotation.x=-side*.28
    part(new T.BoxGeometry(.31,.034,.034),0x46536a,0,-.071,side*.34)
    for(const end of [-1,1]){
      wheels.push(part(new T.CylinderGeometry(.047,.047,.06,16).rotateZ(Math.PI/2),0xbffd68,end*.147,-.071,side*.34))
    }
  }
  board.visible=false
  const marker=new T.Group()
  const lime=new T.MeshBasicMaterial({color:0xe2ff55,side:T.DoubleSide})
  const ring=new T.Mesh(new T.RingGeometry(2.65,2.9,56),lime)
  ring.rotation.x=-Math.PI/2
  const jewel=new T.Mesh(new T.OctahedronGeometry(.47),lime)
  jewel.scale.y=1.48
  marker.add(ring,jewel)
  marker.visible=false
  scene.add(marker)
  let route=null,index=0,clock=0,ride=false,time=0
  const velocity=new T.Vector2()
  function toggle(){
    ride=!ride
    board.visible=ride
    velocity.set(0,0)
    $('board').classList.toggle('active',ride)
    $('board').setAttribute('aria-pressed',String(ride))
    toast(ride?'滑板 · 按住奔跑加速':'收起滑板')
  }
  function select(next){
    route=next
    index=clock=0
    marker.visible=!!route
    $('job').hidden=!route
    $('jobs').classList.toggle('active',!!route)
    $('cancelJob').hidden=!route
    if(route)toast(route.title+' · 穿过光圈开始')
  }
  function tick(pos,yaw,dt,flying,speed){
    time+=dt
    $('board').hidden=flying
    if(ride)for(const wheel of wheels)wheel.rotation.x-=speed*dt/.047
    if(!route)return
    if(index)clock+=dt
    let [x,z]=route.points[index]
    if(!flying && Math.hypot(x-pos.x,z-pos.z)<3){
      index++
      if(index===route.points.length){
        let result=route.title+'完成 · '+clock.toFixed(1)+' 秒'
        try{
          const key='erzhong.v1.'+route.title
          if(!localStorage.getItem(key)||clock<Number(localStorage.getItem(key))){
            localStorage.setItem(key,String(clock));result+=' · 新纪录'
          }
        }catch{}
        const amount=route===routes[0]?5:10
        reward(amount)
        select(null);toast(result+' · +¥'+amount);return
      }
    }
    const [px,pz,label]=route.points[index]
    marker.position.set(px,.11,pz)
    jewel.position.y=2.5+.2*Math.sin(time*3)
    jewel.rotation.y=time*2
    $('goal').textContent=label+' · '+Math.round(Math.hypot(px-pos.x,pz-pos.z))+' m'
    $('bearing').style.transform='rotate('+(yaw+Math.atan2(px-pos.x,pos.z-pz))+'rad)'
    $('progress').textContent=route.title+'   '+index+'/'+route.points.length+'   '+clock.toFixed(1)+' s'
  }
  function menu(){
    for(const [i,r] of routes.entries()){
      let best
      try{best=Number(localStorage.getItem('erzhong.v1.'+r.title))}catch{}
      $('best'+i).textContent=best?'最佳 '+best.toFixed(1)+' 秒':'暂无纪录'
    }
  }
  function drive(x,z,dt){
    if(!ride)return [x,z]
    const gain=Math.hypot(x,z)>2?2.45:3.6
    velocity.lerp(new T.Vector2(x*gain,z*gain),1-Math.exp(-dt*5))
    if(velocity.lengthSq()<.0001)velocity.set(0,0)
    return [velocity.x,velocity.y]
  }
  return {toggle,drive,tick,menu,stop:()=>velocity.set(0,0),
    start:i=>select(routes[i]),cancel:()=>select(null),
    get point(){return route?.points[index]},get riding(){return ride}}
}
