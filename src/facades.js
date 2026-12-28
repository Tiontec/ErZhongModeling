import * as T from 'three'

// Solid, rectangular walls are useful occluders. In eye space each side of
// a wall bounds a half-space through the eye. Reject a box only when its
// *whole* projected extent is inside all four edges and behind the wall.
// No depth readback or occlusion query stalls on mobile GPUs.
const axes=['x','y','z']
export function wallMask(){
  const walls=[],selected=[],eye=new T.Vector3()
  function add(box,axis,sign){
    const a=axes[axis],u=axes[(axis+1)%3],v=axes[(axis+2)%3]
    const w=box.max[u]-box.min[u],h=box.max[v]-box.min[v]
    if(Math.min(w,h)<3||w*h<68)return
    walls.push({a,u,v,sign,box,center:box.getCenter(new T.Vector3()),area:w*h})
  }
  function update(position,frustum){
    eye.copy(position)
    selected.length=0
    for(const wall of walls){
      const {center,a,u,v,sign,box}=wall
      const d=(eye[a]-center[a])*sign
      if(d<.2||!frustum.intersectsBox(box))continue
      wall.score=wall.area/Math.max(1,eye.distanceToSquared(center))
      if(wall.score<.003)continue
      wall.lo=(box.min[u]+.07-eye[u])/d
      wall.hi=(box.max[u]-.07-eye[u])/d
      wall.bot=(box.min[v]+.07-eye[v])/d
      wall.top=(box.max[v]-.07-eye[v])/d
      wall.d=d
      selected.push(wall)
    }
    selected.sort((a,b)=>b.score-a.score)
    if(selected.length>10)selected.length=10
  }
  function hides(box){
    const {min,max}=box
    for(let i=0;i<selected.length;i++){
      const {a,u,v,sign,d,lo,hi,bot,top}=selected[i]
      const near=sign>0?eye[a]-max[a]:min[a]-eye[a]
      if(near<=d+.06)continue
      const far=near+max[a]-min[a]
      if(min[u]-eye[u]>lo*(lo>0?far:near)&&max[u]-eye[u]<hi*(hi>0?near:far)&&
        min[v]-eye[v]>bot*(bot>0?far:near)&&max[v]-eye[v]<top*(top>0?near:far))return true
    }
    return false
  }
  return {add,update,hides}
}

