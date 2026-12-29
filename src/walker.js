// Original school uniform, backpack and figure. All parts share one skinned mesh.
// Profiles below are in centimetres. The rest of the scene uses metres, -Z forward.
import * as T from 'three'

const PI = Math.PI, TAU = 2*PI, {sin,cos,abs,pow,max,min,sqrt}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>min(1,max(0,x))
function smooth(x){ x=clamp(x); return x*x*(3-2*x) }

function rig(){
  const bones=[]
  function joint(parent,name,x,y,z=0){
    const b=new T.Bone()
    b.position.set(x/100,y/100,z/100)
    b.name=name
    b.idx=bones.push(b)-1
    parent?.add(b)
    return b
  }
  const hip=joint(null,'Hips',0,95.5)
  const back=joint(hip,'Spine',0,4.5)
  const head=joint(back,'Head',0,52,-2)
  const sides=[-1,1].map(s=>{
    const tag=s===1?'R':'L'
    const arm=joint(back,'UpperArm'+tag,s*19.4,41.5)
    const elbow=joint(arm,'Forearm'+tag,0,-29.5)
    const hand=joint(elbow,'Wrist'+tag,0,-25)
    const leg=joint(hip,'UpperLeg'+tag,s*9.1,0)
    const knee=joint(leg,'LowerLeg'+tag,0,-44)
    const foot=joint(knee,'Ankle'+tag,0,-43)
    return {s,arm,elbow,hand,leg,knee,foot}
  })
  return {bones,hip,back,head,sides}
}

