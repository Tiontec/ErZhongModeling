// 08:12–09:08. Walking towards +Z, the bank is on the left. The two flights
// and landing follow the footage. The return grade ties into the existing road.
import * as T from 'three'
import {random} from './terrain.js'

export function woodedSteps({group,maps,box,put,pillar,solid,sign,tree,hedge,ellip}){
  const rand=random(508),x=34,left=36.4,right=31.6,base=74,top=85,road=94
  const rise=.142,tread=.43,summit=rise*15
  const physics={vertices:[],indices:[]}
  group.parent.userData.eastStairs=physics

  // Shared survey points for rendering and the Rapier surface. Keep the
  // individual risers as autosteppable boxes, without an invisible ramp.
  function surface(name,map,tint){
    const vertices=[],indices=[],uv=[]
    function strip(a,b,c,d){
      const i=vertices.length/3
      for(const [u,y,v] of [a,b,c,d]){
        vertices.push(u,y,v)
        uv.push((u+y*.12)/3.8,(y-v)/3.8)
      }
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
    function finish(){
      const k=physics.vertices.length/3
      physics.vertices.push(...vertices);physics.indices.push(...indices.map(i=>i+k))
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geometry.setIndex(indices);geometry.computeVertexNormals()
      const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map,color:tint}))
      mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
    }
    return {strip,finish}
  }
  for(const u of [right,left])box(u,.012,60.5,.093,.009,27,0xe6dfc9)
  for(const [v,d] of [[54,12],[66.6,7.8]]){
    hedge(30.91,v,.79,d,.5)
    box(31.42,0,v,.19,.125,d,0x928a7c)
  }
  for(const v of [50,56.4,64.2,71.1,78.4,88.7])tree(29.26,v,7.9+rand()*2.1,1.1)
  for(const v of [51,57,63,69.4,73.2,77.8,82.3])hedge(29.85,v,1.1,1.25,.82+rand()*.61)
  const soil=surface('林荫石阶 · 路堑土坡',maps.grass,0x986641)
  const profile=[[46,.02,.02],[51,.06,1.33],[65,.06,1.76],[74,.06,1.85],[76.15,.64,1.95],
    [77.91,.66,2.15],[82.21,2.07,2.51],[top,2.07,2.45],[88,1.37,1.78],[road,.02,.02]]
  for(let i=1;i<profile.length;i++){
    const [a,l,m]=profile[i-1],[b,r,n]=profile[i]
    soil.strip([left,l,a],[left,r,b],[39.81,n,b],[39.81,m,a])
    for(let j=0;j<30;j++){
      const f=rand(),t=rand(),u=left+3.4*t,v=a+(b-a)*f
      const y=(l+(r-l)*f)*(1-t)+(m+(n-m)*f)*t
      put('block',u,y+.041,v,.026,.15+rand()*.13,.031,j%3===0?0x7d8742:0x987039,rand(),0,rand()-.5)
    }
  }
  soil.finish()
  for(const [v,y] of [[64,1.05],[73.2,1.16],[81.1,2.19],[86.4,1.77]])tree(38.49,v,8.33+1.9*rand(),1.23,y-.24)
  for(const u of [36.94,37.56])pillar(u,.19,73.14,.022,.93,0x453c34)
  box(37.25,.75,73.14,.9,.429,.049,0x941c19)
  sign('禁止穿越',37.25,.96,73.112,.85,.38,Math.PI,'#fff8e4','#a71b23')

  let z=base
  for(let i=1;i<=15;i++){
    const y=i*rise,d=i===5?tread+1.76:i===15?top-z:tread,v=z+d/2
    solid(x,v,4.8,d,y)
    box(x,0,v,4.8,y-.027,d,0x72685d)
    for(let j=-1;j<=1;j++){
      const u=x+j*1.6
      box(u,y-.057,v,1.585,.057,d-.009,[0xbbb5aa,0xb5b0a7,0xb4aea5][Math.floor(rand()*3)])
      box(u,y-.109,z+.008,1.58,.052,.022,0x8d867c)
      box(u,y-.14,z-.004,1.57,.028,.017,rand()>.6?0x56543a:0x574e48)
      if(j&&rand()<.52){
        const a=x+j*.797
        for(let k=-2;k<=2;k++)put('block',a+k*.016,y+.029,z+rand()*.095,.012,.085+rand()*.078,.013,0x67833b,rand(),0,k*.34)
      }
    }
    z+=d
  }
  const slope=surface('兴学东一路 · 石阶接坡',maps.grit,0xaea69a)
  slope.strip([right,summit,top],[right,0,road],[left,0,road],[left,summit,top])
  slope.strip([right,0,top],[right,0,road],[right,summit/2,(top+road)/2],[right,summit,top])
  slope.finish()
  for(let i=0;i<6;i++){
    const u=30.78+rand()*.2,v=74.3+i*1.69,y=Math.min(summit,.16+i*.38)
    box(u,0,v,1.42,y,1.71,0x695239);solid(u,v,1.42,1.71,y)
    for(let j=0;j<9;j++)ellip(u+rand()-.5,y+.34+rand()*.18,v+rand()*1.17-.59,.46,.44,.45,[0x547838,0x768c3b,0x376126][j%3])
  }
  for(const v of [83.2,84.15]){
    pillar(29.62,0,v,.062,2.55,0xeeeae3)
    put('pole',28.34,2.55,v,.062,2.63,.062,0xeeeae3,0,0,Math.PI/2)
  }
}
