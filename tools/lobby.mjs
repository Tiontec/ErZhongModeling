// Local development only. Do not expose this relay to the Internet.
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
import {WebSocketServer,WebSocket} from 'ws'
import {protocol,roomLimit,validRoom,poseOf} from '../src/lobbyProtocol.js'

export async function startLobby({port=8787,origin='http://127.0.0.1:5173'}={}){
  const rooms=new Map()
  const server=new WebSocketServer({
    host:'127.0.0.1',port,path:'/lobby',maxPayload:1024,perMessageDeflate:false,
    verifyClient:({origin:source,req})=>source===origin&&
      req.headers.host==='127.0.0.1:'+server.address().port&&
      req.headers['sec-websocket-protocol']===protocol&&server.clients.size<32
  })
  await once(server,'listening')
  const catalogue=()=>Array.from(rooms,([room,members])=>({room,count:members.size}))
  function send(ws,message){
    if(ws.readyState!==WebSocket.OPEN)return
    if(ws.bufferedAmount>65536)return ws.terminate()
    ws.send(JSON.stringify(message))
  }
  function notify(room){
    const members=rooms.get(room)
    if(!members)return
    const players=Array.from(members,({id,pose})=>({id,pose}))
    for(const ws of members)send(ws,{type:'members',room,players})
  }
  function move(ws,room){
    const old=ws.room
    if(old===room)return
    // Reject a full room before modifying the current membership.
    if(rooms.get(room)?.size>=roomLimit)return send(ws,{type:'error',reason:'full'})
    if(old){
      const members=rooms.get(old)
      members.delete(ws)
      if(!members.size)rooms.delete(old)
      notify(old)
    }
    ws.room=room
    ws.pose=null
    if(room){
      if(!rooms.has(room))rooms.set(room,new Set())
      rooms.get(room).add(ws)
      notify(room)
    }else send(ws,{type:'members',room:null,players:[]})
    const list={type:'rooms',rooms:catalogue()}
    for(const client of server.clients)send(client,list)
  }
  server.on('connection',ws=>{
    Object.assign(ws,{id:randomUUID(),alive:true,room:null,pose:null})
    let tokens=20,last=performance.now()
    ws.on('pong',()=>{ws.alive=true})
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>move(ws,null))
    ws.on('message',(bytes,binary)=>{
      if(ws.readyState!==WebSocket.OPEN)return
      const now=performance.now()
      tokens=Math.min(20,tokens+(now-last)*.02)
      last=now
      if(tokens<1)return ws.close(1008,'rate')
      tokens--
      if(binary)return ws.close(1003,'JSON text required')
      let msg
      try{msg=JSON.parse(bytes.toString())}catch{return ws.close(1007,'JSON')}
      if(msg?.type==='leave')return move(ws,null)
      if(msg?.type==='join'&&validRoom(msg.room))return move(ws,msg.room)
      if(msg?.type==='pose'&&validRoom(msg.room)){
        // The last update can be in flight when a player switches rooms.
        if(msg.room!==ws.room)return
        const pose=poseOf(msg.pose)
        if(pose){
          ws.pose=pose
          for(const peer of rooms.get(ws.room)){
            if(peer!==ws)send(peer,{type:'pose',id:ws.id,pose})
          }
          return
        }
      }
      ws.close(1008,'invalid message')
    })
    send(ws,{type:'welcome',id:ws.id,rooms:catalogue()})
  })
  const heartbeat=setInterval(()=>{
    for(const ws of server.clients){
      if(!ws.alive)ws.terminate()
      else{ws.alive=false;ws.ping()}
    }
  },25000)
  return {
    url:'ws://127.0.0.1:'+server.address().port+'/lobby',
    close(){
      clearInterval(heartbeat)
      for(const ws of server.clients)ws.terminate()
      return new Promise(resolve=>server.close(resolve))
    }
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const lobby=await startLobby()
  console.log('竹影二中 · 本地联调',lobby.url,'允许来源 http://127.0.0.1:5173')
}