const cache=new Map(),distant=new WeakMap()
function shape({hip,back,head,sides},variation,bag,low,style){
  const pos=[],colors=[],weights=[],indices=[],skin=[]
  const fine=[]
  const c=new T.Color()
  const white=0xf5f5f2, cool=0xd3dce6, blue=0x1647af, navy=0x132f6b, piping=0xe5f0ff
  const flesh=[0xf3bd99,0xd99c78,0xffcfad][variation%3]
  const hair=[0x28212a,0x191c29,0x37232a,0x312937,0x29221f][style%5]
  const split=(a,b,t)=>[a,b,clamp(t)]
  function vertex(x,y,z,col,joint,shade=1){
    c.set(col).multiplyScalar(shade)
    colors.push(c.r,c.g,c.b)
    pos.push(x*.01,y*.01,z*.01)
    const [a,b,t]=Array.isArray(joint)?joint:[joint,joint,0]
    skin.push(a.idx,b.idx,0,0);weights.push(1-t,t,0,0)
  }

  // Connect successive smooth cross sections, with both ends sealed.
  function surface(n,h,put){
    if(low)n=Math.max(5,Math.round(n*.48))
    const k=pos.length/3
    for(let j=0;j<h;j++) for(let i=0;i<n;i++){
      put(j,i*TAU/n,i,n)
      const a=k+j*n+i,b=k+j*n+(i+1)%n
      if(j<h-1) indices.push(a,b,a+n,b,b+n,a+n)
      if(!j && i>0 && i<n-1){
        const d=(h-1)*n
        indices.push(k,b,a,k+d,a+d,b+d)
      }
    }
  }
  const sq=(x,p)=>Math.sign(x)*pow(abs(x),p)
  function profile(joint,col,rows,segments=16,curve=1,mod=null){
    surface(segments,rows.length,(i,t)=>{
      const [y,w,d,z=0,x=0,shade=1]=rows[i]
      let p=[x+sq(sin(t),curve)*w,y,z+sq(cos(t),curve)*d,col,
        typeof joint==='function'?joint(y):joint,shade]
      if(mod) mod(p,t,i)
      vertex(...p)
    })
  }
  function oval(joint,col,x,y,z,w,h,d,n=10,m=7){
    const first=indices.length
    if(low)m=4
    surface(n,m,(j,t)=>{
      const u=(j/(m-1)-.5)*3.0
      vertex(x+w*sin(t)*cos(u), y+h*sin(u), z+d*cos(t)*cos(u),col,joint)
    })
    if(low&&max(w,h,d)<.41)fine.push([first,indices.length])
  }
  function tube(joint,col,path,r=1,n=7){
    const first=indices.length
    const v=path.map(p=>new T.Vector3(...p))
    const t=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
    const init=v[v.length-1].clone().sub(v[0]).normalize()
    b.set(abs(init.z)>.8?1:0,0,abs(init.z)>.8?0:1)
    surface(n,path.length,(i,theta,k)=>{
      if(k===0){
        t.subVectors(v[min(i+1,v.length-1)],v[max(i-1,0)]).normalize()
        a.crossVectors(t,b).normalize()
        b.crossVectors(a,t).normalize()
      }
      const p=v[i], rr=path[i][3]??r
      const u=rr*sin(theta),w=rr*cos(theta)
      vertex(p.x+a.x*u+b.x*w,p.y+a.y*u+b.y*w,p.z+a.z*u+b.z*w,
        col,typeof joint==='function'?joint(p.y):joint)
    })
    if(low&&joint!==head&&path.every(point=>(point[3]??r)<.41))fine.push([first,indices.length])
  }

  // Light cotton polo, woven stripes, contrasting collar and enamel school badge.
  const torso=y=>split(hip,back,smooth((y-93)/24))
  profile(torso,white,[
    [91.5,18.25,12.25,1,0,.67],[92.1,18.54,12.8,1,0,.84],[93.2,18.33,12.85,1],
    [96,17.8,12.3,.9],[100,17.3,11.8,.6,0,.84],[101,17.7,12.6,.5],
    [104,17.2,12.7,.5],[110,15.5,11.5,.5],[116,15.4,11.2,.5],
    [125,17.1,11.9,0],[131,18.2,12.4,-.4],[137,19.6,11.9,-.7],
    [141.5,21.4,10.4,-.6],[144.8,20.5,8.5,-.7],[146,16,7.8,-.8],[148,7.7,7,-1,0,.81],[148,1,1,-1]
  ],36,.88,(p,t,i)=>{
    const fold=(.37*sin(10*t+i*.3)+.4*sin(6*t-i*.18)+.21*sin(16*t-i*.35))*max(0,1-i/14)
    p[0]+=sin(t)*fold;p[2]+=cos(t)*fold;p[1]+=sin(4*t-.4*i)*max(0,1-i/11)
    p[5]*=(1+fold*.16)*(1-.21*pow(abs(sin(t)),5))
    if(i>=13 && abs(sin(t))>.69) p[3]=0xa5a5a0
  })
  profile(back,flesh,[[143,5.4,5,-1,0,.56],[148,4.8,5,-1,0,.82],[153,4.2,4.55,-1.5,0,.73],[158,5.35,5.6,-2,0,.64]],20)
  profile(back,white,[[145.7,8,7.1,-1],[146.4,8.8,8.2,-1],[149.4,6.9,6.7,-1],[149.7,6.5,6.5,-1]],24,1,
    (p,t,i)=>{p[1]-=pow(max(0,-cos(t)),5)*2.8;if(i===1)p[3]=blue})
  // Summer polo: folded collar, placket, piping and circular school badge.
  for(const s of [-1,1]){
    const k=pos.length/3
    vertex(s*.35,143,-11.47,white,back)
    vertex(s*7.17,148.82,-4.94,white,back)
    vertex(s*8.35,144.96,-9.45,cool,back)
    vertex(s*6.24,140.25,-12.23,white,back)
    if(s===1)indices.push(k,k+1,k+2,k,k+2,k+3)
    else indices.push(k,k+2,k+1,k,k+3,k+2)
    tube(back,blue,[[s*6.25,140.36,-12.27],[s*8.4,144.96,-9.45]],.23)
  }
  tube(back,blue,[[0,145,-10],[0,141,-11.5],[0,136,-12.37],[0,133,-12.68]],1.23)
  for(const s of [-1,1]){
    tube(back,blue,[[s*.71,142.83,-11.48],[s*6.24,140.25,-12.23]],.24)
    tube(back,0x969594,[[s*8,146,-2.6],[s*15,146,-2.25],[s*21,144.5,-2.22]],.78)
  }
  for(let i=0;i<2;i++)oval(back,white,0,141-i*3.6,-12.74-i*.68,.47,.47,.23)
  oval(back,0x007651,-8.5,135.7,-11.85,2.81,2.81,.59,18)
  oval(back,white,-8.5,135.7,-12.16,2.55,2.55,.51,18)
  oval(back,0xffde38,-8.5,135.7,-12.51,2.09,2.09,.34)
  oval(back,0xe91226,-8.5,136.94,-12.9,.32,.32,.13)
  tube(back,0x007651,[[-7.2,135.85,-12.95],[-8.3,135.96,-12.95],[-7.64,134.83,-12.95],[-10,136.26,-12.95]],.21)

  // Track pants with standing seams, gathered hems and a slightly dropped crotch.
  profile(hip,blue,[[84,10,7,1,0,.73],[89,16.2,10,1.1,0,.71],[94,16.9,11.1,1,0,.54],[98,15.4,10,1,0,.74]],24,.9)
  for(const {s,arm,elbow,hand,leg,knee,foot} of sides){
    const x=9.1*s
    const lower=y=>y>80?split(leg,hip,smooth((y-80)/18)):split(knee,leg,smooth((y-43)/18))
    const trouser=[
      [10.7,5.7,6.9,0,x,.63],[11.5,6.5,7.6,0,x,.72],[12.4,6.6,7.6,0,x],
      [14,6.1,7.5,0,x,.69],[15.8,6.7,8.2,0,x],[18,6.9,8,1,x,.91],[20,6.1,7.4,.5,x],
      [25,6.4,7,.4,x],[34,7.2,7.8,1,x],[40,7.3,7.9,.5,x],[45,6.8,7,.1,x,.82],
      [47,7.4,7.7,-.5,x],[49,7.2,7.9,0,x,.85],[52,7.6,8.2,-.3,x],[56,7.8,8,-.6,x],
      [63,8,8.6,-.8,x],[72,8.4,9.2,-.9,x],[79,8.95,9.8,0,x],[84,9.4,10,.5,x-s*.3,.88],
      [89,9,10.45,1,x-s*.75,.72],[94,8.9,10.2,1,x-s*1.3,.54],[97,8,9,1,x-s*1.6,.4]
    ]
    function wrinkles(p,t,i){
      const w=sin(7*t+i*.6)*.3+cos(5*t-i*.32)*.24
      p[0]+=.65*sin(t)*w;p[2]+=cos(t)*w
      p[1]+=sin(t*2+i*.48)*(i===0?.22:.58)
      p[5]*=(1+.24*w)*(1-.35*pow(max(0,-sin(t)*s),4))
    }
    profile(lower,blue,trouser,22,.91,wrinkles)
    for(let i=0;i<7;i++){
      const y=84-i*.73
      tube(lower,white,[[x+s*4.75,y,-8.5],[x+s*6.7,y,-6.78],[x+s*8.55,y,-4.52]],.19)
    }
    tube(lower,white,[[x+s*6.7,78.55,-6.9,1.31],[x+s*7.22,72.35,-6.32,.06]],.8)

    // Shoes and tread. A rounded toe box and a separated outsole keep the silhouette readable.
    const shoe=[
      [.15,5.1,13.6,-5.68,x,.54],[.65,5.55,14,-5.65,x],[1.2,5.55,14,-5.65,x],
      [1.35,5.62,14.1,-5.65,x],[3.45,5.8,14.05,-5.68,x],[3.85,5.65,13.95,-5.65,x,.85],
      [4.15,5.35,13.85,-5.65,x,.82],[6.35,5.25,13.25,-5.35,x],
      [7.4,5.05,11.6,-4.05,x],[9.6,4.95,8,-.5,x],[11.4,4.95,6.9,.6,x,.8],
      [11.8,4.17,5.7,.6,x,.7],[11.2,3.48,5,.55,x,.4]
    ]
    profile(foot,white,shoe,24,.68,(p,t,i)=>{
      p[0]+=s*min(1,max(-1,(-p[2]-6)/11))*.55
      p[1]+=pow(max(0,-cos(t)),6)*1.12
      if(i<=2)p[3]=0x27344d
      if(i>=7 && cos(t)>.7)p[3]=navy
      if(i===9 || i===10)p[3]=cool
    })
    if(!low){
      for(let i=0;i<5;i++){
        const z=-5.2-i*1.56,y=10.2-i*.56
        tube(foot,white,[[x-2.5,y-.72,z],[x,y+.21,z],[x+2.6,y-.72,z]],.27)
      }
      tube(foot,0xeb9262,[[x-1.4,7.2,7.83],[x+1.4,7.2,7.83]],.44)
      for(let i=0;i<4;i++)tube(foot,0x54627a,[[x-4,.22,-i*5+3],[x+4,.22,-i*5+3]],.2)
      tube(foot,navy,[[x+s*5.28,7.8,2],[x+s*5.29,5.65,-2],[x+s*5.34,5.65,-10,.12]],.78)
    }

    // Short sleeves, arms, relaxed hands and curled fingers.
    const ax=19.4*s
    const upper=y=>y>132?split(arm,back,smooth((y-132)/18)*.69):split(elbow,arm,smooth((y-107)/11))
    const armSkin=y=>y<90?split(hand,elbow,smooth((y-84)/6)):upper(y)
    profile(armSkin,flesh,[
      [78.7,1.8,3.62,-.56,ax],[81,2.26,3.84,-.51,ax],[84,2.21,3.34,-.3,ax],
      [85,2.32,3.11,-.28,ax,.97],[87,2.48,3.1,-.3,ax],[92,2.8,3.39,-.28,ax],
      [102,3.98,4.15,.1,ax],[106,4.14,4.08,.4,ax],[110,3.72,3.82,.5,ax],
      [112,3.45,4,.3,ax],[115,3.85,4.15,.1,ax],[121,4.65,5.15,0,ax,.95],
      [125,4.86,5.44,0,ax,.73],[129,5,5.6,0,ax,.65],[137,5.6,6.1,0,ax,.6]
    ],16)
    profile(upper,white,[
      [123,5.2,6.2,0,ax, .62],[123.4,6.35,7.38,0,ax],[124.7,6.45,7.4,0,ax],
      [125.2,6.43,7.48,0,ax],[125.7,6.38,7.39,0,ax],[126.2,6.37,7.45,0,ax],
      [126.4,6.37,7.45,0,ax],[131,6.4,7.29,-.15,ax],[137,6.92,7.8,-.4,ax-s*.26],[141,6.65,7.7,-.5,ax-s*1.2],
      [143.8,5.5,6.9,-.5,ax-s*2],[145.4,3.6,5,-.6,ax-s*2.5],[145.8,2,3,-.7,ax-s*3]
    ],20,.95,(p,t,i)=>{
      if(i<=1 || i===4) p[3]=blue
      p[0]+=sin(t)*sin(7*t+i*.4)*.31
      p[5]*=1-.29*max(0,-s*sin(t))
    })
    if(s===-1){
      profile(elbow,0x20293a,[[87.7,2.72,3.38,-.3,ax],[90,2.9,3.52,-.3,ax]],16)
      oval(elbow,0x425267,ax-2.7,89,-.3,.72,1.83,1.93)
    }
    for(let i=0;i<4;i++){
      const z=-3.2+i*1.72,y=72.6+[.66,0,.34,1.59][i]
      tube(hand,flesh,[[ax,80.7,z,1.13],[ax,77,z,.94],[ax-s*1.17,y+1.2,z-.26,.84],[ax-s*2.7,y+.4,z-.62,.67],[ax-s*2.91,y+.4,z-.62,.41]],1,7)
    }
    tube(hand,flesh,[[ax-s*.31,84,-2,1.67],[ax-s*1.2,81.6,-4.1,1.32],[ax-s*2,78.3,-4.62,1],[ax-s*2.7,77,-4.28,.73]],1)
  }

  // Fit the features to the same curved surface as the skin.
  // These are bind-space vertex ranges, so all features follow the head bone.
  const face={},girl=variation%3===2
  const jaw=girl?.91:1+(style%4-1.5)*.02
  const rows=[
    [151.7,1.55,2.6,-8.2,0,.8],[152.3,2.94*jaw,5,-6.37,0,.91],
    [154.1,5.38*jaw,7.8,-4.14],[155.3,5.95*jaw,8.35,-3.67],
    [156.4,6.56*jaw,8.6,-3.37],[158.35,7.18,9.27,-2.57],[159.76,7.46,9.1,-2.31],
    [161,7.56,9.18,-2.16],[162.77,7.58,9.64,-2.04],[165.2,7.51,9.91,-1.81],
    [169,7.3,9.48,-1.55],[172,5.53,7.24,-1.12],[173.5,3.4,4,-.7]
  ]
  const curve=.824
  function skinZ(x,y){
    let j=1
    while(j<rows.length-1&&rows[j][0]<y)j++
    const [a,b]=[rows[j-1],rows[j]]
    const f=clamp((y-a[0])/(b[0]-a[0]))
    const X=mix(a[1],b[1],f),D=mix(a[2],b[2],f)
    return mix(a[3],b[3],f)-D*pow(max(0,1-pow(min(1,abs(x)/X),2/curve)),curve/2)
  }
  const blush=new T.Color(flesh).lerp(new T.Color(0xf17f78),girl?.35:.2)
  profile(head,flesh,rows,low?34:56,curve,(p,t,i)=>{
    const cheek=max(0,-cos(t))**3
    if(i===5||i===6)p[3]=new T.Color(flesh).lerp(blush,cheek*min(1,abs(p[0])*.32))
    p[5]*=(i===7?.93:1)*(.96+.04*cheek)
  })
  for(const s of [-1,1]){
    oval(head,flesh,s*7.48,159.6,-1.77,1.23,2.65,1.84,12)
    if(!low)oval(head,0xac684c,s*8.55,159.65,-1.94,.31,1.59,1.15,10)
  }
  // Subtle bridge flowing into the cheeks rather than a cylinder on the face.
  const nose=girl?.78:1
  profile(head,flesh,[[157.57,.33,.29,-11.9,0,.81],[157.99,.78*nose,.79,-12.03,0,.93],
    [158.32,.71*nose,.89,-12.03],[158.65,.62*nose,.75,-11.94],
    [159.93,.54,.66,-11.26],[161.38,.77,.72,-10.79],[162.29,1,.64,-10.65]],16)
  const eyesY=160.74
  const eyesX=3.1+(style%3)*.045
  const eyeWide=girl?1.86:1.77,eyeTall=girl?1.08:.91
  const iris=[0x62422e,0x3b414f,0x85442c,0x475847][style%4]
  face.eyes=pos.length
  for(const s of [-1,1]){
    const y=eyesY,x=eyesX*s
    const lid=(u,upper)=>y+.14*u+eyeTall*(upper?1:-.7)*max(0,1-u*u)**.73
    const projection=(X,Y,d)=>skinZ(X,Y)-d
    // Patch winding follows -Z, the wearer's viewing direction.
    const patch=(color,minX,maxX,top,bot,d,n)=>{
      const k=pos.length/3
      for(let i=0;i<=n;i++){
        const X=mix(minX,maxX,i/n)
        for(const upper of [true,false]){
          const Y=upper?top(X):bot(X)
          vertex(X,Y,projection(X,Y,d),color,head,upper?.88:1.18)
        }
        const j=k+2*i
        if(i)indices.push(j-2,j,j-1,j,j+1,j-1)
      }
    }
    const disc=(color,cx,cy,rx,ry,d,n=14)=>{
      const offset=X=>ry*sqrt(max(0,1-((X-cx)/rx)**2))
      patch(color,cx-rx,cx+rx,X=>cy+offset(X),X=>cy-offset(X),d,n)
    }
    const line=(color,from,to,upper,r,depth)=>{
      const path=[]
      const count=low?4:12
      for(let j=0;j<=count;j++){
        const u=mix(from,to,j/count),X=x+s*u*eyeWide,Y=lid(u,upper)
        path.push([X,Y,projection(X,Y,depth),r*(.22+.78*sin(PI*j/count)**.67)])
      }
      tube(head,color,path,r,5)
    }
    patch(0xfff9ed,x-eyeWide,x+eyeWide,X=>lid(s*(X-x)/eyeWide,true),
      X=>lid(s*(X-x)/eyeWide,false),low?.27:.09,low?5:16)
    const d=low?.36:.148,cy=y+.14
    disc(0x201822,x,cy,eyeTall*.87,eyeTall*.9,d,low?6:16)
    if(low)disc(0xffedcf,x+.28,cy+.27,.23,.21,d+.125,4)
    else{
      disc(iris,x,cy-.08,eyeTall*.735,eyeTall*.72,d+.045)
      disc(0x1d1520,x,cy+.12,eyeTall*.505,eyeTall*.62,d+.099)
      disc(0xfff9ea,x+.28,cy+.27,.201,.183,d+.162,8)
      disc(0xf7d193,x-.29,cy-.4,.075,.075,d+.16,6)
      line(0x92554b,-.55,.98,false,.036,.127)
    }
    line(hair,-1,1,true,girl?.146:.113,d+.012)
    if(!low&&girl){
      const X=x+s*eyeWide
      tube(head,hair,[[X-s*.71,y+.81,skinZ(X-s*.71,y+.81)-.23,.12],
        [X,y+.24,skinZ(X,y+.24)-.24,.13],[X+s*.39,y+.61,skinZ(X+s*.39,y+.61)-.21,.02]],.1,5)
    }
  }
  face.brows=pos.length
  for(const s of [-1,1]){
    const browY=girl?162.88:162.65
    const path=[[1.28,-.02,.09],[2.16,.12,.21],[3.4,.31,.198],[4.28,.3,.159],[5.2,.065,.04]]
    tube(head,hair,path.map(([x,y,r])=>{
      const h=browY+y+(style%5-2)*.036*(x-3)
      return [s*x,h,skinZ(x,h)-(low?.28:.152),r*(girl?.7:1)]
    }),.16,6)
  }
  face.mouth=pos.length
  const mouthY=155.53
  const span=(girl?1.79:1.98)+.06*(style%3)
  const base=pos.length/3,count=low?6:20
  for(let k=0;k<=count;k++){
    const u=k*2/count-1,X=u*span,Y=mouthY+.31*u*u,C=1-u*u
    vertex(X,Y+.088*C,skinZ(X,Y)-.115,0x7a3f3e,head)
    vertex(X,Y-.075*C,skinZ(X,Y)-.115,0x924a45,head)
    vertex(X,Y-.26*C,skinZ(X,Y)-.093,0xdc8275,head)
    const j=base+k*3
    if(k)indices.push(j-3,j,j-2,j,j+1,j-2,j-2,j+1,j-1,j+1,j+2,j-1)
  }
  face.end=pos.length
  face.eyesY=eyesY;face.span=span
  const glasses=style>=0&&[1,4,7,12,16].includes(style)
  const accent=[0xeaa348,0x42709b,0xe6675d,0x4f947f,0xcfa4d2][style%5]
  if(glasses){
    const edge=style%2?0x30282d:0x704c39
    for(const s of [-1,1]){
      const rim=[]
      const n=low?8:28
      for(let k=0;k<=n;k++){
        const a=k*TAU/n,xx=3.38+sq(sin(a),style%2?.75:.97)*2.6
        rim.push([s*xx,160.82+sq(cos(a),.86)*1.91,-12.7+.035*xx*xx])
      }
      tube(head,edge,rim,.115,6)
      tube(head,edge,[[s*5.91,161.31,-11.47],[s*7.25,161.33,-10.7],[s*7.8,161.3,-2]],.124,6)
    }
    tube(head,edge,[[-.84,161.28,-12.67],[0,161.56,-12.9],[.84,161.28,-12.67]],.1)
  }
  // A tapered hairline with individually swept locks.
  let seed=1700+variation+style*19
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function cap(t,v,extra=0){
    const f=cos(t),b=sin(t)
    const bottom=162.3-6.35*f-1.4*abs(b)+.8*sin(4*t)+.4*cos(7*t)
    const phi=mix(Math.acos((bottom-163.8)/12.6),.04,v)
    const cr=sin(phi),height=cos(phi)
    const r=cr*(1+.045*sin(3*t-v*4)+.012*sin(14*t+v*4))
    return [b*(8.86+extra)*r-.76*height,163.8+height*(12.6+extra),
      -1.35+f*(11.46+extra)*r-.54*height]
  }
  surface(30,11,(j,t)=>{
    vertex(...cap(t,j/10,low?.29:0),hair,head,j<3?.65:1.18)
  })
  if(!low){
    for(let i=0;i<115;i++){
      const t=i*2.39996, k=rand(),high=i>=65, v=high?.26+rand()*.28:rand()*.13-.056
      const turn=(.15+.41*k)*(cos(t)>.05?-1:1)
      const point=(a,b,e,r)=>[...cap(t+turn*a,b,e),r]
      const front=cos(t)<-.6
      const color=new T.Color(hair).multiplyScalar(.68+rand()*.81)
      tube(head,color,[
        point(1,min(v+.51,1),-.45,.31),point(.67,v+.32,.09,1.04),
        point(.24,v+.14,.27,.86),point(0,v+.01,.24,.52),
        point(-.24,v-(front?.19:.088)*k,.19+k*.33,.045)
      ],1,5)
    }
  }
  // Taper the fringe around the temples. Long face-framing locks, a
  // double barrette and the school-coloured tie distinguish the ponytail.
  for(const s of [-1,1]){
    if(girl){
      const fringe=[
        [3.1,169.8,-11.29,.79],[5.24,167.2,-10.43,1.12],
        [6.88,164.5,-8.67,1.05],[7.21,161.5,-6.53,.94],
        [7.31,158.42,-5.97,.73],[6.89,155.37,-6.83,.32],[6.15,154.05,-7.4,.033]]
      tube(head,hair,fringe.map(([x,y,z,w])=>[x*s,y,z,w]),.7,8)
      if(!low){
        for(let j=0;j<3;j++){
          tube(head,hair,fringe.map(([x,y,z,w],i)=>[
            (x+(j-1)*.47+.18*i)*s,y-j*.67,z+.23+j*.73,w*(.47+j*.15)
          ]),.5,6)
        }
      }
    }
    {
      const count=low?3:7
      const parted=girl?style%3!==2:style%3===1
      const direction=parted?s:(style%4<2?1:-1)
      for(let j=0;j<count;j++){
        const a=(j+.5)/count
        const dx=(parted?2.4:1.17)*direction
        const tx=s*(a*5.6+(parted?1.34:.21))
        const end=163.62+sin(a*16+style)*.87-a*.55+(parted?1.19-a*1.68:.2)
        const path=[]
        const n=low?3:7
        for(let k=0;k<=n;k++){
          const t=k/n
          const x=tx-dx*(1-t*t)+sin(t*PI)*.29
          const y=mix(171.17,end,t)
          const z=-1.42-11.2*sqrt(max(.05,1-(x/9.25)**2-((y-163.82)/12.8)**2))
          path.push([x,y,z-.61*sin(PI*t)-.21,.04+(low?1.07:.74)*sin(PI*t)**.62])
        }
        if(!low)tube(head,hair,path,.7,5)
        else{
          // A tapered strip preserves the fringe outline at walking distance.
          const index=pos.length/3
          for(const [x,y,z,w] of path){
            vertex(x-w,y,z-.47,hair,head,.89)
            vertex(x+w,y,z-.47,hair,head,1.17)
          }
          for(let i=index;i<index+2*n;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
        }
      }
    }
  }
  if(girl){
    const side=style%4<2?-1:1
    for(let k=0;k<2;k++){
      tube(head,k?accent:0xffdc88,[[side*4.41,165.54-k*.63,-12.72],[side*5.82,165.01-k*.63,-11.71],[side*6.92,164.47-k*.63,-10.74]],.146,6)
    }
    oval(head,hair,0,165.7,9.7,4.1,3.4,4.1)
    tube(head,hair,[[0,166,10,2.6],[0,162,13,3.5],[1,156,14,4],[2,149,15,3],[1,144,16,1.4],[1,141,17,.05]],1,10)
    oval(head,accent,0,164,11.3,3.4,1.4,3)
    if(!low)for(let i=-1;i<=1;i+=2){
      tube(head,accent,[[0,164,11,1],[4*i,165,11.39,1.81],[3.74*i,164,11.83,1]],1)
      tube(head,accent,[[0,164,11,.7],[4.4*i,161,11.39,.74],[5.74*i,158,11.83,.2]],.7)
    }
  }
  if(bag){
    const fabric=[0x233449,0x634938,0x5b636b][variation%3]
    const seam=0x111d2c, edge=0x3e5066, leather=0xc38d55
    profile(back,fabric,[
      [99.3,10.2,4.3,16,0,.42],[100.3,13.2,6.8,16,0,.64],
      [102.7,14.2,7.9,16,0,.7],[106,14.5,8.1,16],[120,14.2,8.2,16],
      [130,13.8,7.7,16],[135,12.5,7.1,15.7],[139,9.7,6.18,15.1],
      [140.45,6.7,4.4,14.4],[141,2.4,2.1,14]
    ],24,.54)
    profile(back,fabric,[[102.8,10,3.1,23.1,0,.73],[104.5,12.19,4.23,23.1,0,.87],[117,12.02,4.21,23],
      [118,11.73,4.25,23,0,.56],[118.5,12.06,4.48,23],[120.15,11.68,4.2,23],
      [121.5,10.4,3.65,23],[122.2,8.9,2.64,23]],20,.49)
    tube(back,seam,[[-5,138.7,13],[-4,144,12],[0,145,12],[4,144,12],[5,138.7,13]],.79)
    for(const s of [-1,1]){
      tube(back,fabric,[[s*9.34,130,14],[s*10.9,144,7.4],[s*11,146.7,1.1],
        [s*11.42,146.3,-5],[s*12,142.4,-9.44],[s*12.8,136,-10.26],[s*13.21,129,-9.9],[s*14.3,121.5,-7.3],[s*15.34,117,-3.2]],1.96,10)
      tube(back,seam,[[s*15,120,-4.45],[s*16,114,0],[s*15.5,111,4],[s*13.9,105,13]],1)
    }
    if(!low){
      const curve=[[-14.3,111],[-14.2,128],[-13.3,134],[-11.8,137.8],[-8.1,140.35],[-4,141.1],[0,141.3],[4,141.1],[8.1,140.35],[11.8,137.8],[13.3,134],[14.2,128],[14.3,111]]
      for(let i=0;i<2;i++)tube(back,i?edge:seam,curve.map(([x,y])=>[x,y,17+i]),.38)
      tube(back,edge,[[-11.78,118,25.9],[-9.74,118,27],[0,118,27.31],[9.74,118,27],[11.78,118,25.9]],.26)
      tube(back,seam,[[8.4,118,27.26],[8.4,115,27.54]],.41)
      tube(back,leather,[[8.4,115.5,27.54],[8.44,113.5,27.7]],.51)
      profile(back,leather,[[125,.41,.12,24.2],[128.4,3.63,.27,24.15],[131.8,.41,.12,23.7]],8,.48)
      for(const s of [-1,1]) tube(back,seam,[[s*.74,129.74,24.4],[s*.74,127,24.56]],.19)
      profile(back,0xffeee0,[[107,2.51,.16,27.3,-6.3],[109.21,2.51,.16,27.3,-6.3]],8,.4)
      tube(back,0xc35b39,[[-8,108.1,27.43],[-4.6,108.1,27.43]],.32)
      profile(back,cool,[[111,2.72,2.71,15,14],[121,2.74,2.71,15,14],[122,1.61,1.63,15,14]],12)
      profile(back,navy,[[122,1.79,1.73,15,14],[123.67,1.79,1.73,15,14]],12)
      profile(back,edge,[[103,1.91,3,15,14],[105,3.1,4.2,15,14],[115,3.34,4.31,15,14]],12,.83)
    }
  }

  if(girl){
    // Lightly narrow the shoulder line without changing the head or gait.
    for(let j=0;j<pos.length;j+=3){
      const bone=skin[j/3*4]
      if(bone!==head.idx)pos[j]*=1-.074*smooth((pos[j+1]-.96)/.25)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geometry.computeVertexNormals()
  if(low){
    // Keep the same GPU vertex streams at both distances. The second
    // immutable index list omits subpixel stitches and enamel details.
    const reduced=new T.BufferGeometry(),triangles=[]
    for(const [name,attr] of Object.entries(geometry.attributes))reduced.setAttribute(name,attr)
    let cursor=0
    for(const [first,last] of fine){
      for(;cursor<first;cursor++)triangles.push(indices[cursor])
      cursor=last
    }
    for(;cursor<indices.length;cursor++)triangles.push(indices[cursor])
    reduced.setIndex(triangles)
    distant.set(geometry,reduced)
  }
  geometry.userData.face=face
  return geometry
}

const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0})

/** One draw call per person. Only cinematic partners use animated face buffers. */
export async function createWalker({variation=0,backpack=true,low=false,phase=0,style=22}={}){
  const root=new T.Group(), body=rig()
  const {bones,hip,back,head,sides}=body
  const key=[variation%3,backpack,low,style].join('-')
  if(!cache.has(key))cache.set(key,shape(body,variation,backpack,low,style))
  const model=new T.SkinnedMesh(cache.get(key),cloth)
  model.name='校服'
  model.add(hip)
  model.bind(new T.Skeleton(bones))
  model.boundingSphere=new T.Sphere(new T.Vector3(0,.93,0),1.19)
  model.castShadow=model.receiveShadow=true
  root.add(model)

  // A planted ankle moves back by exactly one stride per cycle. The free leg
  // swings forward in a Hermite arc with continuous velocity at both transitions.
  let time=variation*1.31+style*.31, velocity=0, air=0, cushion=0, lastV=0
  let airborne=false,lead=1
  function update(dt,speed=0,grounded=true,verticalSpeed=0,tuck=0){
    time+=dt
    const target=Math.abs(speed)
    velocity=mix(velocity,target,1-Math.exp(-18*dt))
    if(grounded&&airborne)cushion=min(1,-min(0,lastV)/4)
    if(!grounded&&!airborne)lead=cos(phase*TAU)>0?-1:1
    airborne=!grounded
    lastV=verticalSpeed
    cushion*=Math.exp(-dt*9)
    air=mix(air,grounded?0:1,1-Math.exp(-dt*(grounded?21:13)))
    const run=smooth((velocity-1.8)/2.22),walk=smooth(velocity/.86)
    const stride=mix(1.03+.57*clamp(velocity/1.85),2.76,run)
    phase=(phase+dt*velocity/stride*(1-.75*air))%1
    const cycle=phase*TAU, sway=sin(cycle),breath=sin(time*2.16)
    const hipYaw=(.105+.033*run)*cos(cycle)*walk*(1-air)
    const idle=sin(time*1.36)
    const forward=.038+walk*.047+run*.126+.12*cushion+air*.08+tuck*.32
    const bodyRoll=walk*.036*sway*(1-air)
    const hipX=mix(.012*idle,sway*mix(.034,.017,run),walk)*(1-air)
    const walkingHeight=.912-.028*cos(2*cycle-.5)
    const runningHeight=.885-.052*cos(2*cycle-1.81)
    let bodyY=mix(mix(.948+.0017*breath,mix(walkingHeight,runningHeight,run),walk),.911,air)-cushion*.085-tuck*.11

    // Heel strike, flat contact, toe pivot, then recovery. Clamp pelvis height
    // to the reachable envelope to avoid foot sliding or floating at full stride.
    for(const side of sides){
      const {s}=side
      const u=(phase+(s===1?0:.5))%1
      const support=mix(.55,.307,run)
      const t=clamp((u-support)/(1-support))
      const strideStart=mix(.225,.122,run)
      const wave=sin(PI*t)
      let z=(u-strideStart-smooth(t))*stride
      const push=smooth((u-support+.128)/.165)*(1-smooth((t-.13)/.52))
      const heel=1-smooth(u/.095)+smooth((t-.70)/.25)
      const ankleAngle=heel*mix(.215,.135,run)-push*mix(.81,1.04,run)-wave*(.16+.33*run)
      const pivot=ankleAngle>0?.084:.19
      const y=.084*cos(ankleAngle)+pivot*abs(sin(ankleAngle))+wave*(.083+.241*run)
      z+=.084*sin(ankleAngle)+Math.sign(ankleAngle)*pivot*(1-cos(ankleAngle))
      z+=run*(.08*wave+.134*push)
      const landing=grounded?0:smooth((verticalSpeed+5)/3.6)
      side.z=mix(mix(s*.042,z,walk),s*lead*.178+.052,air)+s*sin(hipYaw)*.091
      side.y=mix(mix(.084,y,walk),.084+(.092+(s===lead?.12:0)+clamp(verticalSpeed/5)*.054)*landing,air)
      side.y+=tuck*(s===lead?.23:.18)
      side.pitch=mix(ankleAngle*walk,(-.39+.18*s*lead)*landing,air)
      bodyY=min(bodyY,side.y+sqrt(max(0,.869*.869-side.z*side.z)))
    }

    hip.position.set(hipX,bodyY,0)
    hip.rotation.y=hipYaw
    back.rotation.set(-forward-.006*breath, -hipYaw*(2.03+run*.58)+.016*idle*(1-walk),bodyRoll-.016*idle*(1-walk),'YXZ')
    head.rotation.set(forward*.63+.018*breath,-.72*(back.rotation.y+hipYaw)+.041*sin(time*.88)*(1-walk),-bodyRoll*.78,'YXZ')

    for(const {s,leg,knee,foot,arm,elbow,hand,z,y,pitch} of sides){
      const dy=bodyY-y
      const distance2=dy*dy+z*z
      const bend=Math.acos(min(1,max(-1,(distance2-.44*.44-.43*.43)/(2*.44*.43))))
      const thigh=Math.atan2(-z,dy)+Math.atan2(.43*sin(bend),.44+.43*cos(bend))
      const lean=Math.atan2(-hipX-s*.024*walk*(1-air),dy)
      leg.rotation.set(thigh,-hipYaw,lean,'YZX')
      knee.rotation.x=-bend
      foot.rotation.set(pitch-thigh+bend,-.083*s,-lean)
      const swing=-s*cos(cycle-.23)
      const armAngle=mix(-.11+.43*swing,-.48+.85*swing,run)
      arm.rotation.set(mix(mix(-.077+.036*s*breath,armAngle,walk),.13-.71*s*lead,air)+forward,
        .11*s*run,s*(.128+.052*run+air*.36),'ZXY')
      elbow.rotation.set(mix(.252+walk*(.128+.108*swing)+run*1.03,1.19,air),0,-s*(.093+.18*run*(.47+.53*swing)))
      arm.rotation.x+=tuck*(.37+s*lead*.42)
      hand.rotation.x=-.065+.043*breath
    }
  }
  update(0)
  // Use the same animated skeleton but omit the head and collar near the lens.
  const full=model.geometry
  let lower
  function firstPerson(enabled){
    if(enabled&&!lower){
      lower=new T.BufferGeometry()
      for(const [name,attr] of Object.entries(full.attributes))lower.setAttribute(name,attr)
      const triangles=[],idx=full.index.array,y=i=>full.attributes.position.getY(idx[i])
      for(let i=0;i<idx.length;i+=3){
        if(Math.max(y(i),y(i+1),y(i+2))<1.32)triangles.push(idx[i],idx[i+1],idx[i+2])
      }
      lower.setIndex(triangles)
    }
    inFirstPerson=enabled
    if(!profileMode)model.geometry=enabled?lower:bodyGeometry
  }
  // Always keep the same silhouette, folds, joints and animation in the
  // distance. Even at 22° vertical FOV on a 1179-pixel display, the optional
  // trim (<8.2 mm across) is less than one pixel beyond 27 metres.
  let bodyGeometry=full
  function distance(metres){
    if(!low||profileMode||inFirstPerson)return
    if(metres>30)bodyGeometry=distant.get(full)
    else if(metres<27)bodyGeometry=full
    model.geometry=bodyGeometry
  }
  let closeUp,profileMode=false,inFirstPerson=false
  let wave=0,think=0,say=0,nod=0,smile=0,speech=0
  function portrait(enabled){
    if(enabled===profileMode)return
    profileMode=enabled
    if(enabled){
      // Only the current conversational partners own a mutable portrait.
      // Position updates touch only the face strip, never the entire figure.
      closeUp=low?shape(body,variation,backpack,false,style):full.clone()
      closeUp.attributes.position.setUsage(T.DynamicDrawUsage)
      const {eyes,end}=closeUp.userData.face
      closeUp.userData.rest=closeUp.attributes.position.array.slice(eyes,end)
      velocity=air=cushion=0
      model.geometry=closeUp
    }else{
      model.geometry=inFirstPerson?lower:bodyGeometry
      closeUp?.dispose()
      closeUp=null
      wave=think=say=nod=smile=speech=0
      update(0)
    }
  }
  function converse(dt,{speaking=false,gesture='listen',time:t=0}={}){
    if(!profileMode)return
    const response=1-Math.exp(-13*dt),emote=1-Math.exp(-7*dt)
    const envelope=(duration)=>smooth((duration-t)*3)
    wave=mix(wave,gesture==='wave'?envelope(1.48):0,response)
    think=mix(think,gesture==='think'?envelope(2.7):0,emote)
    say=mix(say,gesture==='talk'&&speaking?envelope(2.65):0,emote)
    nod=mix(nod,gesture==='nod'?sin(t*7)*envelope(1.35):0,response)
    smile=mix(smile,gesture==='smile'||gesture==='wave'?1:0,emote)
    const syllable=.5+.32*sin(21*t)+.16*cos(33*t)+.06*sin(13*t)
    speech=mix(speech,speaking?clamp(syllable):0,1-Math.exp(-26*dt))
    head.rotation.z+=.043*sin(time*1.8)+.076*think+.057*smile
    head.rotation.x+=-.17*nod+.032*speech+.064*think
    head.rotation.y+=.147*think+.025*sin(time*1.14)
    back.rotation.y+=.08*(wave-think)+.032*sin(time*.88)
    back.rotation.x-=.03*(smile+wave)
    const {arm,elbow,hand}=sides[1]
    arm.rotation.x+=1.01*wave+.84*think
    arm.rotation.y+=-.26*wave+.26*think
    arm.rotation.z+=.41*wave-.22*think
    elbow.rotation.x+=1.83*wave+2.19*think
    elbow.rotation.z+=wave*(.62+.24*sin(14*t))-.37*think
    hand.rotation.x+=.13*wave-.19*think
    hand.rotation.y+=wave*1.38-.8*think
    hand.rotation.z+=.48*wave*sin(14*t+.41)-.21*think
    sides[0].arm.rotation.x+=say*(.45+.06*sin(t*6))
    sides[0].arm.rotation.z-=say*.12
    sides[0].elbow.rotation.x+=say*(1.14+.15*cos(t*6))
    sides[0].elbow.rotation.z+=say*.32
    sides[0].hand.rotation.y-=say*1.14
    const {face,rest}=closeUp.userData,position=closeUp.attributes.position
    const {eyes,brows,mouth,end,eyesY,span}=face
    const data=position.array
    const blink=smooth(1-abs((time+style*.42)%(3.04+style%5*.24)-1.92)/.097)
    const squeeze=max(.05,1-blink-.21*smile)
    for(let i=eyes;i<brows;i+=3){
      const y=rest[i-eyes+1],x=abs(rest[i-eyes])*100
      const arch=blink*(.002-.00083*(x-3.2)**2)
      data[i+1]=eyesY*.01+(y-eyesY*.01)*squeeze+arch
    }
    for(let i=brows;i<mouth;i+=3){
      const slope=abs(rest[i-eyes])*100-3.2
      data[i+1]=rest[i-eyes+1]+.0017*speech+.0016*smile-.00175*think*slope
    }
    for(let i=mouth;i<end;i+=3){
      const j=i-eyes,x=rest[j],u=x*100/span
      const lowerLip=(i-mouth)%9!==0
      data[i]=x*(1+.077*smile-.12*speech)
      data[i+1]=rest[j+1]+.0023*smile*u*u+speech*(1-u*u)*(lowerLip?-.0068:.0014)
      data[i+2]=rest[j+2]-.0008*speech
    }
    position.clearUpdateRanges()
    position.addUpdateRange(eyes,end-eyes)
    position.needsUpdate=true
  }
  return {root,update,firstPerson,portrait,converse,distance}
}
