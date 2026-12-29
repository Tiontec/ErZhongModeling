import {woodedBank,cycads,gardenStone} from './bank.js'
// December walk. Dimensions in metres are inferred from the footage.
// Keep the small pieces in the campus batches and share one wayfinding atlas.
import * as T from 'three'
import {west} from './grades.js'
import {canvasMap,random} from './terrain.js'

const pi=Math.PI,white=0xe8e6da,blue=0x2673a1,iron=0x405150,concrete=0x96948c
function wayfinding({group,box,pillar,solid}){
  const roads=[
    ['兴 学 西 路','XING XUE XI LU','西','东'],
    ['清 华 路','QING HUA LU','南','北'],
    ['兴 学 东 二 路','XING XUE DONG ER LU','西','东'],
    ['清 心 路','QING XIN LU','南','北']
  ]
  const map=canvasMap(1024,1024,(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle'
    roads.forEach(([cn,py,l,r],i)=>{
      c.save();c.translate(0,i*256)
      c.fillStyle='#efece0';c.fillRect(0,0,w,256)
      c.fillStyle='#136098';c.fillRect(0,0,w,181)
      c.fillStyle='#fffdf0';c.font='bold 91px sans-serif';c.fillText(cn,512,70)
      c.font='bold 34px serif';c.fillText(py,512,146)
      for(const s of [-1,1]){
        const x=512+393*s
        c.fillStyle='#31516b';c.fillRect(x-88,219,176,4)
        c.beginPath();c.arc(x,220,32,0,pi*2);c.fill()
        c.fillStyle='white';c.font='bold 42px sans-serif';c.fillText(s<0?l:r,x,222)
      }
      c.restore()
    })
  })
  const pos=[],uv=[],index=[]
  for(const [x,z,r,angle] of [[-48.9,44.04,0,0],[-32.2,256.95,1,-pi/2],[-46.32,261.96,2,pi/2], [176.8,164.2,3,pi/2]]){
    pillar(x,0,z,.062,2.34,white);pillar(x,1.66,z,.065,.54,blue)
    pillar(x,0,z,.13,.11,concrete);solid(x,z,.21,.21,2.47)
    box(x,1.99,z,1.57,.508,.046,iron,angle)
    for(const a of [angle,angle+pi]){
      const j=pos.length/3
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const dx=1.56*(u-.5)
        pos.push(x+Math.cos(a)*dx+.025*Math.sin(a),2+v*.49,z-Math.sin(a)*dx+.025*Math.cos(a))
        uv.push(u,(2.996-r+.99*v)/4)
      }
      index.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  const signs=new T.Mesh(g,new T.MeshLambertMaterial({map}))
  signs.receiveShadow=true;signs.name='兴学西路 · 清华路 · 兴学东二路 · 清心路'
  group.add(signs)
}

export function campusWalk(api){
  const {box,put,pillar,ellip,solid,sign,tree,hedge,lamps}=api
  const rng=random(1227)
  function strut(x,y,z,dx,dy,dz,r,color){
    put('pole',x+dx*.5,y+dy*.5,z+dz*.5,r,Math.hypot(dx,dy,dz),r,color,
      0,-Math.atan2(dz,dx),-Math.atan2(Math.hypot(dx,dz),dy))
  }
  function sapling(x,z,h){
    tree(x,z,h,.88)
    for(let i=0;i<3;i++){
      const a=i*2*pi/3+.3
      strut(x,2.28,z,1.27*Math.cos(a),-2.28,1.27*Math.sin(a),.039,0x71563f)
    }
    pillar(x,2.18,z,.23,.091,0x356459)
  }
  function streetlight(x,z,side){
    pillar(x,0,z,.074,7.41,white);pillar(x,.01,z,.091,1.89,blue)
    box(x,0,z,.36,.12,.35,blue)
    strut(x,6.76,z,side*1.94,.46,0,.044,white)
    strut(x,6.17,z,side*.82,.79,0,.033,white)
    let a=x,b=5.98
    for(let i=1;i<=5;i++){
      const q=pi*i/5,dx=x-.44*side*Math.sin(q),dy=6.45-.47*Math.cos(q)
      strut(a,b,z,dx-a,dy-b,0,.024,white)
      a=dx;b=dy
    }
    box(x+side*1.92,7.16,z,.77,.109,.287,iron)
    box(x+side*1.92,7.135,z,.7,.038,.24,0xffffec)
    lamps.push([x+side*1.92,z,7.12])
    solid(x,z,.2,.2,7.43)
  }
  wayfinding(api)
  // F23B 00:01–00:09, EC97 00:13. The grove is behind the inscribed rock.
  for(const s of [-1,1]){
    const u=-144.7+1.25*s
    box(u,.002,-12,.105,.091,26,0x998473)
    for(let i=0;i<5;i++){
      const z=-2.27-i*5.25
      tree(u+s*(1.55+rng()*2.4),z,9+rng()*5,1.11)
      if(i!==2)hedge(u+s*.62,z,1.06,4.88,.67+rng()*.28)
    }
    tree(-144.7+s*6.27,.83,7.81,.69,0,1)
    box(-144.7+s*4.42,.006,3.41,6.34,.042,.147,0x69645b)
  }
  gardenStone(api)
  ellip(-142.72,.17,2.2,.3,.24,.25,0x90643e)
  ellip(-139.22,.12,2.04,.27,.2,.238,0x705337)
  cycads(api)
  // The third courtyard is planted, with a paved T crossing.
  for(const [x,z,h] of [[-193,94,10],[-181.6,102.36,12.62],[-192,104,9.4],[-185,103,8.1],[-166,94,8.3],[-161,104,9.2]]){
    tree(x,z,h);ellip(x,.25,z,1.02,.51,.96,0x587a39)
  }
  // EC97 cuts from the Grade 12 courtyard to the outside approach at
  // 00:38. The red noticeboard is on the left and the statue on the right.
  // 00:40–01:02. The final red-edged tread opens onto the raised sidewalk.
  // A paved road continues at the same level beyond it.
  const top=west.steps*west.rise
  for(const side of [-1,1]){
    const x=west.x+side*4.43
    for(const a of [-1.57,1.57])pillar(x+a,0,40,.068,3.81,0xa29a8c)
    box(x,2.09,40,3.63,1.61,.11,0xe1e2d3)
    box(x,3.7,40,3.78,.17,.47,side>0?0xece0ac:0xa42c28)
    for(let k=-1;k<=1;k++){
      const px=x+1.16*k
      box(px,2.14,39.92,1.08,1.04,.065,0x7fb0c7)
      box(px,2.24,39.875,.95,.71,.044,0xd3dcd5)
      for(let j=0;j<5;j++)box(px,2.31+.116*j,39.848,.8,.015,.014,0x687884)
    }
    solid(x,40,3.72,.18,3.87)
    box(x,0,39.23,3.85,top,1.54,0x655039)
    solid(x,39.23,3.85,1.54,top)
    const red=side>0
    sign(red?'校园公告栏':'校园文化',x,3.45,39.926,3.55,.46,pi,red?'#b42724':'#e9d597',red?'#f6d575':'#73522f')
    // Side planting slopes up beside the steps, leaving the whole flight clear.
    hedge(x,38.16,3.42,.8,.54)
    tree(x,37.48,6.23,.52)
    tree(x-side*.42,42.52,10.54,.88,top,1)
    for(let i=0;i<16;i++){
      const v=40.25+i*.5
      box(west.x+side*2.85,top+.005,v,.065,.004,.48,0xa47561)
    }
  }
  for(let i=0;i<west.steps;i++){
    const h=(i+1)*west.rise,z=west.front-(west.steps-i-.5)*west.run
    box(west.x,0,z,5.01,h,west.run,0x8d8a86)
    box(west.x,h,z-.126,5.01,.009,.061,0xc0474c)
    solid(west.x,z,5.01,west.run,h)
  }
  // Yellow line broken at the zebra crossing. Endpoints follow the road slopes.
  for(const x of [west.x-5.4,west.x+5.4]){
    const a=x<west.x?-1:1
    box(x,top+.008,52,2.66,.005,.103,0xf6c25a)
    for(const z of [49.36,54.64]){
      box(x+.92*a,top+.008,z,4.52,.005,.13,white)
      for(const k of [-1,1])
        box(x+.92*a+(z<52?1:-1)*1.47,top+.008,z+k*.32,1.71,.005,.145,white,k*(z<52?1:-1)*.41)
    }
  }
  // EC97 01:54–02:30. The shaded walk is separated from the road by planting.
  for(let i=0;i<13;i++){
    const z=111.5+i*10.94
    tree(-44.93,z,11.4+rng()*2,1.16)
    if(i<12&&i!==5&&i!==2)hedge(-44.84,z+5.5,.91,8.36,.62)

  }
  for(const z of [111,137,163,189,215,241,277])streetlight(-45.3,z,1)
  for(const z of [113,163,196,222,247])streetlight(60.19,z,-1)
  for(const x of [83,110,138,165])streetlight(x,189.49,1)
  for(const x of [-43.71,-34.32,50.89,59.11]){
    for(const [z,d] of [[133,51],[215,78]])box(x,.013,z,.14,.009,d,0xf8f6ed)
  }
  for(const x of [-39,55]){
    for(const [z,d] of [[134,53],[217,76]])box(x,.013,z,.105,.009,d,0xffc549)
    for(const z of [115,155,186,248])for(const s of [-1,1]){
      box(x+s*2.13,.014,z,.161,.01,3.39,white)
      for(const k of [-1,1])box(x+s*2.13+k*.38,.014,z-s*1.32,.171,.01,1.68,white,s*k*.5)
    }
  }
  // Eastern edge: shaded avenue with a second, unmarked walk to the canteen.
  for(const z of [180.04,188.96]){
    for(const [x,w] of [[88.18,51.94],[147.94,49.01]]){
      box(x,0,z,w,.106,.19,0x9d9785)
      for(let i=-3;i<=3;i++){
        const u=x+i*6.7+rng(),v=z+(z<183?-1:1)*(2+rng())
        if(i%3===0)sapling(u,v,6+rng()*2)
        else tree(u,v,7.6+rng()*4)
      }
      if(z>183){
        ellip(x-5.7,.37,z+1.51,1.11,.67,.82,0x98734c)
        solid(x-5.7,z+1.51,1.7,1.33,.87)
        put('block',x+9,.46,z+1.86,1.86,.71,1.08,0xd5c8a8,.25)
        solid(x+9,z+1.86,1.86,1.08,.88)
      }
    }
  }
  woodedBank(api)
  trackSide(api,strut,sapling)
}

function trackSide({box,put,pillar,ellip,solid,sign,tree,hedge},strut,sapling){
  // The north corner of the track has a four-step approach into a raised yard.
  // Leave both flights and the walk below the retaining wall unobstructed.
  const floor=.72
  function slab(x,z,w,d,h,color){
    box(x,0,z,w,h,d,color);solid(x,z,w,d,h)
  }
  slab(-68.15,230,34.7,19.48,floor,0x968f80)
  for(const [z,d] of [[221.21,1.91],[231.95,15.58]])slab(-50.07,z,1.46,d,floor,0x514f47)
  for(let i=0;i<4;i++){
    const h=.18*(i+1)
    slab(-49.53-i*.36,223.16,.36,2,h,0x918e84)
    slab(-67.42,240.99-i*.36,36.16,.36,h,0x958e81)
  }
  for(let x=-83;x<-51;x+=3.09)box(x,.72,230,.021,.005,19.46,0x766f65)
  for(let z=222;z<240;z+=3.09)box(-68.15,.72,z,34.66,.005,.019,0x766f65)
  // Open drain, pipe and low earth bank rising into the trees.
  box(-49.04,.002,189,.54,.012,67,0x403933)
  for(const x of [-49.38,-48.7])box(x,0,189,.16,.12,67,0x888175)
  for(const z of [174.3,190.6,211.2,217.4])strut(-53,1.15,z,4.1,-1.02,0,.075,0xd2cab4)
  for(let i=0;i<16;i++){
    const z=224.6+i*.97
    box(-49.251,.675,z,.292,.061,.969,0xb1a895)
    box(-49.31,.032,z,.085,.13,.966,0x463e34)
  }
  box(-49.14,.007,232,.392,.012,15.68,0x3a342b)
  // The low white pipe changes direction at the edge of the service yard.
  strut(-49.52,.79,220.2,.56,-.64,.86,.054,0xdbdacc)
  strut(-48.96,.15,221.06,0,0,1.12,.054,0xdbdacc)
  // The overhanging cream building faces the field. Its eastern end has
  // three air conditioners and bars across the ground-floor windows.
  const x=-71,z=230
  box(x,floor,z,28,10.27,13,0xeadbbd);solid(x,z,28,13,10.27,floor)
  box(x,11,z,28.54,.42,13.6,white)
  // 360.2, 02:15. Two recessed open galleries, with the name on the
  // upper parapet. The solid return occupies only the left end bay.
  slab(-82.34,237.31,5.28,1.62,11.01,0xeadbbd)
  for(const level of [4.07,7.41,10.75]){
    box(x,level,z+7.31,28,.195,2.07,white)
    solid(x,z+7.31,28,2.07,.195,level)
    box(-68.47,level+.19,238.12,22.9,level>10?.51:.989,.17,0xead4b7)
    box(-68.47,level+(level>10?.68:1.16),238.12,23.12,.081,.29,white)
    solid(-68.47,238.12,22.9,.17,level>10?.51:.989,level+.19)
  }
  for(const u of [-79.83,-72.32,-64.7,-57.19]){
    box(u,floor,z+7.95,.29,10.06,.29,white)
    solid(u,z+7.95,.29,.29,10.06,floor)
  }
  for(let i=0;i<3;i++){
    const y=1.72+i*3.34
    for(let j=-2;j<=2;j++){
      const v=z+j*2.4
      box(-56.98,y,v,.081,1.92,1.43,0x48555a)
      for(let k=-1;k<=1;k++)box(-56.92,y,v+.69*k,.051,1.92,.035,white)
      for(let k=0;k<(i?1:7);k++)box(-56.92,y+1.43-.206*k,v,.05,.036,1.43,white)
      if(i===1&&Math.abs(j)<=1){
        box(-56.74,y-.67,v,.44,.57,1.02,0xcacbc3)
        put('pole',-56.48,y-.391,v,.233,.087,.233,0x575d60,0,0,pi/2)
        for(let k=-2;k<=2;k++)box(-56.42,y-.58+k*.084+.18,v,.02,.021,.407,0xb6b8b4)
      }
    }
    const edge=z+6.52
    for(let j=0;j<7;j++){
      const u=-78.14+3.199*j
      if(j===2||(!i&&j>4)){
        box(u,y-.97,edge,2.2,2.73,.064,j===2?0x663536:0xa49d8f)
        box(u,y+1.18,edge+.045,2.06,.49,.03,0x514a4d)
        box(u,y-.96,edge+.043,.038,2.72,.036,iron)
        for(const side of [-1,1])box(u+side*.128,y+.04,edge+.07,.042,.27,.054,white)
        continue
      }
      box(u,y,edge,2.13,1.83,.051,0x536362)
      for(const side of [-1,0,1])box(u+side*1.05,y,edge+.04,.059,1.84,.051,white)
      box(u,y+1.37,edge+.043,2.14,.054,.051,white)
    }
  }
  sign('体  育  活  动  中  心',-68.47,8.11,238.232,12.18,.918,0,'transparent','#ad332d')
  // Information shelter, exercise frame, movable stools.
  for(const u of [-55.2,-51.98])pillar(u,floor,221.52,.062,2.57,iron)
  box(-53.59,3.26,221.94,3.86,.13,1.4,iron)
  box(-53.59,1.04,221.58,3.24,1.95,.085,iron)
  box(-53.59,1.13,221.64,3.09,1.76,.057,0xbee3d6)
  sign('垃圾分一分    环境美十分',-53.59,2.36,221.68,2.76,.34,0,'#bee3d6','#93262c')
  solid(-53.59,221.58,3.25,.18,2.66,floor)
  pillar(-54.93,.72,225.87,.043,2.68,iron);solid(-54.93,225.87,.24,.24,2.68,floor)
  put('ring',-54.93,3.36,225.87,3.57,3.57,1.4,iron,pi/2)
  for(let i=0;i<3;i++){
    const a=2*i*pi/3
    strut(-54.93,2.86,225.87,.81*Math.cos(a),.49,.81*Math.sin(a),.018,iron)
    strut(-54.93,1.73,225.87,.73*Math.cos(a),-1.01,.73*Math.sin(a),.019,iron)
  }
  for(const [u,v] of [[-56.3,236.07],[-56.9,236.58],[-54.81,228.21]]){
    pillar(u,1.14,v,.21,.051,iron)
    for(const a of [-1,1])for(const b of [-1,1])pillar(u+.11*a,.72,v+.11*b,.018,.42,iron)
    solid(u,v,.39,.39,.47,floor)
  }
  // The broad banyan's roots are gathered by a white tiled circular seat.
  const bx=-54.07,bz=233.7
  tree(bx,bz,13.6,1.57,1.08,0)
  for(let k=0;k<5;k++)pillar(bx,floor+k*.077,bz,2.03,.074,0xdddcd4)
  pillar(bx,1.09,bz,2.085,.057,0xa5765a)
  pillar(bx,1.144,bz,1.78,.02,0x6f5541)
  solid(bx,bz,3.63,3.63,.47,floor)
  // Low natural stones in the soil inside the pink granite seat (02:00).
  for(const [u,v,r] of [[1.19,-.46,.395],[1.06,.64,.39],[.51,1.25,.3],[-.8,-.96,.46]]){
    ellip(bx+u,1.39,bz+v,r,r*1.4,r*.92,0x776049,.18)
    solid(bx+u,bz+v,r*1.67,r*1.65,r*1.87,1.16)
  }
  sign('子',bx+1.59,1.48,bz-.46,.33,.39,pi/2,'transparent','#dfb04c')
  const growth=random(150)
  for(let k=0;k<13;k++){
    const a=k*2.4,u=Math.cos(a),v=Math.sin(a),t=.35+growth()*.33
    strut(bx+u*t,1.14,bz+v*t,-.58*t*u,3.6+growth(),-.58*t*v,.12+growth()*.113,0x524032)
    strut(bx+u*t,2.22,bz+v*t,.88*u,-1.1,.88*v,.134,0x524032)
    if(k%3)continue
    strut(bx,3.79,bz,u*3.52,2.28,v*3.52,.22,0x594534)
    for(let j=0;j<6;j++){
      const r=1.31+j*.279,d=2.23+growth()*1.54
      strut(bx+r*u,3.79+r*.65,bz+r*v,.122,-d,-.05,.014,0x4c3d2d)
    }
  }
  // The stone on the outside of the track junction looks back east.
  slab(-53.21,258.6,8.7,1.18,.126,0x76614b)
  box(-53.21,0,257.84,9.26,2.06,.13,0x204834)
  solid(-53.21,257.84,9.26,.14,2.06)
  sign('运动点燃青春',-53.19,1.18,257.93,6.86,.85,0,'#204834','#f2f1e1')
  ellip(-50.64,1.44,259.7,1.05,1.71,1.41,0x96723f,-.22)
  ellip(-50.7,.7,260.71,.83,1.07,.72,0x83663d,.21)
  solid(-50.64,259.87,2.04,2.85,3.07)
  sign('高山仰止',-49.56,1.65,259.75,.66,2.51,pi/2,'transparent','#b91d21')
  sapling(-48.31,258.48,9.76);sapling(-45.45,258.91,9.19)
  hedge(-32.18,252.4,1.2,7.1,.54)
  tree(-31.74,257.96,9.4,1.13)
  tree(-31.71,254.81,10.1,1.13)
  // White stage and steel guard rail at the closed end of the badminton courts.
  slab(7.5,250,23.5,12,.49,0xeae5d5)
  for(let i=0;i<3;i++)slab(7.5,243.86-i*.28,23.5,.28,(3-i)*.13,0xdddcd8)
  for(let i=0;i<3;i++)slab(7.5,256.14+i*.28,23.5,.28,(3-i)*.13,0xdddcd8)
  for(const s of [-1,1]){
    const u=7.5+s*11.68
    box(u,1.38,250,.061,.05,11.76,iron)
    for(let i=0;i<=41;i++)pillar(u,.49,244.12+i*.286,.018,.91,iron)
    solid(u,250,.08,11.76,.93,.49)
  }
  // The pole is off the centre line, leaving space on the stage for the players.
  box(14.87,.49,245.2,1.04,.37,.96,0xb8aea4)
  pillar(14.87,.86,245.2,.067,12.96,0xaaaeb0)
  pillar(14.87,13.82,245.2,.092,.074,white)
  solid(14.87,245.2,1.04,.96,.37,.49);solid(14.87,245.2,.14,.14,13,.86)
  for(let i=0;i<11;i++){
    box(7.5,.491,244.6+i*1.1,23.29,.003,.012,0xb2aea8)
    box(i*2.2-3.5,.491,250,.012,.003,12,0xb2aea8)
  }
  // Low powder-blue bleachers. A break leaves the crossing walkable.
  for(let i=0;i<6;i++){
    const height=.184*(i+1)
    slab(42.93+i*.62,214,.62,73.4,height,0x43bada)
    slab(42.93+i*.62,139,.62,52,height,0x43bada)
  }
}
