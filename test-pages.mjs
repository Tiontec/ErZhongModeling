import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const url = process.env.PLAY_URL || 'https://tiontec.github.io/ErZhongModeling/play/'
const out='generated/tests'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const errors=[], origins=new Set()
  page.setDefaultTimeout(180000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('response',r=>{
    if (!r.url().startsWith('https:')&&!r.url().startsWith('http:'))return
    console.log(r.status(),r.url())
    origins.add(new URL(r.url()).origin)
    if(r.status()>=400)errors.push(r.url())
  })
  await page.goto(url,{waitUntil:'domcontentloaded'})
  assert.equal(page.url(),url)
  await page.waitForSelector('#loading',{state:'hidden',timeout:180000})
  console.log(await page.title(),await page.inputValue('#quality'))
  assert.equal(await page.inputValue('#quality'),'high')
  assert.equal(await page.locator('#stops button').count(),18)
  assert.equal(await page.locator('#shadows').isChecked(),true)
  await page.screenshot({path:out+'/live23.jpg',quality:93})
  await page.getByRole('button',{name:'设置',exact:true}).tap()
  await page.locator('#manual').waitFor()
  await page.selectOption('#viewMode','first')
  assert.equal(await page.inputValue('#quality'),'high')
  await page.tap('#close')
  await page.tap('#map')
  await page.locator('#stops button').nth(12).tap()
  await page.waitForSelector('#over',{state:'hidden'})
  await page.screenshot({path:out+'/live-gallery.jpg',quality:93})
  console.log('External requests',Array.from(origins),'errors',errors)
  assert.deepEqual([...origins],[new URL(url).origin])
  assert.deepEqual(errors,[])
  console.log('PASS mobile web, settings, map, gallery and same-origin assets')
} finally {await browser.close()}
