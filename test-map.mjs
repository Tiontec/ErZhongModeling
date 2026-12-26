import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:890,height:480}})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://127.0.0.1:5193/?testing&skip')
await p.waitForFunction(()=>window.demo)
await p.evaluate(()=>{quality.value='low';quality.onchange();document.getElementById('hud').style.display='none'})
for(const i of [8,10,11,0,88]){
 console.log(await p.evaluate(i=>{
 const {go,update,game,draw,action,s}=demo
 go(i===88?8:i);if(i===88){game.teleport(172,198);s.yaw=-1.19;s.pitch=.24;action("pov")}for(let j=0;j<30;j++)update(1/60)
 if(i===0){s.yaw+=Math.PI;s.zoom=2.1;s.pitch=-.18}
 else if(i===8)action('pov')
 draw()
 if(!game.grounded)throw Error('落点异常')
 return game.pos.toArray()
 },i))
 await p.screenshot({path:'generated/tests/view'+i+'.jpg',quality:96})
}
}finally{await b.close()}
