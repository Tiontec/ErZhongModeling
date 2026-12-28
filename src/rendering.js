import * as T from 'three'
import {facadeStreams,wallMask} from './facades.js'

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

// The scene uses one directional shadow. On high every receiver, including
// the lazily added basketball, samples the depth attachment directly. Keep
// only an R8 placeholder for Three's colour slot (27 MiB saved at 3072²).
export function softShadows(scene,sun,range){
  const fast=start>=0&&end>start
  const depth={value:null},materials=new WeakSet(),depthPass=new Map()
  function prepare(o){
    const m=o.material
    if(!m?.isMaterial||materials.has(m))return
    materials.add(m)
    const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
    const additive=m.blending===T.AdditiveBlending
    m.customProgramCacheKey=()=>key+'-campus-depth-'+additive
    m.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      range.shader(shader,additive)
      if(!fast)return
      shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',filtered)
      shader.uniforms.campusDepth=depth
    }
  }
  // Three assigns the caster map and alpha cutoff before every draw.
  // Keep a separate depth material for each cutout texture as Three does
  // for its standard shadow pass. Opaque objects share one material.
  function configureCaster(o){
    if(!o.castShadow||!o.isMesh)return
    if(!depth.value){o.customDepthMaterial=undefined;return}
    const key=o.material.alphaTest>0?o.material:null
    if(!depthPass.has(key))depthPass.set(key,new T.MeshDepthMaterial({colorWrite:false}))
    o.customDepthMaterial=depthPass.get(key)
  }
  scene.traverse(prepare)
  scene.addEventListener('childadded',({child})=>child.traverse(o=>{
    prepare(o)
    configureCaster(o)
  }))
  return high=>{
    const shadow=sun.shadow
    if(!high&&shadow.map?.depthTexture){
      shadow.map.dispose()
      shadow.map=null
    }
    if(high&&fast&&!shadow.map?.depthTexture){
      shadow.map?.dispose()
      const {x,y}=shadow.mapSize
      const texture=new T.DepthTexture(x,y,T.UnsignedIntType)
      texture.compareFunction=T.LessEqualCompare
      texture.minFilter=texture.magFilter=T.LinearFilter
      shadow.map=new T.WebGLRenderTarget(x,y,{format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:texture})
    }
    depth.value=high&&fast?shadow.map.depthTexture:null
    scene.traverse(configureCaster)
  }
}

// Project the caster down to below the garage ramp (-3.12 m).
// If its entire sweep stays outside one view plane, its shadow cannot be
// visible. The margin covers normal bias, wind and the PCF filter footprint.
function receiverTest(view,sun,mask){
  const sweep=new T.Box3(),offset=new T.Vector3()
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
      const h=Math.max(0,box.max.y+3.5)
      for(let i=0;i<6;i++){
        const plane=view.planes[i],n=plane.normal
        edge.x=n.x>0?box.max.x:box.min.x
        edge.y=n.y>0?box.max.y:box.min.y
        edge.z=n.z>0?box.max.z:box.min.z
        if(plane.distanceToPoint(edge)+h*reach[i]<-pad)return false
      }
      // A wall blocking the entire light path also hides the projected
      // shadow. Include the filter footprint and low-angle sun displacement.
      offset.copy(drift).multiplyScalar(h)
      sweep.copy(box).translate(offset).union(box).expandByScalar(pad)
      return view.intersectsBox(sweep)&&!mask.hides(sweep)
    }
  }
}

