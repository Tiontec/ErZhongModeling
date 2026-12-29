// Run against npm run dev -- --port 5193. Test the real Rapier controller at 60 Hz.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='log')console.log(m.text())})
  p.setDefaultTimeout(120000)
  await p.goto('http://127.0.0.1:5193/?testing&skip')
  await p.waitForFunction(()=>window.demo)
  await p.evaluate(async()=>{
    const {wings,wingPairs,floorHeight:h,galleryEdge,bridgeX}=await import('/src/school.js')
    const {game:g}=demo
    const walk=(n,x=0,z=0)=>{for(let i=0;i<n;i++)g.step(x,z)}
    function check(test,msg){if(!test)throw Error(msg+' '+g.pos.toArray())}
    function attempt(x,z,dx,dz,level,offset){
      const yaw=Math.atan2(-dx,-dz),y=level*h
      g.teleport(x-offset*dx,z-offset*dz,y+.91)
      walk(12)
      check(g.grounded&&g.canVault(yaw),'no hint '+[x,z,dx,dz,level,offset])
      check(!g.canVault(yaw+Math.PI),'looking back')
      if(offset<.6){
        walk(60,dx*4.7,dz*4.7)
        check((g.pos.x-x)*dx+(g.pos.z-z)*dz<-.36&&Math.abs(g.pos.y-y)<.05,'ran through')
      }
      g.step(0,0,true,yaw)
      check(g.vaulting,'did not start')
      let peak=0,crossed=false
      for(let i=0;i<240;i++){
        g.step(0,0)
        peak=Math.max(peak,g.pos.y-y)
        if((g.pos.x-x)*dx+(g.pos.z-z)*dz>.4)crossed=true
        if(g.grounded&&!g.vaulting)break
      }
      check(peak>1.56&&crossed&&g.grounded&&g.pos.y<.85,'failed vault '+[x,z,level,offset,peak,crossed])
      const before=g.pos.clone()
      walk(20,dx*1.8,dz*1.8)
      check(before.distanceTo(g.pos)>.12,'stuck after landing')
    }
    for(const [x,z,s,id] of wings){
      for(let level=1;level<=5;level++)for(const offset of [.5,1.43]){
        attempt(x+4,z+s*galleryEdge,0,s,level,offset)
      }
      console.log('PASS wing '+id+' floors 2–6')
    }
    for(const [cx,a,b,,,side] of wingPairs){
      for(const d of [-1,1])for(const level of [1,5]){
        attempt(cx+side*bridgeX+1.93*d,a+galleryEdge+2.1,d,0,level,.65)
      }
    }
    console.log('PASS both sides of three bridges')
    g.teleport(-175,1.98,6*h+.91);walk(15)
    check(!g.canVault(Math.PI),'roof should have no vault hint')
    g.teleport(-175,1.98,2*h+.91);walk(15)
    g.step(0,0,true,Math.PI);walk(19)
    g.teleport(-175,1.98,5*h+.91);walk(15)
    check(!g.vaulting&&g.grounded,'vault reset on teleport')
    demo.s.yaw=Math.PI;demo.update(1/60)
  })
  assert.match(await p.innerText('#doorHint'),/翻越/)
  await p.tap('#jump')
  const landed=()=>p.evaluate(()=>{
    demo.update(1/30)
    if(!demo.game.vaulting)throw Error('missing gesture')
    for(let i=0;i<215;i++)demo.update(1/60)
    return demo.game.pos.y<.1&&demo.game.grounded
  })
  assert(await landed())
  await p.evaluate(()=>{
    const {game,s}=demo
    game.teleport(-175,1.98,3.76+.91);s.yaw=Math.PI
    for(let i=0;i<12;i++)demo.update(1/60)
  })
  await p.keyboard.press('Space')
  assert(await landed())
  assert.deepEqual(errors,[])
  console.log('PASS mobile tap, keyboard, walking, camera direction, teleport and roof')
}finally{await b.close()}
