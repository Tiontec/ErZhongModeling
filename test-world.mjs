import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true})
p.on('pageerror',e=>console.log('ERR',e))
await p.goto('http://127.0.0.1:5193/?testing&skip')
await p.waitForFunction(()=>window.demo,null,{timeout:120000})
const capture=!process.env.SKIP_SHOTS
if(capture)await p.evaluate(()=>{demo.draw()})
if(capture)await p.screenshot({path:'generated/tests/world.jpg'})
await p.click('#jobs')
if(capture)await p.screenshot({path:'generated/tests/menu.jpg'})
await p.click('#delivery')
await p.click('#board');await p.mouse.move(300,160)
if(capture)await p.evaluate(()=>{demo.draw()})
if(capture)await p.screenshot({path:'generated/tests/ride.jpg'})
await p.click('#pov')
if(capture)await p.evaluate(()=>{demo.s.pitch=-1.39;demo.draw()})
if(capture)await p.screenshot({path:'generated/tests/feet.jpg'})
console.log(await p.evaluate(()=>{
 const {action,game,play,update,go}=demo
 if(!play.riding||!play.point)throw Error('buttons')
 action('pov')
 const log=[]
 for(let i=0;i<2;i++){
   play.start(i)
   game.teleport(...play.point.slice(0,2));update(.1)
   for(let leg=0;play.point&&leg<8;leg++){
    let dest=play.point
    for(let k=0;k<1400&&play.point===dest;k++){
      const x=dest[0]-game.pos.x,z=dest[1]-game.pos.z,n=Math.hypot(x,z)
      game.step(11*x/n,11*z/n)
      play.tick(game.pos,0,1/60,false,11)
    }
    if(play.point===dest){log.push(['blocked',game.pos.toArray(),dest]);break}
   }
 }
 play.start(0);go(5)
 if(play.point)throw Error('teleport')
 if(log.length||localStorage.length<2)throw Error(JSON.stringify(log))
 return [log,Object.keys(localStorage)]
}))
await p.setViewportSize({width:390,height:844})
if(capture)await p.evaluate(()=>{demo.play.start(1);demo.draw()})
if(capture)await p.screenshot({path:'generated/tests/phone.jpg'})
}finally{await b.close()}
