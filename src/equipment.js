import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Decorative skins for the two existing light-tag modes, in wrist space.
// Bake small trim and surface colours into one mesh per item.
export function equipment(heavy){
  const steel=0x39424b,edge=0x89949a,iron=0x23282c,black=0x10161b
  const walnut=0x834026,honey=0xc57740,brass=0xddaa5e,silver=0xb0bec6
  const parts=[],tint=new T.Color(),half=Math.PI/2
  function add(g,color,x,y,z,rx=0,ry=0,rz=0){
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    if(g.index)g=g.toNonIndexed()
    const data=new Float32Array(g.attributes.position.count*3)
    tint.setHex(color)
    for(let i=0;i<data.length;i+=3)tint.toArray(data,i)
    g.setAttribute('color',new T.BufferAttribute(data,3))
    parts.push(g)
  }
  const box=(c,x,y,z,w,h,d,r=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,r)
  const tube=(c,x,y,z,r,d,angle=half,n=16)=>add(new T.CylinderGeometry(r,r,d,n),c,x,y,z,angle)
  function plate(c,w,points,x=0){
    const outline=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)))
    const g=new T.ExtrudeGeometry(outline,{depth:w,bevelSize:.002,bevelThickness:.002,bevelSegments:1})
    add(g,c,x-w/2,0,0,0,half)
  }
  const pin=(x,y,z,r,c=edge)=>add(new T.CylinderGeometry(r,r,.003,12),c,x,y,z,0,0,half)
  if(!heavy){
    plate(walnut,.041,[[-.294,.072],[-.23,.082],[-.157,.065],[-.046,.074],[-.046,.024],[-.154,.006],[-.277,-.038]])
    box(black,0,.018,.287,.047,.118,.012,-.14)
    plate(walnut,.037,[[-.022,.035],[.026,.027],[.006,-.066],[-.044,-.058]])
    box(iron,0,.068,-.061,.051,.077,.244)
    tube(steel,0,.105,-.053,.026,.213)
    for(let i=0;i<7;i++)tube(i%2?black:steel,0,.105,.025-i*.018,.027,.006)
    box(steel,0,.104,-.171,.043,.039,.067)
    box(edge,0,.132,-.164,.035,.006,.064,-.085)
    for(const s of [-1,1]){
      box(black,s*.014,.139,-.139,.009,.014,.014)
      for(const u of [-.034,.009,.119,.154])pin(s*.026,.071,-u,.0045)
      box(steel,s*.027,.059,-.061,.005,.018,.066)
      box(honey,s*.021,.045,.225,.003,.003,.104,-.1)
      pin(s*.021,-.033,.011,.004,brass)
    }
    // Splayed stock, laminated fore-end, curved dark magazine and iron sights.
    plate(steel,.037,[[.073,.034],[.135,.034],[.137,-.026],[.155,-.081],[.182,-.13],[.129,-.16],[.096,-.105],[.078,-.041]])
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const u=.087+i*.014
      plate(black,.002,[[u,.02],[u+.004,.02],[u+.012,-.048],[u+.041,-.117],[u+.036,-.117],[u+.007,-.049]],s*.02)
    }
    box(black,0,-.146,-.155,.046,.012,.067,.49)
    tube(steel,0,.076,-.436,.013,.526)
    tube(steel,0,.112,-.308,.012,.236)
    plate(walnut,.052,[[.181,.089],[.36,.089],[.35,.049],[.218,.035],[.181,.044]])
    tube(honey,0,.109,-.27,.024,.149)
    for(let i=0;i<4;i++)for(const s of [-1,1])box(iron,s*.023,.103,-.218-i*.033,.004,.011,.022)
    for(const z of [-.183,-.355])box(steel,0,.085,z,.061,.083,.013)
    box(iron,0,.095,-.429,.027,.063,.03,.58)
    for(const u of [.443,.586,.641])tube(black,0,.076,-u,.019,.024)
    tube(steel,0,.076,-.681,.018,.049)
    box(steel,0,.106,-.592,.018,.065,.025)
    add(new T.TorusGeometry(.016,.004,6,18),black,0,.136,-.592)
    box(honey,0,.128,-.592,.004,.013,.004)
    box(steel,0,.004,-.041,.018,.007,.062)
    box(steel,0,.016,-.071,.018,.031,.006)
    box(black,0,.014,-.033,.009,.028,.007,.33)
  }else{
    plate(walnut,.042,[[-.034,.063],[.036,.046],[-.008,-.083],[-.077,-.068],[-.065,-.028]])
    plate(steel,.046,[[-.04,.107],[.046,.105],[.033,.034],[-.036,.017],[-.055,.069]])
    box(silver,0,.11,-.069,.045,.021,.202)
    box(edge,0,.042,-.088,.041,.022,.133)
    tube(iron,0,.081,-.076,.044,.083,half,30)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a)
      tube(steel,x*.033,.081+y*.033,-.076,.014,.071)
      tube(brass,x*.027,.081+y*.027,-.033,.008,.004)
    }
    for(const s of [-1,1]){
      pin(s*.027,.066,0,.009)
      pin(s*.023,-.035,.04,.006,brass)
      for(let i=0;i<6;i++)box(iron,.023*s,-.054+.008*i,.047-.003*i,.002,.002,.044,.17)
      box(black,s*.011,.128,.019,.012,.016,.027)
    }
    tube(edge,0,.093,-.227,.022,.185,half,24)
    tube(iron,0,.093,-.321,.014,.002)
    box(steel,0,.062,-.216,.031,.03,.179)
    box(silver,0,.119,-.221,.024,.019,.193)
    for(let i=0;i<6;i++)box(black,0,.119,-.149-.027*i,.026,.009,.017)
    box(iron,0,.136,-.297,.011,.021,.032)
    box(brass,0,.138,-.279,.006,.012,.003)
    add(new T.TorusGeometry(.031,.004,6,20),edge,0,.027,-.052,0,half)
    box(black,0,.023,-.031,.009,.031,.008,.34)
    box(steel,0,.111,.042,.018,.041,.021,-.6)
  }
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.23}))
  mesh.castShadow=mesh.receiveShadow=true
  mesh.name=heavy?'银钢左轮':'赤木 AK'
  mesh.visible=false
  return mesh
}
