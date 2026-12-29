import * as T from 'three'
import {schoolEmblem} from './emblem.js'
import {className,term,wingTitle,washKind,washTitle} from './term.js'

// One painted face per building, shared at both stairs on all six landings.
export function wingBoard(id,parts){
  const canvas=document.createElement('canvas')
  canvas.width=864;canvas.height=512
  const c=canvas.getContext('2d')
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const print=(s,x,y,h,color='#202d37')=>{
    c.fillStyle=color;c.textBaseline='middle';c.textAlign='center'
    c.font='bold '+h+'px "Noto Sans CJK SC",sans-serif'
    c.fillText(s,x,y)
  }
  rect(0,0,864,512,'#af591a')
  rect(6,6,852,495,'#f4b536')
  c.save();c.translate(35,14);c.scale(.43,.43);schoolEmblem(c);c.restore()
  print(id===4?wingTitle(id):'教 学 楼（'+id+'）',304,53,50,'#9c241d')
  print('楼 层 索 引',628,53,39,'#173c60')
  print(term,206,106,20)
  print('西  ⟷  东',741,106,23)
  const cols=[36,91,136,267,303,434,565,601,732,777,832]
  for(let i=0;i<6;i++){
    const y=126+i*60,f=6-i
    for(let j=0;j<cols.length-1;j++){
      const x=cols[j],w=cols[j+1]-x,m=x+w/2
      rect(x,y,w,60,'#483f32')
      rect(x+1,y+1,w-2,58,j===0||j===9?'#cee0d5':j===3||j===6?'#e2e7dc':'#fff5db')
      if(j===0||j===9){
        const sign=washTitle(washKind(j===9))
        print(sign[0],m,y+17,22);print('厕',m,y+42,22)
      }else if(j===1||j===8){
        print('①②③④⑤⑥'[f-1],m,y+31,32,'#b52f23')
      }else if(j===3||j===6){
        Array.from('办公室').forEach((ch,k)=>print(ch,m,y+12+18*k,17))
      }else{
        const label=className(id,f,[2,4,5,7].indexOf(j))
        print(id===4?'实验室':label.replace('班',''),m,y+31,22)
      }
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const {art,finish}=parts()
  for(const side of [-1,1]){
    const x=18.905*side,y=1.24,z=5.05,d=1.065*side
    art([[x,y,z+d],[x,y,z-d],[x,y+1.26,z-d],[x,y+1.26,z+d]],[0,0,1,0,1,1,0,1])
  }
  const mesh=finish(map,0x131008)
  mesh.castShadow=false
  return mesh
}
