import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
  const p=await b.newPage({viewport:{width:740,height:375},hasTouch:true})
  // Real production frames, including the full shadow map, run on software in CI.
  p.setDefaultTimeout(180000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:'dist/index.html',contentType:'text/html; charset=utf-8'}):r.abort())
  await p.goto('http://localhost:5193/index.html')
  await p.waitForSelector('#loading',{state:'hidden'})
  await p.click('#talk')
  await p.getByRole('button',{name:/接下委托/}).click()
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('erzhong.life.v2')).stage),1)
  await p.reload()
  await p.waitForSelector('#loading',{state:'hidden'})
  await p.click('#life')
  assert.match(await p.innerText('#line'),/到饭堂取餐/)
  assert.deepEqual(errors,[])
  console.log('PASS production save and reload')
}finally{await b.close()}
