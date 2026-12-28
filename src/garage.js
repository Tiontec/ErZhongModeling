import * as T from 'three'

// 14:07–14:16, behind ⑥. The clip shows the mouth, painted curb and
// descending turn. The depth, length and covered bay are a provisional fit.
export const ramp={west:-205,east:-169,north:-24,south:-17.45,foot:-183,depth:3.12}
export function rampLevel(x,z){
  const {west,east,north,south,foot,depth}=ramp
  return x>west&&x<east&&z>north&&z<south?-depth*Math.min(1,(x-west)/(foot-west)):0
}

// Small triangles avoid unstable capsule contacts against a giant, thin
// cuboid. Vertices are shared so a wheel crossing a cell never hits a seam.
function apron(){
  const {west,east,north,south}=ramp
  const vertices=[],indices=[]
  const grid=(a,b)=>Array.from({length:(b-a)/24+1},(_,i)=>a+24*i)
  const xs=[...grid(-301,west),east,...grid(-145,311)]
  const zs=[...grid(-120,north),south,...grid(7,463)]
  const n=xs.length
  for(const [j,z] of zs.entries())for(const [i,x] of xs.entries()){
    const k=vertices.length/3
    vertices.push(x,0,z)
    if(i&&j&&!(x===east&&z===south))indices.push(k-n-1,k-1,k,k-n-1,k,k-n)
  }
  return {vertices,indices}
}
export function garage({group,maps,box,solid,put,pillar,sign}){
  const {west,east,north,south,foot,depth}=ramp
  const mid=(north+south)/2,run=foot-west,width=south-north,angle=Math.atan(depth/run)
  const vertices=[west,0,north,west,0,south,foot,-depth,south,foot,-depth,north]
  const indices=[0,1,2,0,2,3]
  group.parent.userData.ramp={vertices,indices}
  group.parent.userData.apron=apron()
  solid((foot+east)/2,(north-7)/2,east-foot,-7-north,.16,-depth-.16)
  solid((foot+east)/2,(south-7)/2,east-foot,-7-south,.22,-.22)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1.4,4,1.4,4,0],2))
  g.setIndex(indices);g.computeVertexNormals()
  const floor=new T.Mesh(g,new T.MeshLambertMaterial({map:maps.grit,bumpMap:maps.grit,bumpScale:.025,color:0xdbdcda}))
  floor.name='教学楼⑥ · 地库坡道';floor.receiveShadow=true;group.add(floor)
  const stone=0xb9b7af,paint=0xe9b933,asphalt=0x7e8184
  function wall(x,z,w,d,h=depth+.24){
    box(x,-depth,z,w,h,d,stone);solid(x,z,w,d,h,-depth)
    box(x,-.59,z,w+.012,.72,d+.012,paint)
  }
  wall((west+east)/2,north-.095,east-west,.19)
  wall((west+foot)/2,south+.09,run,.18)
  wall(east+.11,(north-7)/2,.22,-7-north,depth)
  wall(foot-.1,(south-7)/2,.2,-7-south,depth-.22)
  wall((foot+east)/2,-6.9,east-foot,.2,depth-.22)
  box((foot+east)/2,-depth-.16,(north-7)/2,east-foot,.16,-7-north,asphalt)
  box((foot+east)/2,-.22,(south-7)/2,east-foot,.218,-7-south,0x95958a)
  for(let i=0;i<5;i++){
    const x=foot+1.36+2.8*i
    box(x,-depth+.012,-10.8,.105,.012,5.7,0xf8f8eb)
    box(x,-.27,-12,1.67,.05,.13,0xfaf7cc)
  }
  for(const s of [-1,1]){
    const z=mid+s*(width*.5-.39)
    pillar(west+.3,-.1,z,.062,1.02,0xededde)
    for(const y of [.18,.58])pillar(west+.3,y,z,.064,.19,0xc22621)
    solid(west+.3,z,.14,.14,1)
    for(let j=0;j<3;j++){
      const x=west+3.6+6.75*j
      put('block',x,rampLevel(x,z)+.021,z,6.3,.014,.095,0xecd690,0,0,-angle)
    }
  }
  for(let j=0;j<3;j++)for(const s of [-1,1]){
    const x=west+2.46+j*6.15
    put('block',x,rampLevel(x,mid)+.027,mid+s*.36,1.44,.013,.14,paint,0,s*.53,-angle)
  }
  for(let j=0;j<44;j++){
    const x=west+.5+j*.49
    put('block',x,rampLevel(x,mid)+.009,mid,.055,.012,5.23,0x616567,0,0,-angle)
  }
  box(west-.65,0,north,.092,2.56,.092,stone);solid(west-.65,north,.1,.1,2.6)
  sign('P',west-.711,2.14,north,.82,.82,-Math.PI/2,'#1d5c9d','white')
  box(west-.6,0,mid,.27,.02,width,0x484a49)
  for(let k=0;k<44;k++)box(west-.6,.02,north+.08+k*.148,.25,.01,.039,0x868889)
}
