// Exercise taps in screen coordinates, including the game's rotated viewport.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:5272,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(130000)
  await p.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await p.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('失败'))
  assert(await p.evaluate(()=>!!window.demo),await p.innerText('#status'))
  p.setDefaultTimeout(30000)
  const stops=await p.evaluate(async()=>(await import('/src/motion.js')).stops)
  const atStop=async n=>{
    const [name,x,z]=stops[n-1]
    assert(await p.isHidden('#atlas'),'Map still open at '+name)
    const [a,b]=await p.evaluate(()=>[demo.game.pos.x,demo.game.pos.z])
    assert(Math.hypot(x-a,z-b)<.05,'Expected '+name+', got '+[a,b])
    if([12,26,31,33,39].includes(n))assert.equal(await p.innerText('#where'),name)
  }
  const project=async(zoom=1,cx=5,cz=188)=>{
    const {x,y,width:w,height:h}=await p.locator('#plan').boundingBox()
    const turned=await p.evaluate(()=>document.body.classList.contains('quarterTurn'))
    const k=Math.min((turned?h:w)/530,(turned?w:h)/480)*zoom
    return (a,b)=>({x:x+w/2+(turned?cz-b:a-cx)*k,y:y+h/2+(turned?a-cx:b-cz)*k})
  }
  const tap=({x,y})=>p.touchscreen.tap(x,y)
  const pick=async(n,x,z)=>{
    await p.tap('#map')
    await tap((await project())(x,z))
    await atStop(n)
  }
  for(const [width,height,rotate] of [[390,844,false],[390,844,true],[844,390,false],[568,320,false]]){
    await p.setViewportSize({width,height})
    if(rotate)await p.tap('#turnScreen')
    await p.waitForFunction(a=>demo.camera.aspect===a,rotate?height/width:width/height)
    // Formerly the nearest badge won even when the user tapped a name.
    await pick(12,-57,101)
    await pick(31,-242,-37)
    await pick(33,-102,127)
    await pick(39,-53,309)
    await pick(26,-77.5,38.4)
    await p.tap('#map')
    await p.tap('#planZoom')
    assert.match(await p.innerText('#planZoom'),/全图/)
    // At stop 26 the zoomed map clamps its centre to the north edge.
    const point=await project(2.5,-77.5,44)
    const session=await p.context().newCDPSession(p)
    const drag=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    await drag('touchStart',point(-57,101))
    await drag('touchMove',point(-100,57))
    await drag('touchEnd')
    await session.detach()
    assert(await p.isVisible('#atlas'),'Panning selected a destination')
    await tap(point(-100,57))
    await atStop(12)
    await p.tap('#map')
    assert.match(await p.innerText('#planZoom'),/放大/)
    await p.tap('#planZoom')
    await p.tap('#planZoom')
    await tap((await project())(1,-25))
    await atStop(2)
    console.log('PASS atlas',width,height,rotate?'rotated':'native')
    if(rotate)await p.tap('#turnScreen')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
