import {canvasMap} from './terrain.js'

// Local +Z is the gallery. The door is to the left when seen from outside.
// Keep the body of the office on its original axis, including the rear desks.
export const officeDoorOffset=-.36
const cheek=1.8,depth=1.16,waterX=1.28,waterZ=.84

// Solid returns are part of the building even when gallery details are culled.
// Use the same dimensions for the cooler and its floor-level collision box.
export function officePorch({x,y,z,wall,block,box,windowPane}){
  for(const s of [-1,1]){
    const u=x+s*cheek
    wall(u,z+.1+depth/2,.39,depth,3.42,y,0xd18e46)
    box(u,y,z+.1+depth/2,.40,.904,depth+.012,0xe8e4dc)
  }
  block(x+waterX,z+waterZ,.48,.48,1.43,y)
  block(x-1.51,z+.61,.19,.66,.84,y+.84)
  // Frame and interior side of the curtained window.
  box(x+1.04,y+.89,z+.11,1.03,2.13,.067,0xa4967c)
  windowPane(x+1.04,y+.9,z-.115,1.04,2.1,2,3,1.1)
}

// One shared atlas for the entire teaching area. The white lower-left
// corner is reserved for untextured geometry in school.parts().
function officeAtlas(){
  return canvasMap(768,512,(c,w,h)=>{
    function paint(color,x,y,width,height){
      c.fillStyle=color
      c.fillRect(x,y,width,height)
    }
    function text(label,x,y,size,color){
      c.fillStyle=color
      c.font='700 '+size+'px sans-serif'
      c.textAlign='center'
      c.fillText(label,x,y)
    }
    paint('#fff',0,0,w,h)
    // Ten pixels per ten-centimetre tile, with a fine grout shadow.
    paint('#80614a',0,0,370,350)
    for(let i=0;i<37;i++)for(let j=0;j<35;j++){
      const x=i*10,y=j*10
      paint(j<25?'#df9042':'#eeeae3',x+1,y+1,9,9)
      paint('#fff3',x+1,y+1,9,1)
      paint('rgba(113,67,33,'+(.037+.037*Math.sin(i*143+j*47))+')',x+1,y+1,9,9)
    }
    // A tied curtain behind the silver sliding panes with a transom above.
    const glass=c.createLinearGradient(0,8,0,388)
    for(const [t,color] of [[0,'#362e23'],[.34,'#243134'],[.51,'#6792a0'],[.53,'#38494b'],[.98,'#152329']])
      glass.addColorStop(t,color)
    paint(glass,380,8,200,380)
    const sash=c.getImageData(380,8,200,380)
    for(let j=0;j<380;j++){
      const spread=j<89?1:Math.min(1,.12+Math.abs(j-214)**1.5/1570)
      const mid=482+10*Math.sin(j*.013)
      for(let i=0;i<200;i++){
        const t=(i+380-mid)/spread
        if(Math.abs(t)>107)continue
        const k=Math.round(17*Math.cos(t*.26)+13*Math.cos(.61*t)+7*Math.sin(t*.17)-j*.047)
        const off=4*(200*j+i)
        sash.data[off]=215+k;sash.data[off+1]=190+k;sash.data[off+2]=147+k
      }
    }
    c.putImageData(sash,380,8)
    paint('#e9f7ff36',380,167,200,36)
    paint('#f0ecde',476,218,31,6)
    paint('#9c2821',596,8,164,182)
    paint('#ece8dc',602,14,152,170)
    text('消火栓',678,71,37,'#a52319')
    text('火警电话',678,114,20,'#a52319')
    text('119',678,154,33,'#a52319')
    paint('#bf1520',604,205,148,245)
    c.strokeStyle='#ffcb54';c.lineWidth=5;c.strokeRect(610,210,136,234)
    text('高州市第二中学',678,238,16,'#ffe18a')
    Array.from('红旗班').forEach((s,j)=>text(s,678,299+j*55,42,'#ffe18a'))
    for(let i=0;i<32;i++)paint(i%2?'#db9823':'#ffe578',605+i*4.6,450,4.6,16+5*Math.cos(i*2))
  })
}

export function officeFront(parts){
  const {box,art,finish}=parts()
  function panel(x,y,z,w,h,rect,side=0){
    const [a,b,c,d]=rect
    const left=a/768,right=c/768,top=1-b/512,bottom=1-d/512
    const point=(u,v)=>[x+(side?0:u),y+v,z-side*u]
    art([point(-w/2,0),point(w/2,0),point(w/2,h),point(-w/2,h)],
      [left,bottom,right,bottom,right,top,left,top])
  }
  const edge=1.59,door=officeDoorOffset
  for(const s of [-1,1]){
    const w=edge-.88-s*door
    panel((edge*s+door+s*.88)*.5,0,.146,w,3.4,[5,0,5+100*w,340])
    panel(s*edge,0,.714,1.14,3.4,[5,0,119,340],-s)
    panel(s*cheek,0,1.28,.404,3.4,[5,0,45.4,340])
  }
  panel(door,2.45,.146,1.76,.95,[5,0,181,95])
  const trim=0xebe7d9,dark=0x222629,steel=0xaeb2ae
  panel(1.04,.91,.155,.98,2.07,[381,10,579,386])
  for(const x of [.55,1.04,1.53])box(x,1.944,.188,.043,2.128,.054,trim)
  for(const y of [.91,2.49,2.99])box(1.04,y,.191,1.026,.051,.065,trim)
  box(1.04,.883,.217,1.089,.05,.173,steel)
  // Recessed red cabinet facing inward on the left return, next to the flag.
  box(-1.505,1.26,.61,.19,.84,.66,0xc63127)
  panel(-1.404,.86,.61,.628,.794,[596,8,760,190],1)
  box(-1.398,1.22,.842,.032,.104,.018,steel)
  box(-1.8,1.906,1.303,.52,.022,.023,0xd9aa59)
  panel(-1.8,1.045,1.309,.462,.851,[604,205,752,472])
  // Black drinking-water dispenser, twin spouts, drip tray and exposed supply.
  box(waterX,.73,waterZ,.48,1.39,.48,dark)
  box(waterX,1.04,waterZ+.245,.417,.419,.022,steel)
  box(waterX,1.04,waterZ+.26,.378,.341,.018,0x434442)
  box(waterX,.826,waterZ+.314,.448,.047,.17,steel)
  box(waterX,.418,waterZ+.249,.410,.668,.022,0x31363b)
  for(const s of [-1,1]){
    const x=waterX+s*.1
    box(x,1.165,waterZ+.315,.05,.041,.097,steel)
    box(x,1.124,waterZ+.359,.038,.068,.037,steel)
    box(x,1.296,waterZ+.246,.058,.036,.021,s<0?0xf35639:0x4abae6)
  }
  box(1.55,1.67,.618,.047,.154,.137,trim)
  box(1.54,2.51,.614,.026,1.54,.026,trim)
  box(1.54,.153,1.118,.042,.239,.042,trim)
  box(1.477,.15,1.118,.17,.042,.042,trim)
  box(1.54,.32,1.118,.044,.031,.102,0xad3027)
  for(const y of [3.126,3.218]){
    box(0,y,.183,3.15,.046,.046,trim)
    for(const s of [-1,1])box(s*1.53,y,.739,.043,.043,1.137,trim)
  }
  return finish(officeAtlas(),0x090706)
}
