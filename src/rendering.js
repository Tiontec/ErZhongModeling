import * as T from 'three'

// Three r180's PCFSoft weights along one axis are [1-f,1,1,f]/3.
// Combine adjacent taps with hardware linear depth comparisons. This preserves
// the same 4×4 footprint (including fractional texels) using four fetches.
const chunk=T.ShaderChunk.shadowmap_pars_fragment
const soft='#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'
const start=chunk.indexOf(soft),end=chunk.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',start)
const filtered=`#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF_SOFT)
uniform highp sampler2DShadow campusDepth;
#endif
`+chunk.slice(0,start)+soft+`
  vec2 p = shadowCoord.xy * shadowMapSize + 0.5;
  vec2 f = fract(p);
  vec2 a = 2.0 - f, b = 1.0 + f;
  vec2 base = floor(p) - 0.5;
  vec2 lo = (base - 1.0 + 1.0 / a) / shadowMapSize;
  vec2 hi = (base + 1.0 + f / b) / shadowMapSize;
  shadow = (
    a.x*a.y * texture(campusDepth,vec3(lo,shadowCoord.z)) +
    b.x*a.y * texture(campusDepth,vec3(hi.x,lo.y,shadowCoord.z)) +
    a.x*b.y * texture(campusDepth,vec3(lo.x,hi.y,shadowCoord.z)) +
    b.x*b.y * texture(campusDepth,vec3(hi,shadowCoord.z))
  ) / 9.0;
`+chunk.slice(end)

// The scene uses one directional shadow. Keep the usual packed colour
// attachment for unmodified shaders, and a depth texture for the fast path.
export function softShadows(scene,sun){
  if(start<0||end<0)return ()=>{}
  const depth={value:null},materials=new Set()
  scene.traverse(o=>{if(o.material?.isMaterial)materials.add(o.material)})
  for(const m of materials){
    const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-campus-depth'
    m.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',filtered)
      shader.uniforms.campusDepth=depth
    }
  }
  return high=>{
    const shadow=sun.shadow
    if(!high){depth.value=null;return}
    if(!shadow.map?.depthTexture){
      shadow.map?.dispose()
      const {x,y}=shadow.mapSize
      const texture=new T.DepthTexture(x,y,T.UnsignedIntType)
      texture.compareFunction=T.LessEqualCompare
      texture.minFilter=texture.magFilter=T.LinearFilter
      shadow.map=new T.WebGLRenderTarget(x,y,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:texture})
    }
    depth.value=shadow.map.depthTexture
  }
}

// Project the caster down to below the lowest terrain receiver (-1 m).
// If its entire sweep stays outside one view plane, its shadow cannot be
// visible. The margin covers normal bias, wind and the PCF filter footprint.
function receiverTest(view,sun){
  const drift=new T.Vector3(),edge=new T.Vector3(),reach=new Float64Array(6)
  let pad=0
  return {
    update(){
      drift.subVectors(sun.target.position,sun.position)
      drift.divideScalar(-drift.y)
      for(let i=0;i<6;i++)reach[i]=Math.max(0,view.planes[i].normal.dot(drift))
      pad=(.25+6*sun.shadow.camera.right/sun.shadow.mapSize.x)*drift.length()
    },
    intersectsBox(box){
      if(!sun.shadow.getFrustum().intersectsBox(box))return false
      const h=Math.max(0,box.max.y+2)
      for(let i=0;i<6;i++){
        const plane=view.planes[i],n=plane.normal
        edge.x=n.x>0?box.max.x:box.min.x
        edge.y=n.y>0?box.max.y:box.min.y
        edge.z=n.z>0?box.max.z:box.min.z
        if(plane.distanceToPoint(edge)+h*reach[i]<-pad)return false
      }
      return true
    }
  }
}

