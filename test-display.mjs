// Start Vite on 5193. npx playwright install --with-deps firefox webkit
// Compare the *composited page*, not just a successful canvas readback.
import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('generated/tests',{recursive:true})
const android='Mozilla/5.0 (Linux; Android 14; Mobile; wv) AppleWebKit/537.36 Version/4.0 Chrome/131.0.6778.260 Mobile Safari/537.36'
const options={
  chromium:{executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-accelerated-2d-canvas']},
  firefox:{firefoxUserPrefs:{'webgl.force-enabled':true,'gfx.webrender.software':true}}
}
for(const name of (process.env.BROWSERS||'chromium,firefox,webkit').split(',')){
  const browser=await ({chromium,firefox,webkit})[name].launch(options[name])
  try{
    const emulate=name==='chromium'
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,...(emulate?{isMobile:true,userAgent:android}:{})})
    page.setDefaultTimeout(130000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|INVALID_OPERATION|vertex fetch requires/i.test(m.text()))errors.push(m.text().slice(0,420))})
    await page.goto((process.env.GAME_URL||'http://127.0.0.1:5193/')+'?testing&skip')
    await page.waitForFunction(()=>window.demo||document.getElementById('status').textContent.includes('失败'))
    assert(await page.evaluate(()=>!!window.demo),await page.innerText('#status'))
    assert.equal(await page.isChecked('#compatDisplay'),emulate)
    await page.evaluate(()=>{
      const seen=new Set()
      demo.scene.traverse(({geometry:g})=>{
        if(!g?.index||seen.has(g))return
        seen.add(g)
        for(const index of g.index.array)if(index>=g.attributes.position.count)throw Error('Invalid vertex '+index+' / '+g.attributes.position.count)
      })
    })
    async function compare(key){
      const frame=await page.evaluate(()=>{
        const {renderer,draw}=demo
        draw()
        const gl=renderer.getContext()
        return {src:renderer.domElement.toDataURL(),error:gl.getError(),lost:gl.isContextLost(),
          high:document.querySelector('#quality').value,shadows:renderer.shadowMap.enabled,
          full:document.querySelector('#renderRange').value}
      })
      assert(!frame.lost&&frame.error===0&&frame.high==='high'&&frame.full==='5'&&frame.shadows,JSON.stringify({...frame,src:undefined,errors}))
      const png=await page.screenshot({path:'generated/tests/'+name+'-'+key+'.png'})
      const sample=await page.evaluate(async ([ref,png])=>{
        const get=async url=>{
          const img=new Image()
          img.src=url
          await img.decode()
          const surface=document.createElement('canvas')
          surface.width=img.width;surface.height=img.height
          const ctx=surface.getContext('2d')
          ctx.drawImage(img,0,0)
          return ctx.getImageData(217,150,410,90).data
        }
        const a=await get(ref),b=await get('data:image/png;base64,'+png)
        let sum=0,min=255,max=0
        for(let i=0;i<a.length;i+=4){
          sum+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
          min=Math.min(min,b[i+1]);max=Math.max(max,b[i+1])
        }
        return {mean:sum/(410*90*3),contrast:max-min}
      },[frame.src,png.toString('base64')])
      console.log(name,key,sample)
      assert(sample.mean<3&&sample.contrast>32)
    }
    await compare(emulate?'compat':'normal')
    await page.tap('#help')
    await page.locator('.compatRow').tap()
    assert.equal(await page.isChecked('#compatDisplay'),!emulate)
    await page.tap('#manual .close')
    assert.equal(await page.evaluate(()=>localStorage.getItem('erzhong.compatDisplay')),emulate?'0':'1')
    await compare(emulate?'normal':'compat')
    await page.mouse.move(400,200)
    await page.mouse.down()
    const yaw=await page.evaluate(()=>demo.s.yaw)
    await page.mouse.move(453,218)
    await page.mouse.up()
    assert.notEqual(await page.evaluate(()=>demo.s.yaw),yaw)
    assert.deepEqual(errors,[])
    console.log('PASS',name,browser.version(),'WebGL, displayed pixels, switch, controls')
  }finally{await browser.close()}
}
