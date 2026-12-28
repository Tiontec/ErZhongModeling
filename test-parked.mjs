import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const server=await createServer({server:{host:'127.0.0.1',port:5263,hmr:false}})
await server.listen()
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(100000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await p.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('失败'))
  assert(await p.evaluate(()=>!!window.demo),await p.innerText('#status'))
  const tick=n=>p.evaluate(n=>{
    const {car,game,scene}=demo
    for(let i=0;i<n;i++)demo.update(1/60)
    const driver=car.root.getObjectByName('Model 3 · 驾驶人')
    return {
      speed:car.speed,active:car.active,nearby:car.nearby,pos:game.pos.toArray(),yaw:car.yaw,
      angle:car.root.getObjectByName('Model 3 · 驾驶门').rotation.y,
      color:car.root.getObjectByName('Model 3 · 车漆').material.color.getHex(),
      seated:driver.visible&&Math.abs(driver.position.x+.417)<.01,
      parked:scene.children.filter(o=>o.visible&&o.name==='Model 3 · 路边停车').map(o=>o.position.toArray())
    }
  },n)
  const shot=async name=>{
    if(!process.env.SHOTS)return
    mkdirSync('generated/tests',{recursive:true})
    await p.evaluate(()=>demo.draw())
    await p.screenshot({path:'generated/tests/parked-'+name+'.jpg',quality:94})
  }
  assert.equal((await tick(1)).nearby,false)
  const colors=new Set()
  for(const [x,z,yaw] of [[-42.15,152,Math.PI],[-42.15,213,Math.PI],[-217,8,-Math.PI/2],[-132.4,124,-Math.PI/2],[-132.4,127,-Math.PI/2],[-42.12,70,Math.PI]]){
    await p.evaluate(([x,z,a])=>demo.game.teleport(x-1.39*Math.cos(a),z+1.39*Math.sin(a)),[x,z,yaw])
    const before=await tick(12)
    assert(before.nearby&&!before.active)
    assert.equal(before.parked.length,5)
    colors.add(before.color)
    assert(await p.isVisible('#use'))
    if(z===152)await p.keyboard.press('e')
    else await p.tap('#use')
    const open=await tick(28)
    assert(open.active&&!open.nearby&&open.angle<-.9&&open.speed===0)
    assert(Math.abs(open.pos[0]-x)<.1&&Math.abs(open.pos[2]-z)<.1&&Math.abs(open.yaw-yaw)<.01)
    if(z===152)await shot('door')
    const closed=await tick(36)
    assert(closed.seated&&closed.angle===0)
    // Both 德洋楼 bays face the building. Reverse out of these two.
    const key=x===-132.4?'s':'w'
    await p.keyboard.down(key)
    const moving=await tick(68)
    await p.keyboard.up(key)
    console.log(z,open.color.toString(16),moving.pos,moving.speed)
    assert(key==='s'?moving.speed< -6:moving.speed>7)
    assert(Math.hypot(moving.pos[0]-x,moving.pos[2]-z)>4.5)
    await p.tap('#car')
    const exit=await tick(24)
    assert(!exit.active&&exit.nearby&&exit.angle<-.9)
    assert.equal((await tick(40)).angle,0)
  }
  assert.equal(colors.size,6)
  // Check the white car stayed in its new position and is solid on foot.
  const {parked}=await tick(1)
  const [x,,z]=parked.find(([x,,z])=>x>-44&&z>153&&z<162)
  const stopped=await p.evaluate(([x,z])=>{
    demo.game.teleport(x+3,z)
    for(let i=0;i<60;i++)demo.game.step(-4,0)
    return demo.game.pos.x
  },[x,z])
  assert(stopped>x+1&&stopped<x+1.5)
  assert.deepEqual(errors,[])
  console.log('PASS six parked cars: E, touch, door, driver, six colours, driving, exit, solid parked car')
}finally{await b.close();await server.close()}
