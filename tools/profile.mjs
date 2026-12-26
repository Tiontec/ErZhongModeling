import {chromium} from 'playwright'
import {createServer} from 'vite'
import {resolve} from 'node:path'
// Example: REAL=1 STOPS=1,car,20 node tools/profile.mjs
// BASE can point to an earlier checkout with its dependencies installed.
// Without REAL count submitted geometry only, including the shadow pass.
const root=resolve(process.env.BASE||'.')
const server=await createServer({root,server:{host:'127.0.0.1',port:5294,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const viewport={width:Number(process.env.VIEW_WIDTH||844),height:Number(process.env.VIEW_HEIGHT||390)}
  const p=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:+process.env.DPR||1})
  p.on('pageerror',e=>console.error(e.message))
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,600))})
  await p.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await p.waitForFunction(()=>window.demo,null,{timeout:90000})
  for(const stop of (process.env.STOPS||'1,20,18,3,car,air').split(',')){
    console.log(stop,await p.evaluate(({stop,real})=>{
      const {go,scene,draw,update,renderer,action,camera}=demo
      const sunlight=scene.children.find(o=>o.isDirectionalLight)
      if(document.getElementById('quality').value!=='high'||!sunlight.castShadow||!renderer.shadowMap.enabled)throw Error('Highest settings required')
      go(Number(stop)?stop-1:0)
      if(stop==='car')action('car')
      if(stop==='air')action('air')
      for(let i=0;i<45;i++)update(1/60)
      const start=performance.now()
      for(let i=0;i<120;i++)update(1/60)
      const tick=(performance.now()-start)/120
      const stats={},sums={main:0,sun:0},calls={main:0,sun:0}
      const original=renderer.renderBufferDirect
      renderer.renderBufferDirect=function(cam,sc,g,m,o,group){
        const pass=cam===camera?'main':'sun'
        const triangles=(o.isInstancedMesh?o.count:1)*Math.min(g.drawRange.count,group?.count??Infinity,g.index?.count??g.attributes.position.count)/3
        if(triangles===0)return
        const key=pass+' '+(o.name||o.parent?.name||m.type)
        stats[key]=(stats[key]||0)+triangles
        sums[pass]+=triangles
        calls[pass]++
        if(real)return original.apply(this,arguments)
      }
      const gl=renderer.getContext(),pixel=new Uint8Array(4)
      const frame=()=>{
        const t=performance.now()
        draw()
        if(real)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        return performance.now()-t
      }
      frame()
      renderer.renderBufferDirect=original
      const timings=real?[frame(),frame()]:[]
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
      return {resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],shadow:sunlight.shadow.mapSize.x,tick,calls,sums,timings,top:Object.entries(stats).sort((a,b)=>b[1]-a[1]).slice(0,14)}
    },{stop,real:!!process.env.REAL}))
  }
}finally{await browser.close();await server.close()}
