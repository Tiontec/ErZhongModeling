import {className,washKind,washTitle} from './term.js'
import {auxiliaryLight} from './lighting.js'
// Local +Z opens onto the corridor. Offices use the gap in each pair,
// while the two washrooms occupy the narrow bays beside the stair landings.
export const rooms=[
  {u:15,kind:'class',index:1},{u:9.4,kind:'office',index:1},{u:3.8,kind:'class',index:2},
  {u:-3.8,kind:'class',index:3},{u:-9.4,kind:'office',index:2},{u:-15,kind:'class',index:4},
  {u:25.125,kind:'wash'},{u:-25.125,kind:'wash'}
].map(r=>({...r,width:({class:7.6,office:3.6})[r.kind]||2.75,
  front:Math.abs(r.u)>20?4.5:6.22}))

// Local X reverses on the south wing of every courtyard. All diagrams,
// door interactions and furniture pick the same geographical room.
export function floorRooms(id,s,floor){
  return rooms.map(room=>{
    const east=s*room.u>0
    let {kind,index}=room,assigned='',name
    if(kind==='class'){
      const col=s>0?4-index:index-1
      assigned=className(id,floor,col)
      name=assigned||(id===4?'实验室':'教室')
    }else if(kind==='office'){
      name=(east?'东':'西')+'教师办公室'
    }else{
      kind=washKind(east)
      name=washTitle(kind)
    }
    return {...room,kind,assigned,name}
  })
}

