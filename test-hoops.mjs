// Run against npm run dev -- --port 5193. Set SHOTS=1 to save game frames.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(180000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  await p.goto('http://127.0.0.1:5193/?testing&skip')
  await p.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('加载失败'))
  assert(await p.evaluate(()=>!!window.demo),await p.innerText('#status'))
  const shot=async name=>{
    if(!process.env.SHOTS)return
    mkdirSync('generated/tests',{recursive:true})
    await p.evaluate(()=>demo.draw())
    await p.screenshot({path:'generated/tests/hoops-'+name+'.jpg',quality:92})
  }
  const active=()=>p.evaluate(()=>demo.hoops.active)
  const tick=(seconds,rate=60)=>p.evaluate(({seconds,rate})=>{
    for(let i=0;i<Math.round(seconds*rate);i++)demo.update(1/rate)
  },{seconds,rate})
  const start=async()=>{
    await p.tap('#jobs');await p.tap('#freeThrow')
    assert(await active())
    assert(await p.isHidden('#hud'))
    assert(await p.isVisible('#hoopShoot'))
  }
  const aim=async n=>p.evaluate(n=>{
    const band=document.querySelector('#hoopBand').style
    const target=(parseFloat(band.left)+parseFloat(band.width)/2)/100
    const frames=Math.round(120*target/(.8+n*.055))
    for(let i=0;i<frames;i++)demo.update(1/120)
  },n)
  const client=await p.context().newCDPSession(p)
  const press=async()=>{
    const {x,y,width,height}=await p.locator('#hoopShoot').boundingBox()
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]})
  }
  const release=()=>client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  const state=()=>p.evaluate(()=>[demo.game.pos.x,demo.game.pos.z,document.getElementById('life').innerText])
  await start()
  await shot('start')
  await press()
  await tick(.08)
  await release()
  await tick(2.85)
  assert.equal(await p.locator('#hoopAttempts .miss').count(),1)
  await p.keyboard.down('Space')
  await tick(.32)
  await p.keyboard.press('Escape')
  await p.keyboard.up('Space')
  assert(!(await active()))
  assert.match((await state())[2],/¥12/)
  await start()
  const initial=await state()
  for(let i=0;i<5;i++){
    if(i%2===0)await press()
    else await p.keyboard.down('Space')
    await aim(i)
    if(i%2===0)await release()
    else await p.keyboard.up('Space')
    const fps=[30,60,120,15,24][i]
    await tick(.60,fps)
    if(i===0)await shot('flight')
    await tick(.72,fps)
    if(i===0)await shot('net')
    await tick(1.6,fps)
    assert.equal(await p.locator('#hoopAttempts .made').count(),i+1)
  }
  await shot('finish')
  assert(await p.isVisible('#hoopFinish'))
  assert.deepEqual(await state(),initial)
  await p.tap('#hoopAgain')
  assert(await active())
  assert.equal(await p.locator('#hoopAttempts .made').count(),0)
  await p.setViewportSize({width:390,height:844})
  await tick(.04)
  await shot('portrait')
  await p.tap('#hoopLeave')
  assert(!(await active()))
  assert(await p.isVisible('#hud'))
  assert.match((await state())[2],/¥17/)
  assert.equal(await p.evaluate(()=>localStorage.getItem('erzhong.five-shots.v1')),'5')
  assert.deepEqual(errors,[])
  console.log('PASS basketball, real touch hold/release, keyboard, rim misses, 5 goals, replay, exit, one-time reward')
}finally{await browser.close()}
