import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(120000)
  await p.goto('http://127.0.0.1:5193/?testing&skip')
  await p.waitForFunction(()=>window.demo)
  await p.tap('#help')
  assert.equal(await p.inputValue('#quality'),'high')
  assert.ok(await p.isChecked('#shadows'))
  await p.selectOption('#viewMode','first')
  await p.tap('#close')
  await p.tap('#map')
  console.log('visible map',await p.evaluate(()=>[stops.clientHeight,stops.scrollHeight]))
  await p.locator('#stops button').nth(16).tap()
  const result=await p.evaluate(()=>{
    const {game,s,school,action,go,update,camera,arcade,friends,renderer}=demo
    const tick=(n=1)=>{for(let i=0;i<n;i++)update(1/60)}
    const demand=(ok,msg)=>{if(!ok)throw Error(msg+' '+game.pos.toArray())}
    const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
    function walk(x,z){
      key('KeyW',true)
      for(let k=0;k<550;k++){
        const dx=x-game.pos.x,dz=z-game.pos.z
        if(Math.hypot(dx,dz)<.116)break
        s.yaw=Math.atan2(-dx,-dz);tick()
      }
      key('KeyW',false);tick(14)
      demand(Math.hypot(x-game.pos.x,z-game.pos.z)<.16,'walk '+[x,z])
    }
    tick(15)
    demand(game.pos.distanceTo(camera.position)<1.8,'first person')
    walk(-159,-2.45);walk(-159,-8.72);walk(-156.46,-8.72);walk(-156.46,-2.54)
    demand(Math.abs(game.pos.y-3.76)<.06,'2F')
    walk(-159.37,-2.54);walk(-159.37,-.12);walk(-164,-.12)
    demand(school.prompt.includes('高二（25）班')&&!document.querySelector('#use').hidden,'door 高二（25）班')
    document.querySelector('#use').click();tick(24)
    walk(-164,-3.11)
    demand(school.location.includes('高二（25）班'),'enter 高二（25）班')
    key('KeyE',true);key('KeyE',false);tick(24)
    demand(school.prompt.startsWith('开门'),'close inside')
    go(17);tick(20);walk(-12,103);walk(-12,108.5)
    demand(Math.abs(game.pos.y-1.71)<.05,'terrace')
    walk(-12,114)
    demand(game.pos.y<.05,'court access')
    demand(demo.scene.getObjectByName('校园建筑').children.filter(m=>m.name.includes('六层围网宿舍')).length===4,'four dorms')
    game.teleport(55,171);tick(12);walk(40,171)
    demand(game.pos.y<.05,'old east edge clear')
    go(19);tick(25);walk(55,139.5)
    walk(62,139.5)
    demand(Math.abs(game.pos.y-1.5)<.05,'dorm terrace')
    for(const x of [71,81,91,101,111,119])walk(x,139.5)
    demand(game.pos.y<.05,'dorm passage')
    go(18);tick(30)
    demand(school.location.includes('七楼天台')&&Math.abs(game.pos.y-22.56)<.05,'roof')
    go(0);tick(25)
    const actor=friends[0],target=actor.f.root.position
    game.teleport(target.x,target.z+5);s.yaw=0;s.pitch=-.14
    tick(12)
    document.getElementById('bag').click()
    document.querySelector('[data-item="nova"]').click()
    const before=arcade.coins
    key('KeyG',true);tick(8);key('KeyG',false);tick(50)
    const reward=arcade.dropped
    demand(actor.out&&reward>=1&&reward<=5&&arcade.coins===before,'dropped')
    walk(target.x,target.z)
    demand(arcade.coins===before+reward,'pickup')
    demand(document.getElementById('quality').value==='high','quality unchanged')
    return {reward,coins:arcade.coins,antialias:renderer.getContext().getContextAttributes().antialias}
  })
  assert.deepEqual(errors,[])
  console.log('PASS real walking, first person, stairs, classroom 高二（25）班, door, terrace, light tag and pickup',result)
}finally{await b.close()}
