import {protocol,poseOf,validRoom} from './lobbyProtocol.js'

// Explicit opt-in. Importing this module never opens a connection.
export function connectLobby({url='ws://127.0.0.1:8787/lobby',readPose,onChange=()=>{},Socket=WebSocket}={}){
  return new Promise((resolve,reject)=>{
    const ws=new Socket(url,protocol)
    let timer,previous
    const timeout=setTimeout(()=>ws.close(),5000)
    function send(message){
      if(ws.readyState!==Socket.OPEN)return false
      ws.send(message)
      return true
    }
    const client={
      id:null,room:null,rooms:[],peers:new Map(),
      join:room=>validRoom(room)&&send(JSON.stringify({type:'join',room})),
      leave:()=>send(JSON.stringify({type:'leave'})),
      close:()=>ws.close()
    }
    function publish(){
      if(!client.room||ws.bufferedAmount>4096)return
      const pose=poseOf(readPose())
      if(!pose)return
      const message=JSON.stringify({type:'pose',room:client.room,pose})
      if(previous!==message&&send(message))previous=message
    }
    ws.addEventListener('error',()=>reject(Error('大厅连接失败')))
    ws.addEventListener('close',event=>{
      clearTimeout(timeout)
      clearInterval(timer)
      if(!client.id)reject(Error('大厅连接失败 '+event.code))
      client.id=client.room=null
      client.rooms=[]
      client.peers.clear()
      onChange(client,{type:'close',code:event.code})
    })
    ws.addEventListener('message',event=>{
      let msg
      try{msg=JSON.parse(event.data)}catch{return ws.close(4000,'JSON')}
      switch(msg?.type){
        case 'welcome':
          clearTimeout(timeout)
          client.id=msg.id
          client.rooms=msg.rooms
          if(readPose)timer=setInterval(publish,100)
          resolve(client)
          break
        case 'rooms':
          client.rooms=msg.rooms
          break
        case 'members':
          if(client.room!==msg.room)previous=null
          client.room=msg.room
          client.peers.clear()
          for(const {id,pose} of msg.players)if(id!==client.id)client.peers.set(id,pose)
          break
        case 'pose':
          if(client.peers.has(msg.id))client.peers.set(msg.id,msg.pose)
          break
        case 'error':break
        default:return ws.close(4000,'protocol')
      }
      onChange(client,msg)
    })
  })
}
