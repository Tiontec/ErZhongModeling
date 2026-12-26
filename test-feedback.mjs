import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.setDefaultTimeout(120000)
  await p.addInitScript(()=>{
    window.oneshots=[]
    window.AudioContext=class extends AudioContext{
      constructor(...args){
        super(...args)
        window.ctx=this
      }
      createOscillator(){
        const osc=super.createOscillator()
        const freq=osc.frequency,begin=freq.setValueAtTime.bind(freq)
        freq.setValueAtTime=(value,time)=>{
          // Birds use frequencies above 1700 Hz and can overlap any effect.
          if(value<1700)oneshots.push(value)
          return begin(value,time)
        }
        return osc
      }
      createGain(){
        const gain=super.createGain()
        if(!window.master){
          window.master=gain
          window.meter=this.createAnalyser()
          gain.connect(meter)
        }
        return gain
      }
    }
  })
  await p.goto('http://127.0.0.1:5193/?testing&skip')
  await p.waitForFunction(()=>window.demo||document.getElementById('status').innerText.includes('失败'))
  assert(await p.evaluate(()=>!!window.demo),await p.innerText('#status'))
  const shot=async name=>{
    if(!process.env.SHOTS)return
    mkdirSync('generated/tests',{recursive:true})
    await p.screenshot({path:'generated/tests/'+name+'.jpg',quality:94})
  }
  const draw=async name=>{
    if(!process.env.SHOTS)return
    await p.evaluate(()=>demo.draw())
    await shot(name)
  }
  const tick=n=>p.evaluate(n=>{for(let i=0;i<n;i++)demo.update(1/60)},n)
  assert(await p.isVisible('#sound .waves'))
  await p.tap('#car')
  await p.waitForFunction(()=>window.ctx?.state==='running')
  const pill=await p.locator('#toast').boundingBox()
  assert(pill&&pill.height<35)
  await shot('drive-hint')
  await p.keyboard.down('w')
  await p.evaluate(()=>{const {game}=demo;game.staticBox(game.pos.x,game.pos.z+14,9,.3,3)})
  await tick(60)
  assert(await p.evaluate(()=>demo.car.speed>6))
  await p.waitForFunction(()=>{
    const buffer=new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(buffer)
    return Math.max(...buffer)>.016
  })
  await tick(105)
  assert.equal(await p.evaluate(()=>demo.car.speed),0)
  assert.equal(await p.evaluate(()=>oneshots.length),2)
  await p.keyboard.up('w')
  await p.tap('#resetCar')
  await p.tap('#car')
  await p.tap('#sound')
  assert(await p.isVisible('#sound .slash'))
  await p.waitForFunction(()=>master.gain.value<.0001)
  await p.tap('#punch');await tick(25)
  assert.equal(await p.evaluate(()=>oneshots.length),2)
  await p.tap('#sound')
  await p.tap('#punch');await tick(25)
  assert.equal(await p.evaluate(()=>oneshots.length),3)
  await p.tap('#help')
  await p.tap('#about summary')
  assert.equal(await p.innerText('#about strong'),'雾峥奕')
  await shot('about')
  await p.selectOption('#viewMode','first')
  await p.tap('#close')
  for(const id of ['pulse','nova']){
    await p.tap('#bag')
    if(id==='pulse')await shot('bag26')
    await p.tap('[data-item='+id+']')
    await tick(54)
    await draw(id)
    const count=await p.evaluate(()=>oneshots.length)
    await p.tap('#fire');await tick(3)
    assert.equal(await p.evaluate(()=>oneshots.length),count+2)
  }
  await p.waitForSelector('#hud .author',{state:'hidden'})
  assert.deepEqual(errors,[])
  console.log('PASS audio unlock, drive, impact, mute, punch, AK and revolver feedback, compact hint, author and settings')
}finally{await b.close()}
