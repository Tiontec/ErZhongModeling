import * as T from 'three'
import {canvasMap} from './terrain.js'

// The lamps use two draw calls regardless of pole count. A raised glow and
// a second, wider pool of light fade together as the sun goes down.
export function pathLights(scene,sites,night){
  const root=new T.Group()
  root.name='夜间灯晕'
  scene.add(root)
  const mask=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [r,a] of [[0,1],[.1,.89],[.23,.4],[.55,.12],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const pixel={value:0}
  function layer(high){
    const mat=new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:high?0xffecbb:0xffd18d})
    // Circumscribe the gradient, retaining its UVs and the original extents.
    // Pad by two source texels or four screen pixels for mip filtering. For
    // grazing views bound a pixel on the ground using the furthest corner
    // and the angle of incidence. Small/distant lights regain the full quad.
    const plane=new T.CircleGeometry(1/Math.cos(Math.PI/8),8,Math.PI/8)
    if(high)plane.scale(1.7,1.7,1)
    else plane.scale(6,7,1).rotateX(-Math.PI/2)
    plane.computeBoundingBox()
    plane.boundingSphere=plane.boundingBox.getBoundingSphere(new T.Sphere())
    mat.customProgramCacheKey=()=>high?'lamp-halo':'lamp-pool'
    mat.onBeforeRender=renderer=>{pixel.value=2/renderer.domElement.height}
    mat.onBeforeCompile=s=>{
      s.uniforms.lampPixel=pixel
      s.vertexShader='uniform float lampPixel;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float footprint=lampPixel/projectionMatrix[1][1];
        ${high?`footprint*=abs(mvPosition.z)/1.7;`:`
          float reach=length(mvPosition.xyz)+9.22;
          float height=max(.001,abs(cameraPosition.y-instanceMatrix[3].y));
          footprint*=reach*reach/(6.*height);
        `}
        vec2 p=uv*2.-1.;
        float pad=max(2./64.,4.*footprint);
        p=mix(p,sign(p),min(1.,pad/(sqrt(2.)-1.)));
        vMapUv=p*.5+.5;
        ${high?`
          mvPosition.xy+=p*1.7;
          mvPosition.z+=.27;
        `:`
          mvPosition+=modelViewMatrix*vec4(p.x*6.,0.,-p.y*7.,0.);
        `}
        gl_Position=projectionMatrix*mvPosition;
      `)
    }
    const count=high?sites.reduce((total,p)=>total+(p.length===3?1:2),0):sites.length
    const mesh=new T.InstancedMesh(plane,mat,count)
    mesh.name=high?'灯晕':'光池'
    let j=0
    for(const [x,z,y,base] of sites)for(const offset of high&&(!y||base)?[-.69,.69]:[0])
      mesh.setMatrixAt(j++,new T.Matrix4().makeTranslation(x,high?y||5.74:.046+(base||0),z+offset))
    root.add(mesh)
    return mat
  }
  const bulbs=layer(true),pools=layer(false)
  return ()=>{
    root.visible=night.value>.005
    bulbs.opacity=night.value*.96
    pools.opacity=night.value*.44
  }
}

// Local illumination follows the same desk grid as the room model. The floor
// receives a soft occlusion footprint beneath each desk, chair and lectern.
export function classroomLight(material,rows){
  const shadow=canvasMap(512,768,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,512,768)
    c.scale(512/9.4,768/15.4);c.translate(4.7,9)
    function occlude(x,z,w,d){
      c.save();c.translate(x,z);c.scale(w,d)
      const g=c.createRadialGradient(0,0,.14,0,0,1)
      g.addColorStop(0,'#0807098c');g.addColorStop(.6,'#140e1140');g.addColorStop(1,'#0000')
      c.fillStyle=g;c.fillRect(-1,-1,2,2)
      c.restore()
    }
    for(const z of rows)for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const x=1.79-i*1.074,a=z+(j-1.5)*.81
      occlude(x,a,.64,.73)
      occlude(x-.56,a,.42,.5)
    }
    occlude(3.31,-1.4,1.6,3.6)
  })
  shadow.colorSpace=T.NoColorSpace
  material.onBeforeCompile=shader=>{
    shader.uniforms.deskShadow={value:shadow}
    shader.vertexShader='varying vec3 roomP;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nroomP=position;')
    shader.fragmentShader='varying vec3 roomP; uniform sampler2D deskShadow;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 p=roomP.xz;
        float row=min(abs(p.y+6.6),min(abs(p.y+1.96),abs(p.y-2.54)));
        float bulb=min(abs(p.x+2.41),min(abs(p.x-.3),abs(p.x-2.67)));
        float light=1./(1.+.32*bulb*bulb+.29*row*row);
        float sky=smoothstep(3.,7.5,abs(p.y+1.35));
        float direct=clamp(outgoingLight.g*2.6,.14,.95);
        outgoingLight+=diffuseColor.rgb*(vec3(1.,.96,.87)*(.15+.21*light)+vec3(.3,.46,.51)*sky*direct);
        if(roomP.y<.05){
          float occlusion=texture2D(deskShadow,vec2((p.x+4.7)/9.4,1.-(p.y+9.)/15.4)).r;
          outgoingLight*=occlusion*(.73+.27*smoothstep(0.,.68,min(4.7-abs(p.x),7.7-abs(p.y+1.3))));
        }
        if(roomP.y>3.12&&roomP.y<3.24&&bulb<.14&&row<1.2)outgoingLight+=vec3(1.,.98,.89);
        if(roomP.y>.74&&roomP.y<.82&&diffuseColor.r>diffuseColor.g*1.45){
          float grain=sin(p.x*120.+sin(p.y*5.)*2.)*.03+sin(p.x*310.+p.y)*.023;
          outgoingLight*=1.+grain;
        }
        #include <opaque_fragment>`)
  }
}

