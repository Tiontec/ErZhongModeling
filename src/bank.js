import * as T from 'three'
import {random} from './terrain.js'

// Roadside drainage runs at the foot of the bank. The mesh is shared with
// Rapier so climbing diagonally does not leave the player floating above it.
export function woodedBank({group,maps,tree}){
  const rng=random(12272026),vertices=[],indices=[],tints=[],uv=[]
  const rows=36,cols=8
  const position=(j,i)=>3*(j*cols+i)
  for(let j=0;j<rows;j++){
    const z=154+j*1.89
    for(let i=0;i<cols;i++){
      const x=-49.46-i*1.044
      const y=.072+Math.min(1,j/3,(rows-1-j)/3)*i*(.38+.055*Math.sin(z*.21)+.03*rng())
      vertices.push(x,y,z)
      const f=.74+.32*rng()
      tints.push(f*1.28,f*.78,f*.46)
      uv.push(i*.38,z*.29)
      const a=j*cols+i
      if(i&&j)indices.push(a-cols-1,a-cols,a-1,a-cols,a,a-1)
    }
  }
  const g=new T.BufferGeometry()
  for(const [k,values,n] of [['position',vertices,3],['color',tints,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(values,n))
  g.setIndex(indices);g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,map:maps.grass,bumpMap:maps.grass,bumpScale:.06})
  const slope=new T.Mesh(g,mat)
  slope.name='清华路 · 林荫土坡';slope.receiveShadow=true;group.add(slope)
  group.parent.userData.bank={vertices,indices}
  for(let j=2;j<rows-1;j+=3){
    const i=j%2===0?5:2
    const v=position(j,i)
    tree(vertices[v],vertices[v+2],8.7+3.1*rng(),.97,vertices[v+1]-.045,j%3===0?1:2)
  }
}

// Planting visible from above the junction of the red path and the courtyard.
// Each pinnate frond is a bent midrib and two rows of tapered leaflets.
export function cycads({group,pillar,solid}){
  const p=[],rgb=[],idx=[],rng=random(1812)
  function blade(a,b,c,d,color){
    const k=p.length/3
    const t=new T.Color(color)
    for(const [j,v] of [a,b,c,d].entries()){
      p.push(...v);rgb.push(...t.clone().multiplyScalar([.45,.86,1.1,.92][j]).toArray())
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(const [x,z,s] of [[-147.45,-.68,1.21],[-141.45,-1.3,1.09],[-149.47,-3.1,.79],[-140.12,-6.3,1.16],[-147.16,-9.23,.88]]){
    pillar(x,0,z,.137,.89*s,0x66503b);solid(x,z,.32,.32,.89*s)
    for(let n=0;n<17;n++){
      const a=n*2.4,c=Math.cos(a),b=Math.sin(a),r=s*(1.17+rng()*.53),h=.71+1.72*n/17
      const at=(t,w=0,d=0)=>[x+c*r*t-b*w,s*(.87+t*(h-1)+.53*Math.sin(t*3.14))-d,z+b*r*t+c*w]
      const hue=[0x4a7d34,0x88b542,0x668f37,0x86ac40][n%4]
      for(let j=0;j<11;j++){
        const t=j/11,l=.2*s*Math.sin((.09+t*.83)*3.14)
        blade(at(t,-.014),at(t,.014),at(t+.091,.01),at(t+.091,-.01),0x9ca852)
        for(const k of [-1,1])blade(at(t),at(t+.05,k*l*.74,.062),at(t+.17,k*l,.119),at(t+.061,k*.01),hue)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  m.name='林间小道 · 苏铁';m.castShadow=m.receiveShadow=true;group.add(m)
}

// Flat, cut front and rough top of the stone at the garden entrance.
// The red paint is too worn to read reliably in the footage.
export function gardenStone({group,solid,maps}){
  const outline=[[-1.18,0],[-1.27,.56],[-1.25,1.19],[-1.1,1.27],[-.68,1.26],[-.1,1.44],[.29,1.47],[.67,1.39],[.99,1.01],[1.29,.38],[1.26,.03]]
  const geometry=new T.ExtrudeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y))),{
    depth:1.02,bevelSize:.085,bevelThickness:.126,bevelSegments:2,steps:2
  })
  geometry.translate(0,0,-.51)
  const {position:p,uv}=geometry.attributes
  const colors=[]
  const sandstone=new T.Color(0xe0b988),ochre=new T.Color(0x98483a)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const grain=Math.sin(x*14+Math.cos(y*9.2))*Math.sin(y*5-z)*.035
    p.setXYZ(i,x+Math.min(0,z)*(.22*y+.06)+grain,y-.081*z, z+.028*Math.sin(y*5.2)+grain)
    uv.setXY(i,x*.57+z*.3,y*.41+z*.22)
    const paint=z>.62&&Math.abs(x)<.7&&y>.38&&y<1.23?Math.max(0,Math.sin(x*19+y*2)*.51+Math.cos(y*23+x*4)*.35):0
    colors.push(...sandstone.clone().lerp(ochre,paint).multiplyScalar(1.25+grain+Math.sin(x*5-y*6)*.25).toArray())
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map:maps.stone,bumpMap:maps.grit,bumpScale:.036,vertexColors:true}))
  mesh.name='林间小道 · 题刻景石';mesh.position.set(-141.06,.036,1.92)
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  solid(-141.06,1.92,2.63,1.31,1.54)
}
