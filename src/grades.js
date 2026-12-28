// Survey anchors in the December walk. Metres are inferred from ten risers
// and the photographed curb, not surveyed elevations. +Z points to the track.
import * as T from 'three'
export const west={x:-77.5,front:40,steps:10,rise:.137,run:.32}
// Approaching from the senior courtyard, +X is the left turn to 综合楼.
// Same anchor for the stair head, the grade mesh, road paint and map.
const bed=6.6,extent=24
const xs=[-extent,-bed,-4,4,bed,extent].map(dx=>west.x+dx)
const zs=[40,41.6,44.1,46.5,57.5,59.8,65.7]
function node(x,z){
  const cross=Math.min(1,Math.max(0,(extent-Math.abs(x-west.x))/(extent-bed)))
  const approach=Math.abs(x-west.x)>bed?Math.min(1,(z-41.6)/4.9):1
  return west.rise*west.steps*Math.max(0,Math.min(cross,approach,(65.7-z)/5.9))
}
// Match the triangles below, even where the crossfall changes on a corner.
export function westLevel(x,z){
  if(z<west.front||z>=65.7||x<xs[0]||x>=xs[5])return 0
  const i=xs.findIndex(v=>v>x),j=zs.findIndex(v=>v>z)
  const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j]
  if(j===1&&(i===1||i===5))return 0
  const u=(x-a)/(b-a),v=(z-c)/(d-c)
  if(u+v<=1)return node(a,c)*(1-u-v)+node(b,c)*u+node(a,d)*v
  return node(b,d)*(u+v-1)+node(b,c)*(1-v)+node(a,d)*(1-u)
}
export function westPaving(group,maps,inset){
  const sections=[
    ['兴学西路 · 花砖',inset,1.6,[1.08,1.02,.98]],
    ['兴学西路 · 水泥',maps.grit,5.85,[1.39,1.32,1.22]],
    ['兴学西路 · 草坡',maps.grass,4.25,[.47,.68,.28]]
  ].map(([name,map,scale,gain])=>({name,map,scale,gain,p:[],uv:[],tri:[]}))
  const collision={vertices:[],indices:[]}
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
    const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j]
    if(j===1&&(i===1||i===5))continue
    const {p,uv,scale,tri}=sections[c===46.5?1:c>=59.8&&i>1||c<44.1&&(i===1||i===5)?2:0]
    const k=p.length/3,n=collision.vertices.length/3
    const pts=[[a,c],[a,d],[b,c],[b,d]]
    for(const [x,z] of pts){
      const y=node(x,z)
      p.push(x,y+.004,z);uv.push(x/scale,-z/scale)
      collision.vertices.push(x,y,z)
    }
    for(const t of [0,1,2,2,1,3]){tri.push(k+t);collision.indices.push(n+t)}
  }
  // Close the two returns beside the raised planting beds.
  for(const x of [xs[1],xs[4]]){
    const {p,uv,tri}=sections[2],k=p.length/3
    p.push(x,0,40,x,1.37,40,x,0,41.6,x,1.37,41.6)
    uv.push(0,0,0,.34,.4,0,.4,.34)
    tri.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  // A vertical face at the stair head closes the bank behind the side beds.
  for(const s of [-1,1]){
    const x=west.x+s*(bed+2.5)/2,w=bed-2.5
    const {p,uv,tri}=sections[2],k=p.length/3
    for(const [dx,y] of [[-1,0],[-1,1.37],[1,0],[1,1.37]]){
      p.push(x+dx*w/2,y,40);uv.push(dx, y*.27)
    }
    tri.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  for(const {name,map,p,tri,uv,gain} of sections){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(tri);g.computeVertexNormals()
    const m=new T.MeshLambertMaterial({map,color:new T.Color(...gain),bumpMap:map,bumpScale:.018,side:T.DoubleSide})
    const mesh=new T.Mesh(g,m)
    mesh.name=name;mesh.receiveShadow=true;group.add(mesh)
  }
  return collision
}
