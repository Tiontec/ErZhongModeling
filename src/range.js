import * as T from 'three'

// Distances are in world metres. Keep the full map as the starting point
// regardless of GPU, device pixel ratio or previous quality choices.
const radii=[55,90,145,225,360,Infinity]

export function createRenderRange(camera,renderer,anchor){
  const input=document.getElementById('renderRange'),label=document.getElementById('rangeValue')
  const far=camera.far,center=new T.Vector3()
  const fade={value:new T.Vector4(0,0,0,0)}
  let requested,limit,aerial=false
  function update(flying){
    aerial=flying
    // Give the drone a widening footprint as it climbs, even at 210 m.
    limit=flying?Math.max(requested,camera.position.y*2.1):requested
    // Allow for the orbit camera and the approach to the car. Most meshes
    // are already rejected by the spherical test before reaching the GPU.
    const next=Math.min(far,Math.ceil(limit)+16)
    if(camera.far!==next){
      camera.far=next
      camera.updateProjectionMatrix()
    }
  }
  function select(){
    requested=radii[input.valueAsNumber]
    label.textContent=Number.isFinite(requested)?requested+' 米':'全图'
    input.setAttribute('aria-valuetext',label.textContent)
    renderer.shadowMap.needsUpdate=true
    update(aerial)
  }
  input.value=input.max
  input.oninput=select
  select()
  return {
    update,
    get full(){return !Number.isFinite(limit)},
    begin(){
      if(!Number.isFinite(limit)){fade.value.w=0;return}
      center.copy(anchor())
      fade.value.set(center.x,center.y,center.z,1).applyMatrix4(camera.matrixWorldInverse)
      fade.value.w=1/limit
    },
    intersects(box){
      if(!Number.isFinite(limit))return true
      const {min,max}=box
      const dx=Math.max(min.x-center.x,0,center.x-max.x)
      const dy=Math.max(min.y-center.y,0,center.y-max.y)
      const dz=Math.max(min.z-center.z,0,center.z-max.z)
      return dx*dx+dy*dy+dz*dz<=limit*limit
    },
    // Fade the last part of the radius to the current horizon colour. Use
    // actual fragment positions so long paving strips do not pop in and out.
    // Reuse lit materials' view-space varying. No shader rebuild on a drag.
    shader(shader,additive){
      if(!shader.fragmentShader.includes('#include <fog_fragment>'))return
      shader.uniforms.rangeFade=fade
      let varying=''
      // Lambert and Phong declare the fragment varying in a lighting chunk.
      if(!shader.vertexShader.includes('varying vec3 vViewPosition;')){
        varying='varying vec3 vViewPosition;\n'
        shader.vertexShader=varying+shader.vertexShader.replace('#include <fog_vertex>',
          '#include <fog_vertex>\nvViewPosition=-mvPosition.xyz;')
      }
      shader.fragmentShader=varying+'uniform vec4 rangeFade;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
        #include <fog_fragment>
        #ifdef USE_FOG
          if(rangeFade.w>0.){
            vec3 delta=(vViewPosition+rangeFade.xyz)*rangeFade.w;
            float fadeAway=smoothstep(.50,.99,dot(delta,delta));
            ${additive?'gl_FragColor.a*=1.-fadeAway;':'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fadeAway);'}
          }
        #endif`)
    }
  }
}
