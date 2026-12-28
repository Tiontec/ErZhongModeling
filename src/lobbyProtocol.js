// Shared by the development client and the loopback server.
export const protocol='zhuying.v1'
export const roomLimit=8
export const validRoom=name=>typeof name==='string'&&/^[a-z0-9_-]{1,16}$/.test(name)

// Only transmit in-game coordinates. Never serialize the player's entire state.
export function poseOf(input){
  if(!input)return null
  const {x,y,z,yaw,mode}=input
  if(![x,y,z,yaw].every(Number.isFinite)||Math.abs(x)>512||Math.abs(z)>512||
      y < -10||y>256||!['walk','drive'].includes(mode))return null
  const cm=n=>Math.round(n*100)/100
  return {x:cm(x),y:cm(y),z:cm(z),yaw:cm(Math.atan2(Math.sin(yaw),Math.cos(yaw))),mode}
}