// The architecture builder emits indexed quads, each with four independent
// vertices. Keep the source intact for Blender. A second index buffer selects
// front-facing visible cells for the camera and back-facing cells for sunlight.
// Both passes share the original vertex buffers. Keep the source triangle
// order so coincident paint, grille and lettering layers render consistently.
export function facadeStreams(scene,mask){
  const group=scene.getObjectByName('校园建筑')
  const batches=[],points=Array.from({length:4},()=>new T.Vector3())
  const normal=new T.Vector3(),delta=new T.Vector3(),bounds=new T.Box3(),center=new T.Vector3()
  group.updateWorldMatrix(true,true)
  for(const mesh of group.children){
    const source=mesh.geometry
    if(!source?.index||source.index.count<1200||mesh.material.side!==T.FrontSide)continue
    const attr=source.attributes,index=source.index.array,n=index.length
    if(n%6||n*2!==attr.position.count*3)continue
    const clusters=[],lookup=new Map(),ids=new Uint16Array(n/6)
    for(let i=0;i<n;i+=6){
      bounds.makeEmpty()
      for(let k=0;k<4;k++){
        const p=points[k].fromBufferAttribute(attr.position,index[i+(k===3?5:k)]).applyMatrix4(mesh.matrixWorld)
        bounds.expandByPoint(p)
      }
      const [a,b,c]=points
      normal.subVectors(b,a).cross(delta.subVectors(c,a)).normalize()
      const axis=axes.findIndex(key=>Math.abs(normal[key])>.99999999&&bounds.max[key]-bounds.min[key]<.00001)
      const key=axes[axis],sign=axis<0?0:Math.sign(normal[key])
      bounds.getCenter(center)
      if(axis>=0&&attr.finish.getX(index[i])===1){
        // Only true rectangles, never diagonal cuts, railings or alpha masks.
        const u=axes[(axis+1)%3],v=axes[(axis+2)%3]
        if(points.every(p=>(p[u]-bounds.min[u]<1e-5||bounds.max[u]-p[u]<1e-5)&&
            (p[v]-bounds.min[v]<1e-5||bounds.max[v]-p[v]<1e-5))&&
            Math.abs(a[u]-c[u])>3&&Math.abs(a[v]-c[v])>3)mask.add(bounds.clone(),axis,sign)
      }
      const tile=[Math.floor(center.x/12),Math.floor(center.y/8),Math.floor(center.z/12),key,sign].join()
      let cluster=lookup.get(tile)
      if(!cluster){
        cluster={bounds:new T.Box3(),key,sign,id:clusters.length,main:false,shadow:false}
        clusters.push(cluster);lookup.set(tile,cluster)
      }
      cluster.bounds.union(bounds)
      ids[i/6]=cluster.id
    }
    const active=new T.BufferGeometry()
    for(const [key,attribute] of Object.entries(attr))active.setAttribute(key,attribute)
    const buffer=new T.BufferAttribute(new index.constructor(n*2),1).setUsage(T.DynamicDrawUsage)
    active.setIndex(buffer)
    if(!source.boundingSphere)source.computeBoundingSphere()
    if(!source.boundingBox)source.computeBoundingBox()
    active.boundingSphere=source.boundingSphere.clone()
    active.boundingBox=source.boundingBox.clone()
    const extent=source.boundingBox.clone().applyMatrix4(mesh.matrixWorld)
    let visibleCount=0,shadowCount=0,lastView=-1
    mesh.onBeforeShadow=()=>active.setDrawRange(n,shadowCount)
    mesh.onAfterShadow=()=>active.setDrawRange(0,visibleCount)
    function select(which,start){
      let length=0
      for(let i=0;i<ids.length;i++){
        if(!clusters[ids[i]][which])continue
        const o=i*6,t=start+length
        for(let k=0;k<6;k++)buffer.array[t+k]=index[o+k]
        length+=6
      }
      if(length)buffer.addUpdateRange(start,length)
      return length
    }
    batches.push({
      draw(view,eye,light,drift,revision){
        if(!mesh.visible)return
        const receive=view.intersectsBox(extent)&&!mask.hides(extent)
        const cast=!!light&&mesh.castShadow&&light.intersectsBox(extent)
        if(!receive&&!cast){mesh.visible=false;this.skipped=true;return}
        const recheck=revision!==lastView
        lastView=revision
        let cameraChanged=false,sunChanged=false
        for(const cell of clusters){
          const {bounds,key,sign}=cell
          if(recheck){
            const main=receive&&(!sign||(sign>0?eye[key]>=bounds.min[key]-.001:eye[key]<=bounds.max[key]+.001))&&
              view.intersectsBox(bounds)&&!mask.hides(bounds)
            if(main!==cell.main){cell.main=main;cameraChanged=true}
          }
          if(!cast)continue
          const shadow=(!sign||sign*drift[key]>=-.0001)&&light.intersectsBox(bounds)
          if(shadow!==cell.shadow){cell.shadow=shadow;sunChanged=true}
        }
        if(cameraChanged||sunChanged){
          buffer.clearUpdateRanges()
          if(cameraChanged)visibleCount=select('main',0)
          if(sunChanged)shadowCount=select('shadow',n)
          buffer.needsUpdate=true
        }
        active.setDrawRange(0,visibleCount)
        mesh.geometry=active
      },
      restore(){
        mesh.geometry=source
        if(this.skipped){mesh.visible=true;this.skipped=false}
      }
    })
  }
  const drift=new T.Vector3()
  return {
    draw(view,eye,light,sun,revision){
      drift.subVectors(sun.target.position,sun.position).normalize()
      for(const batch of batches)batch.draw(view,eye,light,drift,revision)
    },
    restore(){for(const batch of batches)batch.restore()}
  }
}
