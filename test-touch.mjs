import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('generated/tests',{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:["--disable-gpu"]})
try{
  const page=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(12000)
  const errs=[]
  page.on('pageerror',e=>errs.push(e.message))
  // The real HUD and controls against a tiny game loop, independent of WebGL.
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.js*',r=>r.fulfill({contentType:'text/javascript',body:`
    import {controls} from '/src/inputs.js'
    import {$} from '/src/ui.js'
    let airborne=false
    window.events=[]
    function action(k){
      if(k==='isFlying')return airborne
      if(k==='inScene')return false
      if(k==='canPlay')return !airborne&&$('over').hidden
      events.push(k)
      if(['help','close'].includes(k)){
        $('manual').hidden=$('over').hidden=k==='close'
        input.clear()
      }
      if(['air','walk'].includes(k))input.mode(airborne=k==='air')
    }
    const scene=document.createElement('canvas')
    $('view').append(scene)
    window.input=controls(scene,action)
    $('loading').hidden=true
    $('use').hidden=$('fire').hidden=false
    $('life').textContent='17:30 放学 ¥12'
  `}))
  const cdp=await page.context().newCDPSession(page)
  const move=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
  const at=async id=>{
    const r=await page.locator('#'+id).boundingBox()
    return {x:r.x+r.width/2,y:r.y+r.height/2,id:1}
  }
  const status=()=>page.evaluate(()=>{
    const [x,,z]=input.poll(.0167)
    return {speed:Math.hypot(x,z),...input.state}
  })
  const drag=async(id,dx,dy)=>{
    const p=await at(id)
    await move('touchStart',p)
    await move('touchMove',{...p,x:p.x+dx,y:p.y+dy})
    await move('touchEnd')
  }
  const capture=name=>page.screenshot({path:'generated/tests/touch-'+name+'.jpg',quality:95})
  await page.goto('http://127.0.0.1:5193/?testing&skip')
  await page.waitForFunction(()=>window.input)
  assert.deepEqual(errs,[])
  for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(w=>innerWidth===w,width)
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const collisions=await page.evaluate(()=>{
      const keys=[...document.querySelectorAll('#hud .positionable,#life,nav,#map')]
      const overlaps=[]
      for(const [i,a] of keys.entries()){
        const r=a.getBoundingClientRect()
        if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)overlaps.push(a.id+' outside')
        for(const b of keys.slice(i+1)){
          const s=b.getBoundingClientRect()
          const dx=Math.min(r.right,s.right)-Math.max(r.left,s.left)
          const dy=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)
          if(dx>3&&dy>3)overlaps.push([a.id||a.tagName,b.id||b.tagName,dx,dy])
        }
      }
      return overlaps
    })
    assert.deepEqual(collisions,[],width+"×"+height+" HUD overlap "+JSON.stringify(collisions))
    await capture(width)
  }
  const centre=await at('stick')
  await move('touchStart',centre)
  await move('touchMove',{...centre,y:centre.y-14})
  const soft=await status()
  assert(soft.speed>.2&&soft.speed<.8)
  await move('touchMove',{...centre,y:centre.y-42})
  const run=await status()
  assert(run.speed<1.86&&!run.runLocked)
  await move('touchMove',{...centre,y:centre.y-83})
  assert((await status()).speed<1.86)
  await page.waitForSelector('#sprintLock')
  const target=await at('sprintLock')
  assert(target.y<390*.30&&centre.y-target.y>150)
  await move('touchMove',{...centre,y:target.y+32})
  assert(!(await status()).runLocked)
  await move('touchMove',target)
  await move('touchEnd')
  assert((await status()).speed>4.6)
  assert.equal((await status()).runLocked,true)
  await capture('run')
  await page.tap('#sprintLock')
  assert.equal((await status()).speed,0)
  await drag('stick',0,target.y-centre.y)
  await page.tap('#help')
  assert.equal((await status()).speed,0)
  await page.tap('#editControls')
  await capture('editor')
  const old=await at('move-jump')
  await drag('move-jump',-65,-27)
  await page.locator('#touchScale').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.inputValue('#touchScale'),'105')
  await page.tap('#touchUndo')
  assert.equal(await page.inputValue('#touchScale'),'100')
  const after=await at('move-jump')
  assert(Math.abs(after.x-old.x+65)<2)
  await page.tap('#touchSave')
  await page.waitForSelector("#touchEditor",{state:"hidden"})
  assert.deepEqual(await at('jump'),after)
  await page.reload()
  await page.waitForFunction(()=>window.input)
  assert.deepEqual(await at('jump'),after)
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>document.querySelector('#jump').getBoundingClientRect().x<390)
  await page.tap('#help')
  await page.tap('#editControls')
  await capture('portrait-editor')
  await drag('move-jump',-23,-30)
  await page.tap('#touchCancel')
  await page.waitForSelector("#touchEditor",{state:"hidden"})
  await page.setViewportSize({width:844,height:390})
  await page.waitForFunction(()=>document.querySelector('#jump').getBoundingClientRect().x>390)
  assert.deepEqual(await at('jump'),after)
  await page.tap('#help')
  await page.tap('#editControls')
  await page.tap('#touchReset')
  await page.tap('#touchSave')
  await page.waitForSelector("#touchEditor",{state:"hidden"})
  assert.deepEqual(await at('jump'),old)
  await page.tap('#fire')
  assert.equal((await status()).fire,true)
  assert.equal((await status()).fire,false)
  await page.tap('#punch')
  await page.waitForFunction(()=>events.includes("punch"))
  await page.tap('#bag')
  await page.waitForFunction(()=>events.includes("bag"))
  await page.keyboard.press('e')
  assert.deepEqual(await page.evaluate(()=>events.slice(-4)),['punch','bag','use','talk'])
  await page.tap('#air')
  await drag('stick',0,-85)
  assert.equal((await status()).runLocked,false)
  assert.deepEqual(errs,[])
  console.log('PASS analogue walking, run, lock, cancel, layout editing, storage, orientation, fire, punch, bag and context key')
}finally{await b.close()}
