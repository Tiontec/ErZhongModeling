import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import WebSocket from 'ws'
import {startLobby} from './tools/lobby.mjs'
import {connectLobby} from './src/lobby.js'
import {protocol,roomLimit,poseOf} from './src/lobbyProtocol.js'

const origin='http://127.0.0.1:5173'
const server=await startLobby({port:0,origin})
class Socket extends WebSocket{
  constructor(url,protocol){super(url,protocol,{origin})}
}
const connect=opts=>connectLobby({url:server.url,Socket,...opts})
async function wait(check){
  for(let n=0;n<200;n++){
    if(check())return
    await sleep(10)
  }
  assert.fail('Timed out waiting for '+check)
}
async function invalid(payload,expected){
  const socket=new Socket(server.url,protocol)
  const closed=new Promise(resolve=>socket.once('close',code=>resolve(code)))
  socket.once('open',()=>{for(const msg of payload)socket.send(msg)})
  const timeout=setTimeout(()=>socket.terminate(),2000)
  try{assert.equal(await closed,expected)}finally{clearTimeout(timeout)}
}
try{
  await assert.rejects(connect({Socket:WebSocket}),/连接失败/) // Missing Origin.
  await invalid(['{'],1007)
  await invalid([Buffer.from('hello')],1003)
  await invalid(['x'.repeat(1500)],1009)
  await invalid(['{"type":"join","room":"!?"}'],1008)
  await invalid(['{"type":"join","room":"a"}','{"type":"pose","room":"a","pose":{}}'],1008)
  await invalid(Array(36).fill('{"type":"leave"}'),1008)
  const avatar={x:120.456,y:3.76,z:12,yaw:2*Math.PI,mode:'walk',secret:'do not share'}
  for(const key of ['x','y','z','yaw'])assert.equal(poseOf({...avatar,[key]:NaN}),null)
  assert.equal(poseOf({...avatar,y:300}),null)
  assert.equal(poseOf({...avatar,mode:'unknown'}),null)
  let reads=0,reason
  const a=await connect({readPose:()=>{reads++;return avatar}})
  const b=await connect()
  const c=await connect({onChange:(_,msg)=>{if(msg.type==='error')reason=msg.reason}})
  assert.notEqual(a.id,b.id)
  assert.deepEqual(a.rooms,[])
  assert.equal(a.join('../'),false)
  await sleep(120)
  assert.equal(reads,0)
  a.join('field')
  b.join('field')
  c.join('park')
  await wait(()=>a.peers.size===1&&b.peers.get(a.id)&&c.rooms.length===2)
  assert.deepEqual(b.peers.get(a.id),{x:120.46,y:3.76,z:12,yaw:0,mode:'walk'})
  assert.deepEqual(c.rooms.find(r=>r.room==='field'),{room:'field',count:2})
  avatar.mode='drive'
  avatar.z=9.8
  await wait(()=>b.peers.get(a.id)?.mode==='drive')
  assert.equal(b.peers.get(a.id).z,9.8)
  assert.equal(c.peers.size,0)
  const extra=[]
  for(let i=2;i<roomLimit;i++){
    const p=await connect()
    extra.push(p)
    p.join('field')
  }
  await wait(()=>a.peers.size===roomLimit-1)
  c.join('field')
  await wait(()=>reason==='full')
  assert.equal(c.room,'park')
  for(const p of extra)p.close()
  a.join('park')
  await wait(()=>b.peers.size===0&&c.peers.get(a.id)?.z===9.8)
  c.leave()
  await wait(()=>c.room===null&&a.peers.size===0)
  a.close()
  await wait(()=>a.id===null&&b.rooms.length===1)
  b.close()
  await wait(()=>!c.rooms.length)
  c.close()
  console.log('PASS lobby: origin, malformed packets, rate and size limits, 8-player capacity, presence, pose, room isolation, cleanup')
}finally{
  await server.close()
}
