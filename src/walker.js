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

const cache=new Map()
function shape({hip,back,head,sides},variation,bag,low){
  const pos=[],colors=[],weights=[],indices=[],skin=[]
  const c=new T.Color()
  const white=0xf5f5f2, cool=0xd3dce6, blue=0x1647af, navy=0x132f6b, piping=0xe5f0ff
  const flesh=[0xe5a57b,0xcb8b66,0xedb998][variation%3]
  const hair=[0x231d1d,0x181616,0x312823][variation%3]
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
    if(low) n=Math.max(5,Math.round(n*.48))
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
    if(low)m=4
    surface(n,m,(j,t)=>{
      const u=(j/(m-1)-.5)*3.0
      vertex(x+w*sin(t)*cos(u), y+h*sin(u), z+d*cos(t)*cos(u),col,joint)
    })
  }
  function tube(joint,col,path,r=1,n=7){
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
  profile(back,0xc47d56,[[143,6.1,6,-1],[148,5.9,5.7,-1],[153,5.3,5.2,-1.5],[158,6.1,6,-2]],16)
  profile(back,white,[[145.7,8,7.1,-1],[146.4,8.8,8.2,-1],[149.4,6.9,6.7,-1],[149.7,6.5,6.5,-1]],24,1,
    (p,t,i)=>{p[1]-=pow(max(0,-cos(t)),5)*2.8;if(i===1)p[3]=blue})
  // Summer polo: placket, double collar piping, circular school badge.
  tube(back,blue,[[0,145,-10],[0,141,-11.5],[0,136,-12.37],[0,133,-12.68]],1.23)
  for(const s of [-1,1]){
    tube(back,blue,[[s*1.3,142,-11.51],[s*5,144,-10.3],[s*7.5,146,-5.7]],.31)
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

  // Jaw, cheeks, nose bridge, brow and ears.
  profile(head,flesh,[
    [151.7,2.2,2.8,-8.6,0,.73],[152.3,3.3,4.9,-6.95,0,.81],[154.1,5.5,7.8,-4.37],
    [156.1,6.36,8.65,-3.32],[158.4,7.17,9.27,-2.66],[160.3,7.48,9.15,-2.31],
    [161.5,7.56,9.17,-2.24,0,.85],[162.8,7.42,9.64,-2.11],[165.2,7.51,9.91,-1.81],
    [169,7.3,9.48,-1.55],[172,5.53,7.24,-1.12],[173.5,3.4,4,-.7]
  ],30,.88,(p,t,i)=>{
    const front=max(0,-cos(t))
    if(i===4)p[2]-=abs(sin(t))*front
    p[5]*=.97+.035*front
  })
  for(const s of [-1,1]){
    oval(head,flesh,s*7.63,159.6,-1.77,1.27,2.96,1.97,12)
    if(!low)oval(head,0xac684c,s*8.6,159.65,-1.94,.31,1.98,1.19,10)
    oval(head,0xfff3de,s*3.14,160.84,-10.93,1.51,.53,.33)
    oval(head,0x30221d,s*3.12,160.9,-11.29,.53,.53,.23)
    tube(head,hair,[[s*1.25,162.3,-11.42,.16],[s*3.65,162.7,-11.08,.29],[s*5.44,162.42,-9.84,.09]])
    if(!low){
      oval(head,0x241b19,s*3.13,160.9,-11.51,.31,.33,.085)
      oval(head,0xffffff,s*3.13+.14,161.08,-11.59,.077,.082,.05)
      tube(head,0x6e4637,[[s*1.66,160.85,-11.35,.05],[s*3.11,161.39,-11.35,.1],[s*4.22,161.26,-10.92,.15],[s*5,161.14,-10.1,.06]])
      oval(head,0x935444,s*.81,157.78,-13.05,.26,.17,.3)
    }
  }
  profile(head,flesh,[[157.4,.77,.6,-12],[157.94,1.35,1.14,-12.21],
    [158.54,1.07,1.17,-12.43],[160.7,.91,.8,-11.39],[162.7,1.05,.81,-10.8],[163.1,1.12,.68,-10.4]],12)
  tube(head,0x9e5549,[[-2.15,155.76,-11.87,.08],[-.72,155.53,-12.08,.2],[.72,155.53,-12.08,.2],[2.15,155.76,-11.87,.08]])
  if(!low)oval(head,0xd58a70,0,155.18,-11.97,1.63,.28,.23)

  // A tapered hairline with individually swept locks.
  let seed=1700+variation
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
    vertex(...cap(t,j/10),hair,head,j<3?.65:1.18)
  })
  if(!low){
    for(let i=0;i<115;i++){
      const t=i*2.39996, k=rand(),high=i>=65, v=high?.26+rand()*.28:rand()*.13-.056
      const turn=(.15+.41*k)*(cos(t)>.05?-1:1)
      const point=(a,b,e,r)=>[...cap(t+turn*a,b,e),r]
      const front=cos(t)<-.6
      const color=[0x1c1b1c,0x302625,0x201b1c,0x272222,0x282222][Math.floor(rand()*5)]
      tube(head,color,[
        point(1,min(v+.51,1),-.45,.31),point(.67,v+.32,.09,1.04),
        point(.24,v+.14,.27,.86),point(0,v+.01,.24,.52),
        point(-.24,v-(front?.19:.088)*k,.19+k*.33,.045)
      ],1,5)
    }
  }
  if(variation%3===2){
    oval(head,hair,0,165.7,9.7,4.1,3.4,4.1)
    tube(head,hair,[[0,166,10,2.6],[0,162,13,3.5],[1,156,14,4],[2,149,15,3],[1,144,16,1.4],[1,141,17,.05]],1,10)
    oval(head,blue,0,164,11.3,3.4,1.4,3)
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

  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geometry.computeVertexNormals()
  return geometry
}

const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0})

/** One draw call per person. Variants 0–2 share cached geometry across the crowd. */
export async function createWalker({variation=0,backpack=true,low=false,phase=0}={}){
  const root=new T.Group(), body=rig()
  const {bones,hip,back,head,sides}=body
  const key=[variation%3,backpack,low].join('-')
  if(!cache.has(key))cache.set(key,shape(body,variation,backpack,low))
  const model=new T.SkinnedMesh(cache.get(key),cloth)
  model.name='校服'
  model.add(hip)
  model.bind(new T.Skeleton(bones))
  model.boundingSphere=new T.Sphere(new T.Vector3(0,.93,0),1.19)
  model.castShadow=model.receiveShadow=true
  root.add(model)

  // A planted ankle moves back by exactly one stride per cycle. The free leg
  // swings forward in a Hermite arc with continuous velocity at both transitions.
  let time=variation*1.31, velocity=0, air=0, cushion=0, lastV=0
  let airborne=false,lead=1
  function update(dt,speed=0,grounded=true,verticalSpeed=0){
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
    const forward=.038+walk*.047+run*.126+.12*cushion+air*.08
    const bodyRoll=walk*.036*sway*(1-air)
    const hipX=mix(.012*idle,sway*mix(.034,.017,run),walk)*(1-air)
    const walkingHeight=.912-.028*cos(2*cycle-.5)
    const runningHeight=.885-.052*cos(2*cycle-1.81)
    let bodyY=mix(mix(.948+.0017*breath,mix(walkingHeight,runningHeight,run),walk),.911,air)-cushion*.085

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
    model.geometry=enabled?lower:full
  }
  return {root,update,firstPerson}
}