// Source meshes stay intact for the Blender exporter. Render only instances
// that intersect each pass, including off-camera objects casting shadows.
// Bounds are computed once per layout change, never per vertex per frame.
export function cullInstances(scene,sun){
  const view=new T.Frustum(),vp=new T.Matrix4(),matrix=new T.Matrix4()
  const mountains=mountainView(scene.getObjectByName('远山'))
  const receivers=receiverTest(view,sun),casters=[],skipped=[],box=new T.Box3()
  const groups=new Map(),proxies=new T.Group()
  // Freeze only the stationary parts of the map. Doors and water animate
  // through instance buffers and uniforms without changing these transforms.
  scene.updateMatrixWorld(true)
  scene.matrixAutoUpdate=false
  for(const name of ['校园建筑','校园景观','道路、广场、运动场','教学楼 · 开放区域']){
    scene.getObjectByName(name)?.traverse(o=>{o.matrixAutoUpdate=false})
  }
  proxies.name='可见景物'
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh){
      if(mesh.isMesh&&mesh.castShadow){
        if(!mesh.isSkinnedMesh&&!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
        casters.push(mesh)
      }
      return
    }
    const tree=mesh.name==='树干'||mesh.name==='树冠'
    if(!tree&&!(mesh.parent.name==='校园景观'&&['block','ball','ring','pole'].includes(mesh.name)))return
    if(!groups.has(mesh.geometry))groups.set(mesh.geometry,[])
    groups.get(mesh.geometry).push(mesh)
  })
  const batches=[]
  for(const [geometry,meshes] of groups){
    const src=meshes[0],capacity=meshes.reduce((n,m)=>n+m.instanceMatrix.count,0)
    geometry.computeBoundingBox()
    function stream(shadow){
      const dst=new T.InstancedMesh(geometry,src.material,capacity)
      dst.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if(src.instanceColor)dst.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage)
      dst.name=src.name
      dst.frustumCulled=false
      dst.castShadow=shadow;dst.receiveShadow=!shadow
      dst.renderOrder=src.renderOrder
      proxies.add(dst)
      let count=0,dirty=false
      const previous=new Array(capacity)
      if(shadow){
        // No colour draw for the shadow-only stream.
        dst.onBeforeShadow=()=>{dst.count=count}
        dst.onAfterShadow=()=>{dst.count=0}
      }
      return {
        begin(){count=0;dirty=false},
        add(item){
          const i=count++
          if(previous[i]===item)return
          previous[i]=item;dirty=true
          const {mesh,index}=item
          const data=mesh.instanceMatrix.array
          for(let j=0;j<16;j++)dst.instanceMatrix.array[i*16+j]=data[index*16+j]
          if(dst.instanceColor)for(let j=0;j<3;j++)dst.instanceColor.array[i*3+j]=mesh.instanceColor.array[index*3+j]
        },
        finish(){
          dst.visible=count>0
          dst.count=shadow?0:count
          if(dirty){
            dst.instanceMatrix.needsUpdate=true
            if(dst.instanceColor)dst.instanceColor.needsUpdate=true
          }
        }
      }
    }
    const main=stream(false),shadow=src.castShadow?stream(true):null
    const sources=meshes.map(mesh=>({mesh,version:-1,items:[],bounds:new T.Box3()}))
    batches.push((light)=>{
      main.begin();shadow?.begin()
      for(const source of sources){
        const {mesh,items,bounds}=source
        source.visible=mesh.visible
        if(!mesh.visible)continue
        mesh.visible=false
        if(source.version!==mesh.instanceMatrix.version){
          source.version=mesh.instanceMatrix.version
          items.length=0;bounds.makeEmpty()
          for(let index=0;index<mesh.count;index++){
            mesh.getMatrixAt(index,matrix)
            const box=geometry.boundingBox.clone().applyMatrix4(matrix)
            if(mesh.name==='树冠')box.expandByScalar(.2) // wind displacement
            bounds.union(box)
            items.push({box,index,mesh})
          }
        }
        const see=view.intersectsBox(bounds)
        const cast=shadow&&light&&light.intersectsBox(bounds)
        if(see||cast)for(const item of items){
          if(see&&view.intersectsBox(item.box))main.add(item)
          if(cast&&light.intersectsBox(item.box))shadow.add(item)
        }
      }
      main.finish();shadow?.finish()
    })
    batches.at(-1).restore=()=>{for(const source of sources)source.mesh.visible=source.visible}
  }
  proxies.visible=false
  scene.add(proxies)
  scene.onBeforeRender=(renderer,_,camera)=>{
    view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    mountains(view)
    const shadows=renderer.shadowMap
    const cast=shadows.enabled&&(shadows.autoUpdate||shadows.needsUpdate)
    if(cast){
      sun.shadow.updateMatrices(sun)
      receivers.update()
      for(const obj of casters){
        if(!obj.visible||!obj.castShadow||!obj.parent?.visible)continue
        if(obj.isSkinnedMesh)obj.boundingSphere.getBoundingBox(box)
        else box.copy(obj.geometry.boundingBox)
        box.applyMatrix4(obj.matrixWorld)
        if(!receivers.intersectsBox(box)){
          obj.castShadow=false
          skipped.push(obj)
        }
      }
    }
    proxies.visible=true
    for(const batch of batches)batch(cast?receivers:null)
  }
  scene.onAfterRender=()=>{
    mountains(null)
    proxies.visible=false
    for(const batch of batches)batch.restore()
    for(const obj of skipped)obj.castShadow=true
    skipped.length=0
  }
}

// Cull the distant terrain in patches while retaining the original vertices,
// normals and one draw call. Never edit the source geometry used for export.
function mountainView(mesh){
  const source=mesh.geometry,positions=source.attributes.position,indices=source.index.array
  const tiles=new Map(),v=new T.Vector3()
  for(let i=0;i<indices.length;i+=3){
    v.fromBufferAttribute(positions,indices[i])
    const key=Math.floor(v.x/148)+':'+Math.floor(v.z/148)
    if(!tiles.has(key))tiles.set(key,{bounds:new T.Box3(),indices:[],visible:false})
    const tile=tiles.get(key)
    for(let j=0;j<3;j++){
      const index=indices[i+j]
      tile.indices.push(index)
      tile.bounds.expandByPoint(v.fromBufferAttribute(positions,index))
    }
  }
  const active=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(source.attributes))active.setAttribute(name,attribute)
  const index=new T.BufferAttribute(new indices.constructor(indices.length),1).setUsage(T.DynamicDrawUsage)
  active.setIndex(index)
  active.setDrawRange(0,0)
  return view=>{
    mesh.geometry=view?active:source
    if(!view)return
    let dirty=false
    for(const tile of tiles.values()){
      const visible=view.intersectsBox(tile.bounds)
      if(visible!==tile.visible)dirty=true
      tile.visible=visible
    }
    if(!dirty)return
    let size=0
    for(const tile of tiles.values())if(tile.visible){
      index.array.set(tile.indices,size)
      size+=tile.indices.length
    }
    index.clearUpdateRanges()
    if(size)index.addUpdateRange(0,size)
    index.needsUpdate=true
    active.setDrawRange(0,size)
  }
}
