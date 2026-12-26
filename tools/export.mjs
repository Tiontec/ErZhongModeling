// Run from the project root after npm ci and npx playwright install chromium.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {existsSync,mkdirSync,writeFileSync,appendFileSync,renameSync} from 'node:fs'
import {spawn} from '../src/locations.js'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const out=join(root,'generated')
mkdirSync(out,{recursive:true})
const server=await createServer({root,server:{host:'127.0.0.1',port:5193,hmr:false}})
let b
try {
  await server.listen()
  b=await chromium.launch({
    executablePath:process.env.CHROMIUM||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']
  })
  const p=await b.newPage({viewport:{width:1152,height:648}})
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(server.resolvedUrls.local[0]+'?testing&skip')
  await p.waitForFunction(()=>window.demo||document.getElementById('status')?.textContent.includes('失败'),null,{timeout:120000})
  await p.evaluate(async()=>{
    if(!window.demo)throw Error(document.getElementById('status').textContent)
    window.exportScene=(await import('/tools/exporter.js')).exportScene
  })
  if(process.argv.includes('--views')){
    const {renderViews}=await import('./views.mjs')
    await renderViews(p,out)
  }
  for(const key of ['walker','campus']){
    const len=await p.evaluate(k=>window.exportScene(k),key)
    const path=join(out,key+'.glb')
    writeFileSync(path+'.part','')
    for(let i=0;i<len;i+=786432){
      const data=await p.evaluate(i=>{
        const arr=window.bytes.subarray(i,i+786432)
        let str=''
        for(let k=0;k<arr.length;k+=16384)str+=String.fromCharCode(...arr.subarray(k,k+16384))
        return btoa(str)
      },i)
      appendFileSync(path+'.part',Buffer.from(data,'base64'))
    }
    renameSync(path+'.part',path)
    console.log(path,len,'bytes')
  }
  writeFileSync(join(out,'spawn.json'),JSON.stringify(spawn,null,2)+'\n')
}finally{
  if(b)await b.close()
  await server.close()
}