// Source meshes stay intact for the Blender exporter. Render only instances
// that intersect each pass, including off-camera objects casting shadows.
// Bounds are computed once per layout change, never per vertex per frame.
export function cullInstances(scene,sun,range){
  const frustum=new T.Frustum(),vp=new T.Matrix4(),matrix=new T.Matrix4()
  const view={
    planes:frustum.planes,
    intersectsBox:box=>range.intersects(box)&&frustum.intersectsBox(box)
  }
  const mountains=mountainView(scene.getObjectByName('远山'))
  const mask=wallMask(),receivers=receiverTest(view,sun,mask),casters=[],skipped=[],box=new T.Box3()
  const groups=new Map(),proxies=new T.Group(),fixed=[],hidden=[]
  const lastView=new T.Matrix4()
  let revision=0
  // Freeze only the stationary parts of the map. Doors and water animate
  // through instance buffers and uniforms without changing these transforms.
  scene.updateMatrixWorld(true)
  scene.matrixAutoUpdate=false
  for(const name of ['校园建筑','校园景观','道路、广场、运动场','教学楼 · 开放区域']){
    scene.getObjectByName(name)?.traverse(o=>{o.matrixAutoUpdate=false})
  }
  // Keep the exact per-site transforms, UVs and materials. Matching court
  // markings and crossings never overlap one another. Send each repeated
  // marking texture and the off-campus tower facades in one instanced draw.
  const repeats=new Map()
  proxies.name='可见景物'
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh){
      if(!mesh.isMesh)return
      const parent=mesh.parent.name,g=mesh.geometry
      const marking=parent==='道路、广场、运动场'&&mesh.material.transparent&&g.type==='PlaneGeometry'
      const tower=parent==='校园景观'&&g.type==='BoxGeometry'&&mesh.material.map&&!mesh.castShadow
      if(marking||tower){
        const key=mesh.material.map
        if(!repeats.has(key))repeats.set(key,[])
        repeats.get(key).push(mesh)
      }else if(parent==='道路、广场、运动场'||parent==='校园景观'&&mesh.name!=='远山'||parent==='教学楼 · 开放区域'||
        mesh.name==='绿篱'||mesh.name==='竹叶'||mesh.name==='竹竿'||mesh.name.startsWith('教学楼')&&mesh.parent.isGroup&&parent!=='校园建筑'){
        if(!g.boundingBox)g.computeBoundingBox()
        const box=g.boundingBox.clone().applyMatrix4(mesh.matrixWorld)
        // Include the full wind amplitude of hedge sprays and bamboo.
        if(mesh.name==='绿篱'||mesh.name==='竹叶')box.expandByScalar(.1)
        fixed.push({mesh,box})
      }
      if(mesh.castShadow){
        if(!mesh.isSkinnedMesh&&!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
        casters.push(mesh)
      }
      return
    }
    const tree=mesh.name==='树干'||mesh.name==='树冠'
    const door=mesh.name.endsWith(' · 木门')||mesh.name.endsWith(' · 推拉窗')
    const ground=mesh.name==='树荫'||mesh.name==='德洋楼后巷 · 菜地'
    if(!tree&&!door&&!ground&&mesh.parent.name!=='夜间灯晕'&&!(mesh.parent.name==='校园景观'&&['block','ball','ring','pole'].includes(mesh.name)))return
    if(!groups.has(mesh.geometry))groups.set(mesh.geometry,[])
    groups.get(mesh.geometry).push(mesh)
  })
  const walls=facadeStreams(scene,mask)
  const batches=[]
  for(const meshes of repeats.values()){
    if(meshes.length<2)continue
    const first=meshes[0],size=new T.Vector3()
    const unit=first.geometry.type==='PlaneGeometry'?new T.PlaneGeometry():new T.BoxGeometry()
    const proxy=new T.InstancedMesh(unit,first.material,meshes.length)
    proxy.instanceMatrix.setUsage(T.DynamicDrawUsage)
    proxy.frustumCulled=false
    proxy.receiveShadow=first.receiveShadow
    proxy.renderOrder=first.renderOrder
    proxy.name=first.name||'校园街景'
    proxies.add(proxy)
    const entries=meshes.map(mesh=>{
      const g=mesh.geometry
      g.computeBoundingBox()
      const dims=g.boundingBox.getSize(size)
      if(!dims.z)dims.z=1
      return {mesh,box:g.boundingBox.clone().applyMatrix4(mesh.matrixWorld),transform:mesh.matrixWorld.clone().scale(dims)}
    })
    const previous=[]
    batches.push(()=>{
      let count=0,changed=false
      for(const entry of entries){
        const {mesh,box,transform}=entry
        entry.visible=mesh.visible
        if(!mesh.visible)continue
        mesh.visible=false
        if(!view.intersectsBox(box)||mask.hides(box))continue
        if(previous[count]!==entry){
          previous[count]=entry
          proxy.setMatrixAt(count,transform)
          changed=true
        }
        count++
      }
      proxy.count=count;proxy.visible=count>0
      if(changed)proxy.instanceMatrix.needsUpdate=true
    })
    batches.at(-1).restore=()=>{for(const entry of entries)entry.mesh.visible=entry.visible}
  }
  for(const [geometry,meshes] of groups){
    const src=meshes[0],capacity=meshes.reduce((n,m)=>n+m.instanceMatrix.count,0)
    geometry.computeBoundingBox()
    function stream(shadow){
      const dst=new T.InstancedMesh(geometry,src.material,capacity)
      dst.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if(src.instanceColor)dst.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage)
      dst.name=src.name
      dst.frustumCulled=false
      dst.castShadow=shadow;dst.receiveShadow=!shadow&&src.receiveShadow
      dst.renderOrder=src.renderOrder
      proxies.add(dst)
      let count=0,first=capacity,last=0
      const previous=new Array(capacity),uploaded=new Float64Array(capacity)
      function dirty(attr,stride){
        // A culled pass can leave a pending span. Merge it before drawing
        // again, without losing a changed slot or accumulating stale ranges.
        const pending=attr.updateRanges[0]
        const lo=pending?Math.min(first*stride,pending.start):first*stride
        const end=pending?Math.max(last*stride,pending.start+pending.count):last*stride
        attr.clearUpdateRanges()
        attr.addUpdateRange(lo,end-lo)
        attr.needsUpdate=true
      }
      if(shadow){
        // No colour draw for the shadow-only stream.
        dst.onBeforeShadow=()=>{dst.count=count}
        dst.onAfterShadow=()=>{dst.count=0}
      }
      return {
        begin(){count=0;first=capacity;last=0},
        add(item){
          const i=count++
          if(previous[i]===item&&uploaded[i]===item.version)return
          uploaded[i]=item.version
          previous[i]=item;first=Math.min(first,i);last=i+1
          const {mesh,index}=item
          const data=mesh.instanceMatrix.array
          for(let j=0;j<16;j++)dst.instanceMatrix.array[i*16+j]=data[index*16+j]
          if(dst.instanceColor)for(let j=0;j<3;j++)dst.instanceColor.array[i*3+j]=mesh.instanceColor.array[index*3+j]
        },
        finish(){
          dst.visible=count>0
          dst.count=shadow?0:count
          // Only upload the span that changed. A small camera movement
          // should not upload the entire campus-side instance capacity.
          if(first<last){
            dirty(dst.instanceMatrix,16)
            if(dst.instanceColor)dirty(dst.instanceColor,3)
          }
        }
      }
    }
    const main=stream(false),shadow=src.castShadow?stream(true):null
    // Neighbouring instances (fence sections, lamp parts, door leaves) are
    // emitted together. Keep original order for equal-depth and transparent
    // surfaces, rejecting entire runs before the more costly per-item tests.
    const sources=meshes.map(mesh=>({mesh,version:-1,runs:[],active:0,bounds:new T.Box3()}))
    batches.push((light)=>{
      main.begin();shadow?.begin()
      for(const source of sources){
        const {mesh,runs,bounds}=source
        source.visible=mesh.visible
        if(!mesh.visible||!mesh.parent.visible)continue
        mesh.visible=false
        if(source.version!==mesh.instanceMatrix.version){
          source.version=mesh.instanceMatrix.version
          bounds.makeEmpty()
          // Reuse boxes across LOD changes. A slot can refer to a completely
          // different tree after a move, even when its item object is reused.
          source.active=Math.ceil(mesh.count/24)
          for(let i=0;i<source.active;i++){
            const run=runs[i]??={items:[],bounds:new T.Box3()}
            run.bounds.makeEmpty()
            run.revision=-1
            run.count=Math.min(24,mesh.count-24*i)
            for(let j=0;j<run.count;j++){
              const index=24*i+j
              const item=run.items[j]??={box:new T.Box3(),index,mesh}
              mesh.getMatrixAt(index,matrix)
              item.version=source.version
              const box=item.box.copy(geometry.boundingBox).applyMatrix4(matrix)
              if(mesh.name==='树冠')box.expandByScalar(.2)
              if(mesh.name==='灯晕'){
                // The glow faces the camera and moves 27 cm toward it.
                box.min.setFromMatrixPosition(matrix).addScalar(-2.5)
                box.max.setFromMatrixPosition(matrix).addScalar(2.5)
              }
              run.bounds.union(box)
            }
            bounds.union(run.bounds)
          }
        }
        const see=view.intersectsBox(bounds)&&!mask.hides(bounds)
        const cast=shadow&&light&&light.intersectsBox(bounds)
        if(see||cast)for(let i=0;i<source.active;i++){
          const run=runs[i]
          if(see&&run.revision!==revision){
            run.revision=revision
            run.visible=view.intersectsBox(run.bounds)&&!mask.hides(run.bounds)
            if(run.visible)for(let j=0;j<run.count;j++){
              const item=run.items[j]
              item.visible=view.intersectsBox(item.box)&&!mask.hides(item.box)
            }
          }
          const draw=see&&run.visible,project=cast&&light.intersectsBox(run.bounds)
          if(draw||project)for(let j=0;j<run.count;j++){
            const item=run.items[j]
            if(draw&&item.visible)main.add(item)
            if(project&&light.intersectsBox(item.box))shadow.add(item)
          }
        }
      }
      main.finish();shadow?.finish()
    })
    batches.at(-1).restore=()=>{for(const source of sources)source.mesh.visible=source.visible}
  }
  proxies.visible=false
  scene.add(proxies)
  scene.onBeforeRender=(renderer,_,camera)=>{
    range.begin()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    // At full range the frustum and fixed walls alone determine visibility.
    // At shorter ranges the player's independent anchor can also move.
    // The sun, animated instance buffers and dynamic meshes always update.
    if(!range.full||!lastView.equals(vp)){
      revision++
      lastView.copy(vp)
      mask.update(camera.position,view)
    }
    const shadows=renderer.shadowMap
    const cast=shadows.enabled&&(shadows.autoUpdate||shadows.needsUpdate)
    mountains(view,mask)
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
          if((obj.isSkinnedMesh||obj.name.startsWith('Model 3 · '))&&
            (!view.intersectsBox(box)||mask.hides(box))){
            obj.visible=false
            hidden.push(obj)
          }
        }
      }
    }
    walls.draw(view,camera.position,cast?receivers:null,sun,revision)
    // Three defaults to a sphere. For a 53-metre gallery or a strip of
    // paving its radius can include several floors or even the whole
    // street. Keep off-screen objects when their shadows can still be seen.
    for(const {mesh,box} of fixed){
      if(!mesh.visible||!mesh.parent.visible||(cast&&mesh.castShadow))continue
      if(!view.intersectsBox(box)||mask.hides(box)){
        mesh.visible=false
        hidden.push(mesh)
      }
    }
    proxies.visible=true
    for(const batch of batches)batch(cast?receivers:null)
  }
  scene.onAfterRender=()=>{
    walls.restore()
    mountains(null)
    proxies.visible=false
    for(const batch of batches)batch.restore()
    for(const obj of skipped)obj.castShadow=true
    skipped.length=0
    for(const mesh of hidden)mesh.visible=true
    hidden.length=0
  }
}

// Cull the distant terrain in patches while retaining the original vertices,
// normals and one draw call. Never edit the source geometry used for export.
function mountainView(mesh){
  const source=mesh.geometry,positions=source.attributes.position,indices=source.index.array
  const tiles=new Map(),v=new T.Vector3()
  for(let i=0;i<indices.length;i+=3){
    v.fromBufferAttribute(positions,indices[i])
    const key=Math.floor(v.x/84)+':'+Math.floor(v.z/84)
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
  return (view,mask)=>{
    mesh.geometry=view?active:source
    if(!view)return
    let dirty=false
    for(const tile of tiles.values()){
      const visible=view.intersectsBox(tile.bounds)&&!mask.hides(tile.bounds)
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
