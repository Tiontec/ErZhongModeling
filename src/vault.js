import {galleryEdge,floorHeight,teachingFloors,wings,bridgeX,wingPairs} from './school.js'

// Only a deliberate outward jump near a free section of the rail starts a vault.
// Each surface has an outward unit normal and a signed distance in world space.
export function vaultEdge({x,y,z},yaw){
  const level=Math.round(y/floorHeight)
  if(level<1||level>=teachingFloors||Math.abs(y-level*floorHeight)>.09)return null
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  for(const [cx,cz,s] of wings){
    const gap=galleryEdge-(z-cz)*s
    if(gap<.35||gap>1.48||dz*s<.67)continue
    const u=(x-cx)*s,k=Math.abs(u)
    // Exclude the columns, stair towers and two banks of blue storage crates.
    if(k<.67||k>17.86||Math.abs(k-53*.239)<.72||
      (level<5&&(Math.abs(u+11)<1.07||Math.abs(u-6.8)<1.07)))continue
    return {x:0,z:s,gap}
  }
  for(const [cx,a,b,,,side] of wingPairs){
    const span=b-a-2*galleryEdge,d=z-a-galleryEdge
    if(d<1.1||d>span-1.1)continue
    const offset=x-cx-side*bridgeX,s=Math.sign(offset),gap=1.93-Math.abs(offset)
    if(gap<.35||gap>1.48||dx*s<.67)continue
    const pitch=(span-.5)/Math.ceil(span/5)
    if(Math.abs(d-.25-Math.round((d-.25)/pitch)*pitch)<.63)continue
    return {x:s,z:0,gap}
  }
  return null
}

// The capsule rises under the slab, then passes over the actual top tube.
// No wall, column or motor collision is disabled. The drop uses normal gravity.
export function vaultAdvance(t,gap){
  if(t<.44)return (gap-.414)*t/.44
  if(t<.72)return gap-.414+(t-.44)*3.15
  return gap+.468+Math.min(.72,(t-.72)*2.6)
}