// Model and collider coordinates share a source. Detail pieces such as
// monitors and book spines sit on top of the larger collision volumes.
export function furnishedRoom(kind,parts){
  const {box,art,finish}=parts(),colliders=[]
  const solid=(x,y,z,w,h,d,tint)=>{
    box(x,y+h/2,z,w,h,d,tint)
    colliders.push([x,z,w,d,h,y])
  }
  const office=kind==='office',half=office?1.71:1.28
  const front=office?6.12:4.39
  const span=front+8.8
  box(0,.009,front-span/2,half*2,.018,span,office?0xe8d7bf:0xc8b29e)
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
    const male=kind==='male', tile=0xf0eee8, trim=0xbcb8aa, frame=0xd5d4cd,pipe=0xe3ddcb
    // 12.mov, looking away from the balcony. White ceramic on the walls,
    // six recessed stalls on the right and one unobstructed path to the window.
    for(const s of [-1,1]){
      box(s*1.209,1.752,-2.192,.024,3.484,13.134,tile)
      for(let i=1;i<12;i++)box(s*1.196,i*.3,-2.192,.009,.006,13.13,trim)
      for(let i=-14;i<8;i++)box(s*1.196,1.752,i*.6,.009,3.484,.007,trim)
    }
    box(0,.413,-8.789,2.38,.824,.032,tile)
    box(0,3.315,-8.789,2.38,.39,.032,tile)
    for(const s of [-1,1])box(s*1.163,1.976,-8.789,.092,2.33,.032,tile)
    for(let i=-1;i<=1;i++)box(i*.6,.431,-8.772,.006,.82,.011,trim)
    for(let i=1;i<=2;i++)box(0,.302*i,-8.772,2.367,.007,.011,trim)
    const count=6,pitch=1.56,first=2.64,run=pitch*count,centre=first-run/2
    box(.702,2.409,centre,1.078,.79,run+.129,tile)
    box(.702,2.882,centre,1.078,.162,run+.129,frame)
    for(let i=0;i<=count;i++){
      const z=first-i*pitch
      solid(.706,0,z,1.089,2.021,.129,tile)
      solid(.174,.018,z,.093,2,.44,tile)
      for(let j=1;j<7;j++)box(.126,.3*j,z,.005,.007,.44,trim)
      if(i===count)break
      const mid=z-pitch*.5
      for(const s of [-1,1])box(.18,1.02,mid+s*.544,.119,2,.054,frame)
      box(.178,1.988,mid,.126,.058,1.144,frame)
      // Doors rest against the partition, leaving an open entrance.
      solid(.68,.081,mid+.512,.981,1.882,.042,0xc3c5c2)
      for(const h of [.126,.81,1.918])box(.68,h,mid+.485,.966,.054,.018,0xaeafad)
      box(1.06,.942,mid+.45,.067,.068,.084,0x535757)
      box(.752,.039,mid,.711,.05,.423,0xfdfcf5)
      box(.743,.066,mid,.463,.006,.205,0xaab3b3)
      box(.893,.071,mid,.079,.005,.107,0x485459)
      box(1.136,1.352,mid,.086,2.695,.086,pipe)
      box(1.136,1.236,mid,.1,.022,.1,0x756953)
      box(1.136,.878,mid-.37,.035,.035,.693,pipe)
      box(1.096,.878,mid-.644,.095,.067,.071,0xa0643e)
      box(.83,.097,mid-.673,.257,.061,.066,0xbf2441)
      box(.83,.44,mid-.672,.024,.68,.024,0x963334)
    }
    if(male){
      // A raised tiled gutter and the row of dark stone partitions.
      const stone=0x837b70
      box(-.962,.058,centre,.595,.084,run,0xb2a691)
      box(-.679,.106,centre,.07,.164,run,0xdcd4bf)
      box(-1.142,1.576,centre,.04,.04,run,pipe)
      // The front corners are clipped diagonally. Face the same stone
      // profile in both directions so it reads from the entry and window.
      for(let i=0;i<=10;i++){
        const z=first-i*run/10
        box(-.94,.798,z,.5,1.232,.042,stone)
        const profile=side=>[[-1.19,1.414],[-.69,1.414],[-.82,1.55],[-1.19,1.55]]
          .map(([x,h])=>[x,h,z+side*.021])
        const a=profile(1),b=profile(-1)
        art(a,undefined,stone)
        art([b[3],b[2],b[1],b[0]],undefined,stone)
        art([a[1],b[1],b[2],a[2]],undefined,trim)
        art([a[2],b[2],b[3],a[3]],undefined,trim)
        box(-.768,.15,z,.036,.12,.036,0x625e55)
        box(-.768,.109,z,.077,.018,.079,0x514c46)
        if(i===10)break
        const tap=z-run/20
        box(-1.142,1.403,tap,.036,.358,.036,pipe)
        box(-1.115,1.235,tap,.098,.053,.053,frame)
      }
      colliders.push([-.954,centre,.62,run+.042,1.55,0])
      box(-1.116,1.718,4.023,.083,3.437,.083,0xa32626)
      box(-1.139,1.206,3.677,.062,.063,.67,0xa32626)
      box(-1.123,1.206,3.354,.146,.098,.099,0x766759)
      // Coiled hose beside the tap, clear of the entry.
      const hose=0xdddfaa
      const coil=(a,r)=>[-.55+(.558+r)*Math.cos(a),.033,3.354+(.799+r)*Math.sin(a)]
      for(let j=0;j<30;j++){
        const a=Math.PI*j/15,b=Math.PI*(j+1)/15
        art([coil(a,.018),coil(a,-.018),coil(b,-.018),coil(b,.018)],undefined,hose)
      }
      box(-1.108,.634,3.354,.036,1.193,.036,hose)
    }
    box(0,3.309,-6.823,2.38,.373,.246,tile)
    for(const side of [-1,1])box(1.106*side,1.73,-8.662,.108,3.46,.108,pipe)
    box(0,.68,-8.698,2.177,.036,.036,pipe)
    box(-.806,.199,-7.946,.541,.356,.413,0x8e9a9b)
    for(let j=-1;j<=1;j++){
      box(-.825+j*.096,.86,-7.931,.032,1.462,.032,0xb33242,j*.331)
      box(-.82,.421,-7.935+j*.131,.48,.069,.104,0xc42e44)
    }
    colliders.push([-.8,-7.94,.57,.42,.42,0])
  }
  const mesh=finish(null,0x15171b)
  auxiliaryLight(mesh.material,colliders,half)
  return {mesh,colliders}
}

export {classroom} from './classroom.js'

