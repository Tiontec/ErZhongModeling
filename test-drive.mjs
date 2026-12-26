import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5256,hmr:false}})
await server.listen()
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
 const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(100000)
 const errors=[]
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.goto(server.resolvedUrls.local[0]+'?testing&skip&drive=1')
 await p.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('失败'))
 assert(await p.evaluate(()=>!!window.demo),await p.innerText('#status'))
 console.log('boot',await p.evaluate(()=>[demo.car.active,demo.game.pos.toArray(),demo.car.yaw]))
 const cdp=await p.context().newCDPSession(p)
 const press=async id=>{
   const {x,y,width,height}=await p.locator(id).boundingBox()
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2,id:21}]})
 }
 const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 const tick=async n=>p.evaluate(n=>{
   for(let i=0;i<n;i++)demo.update(1/60)
   const {car,game}=demo
   return {speed:car.speed,active:car.active,pos:game.pos.toArray(),yaw:car.yaw,roll:car.root.rotation.z+car.root.children[0].rotation.z}
 },n)
 await press('#jump')
 const fast=await tick(204);await release()
 console.log('full',fast)
 assert(fast.speed>22&&fast.pos[2]>107)
 await press('#dash')
 const braking=await tick(90);await release()
 assert.equal(braking.speed,0)
 await p.keyboard.down('s')
 const reverse=await tick(52)
 await p.keyboard.up('s');assert(reverse.speed<-4)
 await p.keyboard.down('w');await p.keyboard.down('d')
 const turn=await tick(126);await p.keyboard.up('d')
 console.log('steer',turn);assert(Math.abs(turn.yaw-fast.yaw)>.1&&Math.abs(turn.roll)<.4)
 await tick(180);await p.keyboard.up('w')
 await p.evaluate(()=>{demo.car.root.rotation.z=Math.PI})
 await p.tap('#resetCar')
 const reset=await tick(6)
 console.log('reset',reset);assert(reset.active&&reset.speed===0&&Math.abs(reset.roll)<.1)
 // Place a wall on the test road. Hold full throttle and verify that
 // the nose stays in front of it. Then reverse clear without resetting.
 await p.evaluate(()=>{const {game}=demo;game.staticBox(game.pos.x,game.pos.z+12,9,.12,2)})
 await p.keyboard.down('w')
 const wall=await tick(155);await p.keyboard.up('w')
 assert(wall.pos[2]-reset.pos[2]<9.66&&wall.pos[2]-reset.pos[2]>9.2)
 await p.keyboard.down('s');const back=await tick(58);await p.keyboard.up('s')
 assert(back.pos[2]<wall.pos[2]-2)
 console.log('wall and reverse',wall.pos,back.pos)
 await p.tap('#resetCar');await tick(8)
 await p.tap('#car');assert(!(await tick(30)).active)
 await p.tap('#air');await p.keyboard.down('w')
 const distance=await p.evaluate(()=>{const a=demo.drone.clone();for(let j=0;j<60;j++)demo.update(1/60);return demo.drone.distanceTo(a)})
 console.log('flight',distance);assert(distance>80)
 await p.keyboard.up('w');await p.tap('#walk');await p.tap('#car');await tick(12)
 if(!process.env.SKIP_SHOTS){
  await p.evaluate(()=>{demo.s.yaw=demo.car.yaw+.48;document.getElementById('toast').hidden=true;demo.draw()})
  await p.screenshot({path:'generated/drive.jpg',quality:93})
 }
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await b.close();await server.close()}
