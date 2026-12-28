import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5268,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const page=await browser.newPage({viewport:{width:680,height:326},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(100000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await page.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('失败'))
  assert(await page.evaluate(()=>!!window.demo),await page.innerText('#status'))

  const path=await page.evaluate(()=>{
    const {game,car,s}=demo
    const pos=()=>game.pos.toArray().map(v=>+v.toFixed(3))
    const walk=(x,z,n)=>{for(let i=0;i<n;i++)game.step(x,z);return pos()}
    game.teleport(-140.49,99)
    const gate=walk(-4.7,0,178)
    game.teleport(-91.4,98.28)
    const hall=walk(0,4.7,185),pond=walk(-4.7,0,135),exit=walk(0,4.7,320)
    // Start in the actual western parking space. Make a left past the
    // barrier then turn right into the ramp without moving the car by hand.
    game.teleport(-217,6.55)
    car.enter()
    const start=pos()
    for(let i=0;i<64;i++)car.tick(1/60)
    function drive(heading,done,reverse=false){
      s.throttle=reverse?-.6:.12
      for(let i=0;i<860&&!done(game.pos);i++){
        s.steer=Math.max(-1,Math.min(1,(car.yaw-heading)*5))*(reverse?-1:1)
        car.step(1/60)
      }
      return [...pos(),car.yaw]
    }
    const turn=drive(0,p=>p.z< -16)
    const bay=drive(-Math.PI/2,p=>p.x> -177)
    const back=drive(-Math.PI/2,p=>p.x< -208,true)
    car.exit()
    return {gate,hall,pond,exit,start,turn,bay,back,dismounted:!car.active}
  })
  console.log(path)
  assert(path.gate[0]< -152,'成功门')
  assert(path.hall[1]>1.7&&path.hall[2]>107,'德洋楼石阶')
  assert(path.pond[0]< -100&&path.pond[1]>1.7,'锦鲤池')
  assert(path.exit[2]>132&&path.exit[1]<.1,'德洋楼后巷')
  assert(path.turn[2]<=-16,'西门停车场')
  assert(path.bay[0]>=-177&&path.bay[1]<-3,'地库下坡')
  assert(path.back[0]<=-208&&Math.abs(path.back[1])<.05&&path.dismounted,'地库上坡')
  const stats=await page.evaluate(()=>{
    const {renderer,scene,camera,draw,go}=demo
    go(5)
    // Let the chase camera settle at the same place for all three passes.
    for(let i=0;i<90;i++)demo.update(1/60)
    const input=document.getElementById('renderRange')
    function measure(value){
      if(value!==undefined){
        input.value=value
        input.dispatchEvent(new Event('input'))
      }
      draw()
      const gl=renderer.getContext()
      return {range:input.valueAsNumber,label:input.getAttribute('aria-valuetext'),
        far:camera.far,shadows:renderer.shadowMap.enabled,quality:document.getElementById('quality').value,
        fog:!!scene.fog,triangles:renderer.info.render.triangles,error:gl.getError()}
    }
    draw() // Prime renderer-side buffers and light transforms.
    return [measure(),measure(0),measure(5)]
  })
  console.log(stats)
  assert.deepEqual(errors,[])
  const [full,near,restored]=stats
  assert.equal(full.range,5)
  assert.equal(full.label,'全图')
  assert.equal(near.label,'55 米')
  assert.equal(near.far,71)
  assert(full.far>376&&full.far===restored.far)
  assert(near.triangles>0&&near.triangles<full.triangles&&restored.triangles>near.triangles)
  for(const st of stats)assert(st.shadows&&st.fog&&st.quality==='high'&&!st.error)
  console.log('PASS render distance, full quality, success gate, Deyang passage, garage')
}finally{await browser.close();await server.close()}
