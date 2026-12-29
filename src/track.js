import * as T from 'three'
import {canvasMap,random} from './terrain.js'
import {schoolEmblem} from './emblem.js'
import {podium} from './locations.js'

// 360.2, 02:44. Draw the printed backdrop once, including the miniature
// skyline, rather than shipping the frame or modelling it in the scene.
function backdrop(group,x,y,z,width,height){
  const map=canvasMap(1536,896,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    for(const [t,col] of [[0,'#a00619'],[.21,'#cd142a'],[.41,'#f1d5cc'],[.54,'#f6eee4'],[.69,'#59806e'],[1,'#284237']])sky.addColorStop(t,col)
    c.fillStyle=sky;c.fillRect(0,0,w,h)
    const rand=random(272)
    function canopy(n,base,spread,r){
      for(let i=0;i<n;i++){
        const u=rand()*w,v=base+rand()*spread
        c.fillStyle=['#294e42','#51775c','#729453','#92ac67','#386454'][i%5]
        c.beginPath();c.arc(u,v,4+rand()*r,0,Math.PI*2);c.fill()
      }
    }
    canopy(930,561,228,22)
    for(const [x,y,b,f] of [[-35,660,370,5],[1049,676,470,4],[467,648,465,5]]){
      c.fillStyle='#cfd2cb';c.fillRect(x,y,b,f*36)
      for(let i=0;i<f;i++){
        c.fillStyle='#516571';c.fillRect(x+10,y+7+i*36,b-20,26)
        c.fillStyle='#c5c7bd'
        for(let j=0;j<14;j++)c.fillRect(x+11+j*(b-25)/14,y+5+i*36,5,28)
      }
      c.fillStyle='#ece4d5';c.fillRect(x-8,y-6,b+16,11)
      if(x===467){
        c.fillStyle='#284451';c.fillRect(x+144,y+44,162,131)
        for(let j=0;j<7;j++)c.fillRect(x+20+j*20,y+40,10,139)
        c.fillStyle='#e9dfcd'
        for(const u of [126,305,338,372,406,436])c.fillRect(x+u,y+33,14,153)
        c.fillRect(x+135,y+117,182,12)
      }
    }
    canopy(240,810,90,42)
    c.save();c.translate(768,111)
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.fillStyle='#efc253'
      c.beginPath();c.moveTo(80,14);c.bezierCurveTo(212,28,203,-54,445,-62)
      for(const [a,b] of [[404,-20],[433,-26],[390,6],[412,2],[360,43],[272,34],[349,23],[384,-5],[349,0],[406,-43]])c.lineTo(a,b)
      c.bezierCurveTo(227,-46,205,50,80,17);c.fill();c.restore()
    }
    c.translate(-86,-86);c.scale(1.075,1.075);schoolEmblem(c);c.restore()
    c.textAlign='center';c.lineJoin='round';c.strokeStyle='#fff6dc';c.lineWidth=6
    for(const [line,y,size,color] of [['高 州 市 第 二 中 学',279,75,'#211d27'],['常 教 常 青    好 学 力 行',419,103,'#970f21']]){
      c.font='bold '+size+'px "KaiTi","Noto Serif CJK SC",serif'
      c.strokeText(line,768,y);c.fillStyle=color;c.fillText(line,768,y)
    }
    for(let i=0;i<w;i++){
      c.fillStyle='rgba(48,27,15,'+(.032*(1+Math.sin(i*.121)))+')';c.fillRect(i,0,1,h)
    }
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshLambertMaterial({map}))
  mesh.name='田径场主席台 · 校徽与校景幕布'
  mesh.rotation.y=-Math.PI/2;mesh.position.set(x,y,z);mesh.receiveShadow=true
  group.add(mesh)
}

