import {canvasMap,random} from './terrain.js'

// One texture for the entire classroom batch. Region names are internal
// to this atlas. Keep the lower left corner white for the welded geometry.
function classroomAtlas(){
  const uv={},rng=random(1227)
  const map=canvasMap(1024,1024,c=>{
    function fill(x,y,w,h,color){
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    function text(value,x,y,size,color){
      c.fillStyle=color
      c.font='600 '+size+'px "Noto Sans CJK SC",sans-serif'
      c.fillText(value,x,y)
    }
    function patch(key,x,y,w,h,paint){
      const edge=key==='seat'?19:1
      const u=(x+edge)/1024,v=1-(y+h-edge)/1024,U=(x+w-edge)/1024,V=1-(y+edge)/1024
      uv[key]=[u,v,U,v,U,V,u,V]
      c.save();c.translate(x,y)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      paint(w,h)
      c.restore()
    }
    fill(0,0,1024,1024,'white')
    patch('chalk',0,0,1024,312,(w,h)=>{
      fill(0,0,w,h,'#204f47')
      for(let i=0;i<4000;i++)fill(rng()*w,rng()*h,8+rng()*35,rng()*6,
        rng()>.5?'rgba(220,255,213,.04)':'rgba(11,34,23,.055)')
      const yellow='#fee197',white='#dae9d9'
      text('三角函数',32,52,31,yellow)
      text('sin² θ + cos² θ = 1',29,104,21,white)
      text('sin α = a / c',29,149,22,white)
      text('cos α = b / c',29,194,22,white)
      text('a² + b² = c²',29,254,26,yellow)
      c.strokeStyle=white;c.lineWidth=3
      c.beginPath();c.moveTo(814,70);c.lineTo(814,214);c.lineTo(975,214);c.closePath();c.stroke()
      c.strokeRect(814,197,17,17)
      for(const [ch,x,y] of [['a',789,149],['b',895,250],['c',890,114]])text(ch,x,y,27,yellow)
    })
    patch('screen',0,320,480,270,(w,h)=>{
      const gradient=c.createLinearGradient(0,0,0,h)
      ;['#0875ca','#49b1ee','#f8d8a4','#69b5e2','#163c69'].forEach((col,i)=>gradient.addColorStop(i/4,col))
      fill(0,0,w,h,gradient)
      for(let i=0;i<3;i++){
        c.fillStyle=['#5395bb','#14628f','#143e6a'][i]
        c.beginPath();c.moveTo(0,h)
        for(let x=0;x<=w;x+=4)c.lineTo(x,166+25*i+Math.sin(x*.018+i*2)*30+Math.sin(x*.051+i)*12+rng()*7)
        c.lineTo(w,h);c.fill()
      }
      fill(0,h-12,w,12,'#143251')
      for(let i=0;i<14;i++){
        const x=10+Math.floor(i/9)*28,y=10+i%9*27
        fill(x,y,12,14,['#63c9c4','#eee5bc','#f1f1fc'][i%3]);fill(x-3,y+16,18,1,'white')
      }
      for(let j=0;j<9;j++)fill(10+j*13,h-9,6,6,j%2?'#e9c36d':'#d7ebf4')
    })
    patch('fabric',488,320,198,480,(w,h)=>{
      fill(0,0,w,h,'#f8daa0')
      for(let i=0;i<800;i++)fill(rng()*w,rng()*h,1,12,'rgba(145,102,43,.11)')
      for(const y of [21,175,358]){
        fill(0,y,w,4,'#9e5c26');fill(0,y+8,w,22,'#bc7129')
        fill(0,y+35,w,3,'#9e5c26')
        for(let i=0;i<4;i++){
          const x=21+i*48
          fill(x,y-29,4,54,'#783d20')
          for(let k=0;k<9;k++){
            c.beginPath();c.arc(x+Math.cos(k*1.5)*12,y-23-18*Math.sin(k*1.5),6,0,2*Math.PI)
            c.fillStyle=k%2?'#9f6e3f':'#d5b380';c.fill()
          }
        }
      }
      for(let i=0;i<w;i++){
        const a=(1+Math.cos(i*.201))*.152
        fill(i,0,1,h,'rgba(60,33,7,'+a+')')
      }
    })
    patch('paper',696,320,156,208,(w,h)=>{
      fill(0,0,w,h,'#f8f5e8')
      text('练 习 题',47,22,12,'#585362')
      for(let j=0;j<15;j++){
        const y=34+j*11
        fill(8,y+5,139,.7,'#aab7bd')
        text((j%3===0?'a² + b² = c²':'∠α = '+(j*9)+'°'),11,y+2,7,'#545560')
        if(j%3===1)text('✓',111,y+4,12,'#bb2530')
      }
    })
    patch('cover',864,320,156,208,(w,h)=>{
      fill(0,0,w,h,'#e7e0b6')
      fill(0,0,8,h,'#c49c61')
      fill(8,13,w,14,'#3f917d')
      text('数 学',28,75,33,'#255c5b')
      text('高中  ·  必修',30,97,13,'#326661')
      for(let j=0;j<6;j++){
        c.strokeStyle=['#729a61','#487768','#f8eff2'][j%3];c.lineWidth=2
        c.beginPath();c.arc(89,239,108-j*8,0,2*Math.PI);c.stroke()
      }
    })
    patch('spines',696,544,324,140,(w,h)=>{
      fill(0,0,w,h,'#d4c9a6')
      const palette=['#418477','#f1e5ce','#b34126','#cfb667','#f7f0d9','#687e9c']
      for(let i=0;i<10;i++){
        fill(0,i*14,w,13,palette[i%6])
        fill(8,i*14,26,13,'#f7eddf')
        text(i%3?'学 科 笔 记   ·  高 中':'同步练习',96,i*14+11,10,i%6===1||i%6===4?'#686561':'#f7f4e5')
      }
    })
    patch('edges',0,684,229,186,(w,h)=>{
      fill(0,0,w,h,'#e0d9c2')
      for(let y=0;y<h;y+=2)fill(0,y,w,1,'rgba(87,68,54,'+rng()*.22+')')
      for(let y=0;y<h;y+=17){
        fill(0,y+1,w,1,'#f8f2d9')
        fill(0,y,w,1,'#928875')
      }
    })
    patch('lamp',0,606,476,62,(w,h)=>{
      fill(0,0,w,h,'#f9ffff')
      for(let i=0;i<w;i+=7)fill(i,0,1,h,'#9ebabe')
      for(let i=0;i<h;i+=7)fill(0,i,w,1,'#99a5af')
    })
    patch('flag',0,879,144,96,(w,h)=>{
      c.scale(w/30,h/20)
      fill(0,0,30,20,'#dc2320')
      for(const [x,y,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
        const theta=r>1?-Math.PI/2:Math.atan2(5-y,5-x)
        c.beginPath()
        for(let i=0;i<5;i++){
          const a=theta+i*4*Math.PI/5
          c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
        }
        c.fillStyle='#fbe147';c.fill()
      }
    })
    patch('clock',158,884,84,84,(w,h)=>{
      c.clearRect(0,0,w,h);c.translate(42,42)
      c.beginPath();c.arc(0,0,38,0,Math.PI*2)
      c.fillStyle='#f5f3ec';c.fill()
      c.strokeStyle='#545653';c.lineWidth=5;c.stroke()
      for(let i=0;i<12;i++){
        fill(-1.5,-34,3,6,'#343739')
        c.rotate(Math.PI/6)
      }
      c.beginPath();c.moveTo(-13,12);c.lineTo(0,0);c.lineTo(0,-25);c.stroke()
    })
    patch('seat',256,750,220,220,(w,h)=>{
      fill(0,0,w,h,'#cc9344')
      for(let i=0;i<800;i++)fill(rng()*w,rng()*h,rng()*50,1,'rgba(87,53,21,.11)')
    })
    patch('fan',696,697,320,320,(w,h)=>{
      c.clearRect(0,0,w,h);c.translate(w*.5,h*.5)
      for(let i=0;i<3;i++){
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(48,-60,123,-49)
        c.quadraticCurveTo(163,20,97,46);c.fillStyle='#535552';c.fill()
        c.rotate(2*Math.PI/3)
      }
      c.strokeStyle='#434845'
      for(let i=0;i<36;i++){
        c.beginPath();c.moveTo(0,0);c.lineTo(151,0);c.lineWidth=2;c.stroke()
        c.rotate(Math.PI/18)
      }
      for(let r=21;r<=151;r+=13){
        c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.lineWidth=r===151?7:2;c.stroke()
        if(r===21){c.fillStyle='#e3dbbf';c.fill()}
      }
    })
  })
  return {map,uv}
}

// All 144 classroom copies share this geometry, material and shadow map.
// Desk coordinates agree with the aisle colliders and classroomLight().
export function classroom(parts,rows){
  const {box,art,finish}=parts(),{map,uv}=classroomAtlas()
  const wood=0xd6a65d,metal=0x808581,white=0xe9e7db,dark=0x343739
  const rng=random(2727)
  function face(x,y,z,h,d,key){
    art([[x,y,z],[x,y,z+d],[x,y+h,z+d],[x,y+h,z]],uv[key])
  }
  function flat(x,y,z,w,d,key,below=false){
    const a=x-w*.5,b=x+w*.5,l=z-d*.5,r=z+d*.5
    art(below?[[a,y,r],[a,y,l],[b,y,l],[b,y,r]]:[[a,y,l],[a,y,r],[b,y,r],[b,y,l]],uv[key])
  }
  function pages(x,y,z,w,h,d){
    box(x,y+h*.5,z,w,h,d,0xdad4bf)
    const x1=x-w*.5-.002,x2=x+w*.5+.002,z1=z-d*.5-.002,z2=z+d*.5+.002
    for(const [a,b,c,e] of [[x1,z2,x2,z2],[x2,z2,x2,z1],[x2,z1,x1,z1]]){
      art([[a,y,b],[c,y,e],[c,y+h,e],[a,y+h,b]],uv.edges)
    }
  }
  // Glazed clay floor, grey skirting and the two end-wall chalkboards.
  box(0,-.016,-1.345,9.235,.075,14.895,0xd7c3a5)
  for(let i=-6;i<=6;i++)box(i*.74,.022,-1.345,.008,.003,14.89,0x928774)
  for(let i=-14;i<11;i++)box(0,.022,i*.6,9.235,.003,.007,0x9c8d76)
  box(0,3.518,-1.35,9.225,.018,14.89,0xe7e5da)
  for(const s of [-1,1]){
    box(s*4.591,1.754,-1.343,.017,3.511,14.899,0xe4e3da)
    box(s*4.565,.093,-1.4,.058,.17,14.81,0x938573)
    box(0,.137,-1.4+s*7.42,9.22,.234,.054,0x998976)
    box(s*4.514,1.823,-1.4,.121,1.765,5.454,0x9c9b91)
    box(s*4.444,1.814,-1.4,.024,1.659,5.322,0x255148)
    box(s*4.39,.951,-1.4,.194,.047,5.44,0xb8b8ac)
    box(s*4.423,.988,-.24,.1,.046,.21,0xe7bb5c)
    box(s*4.197,3.178,-1.4,.19,.092,4.58,0xfff5cd)
  }
  face(4.429,.998,-4.057,1.638,5.314,'chalk')
  box(4.36,1.81,-1.4,.125,1.703,2.981,dark)
  face(4.292,1.02,-2.827,1.6,2.854,'screen')
  for(const z of [-4.34,1.54]){
    box(4.438,2.504,z,.239,.383,.265,0x272e31)
    box(4.303,2.531,z,.043,.262,.216,0x1c2325)
  }
  box(3.37,.573,-1.4,.791,1.12,1.681,0xb8bdb7)
  box(3.31,1.155,-1.4,.846,.07,1.83,0xc5c4b8)
  box(3.093,.753,-1.4,.28,.368,.844,0x87897d)
  box(4.527,3.02,-1.4,.062,.506,.805,0xb9241f)
  face(4.49,2.767,-1.802,.506,.805,'flag')
  face(4.49,2.792,-.74,.448,.448,'clock')
  // Amber printed window drapes and ducting stay clear of the door.
  for(const side of [-1,1]){
    const z=side<0?-8.56:5.862
    box(0,3.22,z,8.873,.045,.071,metal)
    for(const x of [-4.011,-1.671,1.671,4.011]){
      const w=.793*side
      for(let j=0;j<5;j++)box(x+(j-2)*.185,1.917,z+.035*(j%2),.193,2.504,.072,j%2?0xdfbd84:0xeace97)
      const front=z-.081*side
      art([[x+w*.5,.662,front],[x-w*.5,.662,front],[x-w*.5,3.167,front],[x+w*.5,3.167,front]],uv.fabric)
    }
    box(0,3.421,-1.4+side*3.51,9.16,.209,.278,white)
  }
  for(const x of [-2.161,1.892]){
    box(x,3.025,-8.047,2.04,.293,.645,0x505357)
    box(x,2.894,-8.047,1.971,.045,.576,0x242b2e)
    for(const r of [-1,1]){
      box(x+.921*r,3.314,-8.037,.032,.437,.032,dark)
      box(x,2.868,-8.047+.162*r,1.95,.017,.041,0x6d7472)
    }
  }
  box(0,2.74,-8.324,8.811,.083,.078,0x484744)
  // Wooden stools alternate with the round, steel-legged seats in 3.heic.
  function seat(x,z){
    if(rng()<.25){
      box(x,.452,z,.417,.057,.316,0xb77440)
      for(const dx of [-.168,.168])for(const dz of [-.119,.119])
        box(x+dx,.234,z+dz,.047,.425,.044,0x805030)
      return
    }
    const rim=(i,h)=>[x+.201*Math.cos(i*Math.PI/4),h,z+.159*Math.sin(i*Math.PI/4)]
    for(let i=0;i<8;i++){
      art([rim(i+1,.428),rim(i,.428),rim(i,.461),rim(i+1,.461)],uv.seat)
      if(i%2===0)art([rim(i,.461),rim(i-1,.461),rim(i-2,.461),[x,.461,z]],uv.seat)
    }
    for(const s of [-1,1])box(x,.225,z+s*.119,.038,.43,.031,metal)
    box(x-.149,.225,z,.039,.43,.035,metal)
    box(x-.045,.153,z,.171,.036,.032,metal)
  }
  function books(x,z){
    const left=x+.028+rng()*.052,a=z-.243+rng()*.054
    const height=.071+rng()*.257
    // Split and offset the stacks to avoid a row of identical silhouettes.
    if(rng()<.881){
      const h=height*.72
      pages(left,.809,a,.39,h,.263)
      face(left-.197,.809,a-.129,h,.258,'spines')
      pages(left+.033,.809+h,a+.021,.383,height-h,.262)
      face(left-.161,.809+h,a-.109,height-h,.259,'edges')
      box(left+.033,.815+height,a+.021,.391,.012,.269,0x4f7d72)
      flat(left+.033,.823+height,a+.021,.382,.259,rng()<.54?'cover':'paper')
    }
    if(rng()<.726){
      box(x-.015,.821,z+.156,.358,.023,.245,0xdbd2c3)
      flat(x-.015,.834,z+.156,.358,.245,'paper')
      box(x-.039,.82,z+.328,.186,.014,.014,rng()>.6?0x33597a:0x424040)
    }
  }
  for(const z of rows){
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const x=1.79-i*1.074,a=z+(j-1.5)*.81
      box(x,.778,a,.561,.057,.778,wood)
      box(x,.581,a,.491,.037,.723,metal)
      box(x+.231,.672,a,.034,.152,.709,0x7c827d)
      // Open metal book tray, telescoping posts, feet and cross brace.
      for(const r of [-1,1]){
        box(x,.674,a+.353*r,.493,.156,.026,metal)
        box(x,.338,a+.326*r,.069,.637,.054,metal)
        box(x,.052,a+.326*r,.491,.052,.055,metal)
      }
      box(x+.038,.251,a,.028,.026,.657,metal)
      box(x-.027,.638,a,.403,.083,.561,0xe2dac6)
      face(x-.231,.597,a-.28,.082,.556,'spines')
      seat(x-.559,a)
      books(x,a)
    }
    // Frosted grilles and compact caged ceiling fans from 14 / 16.heic.
    for(const x of [-2.41,.3,2.67]){
      box(x,3.19,z,.364,.086,2.19,0x8a9291)
      flat(x,3.14,z,.328,2.142,'lamp',true)
      for(const side of [-1,1])box(x,3.369,z+.94*side,.021,.329,.021,0xbfb9b1)
    }
    for(const x of [-1.101,1.487]){
      box(x,3.367,z,.095,.296,.083,0xb9aea2)
      box(x,3.218,z,.263,.121,.229,0x858991)
      flat(x,3.142,z,.839,.681,'fan',true)
    }
  }
  const mesh=finish(map,0x12100d)
  mesh.material.alphaTest=.34
  return mesh
}
