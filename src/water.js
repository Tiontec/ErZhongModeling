import * as T from 'three'

// Coordinates are metres relative to the centre of the pool. Only the
// surface shader moves, so the exported mesh retains its footprint and tint.
function surfaceMaterial(panorama,flow,radius=0) {
  const material=new T.MeshLambertMaterial({color:0x28665d})
  material.onBeforeCompile=shader=>{
    shader.uniforms.flowTime=flow
    shader.uniforms.poolRadius={value:radius}
    shader.uniforms.waterSky={value:panorama}
    shader.vertexShader='varying vec2 poolXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n poolXZ=position.xz;')
    shader.fragmentShader=`
      varying vec2 poolXZ;
      uniform float flowTime;
      uniform float poolRadius;
      uniform sampler2D waterSky;
      // Each inlet sends decaying circular waves across the wind ripples.
      vec2 wake(vec2 v,float t){
        float d=length(v);
        return v/max(.001,d)*sin(d*20.-t*6.4)*.105*exp(-.98*d);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float t=flowTime;
      vec2 p=poolXZ;
      bool circular=poolRadius>0.;
      vec2 feed=circular?vec2(.62,.18):vec2(1.12,1.62);
      vec2 v1=p-feed, v2=p-vec2(-feed.x,feed.y);
      vec2 slope=wake(v1,t)+wake(v2,t-.35);
      slope+=vec2(.035,-.022)*sin(9.*p.x-5.*p.y+t*2.+sin(8.*p.y-t));
      slope+=vec2(.022,.04)*sin(6.*p.x+14.*p.y+t*3.1);
      slope+=vec2(-.021,.013)*sin(-25.*p.x+16.*p.y-t*3.9);
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 ray=reflect(-eye,n);
      vec2 uv=vec2(fract(atan(ray.z,ray.x)*.15915494+.5-.4711),asin(clamp(ray.y,-1.,1.))*.31831+.5);
      vec3 sky=texture2D(waterSky,uv).rgb;
      // Parallax from the two opposing galleries, without a second scene pass.
      float depth=(11.-sign(ray.z)*p.y)/max(.0001,abs(ray.z));
      vec2 wallHit=vec2(p.x,.88)+depth*ray.xy;
      float storey=mod(wallHit.y,3.76);
      float ledge=1.-smoothstep(1.,1.16,storey);
      float post=1.-smoothstep(.13,.2,abs(mod(wallHit.x+4.,8.)-4.));
      vec3 gallery=mix(vec3(.105,.13,.12),vec3(.7,.67,.6),max(ledge,post));
      float galleryMask=step(abs(wallHit.x),26.5)*step(wallHit.y,26.32);
      if(circular){
        vec2 glassHit=vec2(p.y,1.23)+(2.1-p.x)*ray.zy/max(.001,ray.x);
        float stripe=step(.13,mod(glassHit.x+.06,1.8));
        gallery=mix(vec3(.56,.33,.19),vec3(.07,.14,.19),stripe);
        galleryMask=step(0.,ray.x)*step(glassHit.y,14.);
      }
      vec3 reflection=mix(sky,gallery,galleryMask);
      float facing=clamp(dot(n,eye),0.,1.);
      float fresnel=.21+.62*pow(1.-facing,3.);
      float border=circular?poolRadius-length(p):min(4.1-abs(p.x),2.35-abs(p.y));
      float foam=(1.-smoothstep(.05,.21,min(length(v1),length(v2))))*(.58+.23*sin(t*15.+p.x*64.));
      float glint=0.;
      #if NUM_DIR_LIGHTS > 0
        vec3 sunRay=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        glint=pow(clamp(dot(ray,sunRay),0.,1.),220.)*1.9;
      #endif
      float brightness=clamp(outgoingLight.g*7.,.14,1.);
      outgoingLight=mix(outgoingLight,reflection*brightness,fresnel)*(.55+.45*smoothstep(0.,.5,border));
      outgoingLight+=brightness*(foam*vec3(.68,.89,.83)+glint*vec3(1.,.92,.76));
      #include <opaque_fragment>
    `)
  }
  return material
}

// Photo 506. Dimensions follow the main entrance's tiled circular basin.
export function diningPond(group,maps) {
  const flow={value:0},radius=1.51
  const disc=new T.CircleGeometry(radius,64).rotateX(-Math.PI/2)
  const surface=new T.Mesh(disc,surfaceMaterial(maps.sky,flow,radius))
  surface.name='饭堂 · 假山水面'
  surface.position.set(192.6,1.23,186)
  surface.receiveShadow=true
  group.add(surface)
  return time=>{flow.value=time}
}

