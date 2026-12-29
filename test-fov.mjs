import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const server=await createServer({server:{host:'127.0.0.1',port:5274,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(140000)
  const ready=async()=>{
    await p.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('失败'))
    assert(await p.evaluate(()=>!!window.demo),await p.innerText('#status'))
  }
  const check=async degrees=>{
    const [angle,ratio]=await p.evaluate(()=>{
      demo.update(1/60)
      return [demo.camera.fov,demo.camera.projectionMatrix.elements[5]]
    })
    assert.equal(angle,degrees)
    assert(Math.abs(ratio-1/Math.tan(degrees*Math.PI/360))<1e-5)
  }
  const sliders=async(a,b)=>{
    assert.equal(await p.inputValue('#firstFov'),String(a))
    assert.equal(await p.inputValue('#thirdFov'),String(b))
    assert.equal(await p.textContent('#firstFovValue'),a+'°')
    assert.equal(await p.textContent('#thirdFovValue'),b+'°')
    assert(await p.evaluate(()=>manual.scrollWidth<=manual.clientWidth+1))
  }
  const shot=async name=>{
    if(!process.env.SHOTS)return
    mkdirSync('generated/tests',{recursive:true})
    await p.screenshot({path:'generated/tests/fov-'+name+'.png'})
  }
  await p.goto(server.resolvedUrls.local[0]+'?testing&skip&stop=39')
  await ready()
  await check(69)
  await p.tap('#help')
  await sliders(73,69)
  await shot('portrait')
  await p.tap('#landscape')
  await sliders(73,60)
  await shot('rotated')
  await p.selectOption('#viewMode','first')
  await p.locator('#firstFov').press('End')
  await p.locator('#thirdFov').press('Home')
  await sliders(100,45)
  await p.tap('#manual .close')
  await check(100)
  await p.evaluate(()=>demo.action('pov'))
  await check(45)
  await p.evaluate(()=>demo.action('air'))
  await check(60)
  const speed=()=>p.evaluate(()=>{const [x,,z]=demo.input.poll(1/60);return Math.round(Math.hypot(x,z))})
  await p.keyboard.down('w');assert.equal(await speed(),96)
  await p.keyboard.down('Alt');assert.equal(await speed(),13)
  await p.keyboard.up('w');await p.keyboard.down('w');assert.equal(await speed(),13)
  await p.keyboard.up('w');await p.keyboard.up('Alt')
  await p.evaluate(()=>demo.action('walk'))
  await check(45)
  await p.reload();await ready()
  await check(45)
  await p.tap('#help');await sliders(100,45)
  await p.tap('#resetFov');await sliders(73,69)
  await p.tap('#manual .close')
  await check(69)
  for(const [width,height] of [[844,390],[568,320],[320,568]]){
    await p.setViewportSize({width,height})
    await p.waitForFunction(a=>Math.abs(demo.camera.aspect-a)<.0001,width/height)
    const third=width>height?60:69
    await p.tap('#help');await sliders(73,third)
    await shot(width)
    if(width===844){
      const rect=await p.locator('#thirdFov').boundingBox()
      await p.touchscreen.tap(rect.x+.78*rect.width,rect.y+rect.height/2)
      const custom=Number(await p.inputValue('#thirdFov'))
      assert(custom>80&&custom<98)
      await p.tap('#manual .close');await check(custom)
      await p.tap('#help');await p.tap('#resetFov')
    }
    await p.tap('#manual .close');await check(third)
  }
  await p.evaluate(()=>demo.action('pov'));await check(73)
  assert.equal(await p.inputValue('#quality'),'high')
  assert.equal(await p.inputValue('#renderRange'),'5')
  assert(await p.isChecked('#shadows'))
  assert.deepEqual(errors,[])
  console.log('PASS FOV: projection, independent angles, touch, storage, reset, portrait, landscape, rotation, drone and Alt')
}finally{await browser.close();await server.close()}
