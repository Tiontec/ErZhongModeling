// node tools/session.mjs — two simulated campus days on the same touch profile.
// Run real controls, physics, animation, culling, shaders and buffer uploads.
// Skip sample rasterization and presentation. This measures resource growth, not FPS.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5296,hmr:false}})
await server.listen()
let browser
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']
  })
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  const cdp=await p.context().newCDPSession(p)
  await p.addInitScript(()=>{
    let seed=761031
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
      WebGL2RenderingContext.prototype[name]=function(){}
  })
  await p.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await p.waitForFunction(()=>!!window.demo,null,{timeout:120000})
  const started=performance.now(),samples=[]
  for(let lap=1;lap<=6;lap++){
    const result=await p.evaluate(()=>{
      const {renderer,camera,scene,s,game,go,update,action,life,drone}=window.demo
      const sun=scene.children.find(o=>o.isDirectionalLight)
      const gl=renderer.getContext(),info=renderer.info
      if(document.getElementById('quality').value!=='high'||document.getElementById('renderRange').value!=='5'||
         !renderer.shadowMap.enabled||!sun.castShadow||sun.shadow.mapSize.x!==3072)
        throw Error('Expected high quality, full range, 3072² shadows')
      // Three normally resets counters after the shadow pass. Include both passes.
      info.autoReset=false
      let frames=0,night=0,distance=0,maxPending=0,calls=0,triangles=0
      function check(buffer){
        if(buffer?.updateRanges)maxPending=Math.max(maxPending,buffer.updateRanges.length)
      }
      // 12 × 20 seconds, including walking from the same stops and two drone loops.
      // 0.1 s per update is within the game's normal clamp; physics steps at 60 Hz.
      for(const stop of [12,33,4,28,7,8,'air',9,25,6,1,'air']){
        const air=stop==='air'
        go((air?5:stop)-1)
        if(air)action('air')
        const pos=air?drone:game.pos,last=pos.clone(),yaw=s.yaw
        s.joyY=air?-.35:-1
        for(let i=0;i<200;i++){
          s.yaw=yaw+Math.PI*i/100
          update(.1)
          distance+=last.distanceTo(pos)
          last.copy(pos)
          if(i%20!==19)continue
          info.reset()
          renderer.render(scene,camera)
          if(!info.render.triangles)throw Error('Empty frame')
          frames++
          if(scene.userData.night.value>.005)night++
          calls+=info.render.calls
          triangles+=info.render.triangles
          scene.traverse(o=>{
            check(o.instanceMatrix)
            check(o.instanceColor)
            check(o.geometry?.index)
            check(o.geometry?.attributes.position)
          })
        }
        if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('WebGL error')
      }
      return {day:life.day,time:Math.floor(life.time),distance:Math.round(distance),frames,night,
        calls,triangles,...info.memory,programs:info.programs.length,maxPending}
    })
    await cdp.send('HeapProfiler.collectGarbage')
    const heap=await cdp.send('Runtime.getHeapUsage')
    const {nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters')
    const mib=n=>+(n/1048576).toFixed(2)
    const sample={lap,...result,nodes,listeners:jsEventListeners,heapMiB:mib(heap.usedSize),buffersMiB:mib(heap.backingStorageSize)}
    samples.push(sample)
    console.log(JSON.stringify(sample))
    assert.deepEqual(errors,[])
    assert.equal(sample.frames,120)
    assert.ok(sample.distance>100,'No movement')
  }
  // The first complete day warms the scene, including night-only light pools.
  // Compare the same route and light cycle, allowing some post-GC heap noise.
  const warm=samples[2],end=samples[5]
  assert.equal(end.day-warm.day,1)
  assert.equal(end.time,warm.time)
  assert.ok(samples.some(s=>s.night===0)&&samples.some(s=>s.night>0),'Day/night cycle')
  assert.ok(samples.every(s=>s.maxPending<=2),'Accumulating upload ranges')
  const limits={geometries:2,textures:1,programs:1,heapMiB:4,buffersMiB:2,nodes:40,listeners:12}
  for(const [key,tolerance] of Object.entries(limits)){
    const peak=Math.max(...samples.slice(3).map(s=>s[key]))
    assert.ok(peak<=warm[key]+tolerance,key+' grew from '+warm[key]+' to '+peak)
  }
  // Roaming characters can change each individual frame. Compare whole laps.
  for(let i=0;i<3;i++)for(const key of ['calls','triangles']){
    assert.ok(samples[i+3][key]<=samples[i][key]*1.1,key+' up >10% on repeat lap '+(i+1))
  }
  console.log('PASS 24 simulated minutes, 14400 updates, 720 sampled frames without rasterization, '+((performance.now()-started)/1000).toFixed(1)+' s elapsed')
}finally{
  await browser?.close()
  await server.close()
}