// The office and washroom batches share a shader. Bake a small footprint
// mask from the actual furniture to keep the tiled floor grounded at night.
export function auxiliaryLight(material,colliders,half){
  const mask=canvasMap(128,512,c=>{
    c.fillStyle='white';c.fillRect(0,0,128,512)
    c.fillStyle='#464342'
    c.shadowColor='#191712';c.shadowBlur=9
    for(const [x,z,w,d,,bottom] of colliders){
      if(bottom>.33)continue
      c.fillRect(64+(x-w/2)*32,288+(z-d/2)*32,w*32,d*32)
    }
  })
  mask.colorSpace=T.NoColorSpace
  material.onBeforeCompile=s=>{
    s.uniforms.contact={value:mask}
    s.uniforms.roomWidth={value:half}
    s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalP=position;')
    s.fragmentShader='varying vec3 localP; uniform sampler2D contact; uniform float roomWidth;\n'+s.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec2 p=localP.xz;
      float dz=min(min(abs(p.y-2.2),abs(p.y+1.8)),abs(p.y+6.2));
      float lamp=1./(1.+.3*dot(p.xx,p.xx)+.44*dz*dz);
      outgoingLight+=diffuseColor.rgb*(vec3(.19,.19,.18)+vec3(.41,.4,.36)*lamp);
      if(localP.y<.04){
        float occ=texture2D(contact,vec2(.5+p.x*.25,1.-(p.y+9.)*.0625)).r;
        outgoingLight*=occ*(.65+.35*smoothstep(0.,.39,roomWidth-abs(p.x)));
      }
      if(localP.y>3.34)outgoingLight+=vec3(1.1,1.1,.96);
      if(localP.y>.74&&localP.y<.82&&diffuseColor.r>diffuseColor.g*1.3){
        outgoingLight*=1.+.065*sin(p.x*198.+sin(p.y*6.)*2.);
      }
      #include <opaque_fragment>`)
  }
}