// Photos 498–501 show a pool with two opposed staircases and curved
// viewing ledges. +Z faces the corridor of teaching block ⑤.
export function courtyardPond(x,z,{group,maps,green,box,solid,put,ellip,pillar,random}) {
  const flow={value:0},r=random(498)
  const stone=0xb6b4a9,wall=0x9d7866,trim=0xe4ddd0,iron=0x4c4d43
  const water=new T.Mesh(new T.PlaneGeometry(8.2,4.7).rotateX(-Math.PI/2),surfaceMaterial(maps.sky,flow))
  water.position.set(x,.88,z)
  water.name='教学楼⑤ · 庭院水面'
  water.receiveShadow=true
  group.add(water)
  // Masonry plinth and low perimeter coping. Narrow paths rim both ends.
  box(x,0,z,11.2,.75,6.6,0x696353)
  box(x,0,z,8.2,.81,4.7,0x405144)
  solid(x,z,8.2,4.7,.81)
  for(const s of [-1,1]){
    const dx=x+s*4.85
    box(dx,.75,z,1.5,.21,5.24,stone)
    solid(dx,z,1.5,5.24,.96)
    // Semi-circular deck using slab geometry that is also readable in Blender.
    const lip=new T.Mesh(new T.CylinderGeometry(1.37,1.37,.2,44),new T.MeshLambertMaterial({map:maps.stone,color:0xc1c7c1}))
    lip.scale.x=.5
    lip.position.set(x+s*4.16,.865,z)
    lip.name='水池 · 观景平台'
    lip.castShadow=lip.receiveShadow=true
    group.add(lip)
    solid(x+s*3.8,z,.62,1.74,.965)
    for(let i=0;i<6;i++){
      const u=x+s*(7.25-.3*i),h=.16*(i+1)
      box(u,0,z,.3,h,2.06,i%2?0xb5afa4:0xa49e92)
      box(u+s*.123,h,z,.056,.005,2.06,trim)
      solid(u,z,.3,2.06,h)
    }
    for(const t of [-1,1]){
      const q=z+t*1.03
      for(const [u,h] of [[7.4,.96],[5.58,1.82]]){
        box(x+s*u,0,q,.22,h,.22,stone)
        ellip(x+s*u,h+.088,q,.121,.128,.121,trim)
      }
      const tilt=-s*Math.atan(.86/1.82)
      put('block',x+s*6.49,1.35,q,2.06,.123,.16,trim,0,0,tilt)
      put('block',x+s*6.49,.91,q,2,.74,.104,stone,0,0,tilt)
      solid(x+s*6.49,q,2.04,.22,1.58)
      const gardenX=x+s*6.49,gardenZ=z+t*2.43
      box(gardenX,0,gardenZ,1.86,.41,2.64,wall)
      box(gardenX,.41,gardenZ,1.91,.08,2.69,0xdcbda8)
      box(gardenX,.49,gardenZ,1.62,.035,2.35,0x574c3a)
      solid(gardenX,gardenZ,1.9,2.67,.52)
      green.hedge(gardenX,gardenZ,1.52,2.1,1.15)
      pillar(gardenX,.5,gardenZ,.1,1.1,0x624636)
      for(let i=0;i<7;i++)ellip(gardenX+r()-.5,1.19+r()*.95,gardenZ+r()-.5,.57,.58,.54,i%2?0x487437:0x28572c)
      solid(gardenX,gardenZ,1.42,2.09,1.9)
    }
    box(x,.74,z+s*2.54,8.22,.22,.38,stone)
    hedgeSide(s)
  }
  function hedgeSide(side){
    const hedgeZ=z+side*3.06,railZ=z+side*3.64
    box(x,0,hedgeZ,11.16,.79,1.18,wall)
    green.hedge(x,hedgeZ,11.04,.97,1.71)
    solid(x,hedgeZ,11.16,1.21,1.71)
    box(x,0,railZ,11.16,.84,.18,0xb8a38b)
    for(let i=-3;i<=3;i++){
      const u=x+1.82*i
      box(u,0,railZ,.147,1.71,.19,stone)
      ellip(u,1.8,railZ,.105,.117,.105,trim)
      if(i===3)continue
      box(u+.91,.27,railZ+.1*side,1.65,.16,.05,iron)
      box(u+.91,.82,railZ,1.75,.08,.21,trim)
      box(u+.91,1.58,railZ,1.75,.062,.096,iron)
      for(let j=1;j<11;j++)box(u+j*1.82/11,.86,railZ,.036,.72,.047,iron)
    }
  }
  // Rear stone trough and twin water feeds.
  box(x,.8,z+2.04,3.96,.35,.65,0x797b72)
  box(x,1.15,z+2.04,4.07,.07,.72,0xbebdb5)
  solid(x,z+2.04,4,.68,1.22)
  for(const s of [-1,1]){
    box(x+s*1.12,1.037,z+1.664,.23,.076,.21,iron)
    for(let i=-2;i<=2;i++)
      put('block',x+s*1.12+i*.032,.945,z+1.603,.034,.176,.019,i%2?0x9bc6c2:0xd2eee2,.3)
  }
  // Rockery, planted islets and slender radial leaves.
  for(const [u,v,k] of [[.04,.03,1],[-1.67,.47,.41],[1.8,.38,.5],[-1.19,-1.11,.29],[.21,-1.3,.25]]){
    for(let i=0;i<7;i++){
      const h=.62+r()*.89
      put('ball',x+u+(r()-.5)*k,.82+.23*k,z+v+(r()-.5)*k,.26*k,h*k*.66,.32*k,
        [0x9a8a6d,0x635d4c,0x615f50,0x494839][i%4],r()*.54,r()*3,r()*.48)
    }
    const a=.88+1.04*k
    for(let i=0;i<19;i++){
      const angle=r()*6.283,span=(.18+.53*r())*Math.sqrt(k)
      put('ball',x+u+Math.sin(angle)*span*.49,a+r()*.2,z+v+Math.cos(angle)*span*.49,
        .055,span*.81,.02,[0x407140,0x5b843f,0x799e4d][i%3],.25+r()*.93,angle,0)
    }
    solid(x+u,z+v,1.18*k,1.18*k,.88+1.07*k)
  }
  return time=>{flow.value=time}
}
