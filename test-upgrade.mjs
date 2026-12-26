import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const out='generated/upgrade'
mkdirSync(out,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:900,height:500},hasTouch:true})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,1300))}})
  p.on('pageerror',e=>{console.warn(e.message);errors.push(e.message)})
  await p.goto('http://127.0.0.1:5193/?testing&skip')
  await p.waitForFunction(()=>window.demo||document.querySelector('#status').innerText.includes('失败'),null,{timeout:120000})
  if(!await p.evaluate(()=>!!window.demo))throw Error(await p.innerText('#status'))
  assert.equal(await p.inputValue('#quality'),'high')
  console.log('Launched at highest')
  const capture=name=>p.screenshot({path:out+'/'+name+'.jpg',quality:95,timeout:90000})
  await p.click('#help');await capture('settings')
  await p.click('#manual .close')
  await p.click('#map');await capture('map')
  await p.click('#atlas .close')
  await p.evaluate(()=>{document.getElementById('hud').style.display='none'})
  for(const name of (process.env.VIEWS||'overlook,pond,pond2,dining,arches,hall,second,grove').split(',')){
    console.log(name,await p.evaluate(name=>{
      const {go,action,s,draw,update,game,scene}=demo
      go(0)
      go({overlook:12,pond:10,pond2:10,dining:8,arches:14,hall:2,second:13,grove:15}[name])
      if(document.getElementById('viewMode').value!=='first')action('pov')
      if(name.startsWith('pond')){
        for(let j=0;j<176;j++)game.step(1.85,0)
        s.pitch=-.41
      }
      if(name==='dining'){game.teleport(190,181,1.85);s.yaw=-2.61;s.pitch=-.04}
      if(name==='arches'){s.yaw=-.54;s.pitch=.17}
      for(let i=0;i<24;i++)update(.0167)
      draw()
      return [game.pos.toArray(),game.grounded]
    },name))
    await capture(name)
    if(errors.length)break
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
