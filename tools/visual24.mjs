import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {createServer} from 'vite'
const out='generated/v24'
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5290,hmr:false}})
await server.listen()
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(100000)
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,2000))})
  p.on('pageerror',e=>console.log(e.message))
  await p.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await p.waitForFunction(()=>window.demo||document.querySelector('#status').innerText.includes('失败'))
  if(!await p.evaluate(()=>!!window.demo))throw Error(await p.innerText('#status'))
  const shot=name=>p.screenshot({path:out+'/'+name+'.jpg',quality:94})
  if(!process.env.ONLY){
    await p.tap('#bag');await shot('inventory')
    await p.tap('[data-item="pulse"]')
    await p.tap('#help');await shot('settings')
    await p.tap('#editControls');await shot('layout')
    await p.tap('#touchCancel')
    await p.tap('#map');await shot('atlas');await p.tap('#atlas .close')
    console.log("UI complete")
  }
  for(const key of (process.env.ONLY||'spawn,portrait,door,classroom,stairs,bank,overlook,night').split(',')){
    await p.setViewportSize(key==='portrait'?{width:390,height:844}:{width:844,height:390}); await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    console.log(key,await p.evaluate(key=>{
      const {go,s,game,draw,update,arcade,camera,renderer}=demo
      go(0)
      const pose={
        roof:[-179,-5,Math.PI,-.09,22.56],yard:[-135,12,-1.57,.12],dorm:[52,140,-1.52,.13],gate3:[58.48,140,-1.15,.23],
        basin:[-159.25,-2.5,-1.57,-.18,3.76],stairsTop:[-156.5,-1.38,.5,.05,22.56],
        office:[-169.6,-2.85,0,-.105],wc:[-153.36,-5.92,.19,-.106],door:[-164,-.08,0,-.11],classroom:[-165.3,-2.95,-.72,-.095],stairs:[-158.78,-2.48,0,.09],
        bank:[-9,97,2.83,.065],overlook:[-182.7,.59,Math.PI+.30,-.78,15.04],night:[-39,44,Math.PI,-.06],
        pool:[-184.33,12,-Math.PI/2,-.39,.97],hall:[0,30,Math.PI,.235],road:[55,105,Math.PI,.11]
      }[key]
      if(pose){
        document.querySelector('#viewMode').value='first'
        document.querySelector('#viewMode').onchange()
        const [x,z,yaw,pitch,floor=0]=pose
        game.teleport(x,z,floor+.91);s.yaw=yaw;s.pitch=pitch
        arcade.equip('hand');document.querySelector('#fire').hidden=true
        document.getElementById('hud').style.display=key==='door'?'':'none'
      }
      if(['aerial','courtAir'].includes(key)){
        demo.action('air')
        if(key==='aerial'){demo.drone.set(22,107,118);s.yaw=-2.145;s.pitch=-.80}
        else{demo.drone.set(-36,29,84);s.yaw=-2.46;s.pitch=-.61}
        document.getElementById('hud').style.display='none'
      }
      if(key==='night')demo.life.tick(120,false)
      for(let j=0;j<30;j++)update(.01667)
      document.getElementById('toast').hidden=true
      draw()
      return [camera.position.toArray(),renderer.info.render.triangles,renderer.info.render.calls]
    },key))
    await shot(key)
  }
}finally{await b.close();await server.close()}
