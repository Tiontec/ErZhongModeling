import {auxiliaryLight} from './lighting.js'
// Local +Z opens onto the corridor. Offices use the gap in each pair,
// while the two washrooms occupy the narrow bays beside the stair landings.
export const rooms=[
  {u:15,kind:'class',index:1},{u:9.4,kind:'office',index:1},{u:3.8,kind:'class',index:2},
  {u:-3.8,kind:'class',index:3},{u:-9.4,kind:'office',index:2},{u:-15,kind:'class',index:4},
  {u:25.125,kind:'male'},{u:-25.125,kind:'female'}
].map(r=>({...r,width:({class:7.6,office:3.6})[r.kind]||2.75,
  front:Math.abs(r.u)>20?4.5:6.22}))

export function doorName({kind,index},floor){
  if(kind==='class')return floor+'0'+index
  if(kind==='office')return '办公室 '+floor+'0'+index
  return kind==='male'?'男厕所':'女厕所'
}

// Model and collider coordinates share a source. Detail pieces such as
// monitors and book spines sit on top of the larger collision volumes.
export function furnishedRoom(kind,parts){
  const {box,finish}=parts(),colliders=[]
  const solid=(x,y,z,w,h,d,tint)=>{
    box(x,y+h/2,z,w,h,d,tint)
    colliders.push([x,z,w,d,h,y])
  }
  const office=kind==='office',half=office?1.71:1.28
  const trim=kind==='male'?0x437b92:0x96606f
  const front=office?6.12:4.39
  const span=front+8.8
  box(0,.009,front-span/2,half*2,.018,span,office?0xe8d7bf:0xd3dee0)
  for(let j=-14;j<front/.6;j++)box(0,.02,j*.6,half*2,.003,.013,0x9a9890)
  for(let j=-2;j<=2;j++)box(.6*j,.02,front-span/2,.013,.003,span,0x9a9890)
  for(const z of [-6.2,-1.8,2.2])box(0,3.42,z,.39,.12,1.49,0xfff9d7)
  if(office){
    for(const side of [-1,1]){
      for(const z of [-5.95,-2.94,.07,3.08]){
        const x=side*1.25
        solid(x,0,z,.85,.75,1.78,0x965e42)
        box(x,.78,z,.91,.06,1.84,0xe4b57a)
        box(1.51*side,1,z,.041,.37,.11,0x48535d)
        box(1.49*side,1.2,z,.075,.43,.73,0x253442)
        box(1.447*side,1.21,z,.016,.377,.65,0x81bac0)
        // Desktop and schedule cards, with alternating monitor pages.
        box(1.433*side,1.208,z,.008,.318,.503,0xf4f2e7)
        for(let j=0;j<5;j++)box(1.424*side,1.306-j*.047,z-.036,.012,.016,j===0?.38:.21+.11*Math.cos(j),j?0x8a9aa5:0x228277)
        box(side*1.38,.884,z-.61,.136,.152,.137,0x4f8a78)
        for(let j=-1;j<=1;j++)box(side*(1.38+j*.031),.995,z-.61+j*.025,.018,.19,.018,j?0x3a4851:0xaa3722)
        box(side*1.07,.832,z,.2,.035,.56,0x3e4240)
        for(let j=0;j<4;j++)box(x,.845+j*.075,z+.6,.36,.067,.246,[0xefe5c3,0x517370,0xa1482c,0xf2d196][j])
        solid(.736*side,0,z,.35,.48,.46,0x47494a)
        box(.567*side,.69,z,.068,.49,.47,0x395766)
      }
      box(side*1.688,2.1,-.92,.035,.9,2.63,0x73513a)
      box(side*1.661,2.1,-.92,.018,.81,2.53,0x38706c)
      for(let k=-2;k<=2;k++){
        const z=-.92+k*.46
        box(side*1.64,2.1,z,.015,.55,.375,k===0?0xf3b994:0xe9e4ce)
        for(let j=0;j<5;j++)box(side*1.627,2.27-j*.076,z,.008,.018,.28,j===0?0xa83219:0x909c97)
      }
      solid(side*.84,0,-8.45,1.63,2.25,.56,0x704834)
      for(let i=0;i<5;i++){
        box(.84*side,.32+i*.41,-8.16,1.48,.365,.05,0x493830)
        for(let k=0;k<12;k++)box((.19+.116*k)*side,.309+i*.41,-8.106,.104,.311,.083,
          [0xbd934d,0x578083,0xa54129,0xe8dfcd,0x446675][(i*2+k)%5])
      }
    }
  }else{
    for(const s of [-1,1]){
      box(s*1.272,.72,-2.2,.024,1.44,13.14,0xf0eee5)
      box(s*1.248,1.44,-2.2,.04,.08,13.14,trim)
    }
    // Stagger the screen, sinks and cubicles to leave a continuous aisle.
    solid(-.52,0,2.63,1.49,2.12,.1,trim)
    for(const z of [1.76,.89]){
      solid(-.982,0,z,.55,.82,.76,0xe4e3d8)
      box(-.994,.825,z,.39,.02,.5,0x849eaa)
      box(-1.233,1.46,z,.046,.8,.74,0x96b7c2)
      box(-1.12,1,z,.26,.042,.042,0x899da5)
    }
    const count=kind==='male'?4:6
    for(let j=0;j<count;j++){
      const z=-8.06+j*1.32
      solid(-.565,0,z-.65,1.39,2.03,.056,trim)
      box(-.63,.059,z,.72,.08,.451,0xf3f2e7)
      box(-.63,.101,z,.507,.01,.235,0x899e9e)
      solid(.09,.11,z+.48,.066,1.92,.36,trim)
      solid(-.335,.11,z+.259,.87,1.87,.055,0xacc0bf)
      box(-.697,1.11,z+.303,.1,.063,.045,0x545957)
    }
    solid(-.565,0,-8.71+1.32*count,1.39,2.03,.056,trim)
    if(kind==='male')for(const z of [-2.83,-1.92,-1.01]){
      solid(-1.04,.29,z,.43,.69,.46,0xeeeae4)
      box(-.912,.74,z,.234,.264,.32,0xb0c5c8)
      box(-.896,.92,z-.4,.684,1.21,.05,trim)
    }
  }
  const mesh=finish(null,0x15171b)
  auxiliaryLight(mesh.material,colliders,half)
  return {mesh,colliders}
}
