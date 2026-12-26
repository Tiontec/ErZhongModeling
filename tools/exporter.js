import * as T from 'three'
import {GLTFExporter} from '/node_modules/three/examples/jsm/exporters/GLTFExporter.js'
import {createWalker} from '/src/walker.js'
import {mergeGeometries} from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'

export async function exportScene(kind){
  const {scene,green,walker}=window.demo
  const exporter=new GLTFExporter()
  const out=new T.Scene()
  const cache=new Map()
  const materials=m=>{
    if(!cache.has(m)){
      const newmat=new T.MeshStandardMaterial({vertexColors:m.vertexColors,map:m.map||null,color:m.color||0xffffff,roughness:.78,alphaTest:m.alphaTest,side:m.side,transparent:m.transparent,opacity:m.opacity})
      cache.set(m,newmat)
    }
    return cache.get(m)
  }
  const clips=[]
  if(kind==='walker'){
    const {root,update}=await createWalker()
    out.add(root)
    const model=root.children[0]
    model.material=materials(model.material)
    for(const [name,speed,sec] of [['Idle',0,3],['Walk',1.85,1.6/1.85],['Run',4.7,2.76/4.7],['Jump',1.9,1.25]]){
      for(let i=0;i<90;i++)update(1/30,speed,true,0)
      let count=Math.ceil(sec*30),a=model.skeleton.bones.map(()=>({p:[],q:[]})),times=[]
      for(let i=0;i<=count;i++){
        const t=sec*i/count
        times.push(t)
        const j=name==='Jump'&&t>.1&&t<1.03
        update(sec/count,speed,!j,j?4.57-9.81*(t-.1):0)
        model.skeleton.bones.forEach((bone,k)=>{
          a[k].p.push(...bone.position.toArray());a[k].q.push(...bone.quaternion.toArray())
        })
      }
      const tracks=model.skeleton.bones.flatMap((bone,k)=>[
        new T.VectorKeyframeTrack(bone.name+'.position',times,a[k].p),
        new T.QuaternionKeyframeTrack(bone.name+'.quaternion',times,a[k].q)])
      clips.push(new T.AnimationClip(name,sec,tracks))
    }
  }else{
    // Stow both original equipment meshes in an optional Blender collection.
    for(const [i,name] of ['赤木 AK','银钢左轮'].entries()){
      const item=scene.getObjectByName(name).clone()
      item.visible=true
      item.position.set(i*.43,1,0)
      out.add(item)
    }
    window.demo.school.showAll()
    const lights=scene.getObjectByName('夜间灯晕')
    if(lights)lights.visible=false
    if(window.demo.arcade.group)window.demo.arcade.group.visible=false
    green.update(0,{position:new T.Vector3(999,999,999)})
    const matrix=new T.Matrix4(),col=new T.Color()
    scene.updateMatrixWorld(true)
    scene.traverseVisible(o=>{
      if(o.parent?.name==='校园生活')return
      if(!o.isMesh||o.isSkinnedMesh||['晴空','薄云与天光','树荫','脚下阴影'].includes(o.name)||o.parent===scene&&o.name===''||o.parent.geometry)return
      let g=o.geometry
      let m=materials(o.material)
      if(o.isInstancedMesh){
        if(!o.count)return
        const instances=[]
        for(let j=0;j<o.count;j++){
          o.getMatrixAt(j,matrix)
          const v=g.clone().applyMatrix4(matrix)
          if(o.instanceColor){
            o.getColorAt(j,col)
            const cs=new Float32Array(v.attributes.position.count*3)
            for(let k=0;k<cs.length;k+=3)col.toArray(cs,k)
            v.setAttribute('color',new T.BufferAttribute(cs,3))
          }
          instances.push(v)
        }
        g=mergeGeometries(instances);m.vertexColors=true
      }
      if(g.attributes.finish)g.deleteAttribute('finish')
      if(g.attributes.color){
        const a=g.attributes.color
        let gain=1
        for(let k=0;k<a.array.length;k++)gain=Math.max(gain,a.array[k])
        if(gain>1){
          for(let k=0;k<a.array.length;k++)a.array[k]/=gain
          const old=m;m=new T.MeshStandardMaterial({map:old.map,vertexColors:true,alphaTest:old.alphaTest,side:old.side,roughness:.83})
          if(m.map){
            const can=document.createElement('canvas'),im=m.map.image
            can.width=im.width;can.height=im.height
            const c=can.getContext('2d');c.filter='brightness('+Math.sqrt(gain)+')';c.drawImage(im,0,0)
            const t=new T.CanvasTexture(can);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;m.map=t
          }
        }
      }
      const mesh=new T.Mesh(g,m)
      mesh.name=o.name||o.parent?.name||'校园'
      mesh.applyMatrix4(o.matrixWorld);out.add(mesh)
    })
  }
  out.updateMatrixWorld(true)
  const glb=await exporter.parseAsync(out,{binary:true,animations:clips,maxTextureSize:2560})
  window.bytes=new Uint8Array(glb)
  return window.bytes.length
}
