// Run with npm test. Tests boot the development scene and drive it in fixed time.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5188,strictPort:true,hmr:false}})
await server.listen()
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // Check the actual loading page before the game module replaces it.
  let allowBoot
  const ready=new Promise(resolve=>{allowBoot=resolve})
  await page.route('**/src/main.js',async route=>{await ready; await route.continue()})
  const checkAuthor=async parent=>{
    const credit=page.locator(parent+' .author')
    assert(await credit.isVisible())
    assert.equal(await credit.textContent(),'作者：雾峥奕')
    assert(await credit.locator('img').evaluate(async img=>{
      await img.decode()
      return img.naturalWidth>0 && img.naturalHeight>0
    }))
  }
  await page.goto('http://127.0.0.1:5188/?testing&skip',{waitUntil:'commit'})
  try{
    await page.waitForSelector('#loading .author')
    await checkAuthor('#loading')
  }finally{
    allowBoot()
  }
  await page.waitForFunction(()=>window.demo||document.querySelector('#status').innerText.includes('失败'),null,{timeout:130000})
  await checkAuthor('#hud')
  assert.deepEqual(errors,[])
  const result=await page.evaluate(()=>{
    const {game,boxes,go,update,walker,action,camera,drone}=demo
    const stats={boxes:boxes.length}
    const assert=(ok,label)=>{if(!ok)throw Error(label)}
    const tick=n=>{for(let i=0;i<n;i++)update(1/60)}
    const key=(code,press)=>window.dispatchEvent(new KeyboardEvent(press?'keydown':'keyup',{code}))
    for(let i=0;i<document.querySelectorAll('#stops button').length;i++){
      go(i);tick(35)
      const floor=({12:15.04,18:22.56,22:.49,23:18.8,27:3.76,28:3.76,36:1.76,37:22.56})[i]??0
      assert(game.grounded&&Math.abs(game.pos.y-floor-.011)<.006,'ground '+i+' '+game.pos.y)
      assert(!boxes.some(([x,z,w,d,h,b])=>b<floor+1.75&&b+h>floor+.03&&h>.04&&Math.abs(game.pos.x-x)<w/2+.215&&Math.abs(game.pos.z-z)<d/2+.215),'blocked spawn '+i)
    }
    // From the track, across the front steps and out via each return.
    // Repeat in reverse to catch even a single riser too tall to climb.
    const along=(dx,dz,n)=>{for(let i=0;i<n;i++)game.step(dx,dz)}
    for(const side of [-1,1]){
      game.teleport(-60,321);tick(8)
      along(2,0,216)
      assert(Math.abs(game.pos.y-1.13)<.04,'red steps '+game.pos.toArray())
      along(0,0,30)
      along(0,side*2,335)
      assert(Math.abs(game.pos.z-321)>9.8&&game.pos.y<.05,'return steps '+game.pos.toArray())
      along(0,-side*2,335)
      assert(Math.abs(game.pos.y-1.13)<.04,'return ascent '+game.pos.toArray())
      along(-2,0,230)
      assert(game.pos.x< -59&&game.pos.y<.05,'back on track '+game.pos.toArray())
    }
    game.teleport(-55.88,295);tick(9)
    along(0,2,112)
    assert(Math.abs(game.pos.y-.51)<.035,'flag plinth '+game.pos.toArray())
    game.teleport(-58,286);tick(9)
    along(0,4.7,730)
    assert(game.pos.z>341&&game.pos.y<.05,'open track edge '+game.pos.toArray())
    // The previous building footprint is now completely traversable.
    game.teleport(-46.7,116);tick(8)
    for(let i=0;i<343;i++)game.step(-4.7,0)
    assert(game.pos.x< -73&&game.pos.y<.05,'open plaza '+game.pos.toArray())
    game.teleport(-46.7,108.25);tick(8)
    for(let i=0;i<425;i++)game.step(-4.7,0)
    assert(game.pos.x< -78&&Math.abs(game.pos.y-1.77)<.03,'hall ramp '+game.pos.toArray())
    go(4);tick(8)
    let landing=0
    for(let i=0;i<246;i++){game.step(0,4.7);landing=Math.max(landing,game.pos.y)}
    assert(Math.abs(landing-.66)<.035&&game.pos.y<.04&&game.pos.z>79,'forecourt stairs '+game.pos.toArray())
    // Follow the routes in the December walking footage, including the
    // two flights and the transition off the raised playing-field stage.
    go(20);tick(8)
    for(let i=0;i<376;i++)game.step(0,-4.7)
    assert(game.pos.z< -21,'grove path '+game.pos.z)
    game.teleport(-144,34);tick(8)
    for(let i=0;i<230;i++)game.step(0,4.7)
    assert(game.pos.z>50&&game.pos.y<.05,'former staircase must be flat')
    // From the senior courtyard, pass the red noticeboard, turn left
    // towards the main building, then climb into the entrance hall.
    game.teleport(-121,9.7);tick(8)
    for(let i=0;i<610&&game.pos.x< -77.5;i++)game.step(4.7,0)
    assert(game.pos.x>=-77.5,'senior courtyard '+game.pos.toArray())
    let rise=0
    for(let i=0;i<540&&game.pos.z<49.6;i++){game.step(0,4.7);rise=Math.max(rise,game.pos.y)}
    assert(Math.abs(rise-1.38)<.045&&Math.abs(game.pos.y-1.38)<.03&&game.pos.z>=49.6,'plaza steps and landing '+game.pos.toArray())
    for(let i=0;i<1020&&game.pos.x<0;i++)game.step(4.7,0)
    assert(game.pos.x>=0&&game.pos.y<.05,'road descent '+game.pos.toArray())
    for(let i=0;i<375;i++)game.step(0,4.7)
    assert(game.pos.z>75&&game.pos.z<76&&game.pos.y>1.9,'main lobby '+game.pos.toArray())
    game.teleport(-46.4,223.16);tick(8)
    for(let i=0;i<78;i++)game.step(-4.7,0)
    assert(game.pos.y>.7&&game.pos.x< -51,'track steps '+game.pos.y)
    go(22);tick(8)
    for(let i=0;i<202;i++)game.step(0,-4.7)
    assert(game.pos.z<239&&game.pos.y<.05,'leave stage '+game.pos.z)
    go(0);tick(4)
    let a=game.pos.clone()
    key('KeyW',true);tick(60);stats.walk=game.pos.distanceTo(a)
    assert(stats.walk>1.6&&stats.walk<1.95,'walk')
    a=game.pos.clone();key('ShiftLeft',true);tick(60);stats.run=game.pos.distanceTo(a)
    assert(stats.run>4,'run');key('KeyW',false);key('ShiftLeft',false);tick(25)
    key('Space',true);tick(27);key('Space',false)
    stats.jump=game.pos.y;assert(stats.jump>.92&&stats.jump<1.15,'jump')
    tick(47);assert(game.grounded,'landing')
    go(2);key('KeyW',true);key('ShiftLeft',true);tick(650);key('KeyW',false);key('ShiftLeft',false)
    stats.stairs=game.pos.toArray();assert(game.pos.y>1.8&&game.pos.z<76&&game.pos.z>75,'stairs '+stats.stairs)
    game.teleport(-12,54);for(let i=0;i<240;i++)game.step(0,4.7)
    stats.wall=game.pos.z;assert(game.pos.z>63&&game.pos.z<65,'wall collision')
    go(0);tick(10);key('KeyV',true);tick(2);assert(walker.root.visible&&camera.position.y>1.5,'first person')
    key('KeyV',true);tick(60);assert(walker.root.visible,'third person')
    const original=game.pos.clone()
    key('KeyF',true);tick(5);key('KeyE',true);key('KeyW',true);tick(70)
    stats.flight=drone.toArray()
    assert(drone.y>49&&Math.abs(drone.x-original.x)>8,'drone')
    key('KeyE',false);key('KeyW',false);key('KeyF',true);tick(16)
    assert(game.pos.distanceTo(original)<.01&&camera.position.distanceTo(original)<6,'return')
    key('KeyM',true);assert(!document.getElementById('atlas').hidden,'map')
    document.querySelectorAll('#stops button')[6].click()
    assert(game.pos.z===350&&document.getElementById('over').hidden,'jump to track')
    go(0);tick(5)
    return stats
  })
  console.log('Desktop actions passed',result)
  await page.setViewportSize({width:390,height:844})
  const nextFrame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await nextFrame()
  const cdp=await page.context().newCDPSession(page)
  const touches=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const r=await page.locator('#stick').boundingBox()
  const a={x:r.x+r.width/2,y:r.y+r.height/2,id:11},b={x:290,y:410,id:12}
  const from=await page.evaluate(()=>[demo.s.yaw,...demo.game.pos.toArray()])
  await touches('touchStart',[a]);await touches('touchStart',[a,b])
  await touches('touchMove',[{...a,y:a.y-41},{...b,x:330}])
  await nextFrame()
  const to=await page.evaluate(()=>{
    for(let j=0;j<60;j++)demo.update(1/60)
    return [demo.s.yaw,...demo.game.pos.toArray()]
  })
  await touches('touchEnd',[])
  assert(Math.abs(from[0]-to[0])>.15&&Math.abs(from[1]-to[1])>.9,'dual touch '+to)
  await page.locator('#air').tap()
  const jump=await page.locator('#jump').boundingBox()
  await touches('touchStart',[{x:jump.x+22,y:jump.y+24,id:15}])
  assert(await page.evaluate(()=>{for(let j=0;j<60;j++)demo.update(1/60);return demo.drone.y>47}),'touch flight')
  await touches('touchEnd',[])
  await page.locator('#walk').tap()
  await page.locator('#map').tap()
  assert(await page.locator('#atlas').isVisible())
  if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE})
  await page.locator('#atlas .close').tap()
  await page.locator('#help').tap()
  await page.locator('#about summary').tap()
  assert.equal(await page.innerText('#about strong'),'雾峥奕')
  await page.waitForSelector('#hud .author',{state:'hidden',timeout:5200})
  assert.equal(await page.textContent('.place h1'),'竹影二中')
  await page.locator('#quality').selectOption('low')
  await page.locator('#reset').tap()
  assert(await page.evaluate(()=>demo.game.pos.distanceTo({x:-58.15,y:0,z:33.65})<.06))
  assert.deepEqual(errors,[])
  console.log('Touch controls, flight, map, settings and return passed')
}finally{
  if(browser)await browser.close()
  await server.close()
}
