import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {className} from './src/term.js'

const keys=new Set()
for(const [wing,grade,floor,west,count=4] of [
  [1,'三',6,22,2],[1,'三',5,26],[1,'三',4,30],[1,'三',3,34],[1,'二',2,4],[1,'二',1,8],
  ...[2,3].flatMap(wing=>[6,5,4,3,2].map(f=>[wing,wing===2?'三':'一',f,(7-f)*4])),
  ...[6,5,4].map(f=>[5,'一',f,48-f*4]),...[6,5,4,3,2,1].map(f=>[6,'二',f,36-f*4])
]){
  for(let i=0;i<4;i++){
    const name=className(wing,floor,i)
    assert.equal(name,i<count?'高'+grade+'（'+(west-i)+'）班':'')
    if(name){assert(!keys.has(name));keys.add(name)}
  }
}
assert.equal(keys.size,98)
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(160000)
  await p.goto('http://127.0.0.1:5193/?testing&skip&room=6-2-4')
  await p.waitForFunction(()=>window.demo||document.querySelector('#status').textContent.includes('失败'))
  assert(await p.evaluate(()=>!!window.demo),await p.innerText('#status'))
  assert.match(await p.textContent('#doorHint'),/高二（25）班/)
  const total=await p.evaluate(async()=>{
    const {directoryRow,classStop}=await import('/src/directory.js')
    const {school,game,update}=demo
    const entries=[]
    if(classStop('1-6-3')||classStop('4-6-1'))throw Error('vacant')
    for(let i=1;i<=6;i++)for(let f=1;f<=6;f++){
      const list=directoryRow(i,f)
      if(list[0].name!=='女厕所'||list[7].name!=='男厕所')throw Error('orientation '+i)
      let last=-Infinity
      for(const r of list){
        const [name,x,z,,,y]=r.stop
        if(x<=last)throw Error('order '+name)
        last=x
        if(r.assigned)entries.push(r.name)
        game.teleport(x,z,y+.91)
        for(let j=0;j<15;j++)game.step(0,0)
        school.update(1/60,game.pos)
        if(school.prompt!=='开门 · '+r.name||Math.abs(game.pos.y-y)>.05||!game.grounded)throw Error([name,school.prompt,game.pos.toArray()])
      }
    }
    update(0)
    return entries
  })
  assert.deepEqual(new Set(total),keys)
  assert.equal(total.length,98)
  console.log('PASS 98 class assignments, 288 entrances, east/west, physical placement and deep link')
  mkdirSync('generated/tests',{recursive:true})
  for(const [width,height,rotate] of [[844,390,false],[390,844,false],[390,844,true],[568,320,false],[320,568,false]]){
    await p.setViewportSize({width,height})
    if(rotate)await p.tap('#turnScreen')
    await p.tap('#map')
    await p.tap('#lookup')
    await p.tap('#wingTabs [data-wing="1"]')
    assert.equal(await p.locator('.roomCell:disabled').count(),2)
    assert.equal(await p.locator('#roomGrid .roomRow').last().locator('.roomCell').nth(1).innerText().then(t=>t.replace(/\s/g,'')),'高二（8）')
    const overflow=await p.evaluate(()=>Array.from(document.querySelectorAll('#atlas,#directory,#wingTabs button,#roomGrid,.roomCell:not(:disabled)')).filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>[x.className||x.id,x.clientWidth,x.scrollWidth]))
    assert.deepEqual(overflow,[])
    if(process.env.SHOTS)await p.screenshot({path:'generated/tests/directory-'+width+'-'+rotate+'.png'})
    await p.tap('#wingTabs [data-wing="5"]')
    assert.equal(await p.locator('.roomCell:disabled').count(),12)
    await p.getByRole('button',{name:/高一（21）班/}).tap()
    assert(await p.isHidden('#over'))
    assert.match(await p.textContent('#doorHint'),/高一（21）班/)
    assert.match(await p.textContent('#where'),/教学楼⑤ · 6/)
    await p.tap('#map')
    await p.tap('#lookup')
    assert.equal(await p.locator('#wingTabs button[aria-pressed=true]').innerText(),'5 栋')
    await p.tap('#lookup')
    assert(await p.isVisible('#plan'))
    await p.tap('#atlas .close')
    if(rotate)await p.tap('#turnScreen')
    console.log('PASS taps',width,height,rotate)
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
