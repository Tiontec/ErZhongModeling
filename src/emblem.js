// One design for the facade atlas and the painted centre circle.
export function schoolEmblem(c){
  const disc=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  const ink='#008351'
  disc(80,80,79,ink);disc(80,80,76,'#fffde9');disc(80,80,61,ink);disc(80,80,59,'#ffe634')
  disc(80,37,9,'#ed1230')
  c.fillStyle=ink;c.textAlign='center';c.font='bold 12px serif'
  for(const [text,side] of [['广东省高州市第二中学',1],['GUANGDONG GAOZHOU ERZHONG',-1]]){
    Array.from(text).forEach((ch,i)=>{
      c.save();c.translate(80,80);c.rotate((i/(text.length-1)-.5)*2.59*side)
      c.fillText(ch,0,-68*side+4);c.restore()
    })
  }
  c.beginPath();c.moveTo(37,55);c.quadraticCurveTo(51,65,78,52);c.lineTo(64,76)
  c.quadraticCurveTo(105,54,132,51);c.quadraticCurveTo(87,72,49,108)
  c.lineTo(40,101);c.lineTo(58,71);c.quadraticCurveTo(38,76,37,55);c.fill()
  c.fillText('–1905–',80,112)
  c.strokeStyle=ink;c.lineWidth=4
  for(const h of [115,121]){c.beginPath();c.moveTo(37,h);c.lineTo(80,h+14);c.lineTo(123,h);c.stroke()}
}
