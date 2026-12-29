// 08:12–09:08. Walking towards +Z, the bank is on the left. The two flights
// and landing follow the footage. The return grade ties into the existing road.
import * as T from 'three'
import {random} from './terrain.js'

// Both east paths share one Rapier trimesh. Use exactly the rendered
// coordinates for each incline, and keep autostep boxes for individual risers.
export function eastSurface(group,name,map,tint){
  const physics=group.parent.userData.eastStairs??={vertices:[],indices:[]}
  const vertices=[],indices=[],uv=[]
  function strip(a,b,c,d){
    const i=vertices.length/3
    for(const [u,y,v] of [a,b,c,d]){
      vertices.push(u,y,v)
      uv.push((u+y*.48)/3.8,(y-v)/3.8)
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

export function woodedSteps({group,maps,box,put,pillar,solid,sign,tree,hedge,ellip}){
  const rand=random(508),x=34,left=36.4,right=31.6,base=74,top=85,road=94
  // 08:50–09:01. The lower flight is roughly half the length of the
  // upper flight. The landing also serves the side door of 永盛楼.
  const lower=9,upper=18,rise=.125,tread=.32,depth=2.4
  const landing=base+(lower-1)*tread,second=landing+depth,crest=second+(upper-1)*tread
  const mid=rise*lower,summit=rise*(lower+upper)
  for(const u of [right,left])box(u,.012,60.5,.093,.009,27,0xe6dfc9)
  for(const [v,d] of [[54,12],[66.6,7.8]]){
    hedge(30.91,v,.79,d,.5)
    box(31.42,0,v,.19,.125,d,0x928a7c)
  }
  for(const v of [50,56.4,64.2,71.1,80.1,88.7])tree(29.26,v,7.9+rand()*2.1,1.1)
  for(const v of [51,57,63,69.4,73.2,75.5,82.3])hedge(29.85,v,1.1,1.25,.82+rand()*.61)
  const soil=eastSurface(group,'林荫石阶 · 路堑土坡',maps.grass,0x986641)
  const profile=[[46,.02,.02],[51,.06,1.33],[65,.06,1.76],[base,.06,2.34],[landing,mid-.05,2.73],
    [second,mid-.05,3.04],[crest,summit-.05,summit+.23],[top,summit-.05,summit+.23],[road,0,0]]
  for(let i=1;i<profile.length;i++){
    const [a,l,m]=profile[i-1],[b,r,n]=profile[i]
    soil.strip([left,l,a],[left,r,b],[39.81,n,b],[39.81,m,a])
    for(let j=0;j<15;j++){
      const f=rand(),t=rand(),u=left+3.4*t,v=a+(b-a)*f
      const y=(l+(r-l)*f)*(1-t)+(m+(n-m)*f)*t
      put('block',u,y+.041,v,.026,.15+rand()*.13,.031,j%3===0?0x7d8742:0x987039,rand(),0,rand()-.5)
    }
  }
  soil.finish()
  for(const [v,y] of [[64,.96],[73.2,1.31],[81.1,2.51],[86.4,2.89]])tree(38.49,v,8.33+1.9*rand(),1.23,y)
  for(const u of [36.94,37.56])pillar(u,.19,71.7,.022,1.13,0x453c34)
  box(37.25,.75,71.7,.9,.63,.049,0x941c19)
  sign('禁止穿越',37.25,.93,71.672,.85,.32,Math.PI,'#fff8e4','#a71b23')
  box(37.25,1.09,71.672,.85,.267,.007,0xfff8e4)
  put('ring',37.25,1.224,71.66,.47,.47,.56,0xa71b23)
  put('block',37.25,1.224,71.646,.22,.021,.021,0xa71b23,0,0,.82)
  pillar(36.76,mid-.02,second-.39,.062,.55,0xe5e1d4)
  pillar(36.76,mid+.53,second-.39,.063,.071,0x992e23)

  let z=base
  for(let i=1;i<=lower+upper;i++){
    const y=i*rise,d=i===lower?depth:i===lower+upper?top-z:tread,v=z+d/2
    solid(x,v,4.8,d,y)
    box(x,0,v,4.8,y-.025,d,0x554d42)
    // The centre has dark damp patches on the risers. The old outer
    // rows sit a little proud of the replacement slabs on the upper run.
    const slabs=i>lower?5:6,width=4.8/slabs
    for(let j=0;j<slabs;j++){
      const u=right+width*(j+.5),outer=i>lower&&(j===0||j===slabs-1)
      const lip=outer?.026:0,stain=Math.abs(x-u)<1.2&&rand()<.7
      box(u,y-.046,v,width-.012,.046+lip,d-.009,[0xbbb5aa,0xb5b0a7,0xb4aea5][Math.floor(rand()*3)])
      box(u,y-rise+.011,z+.004,width-.015,rise-.057,.02,stain?0x62564d:0x948b80)
      if(j&&rand()<(i>lower?.26:.1)){
        const a=u-width/2
        for(let k=-2;k<=2;k++)put('block',a+k*.017,y+.039,z+.045+rand()*.05,.019,.095+rand()*.092,.022,k%2?0x577c31:0x759639,rand(),0,-k*.45)
      }
    }
    z+=d
  }
  // 08:53. Leave the turn across the landing clear to the three shallow
  // steps and closed grille door. The building shell backs the door.
  const side=landing+depth/2,threshold=mid+.39
  box(30.1,0,side,3,mid,depth,0xbab4aa);solid(30.1,side,3,depth,mid)
  for(let i=0;i<3;i++){
    const u=28.36-i*.48,h=mid+.13*(i+1)
    box(u,0,side,.48,h,depth,0x928b83);solid(u,side,.48,depth,h)
    box(u,h-.04,side,.5,.04,depth,0xc1bdb5)
  }
  box(27.106,0,side,.213,4.39,2.73,0xd6d3c9);solid(27.106,side,.213,2.73,4.39)
  box(27.228,threshold,side,.057,2.62,2.07,0x384040)
  for(let i=-10;i<=10;i++)box(27.275,threshold,side+i*.1,.036,2.62,i%10?.019:.079,0x959d9d)
  for(const h of [.047,1.08,2.14,2.59])box(27.302,threshold+h-.04,side,.06,.08,2.08,0xb0b4b5)
  for(const s of [-1,1])pillar(27.373,threshold+.91,side+s*.092,.027,.39,0xd4d1c3)
  const slope=eastSurface(group,'兴学东一路 · 石阶接坡',maps.grit,0xaea69a)
  slope.strip([right,summit,top],[right,0,road],[left,0,road],[left,summit,top])
  slope.strip([right,0,top],[right,0,road],[right,summit/2,(top+road)/2],[right,summit,top])
  slope.finish()
  for(const [a,b,n] of [[base-.54,landing,3],[second,top,5]]){
    const d=(b-a)/n
    for(let i=0;i<n;i++){
      const u=30.88,v=a+(i+.5)*d,y=a===second?mid+(v-a)*rise/tread:.12+i*.36
      box(u,0,v,1.44,y,d,0x695239);solid(u,v,1.44,d,y)
      if(a===second&&i>0&&i<n-1)continue
      for(let j=0;j<7;j++)ellip(u+rand()-.5,y+.34+rand()*.18,v+(rand()-.5)*d*.63,.42,.44,.4,[0x547838,0x768c3b,0x376126][j%3])
    }
  }
  // The pair of white pipes runs across the bare strip beside the stairs.
  for(const v of [81.68,83.26]){
    const h=mid+(v-second)*rise/tread+.27
    pillar(29.62,0,v,.051,h,0xeeeae3)
    put('pole',28.34,h,v,.051,2.67,.051,0xeeeae3,0,0,Math.PI/2)
  }
  put('pole',29.62,mid+(82.47-second)*rise/tread+.27,82.47,.051,1.72,.051,0xeeeae3,Math.atan(tread/rise))
}
