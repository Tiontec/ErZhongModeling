import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5278,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(100000)
  page.on('pageerror',console.error)
  await page.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await page.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('失败'))
  assert(await page.evaluate(()=>!!window.demo),await page.innerText('#status'))
  const paths=await page.evaluate(()=>{
    const {game}=demo
    function walk(x,z,dx,dz,ticks,h=0){
      game.teleport(x,z,h+.91)
      let top=0
      for(let i=0;i<ticks;i++){
        game.step(dx,dz)
        top=Math.max(top,game.pos.y)
      }
      for(let i=0;i<40;i++)game.step(0,0)
      return [...game.pos.toArray(),top]
    }
    return {
      stairs:walk(34,70,0,4.7,372),
      reverse:walk(34,96,0,-4.7,372),
      door:walk(34,77.76,-3.4,0,160,1.125),
      front:walk(171.6,103.2,0,2,177),
      side:walk(176,110,-2,0,133),
      out:walk(171.65,110,2,0,139,.564),
      bank:walk(159,105,0,2,185),
    }
  })
  console.table(paths)
  const {stairs,reverse,door,front,side,out,bank}=paths
  assert(stairs[2]>94&&stairs[3]>3.3&&stairs[1]<.05,'林荫石阶上行及回坡')
  assert(reverse[2]<74&&reverse[3]>3.3&&reverse[1]<.05,'林荫石阶下行')
  assert(door[0]<27.9&&door[0]>27.2&&door[1]>1.44,'平台转入永盛楼侧门')
  assert(front[2]>107&&Math.abs(front[1]-.564)<.05,'路牌旁上红砖地')
  assert(side[0]<172.9&&Math.abs(side[1]-.564)<.05,'清心路侧向上楼')
  assert(out[0]>175&&out[1]<.05,'侧向下楼')
  assert(bank[2]>110&&Math.abs(bank[1]-.96)<.05,'连续土坡')
}finally{await browser.close();await server.close()}
