import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
  const p=await b.newPage()
  p.on('console',m=>console.log(m.text()))
  p.on('pageerror',e=>console.log(e.message))
  await p.route('**/school-test',r=>r.fulfill({contentType:'text/html',body:'<html lang="zh-CN"></html>'}))
  await p.goto('http://127.0.0.1:5193/school-test')
  const result=await p.evaluate(async()=>{
    const {upperGallery}=await import('/src/gallery.js')
    const {buildArchitecture}=await import('/src/architecture.js')
    const {physics}=await import('/src/motion.js')
    const {createSchool,schoolLocation}=await import('/src/school.js')
    const scene={add(){},userData:{}},boxes=[]
    buildArchitecture(scene,(...args)=>boxes.push(args))
    upperGallery(scene)
    const game=await physics(scene,boxes)
    const school=createSchool({scene,game})
    let x=-179,z=-8,sign=1
    function step(vx=0,vz=0){
      game.step(sign*vx,sign*vz)
      school.update(1/60,game.pos)
    }
    function settle(){for(let i=0;i<18;i++)step()}
    function local(){
      return [(game.pos.x-x)*sign,(game.pos.z-z)*sign,game.pos.y].map(n=>+n.toFixed(3))
    }
    function walk(a,b){
      for(let i=0;i<1300;i++){
        const [u,v]=local(),dx=a-u,dz=b-v,d=Math.hypot(dx,dz)
        if(d<.12){settle();return}
        step(dx*2.4/d,dz*2.4/d)
      }
      throw Error('blocked '+[a,b]+' from '+local())
    }
    game.teleport(x+19.8,z+11.4);settle()
    console.log('start',local().toString())
    for(let i=1;i<=6;i++){
      walk(20,5.55)
      walk(20,-.72)
      console.log('mid',local().toString())
      walk(22.54,-.72)
      walk(22.54,5.46)
      console.log('floor',local().toString())
      if(Math.abs(game.pos.y-3.76*i)>.05)throw Error('stairs '+i)
    }
    if(school.roomCount!==144||school.doorCount!==288)throw Error('room count '+school.roomCount)
    walk(0,5.46);walk(0,-4)
    if(!school.location.includes('七楼天台')||school.prompt||Math.abs(game.pos.y-22.56)>.05)throw Error('roof '+local())
    walk(0,5.46);walk(-22.54,5.46);walk(22.54,5.46)
    console.log('roof passed',school.location)
    for(let i=6;i>0;i--){
      walk(22.54,-.72)
      walk(20,-.72)
      walk(20,5.55)
      console.log('down',local().toString())
      if(Math.abs(game.pos.y-3.76*(i-1))>.05)throw Error('down '+i)
      walk(22.54,5.46)
    }
    // Test the connected gallery from stair landing to a high floor door.
    for(const [cx,cz,s] of [[-179,-8,1],[-111,32,-1],[-177,77,1],[-177,121,-1],[-111,-8,1],[-179,32,-1]]){
      x=cx;z=cz;sign=s
      game.teleport(x+19.8*s,z+11.4*s)
      settle()
      walk(20,-.72);walk(22.54,-.72);walk(22.54,5.46)
      walk(19.63,5.46);walk(19.63,7.88)
      // Exercise the connected second floor first. Check every other
      // door from the same corridor, including the top floor.
      for(const floor of [2,1,3,4,5,6]){
        if(floor!==2){
          game.teleport(x+18*s,z+7.88*s,(floor-1)*3.76+.91)
          settle()
        }
        function checkDoor(u,front,name,expected){
          const street=front>5?7.88:5.46
          walk(u,street)
          if(school.prompt!=='开门 · '+name)throw Error(school.prompt+' vs '+name+' @'+local())
          for(let i=0;i<54;i++)step(0,-2)
          if(local()[1]<front+.25)throw Error('closed door did not stop player')
          if(!school.use())throw Error('open failed')
          settle();walk(u,front-1)
          if(!schoolLocation(game.pos).includes(expected))throw Error('room name '+schoolLocation(game.pos))
          if(!school.use())throw Error('close failed')
          settle()
          for(let i=0;i<36;i++)step(0,2)
          if(local()[1]>front-.2)throw Error('closed door did not block exit')
          if(!school.use())throw Error('reopen failed')
          settle();walk(u,street)
          school.use();settle()
        }
        walk(19.63,7.88);walk(19.63,5.46)
        checkDoor(25.125,4.5,'男厕所','男厕所')
        walk(19.63,5.46);walk(19.63,7.88)
        for(const [u,n] of [[15,1],[9.4,0],[3.8,2],[-3.8,3],[-9.4,0],[-15,4]]){
          const name=n?floor+'0'+n:'办公室 '+floor+'0'+(u>0?1:2)
          checkDoor(u,6.22,name,n?name+' 室':name)
        }
        walk(-19.63,7.88);walk(-19.63,5.46)
        checkDoor(-25.125,4.5,'女厕所','女厕所')
        console.log('8 doors passed',x,z,s,floor)
      }
      console.log('24 classes, 12 offices and 12 washrooms passed',x,z,s)
    }
    return true
  })
  assert(result)
}finally{await b.close()}
