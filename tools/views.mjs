import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
export async function renderViews(p,out){
  for(let name of ['Gate','Bamboo','Aerial']){
  const data=await p.evaluate(name=>{
    let {go,scene,camera,game,action,renderer,s,drone,update}=demo
    renderer.setPixelRatio(1);renderer.setSize(3840,2160,false)
    const sun=scene.children.find(o=>o.isDirectionalLight)
    sun.shadow.mapSize.set(4096,4096)
    if(name==='Gate'){
      go(1);action('pov')
      s.pitch=.159
      game.teleport(1,-30)
      for(let i=0;i<30;i++)update(.02)
      camera.position.set(1,4.45,-30);camera.fov=53;camera.rotation.x=.078;camera.updateProjectionMatrix()
    }else if(name==='Aerial'){
      go(0);action('air')
      drone.set(-253,131,-82);let a=new camera.constructor();a.position.copy(drone);a.rotation.order='YXZ';a.lookAt(-95,6,59)
      s.yaw=a.rotation.y;s.pitch=a.rotation.x;s.fov=47
      update(.0167)
    }else{go(0);for(let i=0;i<20;i++)update(.0167)}
    renderer.render(scene,camera)
    return renderer.domElement.toDataURL('image/jpeg',.95)
  },name)
  writeFileSync(join(out,'4K-'+name+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
  console.log(name,data.length)
  }
}