// End of the open balcony in 12.27 / 5.mov. The inner face runs along
// the landing, with a tiled return behind the first washbasin.
export function washBay(parts){
  const {box,finish}=parts()
  const colliders=[],steel=0xa4a8a6,white=0xf0eee5,ink=0x252933
  box(1.232,.49,5.45,.09,.98,1.78,white)
  box(1.232,2.22,5.01,.09,2.48,.9,0xd49a56)
  for(let j=0;j<10;j++)box(1.184,.09+j*.1,5.45,.01,.007,1.78,0x9f9684)
  for(let j=1;j<=17;j++)box(1.184,.49,4.55+j*.1,.01,.98,.006,0x9f9684)
  for(let j=0;j<24;j++)box(1.184,1.08+j*.1,5.01,.01,.006,.9,0xac7e4d)
  for(let j=1;j<=4;j++)box(1.184,2.22,4.56+j*.2,.01,2.48,.007,0xac7e4d)
  box(1.217,1.142,5.895,.076,.063,.88,ink)
  box(1.22,1.919,5.895,.072,.046,.88,steel)
  for(let j=0;j<7;j++){
    const z=5.48+j*.139
    box(1.22,1.527,z,.023,.76,.023,steel)
    if(j%3===0)box(1.22,1.076,z,.051,.215,.051,ink)
  }
  colliders.push([1.22,5.45,.13,1.78,2.15,0])
  // Two stainless-steel wall basins. The thin, raised rim surrounds
  // the lower, shadowed bowl, with its drain connected to the same pipe.
  for(const z of [4.89,6.07]){
    box(.978,.706,z,.403,.104,.443,0x7a8182)
    box(.978,.761,z,.363,.009,.399,0x566261)
    for(let i=0;i<3;i++){
      const w=.127+.018*i,d=.137+.019*i
      for(const side of [-1,1]){
        box(.978+w*side,.768+.011*i,z,.018,.013,2*d,steel)
        box(.978,.768+.011*i,z+d*side,2*w,.013,.018,steel)
      }
    }
    box(.997,.768,z,.061,.006,.061,0x252d31)
    for(const s of [-1,1]){
      box(.978+s*.198,.776,z,.026,.087,.449,steel)
      box(.978,.776,z+s*.214,.409,.087,.025,steel)
    }
    box(1.071,1.004,z,.241,.033,.035,steel)
    box(.961,.96,z,.032,.08,.032,steel)
    box(1.077,1.043,z,.035,.067,.035,steel)
    box(1.061,1.082,z,.087,.023,.043,0xc8cdcb)
    box(.997,.385,z,.048,.59,.048,0x767875)
    box(1.061,.104,z,.159,.055,.055,0x828783)
    colliders.push([.978,z,.41,.45,.82,0])
  }
  box(1.13,.1,5.44,.062,.062,1.7,0xbcc0b9)
  box(1.128,1.731,4.653,.076,3.444,.076,white)
  for(const [z,tint] of [[4.925,0x428699],[5.267,0x6ca655]]){
    box(1.151,1.421,z,.034,.258,.33,0xf0f5f1)
    box(1.13,1.526,z,.013,.042,.324,tint)
    for(let i=0;i<3;i++)box(1.13,1.46-i*.052,z,.013,.016,i?.205:.25,tint)
  }
  box(.974,.026,4.89,.166,.009,.166,0x525755)
  for(let i=-2;i<=2;i++)box(.974+i*.031,.034,4.89,.014,.009,.146,steel)
  return {mesh:finish(null,0x0c1013),colliders}
}

// Kept separate from the culled interior so the sliding sashes remain
// visible from across the courtyard. The central pane is slid to one side.
export function washWindow(parts){
  const {box,finish}=parts(),frame=0xe0e1d9
  box(0,.848,-8.847,2.313,.056,.315,frame)
  for(const x of [-1.095,-.383,.39,1.095])box(x,1.973,-8.9,.048,2.293,.052,frame)
  for(const y of [.906,2.54,3.09])box(0,y,-8.904,2.216,.061,.065,frame)
  box(.516,1.721,-8.846,.044,1.625,.042,frame)
  box(.473,1.326,-8.827,.043,.121,.047,0x707a7b)
  box(-.736,1.721,-8.891,.68,1.581,.009,0xaec3c0)
  box(.8,1.721,-8.891,.55,1.581,.009,0xb7cbc8)
  box(0,2.81,-8.902,2.175,.488,.007,0xbad2ce)
  return finish(null,0x192125)
}