// 360.2 02:15–02:50: from the sports centre, pass the three poles,
// then the recessed stage. The front faces the track (-X). Dimensions
// are estimates. Keep both return stairs and the gap by the drain open.
export function trackStage({group,box,put,pillar,solid,sign,tree,lamps}){
  const {front:x,z,flagZ}=podium
  const tile=0xe8ceaa,white=0xf6ebdf,plaster=0xf0dfce,rail=0x45434a,trim=0xbda996
  const steel=0xc2c3bf,dark=0x434651,red=0xc72040
  function wall(u,b,v,w,h,d,col){
    box(u,b,v,w,h,d,col);solid(u,v,w,d,h,b)
  }
  const floor=1.12,ceil=9.94
  wall(x+4.63,0,z,9.26,floor,22,tile)
  box(x+4.63,floor-.027,z,9.25,.035,15.99,white)
  wall(x+8, floor,z,2.52,ceil-floor,16,plaster)
  backdrop(group,x+6.725,5.475,z,15.99,8.69)
  for(let j=1;j<8;j++)box(x+j*.84,floor+.009,z,.012,.003,15.98,0xd4c7bc)
  for(let i=-9;i<=9;i++)box(x+3.38,floor+.009,z+.84*i,6.72,.003,.011,0xd4c7bc)
  for(const side of [-1,1]){
    const edge=z+side*9.5
    wall(x+4.63,floor,edge,9.26,ceil-floor,3,tile)
    box(x+3.36,floor,z+side*7.978,6.72,8.82,.044,white)
    box(x+3.36,floor,z+side*7.946,6.72,.12,.021,0xb26646)
    box(x-.09,9.2,edge,.22,.24,3.18,trim)
    box(x-.11,8.83,edge,.26,.1,3.14,white)
    const v=z+side*7.943
    box(x+5.46,floor,v,1.61,2.87,.067,0x2e2a27)
    for(let j=-5;j<=5;j++)box(x+5.46+j*.136,floor,v-side*.053,.031,2.8,.034,0x786858)
    for(const y of [1.24,3.33,3.89])box(x+5.46,y,v-side*.055,1.59,.062,.027,0x786858)
    box(x+5.46,3.51,v-side*.078,.47,.22,.032,white)
    for(const y of side<0?[2.01,6.37]:[6.37]){
      box(x+2.22,y,v,2.14,2.25,.047,dark)
      for(let i=-3;i<=3;i++)box(x+2.22+.35*i,y,v-side*.041,.026,2.25,.028,steel)
      for(const dy of [0,1.74,2.23])box(x+2.22,y+dy,v-side*.044,2.16,.042,.03,steel)
    }
    for(const u of [x+2.24,x+6.78])for(const y of [1.42,6.04]){
      box(u,y,z+11.02*side,2.38,2.54,.046,0x606b70)
      for(let k=-3;k<=3;k++)box(u+.39*k,y,z+11.06*side,.036,2.54,.047,steel)
      for(const k of [0,2.02,2.54])box(u,y+k,z+11.06*side,2.39,.05,.04,steel)
    }
    box(x+5.54,3.21,z+11.27*side,1.04,.67,.5,steel)
    put('pole',x+5.43,3.54,z+11.55*side,.266,.088,.266,dark,Math.PI/2)
    for(let i=0;i<8;i++){
      const h=(8-i)*floor/8,b=z+side*(6.18+(i+.5)*.35)
      wall(x-.79,0,b,1.58,h,.35,side<0?red:0xb9afa1)
      box(x-1.494,0,b,.172,h+.009,.35,red)
      box(x-.78,h-.006,b+side*.157,1.39,.011,.034,side<0?0xe64f5b:0xe7ddcc)
    }
  }
  for(let i=0;i<6;i++){
    const h=(i+1)*floor/6,u=x-1.58-2.16+(i+.5)*.36
    wall(u,0,z,.36,h,12.36,red)
    box(u-.018,h-.018,z,.386,.026,12.36,0xe04456)
  }
  wall(x-.79,0,z,1.58,floor,12.36,red)
  // A covered, walkable stage with a coffered soffit and a row of spots.
  wall(x+4.49,ceil,z,9.54,2.19,22,tile)
  box(x+4.51,12.13,z,10.25,.29,22.84,white)
  box(x+4.51,12.42,z,9.98,.12,22.55,trim)
  for(let i=-4;i<=4;i++)box(x+3.36,9.68,z+i*1.96,6.76,.27,.135,white)
  for(let i=0;i<5;i++)box(x+.08+i*1.65,9.68,z,.145,.27,15.93,white)
  for(let i=-6;i<=6;i++){
    box(x-.295,10.78,z+i*1.51,.046,.44,.39,trim)
    pillar(x+.325,8.434,z+i*1.098,.097,.217,rail)
    pillar(x+.325,8.425,z+i*1.098,.081,.017,0xfff1c7)
  }
  box(x+.325,8.65,z,.05,.052,15.44,rail)
  box(x,8.95,z,.24,.98,15.98,rail)
  box(x-.131,9.01,z,.023,.86,15.82,0x555255)
  // Only the legible portions of the paired inscriptions are reproduced.
  for(const [text,side] of [['春风化雨',-1],['笔架生花',1]]){
    sign(text,x-.018,5.21,z+side*9.5,3,7.21,-Math.PI/2,'transparent','transparent',(c,w,h)=>{
      c.fillStyle='#9b7b553d'
      for(let i=0;i<w;i+=8)c.fillRect(i,0,.6,h)
      for(let i=0;i<h;i+=13)c.fillRect(0,i,w,.86)
      c.save();c.scale(w/300,h/721)
      c.font='bold 63px "Noto Serif CJK SC",serif'
      Array.from(text).forEach((glyph,i)=>{
        c.fillStyle='#7e4c38';c.fillText(glyph,152,206.6+i*104.5)
        c.fillStyle='#b51725';c.fillText(glyph,149,204+i*104.5)
      })
      c.restore()
    })
    box(x-.1,4.47,z+side*10.65,.245,1.42,.315,steel)
    box(x-.241,4.52,z+side*10.65,.058,1.31,.241,white)
  }
  // Three flagstaffs and a separate low plinth. Stairs on the north end.
  const a=-55.88
  wall(a,0,flagZ,2.95,.495,8.2,tile)
  for(let j=0;j<3;j++)wall(a,0,flagZ-4.26-j*.32,1.86,(3-j)*.124,.32,trim)
  for(const side of [-1,1]){
    const u=a+side*1.43
    for(const y of [.556,1.064])box(u,y,flagZ,.058,.054,8.15,rail)
    for(let j=-19;j<=19;j++)pillar(u,.495,flagZ+.211*j,.021,.581,rail)
    solid(u,flagZ,.09,8.15,.59,.495)
    for(let j=1;j<8;j++)box(u+.05*side,0,flagZ-4.1+j*1.025,.012,.49,.017,trim)
  }
  wall(a,.495,flagZ+4.04,2.88,.57,.065,rail)
  for(const j of [-1,0,1]){
    const v=flagZ+j*2.42,h=j?12.51:13.15
    wall(a,.495,v,.42,.165,.42,0x953f32)
    pillar(a,.66,v,.075,h,steel);pillar(a,h+.66,v,.092,.08,white)
    solid(a,v,.15,.15,h,.66)
  }
  // Pleated pennant, hanging close to the central pole in the still air.
  for(let j=0;j<10;j++){
    const t=j/10
    box(a-.09+.085*Math.cos(9*t),11.89+.35*t,flagZ+.047+j*.093,.069,1.81-.59*t,.127,j%4<2?0xe4222c:0xbd1524)
  }
  for(const v of [289,296,306.4,335.1,343,351,359,367]){
    tree(-51.84,v,8.42+(v%3)*.61,1.03)
    box(-51.84,0,v,1.69,.028,1.69,0x775942)
  }
  for(const v of [294,342,365]){
    pillar(-54.25,0,v,.064,6.55,0x557379)
    box(-54.56,6.42,v,.72,.093,.107,rail)
    box(-54.99,6.39,v,.52,.119,.21,steel)
    solid(-54.25,v,.15,.15,6.53)
    lamps.push([-54.99,v,6.39])
  }
}
