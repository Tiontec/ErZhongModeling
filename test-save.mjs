import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:740,height:375},hasTouch:true})
p.on('pageerror',e=>console.log(e.message))
await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:'dist/index.html',contentType:'text/html; charset=utf-8'}):r.abort())
await p.goto('http://localhost:5193/index.html',{timeout:90000})
await p.waitForSelector('#loading',{state:'hidden',timeout:90000})
await p.click('#talk',{timeout:60000})
await p.getByRole('button',{name:/接下委托/}).click({timeout:60000})
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('erzhong.life.v2')).stage),1)
await p.reload({timeout:90000})
await p.waitForSelector('#loading',{state:'hidden',timeout:90000})
await p.click('#life',{timeout:60000})
assert.match(await p.innerText('#line'),/到饭堂取餐/)
console.log('PASS production save and reload')
}finally{await b.close()}
