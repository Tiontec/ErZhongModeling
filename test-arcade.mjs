import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.goto('http://127.0.0.1:5193/?testing&skip')
  await page.waitForFunction(()=>window.demo||document.querySelector('#status')?.textContent.includes('失败'),null,{timeout:90000})
  if(!await page.evaluate(()=>!!window.demo))throw Error(await page.innerText('#status'))
  await page.tap('#bag')
  await page.tap('[data-item="nova"]')
  assert.equal(await page.evaluate(()=>demo.arcade.weapon),'nova')
  assert.equal(await page.isVisible('#fire'),true)
  if(process.env.SHOTS){
    mkdirSync('generated/tests',{recursive:true})
    for(const pose of ['third','first']){
      await page.evaluate(pose=>{
        if(pose==='first')demo.action('pov')
        for(let i=0;i<25;i++)demo.update(1/60)
        demo.draw()
      },pose)
      await page.screenshot({path:'generated/tests/arcade-'+pose+'.jpg',quality:93,timeout:90000})
    }
  }
  const result=await page.evaluate(()=>{
    const {game,walker,friends,arcade,camera}=demo
    const s={yaw:0,pitch:0,fire:false}
    // Local synthetic frame with an unobstructed lane, isolated from map layout.
    const clear=game.clearance
    game.clearance=(_o,_d,len)=>len
    const pos=game.pos.clone()
    const f=friends[0]
    friends.forEach(item=>item.f.root.visible=item===f)
    camera.position.copy(pos);camera.position.y+=1.35
    camera.rotation.set(0,0,0)
    f.f.root.position.copy(pos);f.f.root.position.z-=4
    const step=(n=1,flying=false)=>{
      for(let i=0;i<n;i++){
        walker.update(1/60)
        arcade.update(1/60,s,true,flying)
      }
    }
    const check=(ok,why)=>{if(!ok)throw Error(why)}
    const start=arcade.coins
    s.fire=true;step(16,true)
    check(!f.out,'Drone cannot play')
    game.clearance=()=>.1;step(57)
    check(!f.out,'Solid walls must occlude tags')
    game.clearance=(_o,_d,len)=>len
    step(63);s.fire=false;step(50)
    check(f.out&&!f.shadow.visible&&!f.f.root.visible,'Tag and pop')
    check(arcade.coins===start,'No payout before pickup')
    const count=arcade.dropped
    check(count>=1&&count<=5,'Coin count')
    game.pos.copy(f.f.root.position);step(5)
    check(arcade.coins===start+count&&arcade.dropped===0,'Pickup')
    check(+localStorage.getItem('erzhong.light-coins.v1')===arcade.coins,'Wallet persistence')
    step(19*60)
    check(!f.out,'Respawn')
    f.f.root.visible=true
    game.pos.copy(pos);arcade.equip('pulse');s.fire=true
    step(12)
    check(!f.out,'Three tags required')
    step(24);s.fire=false
    check(f.out,'Auto fire')
    step(19*60)
    f.f.root.visible=true
    arcade.equip('hand')
    f.f.root.position.copy(pos);f.f.root.position.z-=1.2
    arcade.punch();step(1)
    check(f.out,'Glove')
    game.clearance=clear
    return {count,total:arcade.coins,returned:arcade.weapon}
  })
  assert.equal(result.returned,'hand')
  await page.evaluate(()=>localStorage.setItem('erzhong.view','third'))
  await page.goto('http://127.0.0.1:5193/?testing&skip&equip=ak')
  await page.waitForFunction(()=>window.demo,null,{timeout:90000})
  assert.deepEqual(await page.evaluate(()=>[
    demo.arcade.weapon,document.getElementById('viewMode').value,
    localStorage.getItem('erzhong.view')
  ]),['pulse','first','third'])
  assert(await page.isVisible('#fire'))
  assert.deepEqual(errors,[])
  console.log('PASS AK entry, inventory, light tag, obstruction, respawn, grounded pickup, persistence, glove',result)
}finally{await browser.close()}
