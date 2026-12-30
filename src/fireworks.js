import * as T from 'three'

// Local axes of the launch line. The numerals turn about the vertical so
// they read correctly from both ends of the campus. All units are metres.
export const site=new T.Vector3(-22,0,81)
const period=5.6,yearPeriod=13
const palette=[0xff4069,0x47dcff,0xffb44c,0xe678ff,0x72ffd2,0xff7195,0x91a7ff,0xffcf79]
const shells=[
 // x, height, depth, radius, detonation time, colour, pattern
 [-140,92,  4,47,0,0,0],[139,103,-18,51,.07,1,0],
 [-92,178,-35,37,.54,6,1],[96,176,-36,32,.74,3,2],
 [-74,55,22,24,1.06,1,0],[68,51,25,22,1.27,5,2],
 [-189,124,-13,54,1.61,4,0],[199,89,5,42,1.7,0,1],
 [8,198,-58,47,1.94,2,1],[-112,89,30,32,2.41,7,1],
 [119,80,37,36,2.58,3,0],[-161,134,-24,42,3.11,5,2],
 [175,137,-40,51,3.43,7,1],[-38,49,12,17,3.77,3,0],
 [43,50,13,19,3.86,4,0],[-112,125,-12,28,4.28,4,0],
 [111,127,-10,32,4.51,0,2],[0,57,-7,20,4.9,7,0],
 [-188,64,28,36,5.05,1,0],[194,78,25,31,5.24,6,2],
 [-40,204,15,42,.38,0,2],[50,235,23,49,1.41,4,0],
 [-77,216,41,38,2.84,2,1],[46,207,24,45,4.2,6,2]
]

// Cubic pen strokes give the sparks the same shapes on every device,
// including offline builds with no Chinese or Latin fonts installed.
function digitPath(n){
  const path=new T.CurvePath()
  const point=(x,y)=>new T.Vector2(x,y)
  let pen
  const move=(x,y)=>{pen=point(x,y)}
  const line=(x,y)=>{const end=point(x,y);path.add(new T.LineCurve(pen,end));pen=end}
  const bend=(a,b,c,d,x,y)=>{
    const end=point(x,y)
    path.add(new T.CubicBezierCurve(pen,point(a,b),point(c,d),end))
    pen=end
  }
  if(n===2){
    move(-14,11);bend(-12,30,14,28,14,11);bend(14,2,5,-4,-14,-22);line(15,-22)
  }else if(n===0){
    move(0,24);bend(20,24,20,-23,0,-23);bend(-20,-23,-20,24,0,24)
  }else{
    move(-14,23);line(15,23);bend(6,8,-3,-7,-5,-23)
  }
  return path
}

// Build immutable buffers once. Each strip is an analytic trajectory,
// sampled backwards in time from the bright tip. No CPU particle pool,
// frame history, or timers proportional to the duration of the show.
function choreography(){
  let seed=20270101
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const beams=[],stars=[],mist=[]
  const add=(list,p,v,kind,color,r=rand())=>{
    const c=new T.Color(color)
    list.push(...p,...v,kind,c.r,c.g,c.b,r)
  }
  for(const [x,y,z,r,t,hue,type] of shells){
    const p=[x,y,z,t],color=palette[hue]
    // Orange ascending tracer, aureole and instantaneous ignition.
    add(beams,p,[x*.86,4,z+3],4,0xffc065)
    add(mist,p,[r,0,0],6,color)
    add(stars,p,[0,0,0],7,0xffefcf)
    for(let j=0;j<172;j++){
      const a=j*2.3999632297,b=(j+.5)/172*2-1,u=Math.sqrt(1-b*b)
      const outer=type===2&&j<108
      const radius=r*(outer?.98+rand()*.04:.72+rand()*.34)
      let dx=Math.cos(a)*u,dy=b,dz=Math.sin(a)*u
      if(outer){dx=Math.cos(a);dy=Math.sin(a);dz=.18*Math.sin(a)}
      if(type===1)dy=.32+dy*.82
      const d=type===2&&!outer?.52:1
      const v=[dx*radius*d,dy*radius*d,dz*radius*d]
      const tint=type===2&&!outer?0xffbe70:j%9===0?0xffe2bc:color
      const id=rand()
      add(beams,p,v,type,tint,id)
      // Short-lived embers scatter behind the leading star.
      for(let k=0;k<3;k++)add(stars,p,v.map(q=>q*(.67+rand()*.33)+rand()*2-1),type,tint)
    }
  }
  for(let i=-3;i<=3;i++)for(let j=-5;j<=5;j++){
    const x=i*39,dx=j*4.5
    add(beams,[x+dx,47+rand()*18-1.55*Math.abs(j),12,Math.abs(i)*.21+Math.abs(j)*.055],
      [x,3,14],5,j%2?0xffbd50:0xffebae)
  }
  ;[2,0,2,7].forEach((n,i)=>{
    const path=digitPath(n),cx=(i-1.5)*40
    for(let j=0;j<208;j++){
      const pt=path.getPoint(j/207)
      for(let k=0;k<4;k++){
        const jitter=k===0?.24:k===3?4:1.85
        const v=[pt.x+(rand()-.5)*jitter,pt.y+(rand()-.5)*jitter,(rand()-.5)*3]
        add(stars,[cx,101,8,i*.083],v,3,[0xfff4c5,0xffba39,0xff8c21,0xffbc49][k])
      }
      if(j%9===0)add(beams,[cx,101,8,i*.083],[pt.x,pt.y,0],3,0xffaf31)
    }
  })
  return {beams,stars:beams.concat(stars),mist}
}

const vertex=`
uniform float clockTime, pixels, scale, localWidth;
attribute vec4 source, vectorKind, tintSeed;
varying vec3 colour;
varying float energy;
varying vec2 along;
const float period=${period};
float sat(float x){return clamp(x,0.,1.);}
void main(){
  float kind=vectorKind.w, seed=tintSeed.w;
  vec3 v=vectorKind.xyz, p=source.xyz;
  float cycle=kind==3.?${yearPeriod}.:kind==5.?period*.5:period;
  float t=clockTime-source.w;
  float roundId=floor(t/cycle);
  t=mod(t,cycle);
  if(kind==4.)roundId+=1.;
  float phase=source.w*13.1+roundId*2.31;
  // Narrow the side bursts more than the numerals on portrait screens.
  float framing=mix(1.,.78,1.-smoothstep(.70,1.,localWidth));
  float base=1.,width=1.,opacity=1.;
  vec3 rgb=tintSeed.rgb;
  float twinkle=sin(seed*147.1+t*(13.+seed*14.));
  bool numeral=kind==3., rocket=kind==4.||kind==5.;
  if(!numeral&&kind!=5.){
    p+=vec3(7.*sin(phase),6.*cos(phase),10.*sin(phase*3.));
    float a=mod(roundId,4.);
    if(a==1.)rgb=rgb.gbr;
    if(a==2.)rgb=rgb.brg;
    if(a==3.)rgb=mix(rgb,rgb.grb,.68);
  }
  float life=kind==1.?3.38:2.28;
  float tail=kind==1.?1.26:.51;
  if(numeral){tail=.18;life=9.7;}
  if(rocket){
    life=kind==4.?1.35:1.18;
    if(kind==4.)t=mod(t+life,cycle);
    tail=.58;
  }
  if(kind==6.)life=2.15;
  if(kind==7.)life=.44;
  if(t>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
  float age=t;
  #ifdef STREAK
    age=max(0.,t-position.y*tail*(.68+.42*seed));
    along=position.xy;
  #endif
  vec3 tangent=vec3(0.,1.,0.);
  if(numeral){
    float grow=sat(age/.98);
    float flare=1.-pow(1.-grow,3.);
    float fall=max(0.,age-6.4-seed*1.3);
    p+=v*(flare+fall*.14);
    p.y+=sin(age*2.+seed*22.)*.38-fall*fall*4.5;
    p.x+=sin(age*4.+seed*74.)*(.26+fall*1.75);
    tangent=v*(1.-grow)+vec3(sin(seed*33.)*fall,-fall*fall-.01,0.);
    opacity=(.76+.24*twinkle)*(1.-smoothstep(.05,1.84,fall));
    base=1.57+.94*seed;
    #ifdef STREAK
      opacity*=max(1.-grow,sat(fall*2.));
    #endif
  }else if(rocket){
    float u=age/life;
    p=mix(v,p,u*(1.57-.57*u));
    p.x+=sin(u*9.+seed*48.)*u*(1.-u)*2.;
    tangent=source.xyz-v;
    opacity=smoothstep(0.,.17,t)*(1.-smoothstep(life-.18,life,t));
    width=1.65;base=1.78;
  }else if(kind==6.){
    base=v.x*(2.+sat(t*1.6));opacity=.28*exp(-t*1.16);
  }else if(kind==7.){
    base=18.;opacity=1.-smoothstep(.015,.44,t);
  }else{
    float drag=kind==1.?1.27:2.04;
    float g=kind==1.?4.9:3.35;
    float size=1.+.12*sin(phase);
    float bloom=1.-exp(-age*drag);
    tangent=v*size*drag*(1.-bloom);
    tangent.y-=2.*age*g;
    p+=v*size*bloom;
    p.y-=age*age*g;
    p.x+=age*age*(.68+.24*sin(seed*48.));
    float fade=1.-smoothstep(life*(.25+.4*seed),life*(.76+.24*seed),t);
    base=(1.36+seed*1.64)*(.75+.25*twinkle);
    opacity=fade*(.84+.16*twinkle);
    width=1.16+.72*seed;
    if(kind==1.)rgb=mix(rgb,vec3(1.,.36,.03),sat(age*.49));
  }
  if(!numeral){
    p.x*=framing;
    if(abs(source.x)>=130.&&abs(source.x)<170.)p.y+=42.*(1.-smoothstep(.70,1.,localWidth))*(rocket?sat(age/life):1.);
  }
  p.x*=localWidth;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vec4 clip=projectionMatrix*mv;
  float pixelScale=pixels*projectionMatrix[1][1]/max(1.,-mv.z)*.5;
  #ifdef STREAK
    vec3 dir=mat3(modelViewMatrix)*tangent;
    vec2 axis=normalize(dir.xy*max(-mv.z,1.)+mv.xy*dir.z+vec2(.001));
    vec2 normal=vec2(-axis.y,axis.x);
    mv.xy+=normal*position.x*max(.115*width,1.02*scale/max(.0001,pixelScale));
    clip=projectionMatrix*mv;
    opacity*=rocket?.95:.92;
  #else
    float diameter=max(base*pixelScale,2.7*scale);
    gl_PointSize=min(diameter,kind==6.?430.:kind==7.?124.:16.*scale);
    opacity*=min(1.,base*pixelScale/(2.4*scale)+.22);
  #endif
  // Far fireworks remain visible with the short render distance, but still
  // lose the depth test against walls and trees in the player's foreground.
  clip.z=min(clip.z,clip.w*.999999);
  gl_Position=clip;
  colour=pow(max(rgb,vec3(.001)),vec3(.53));
  energy=opacity;
}`
const fragment=`
varying vec3 colour;
varying float energy;
varying vec2 along;
void main(){
  #ifdef STREAK
    float taper=1.-along.y;
    float core=max(0.,1.-abs(along.x));
    float alpha=core*taper*(.32+.68*taper);
    gl_FragColor=vec4(colour,alpha*energy);
  #else
    vec2 uv=gl_PointCoord*2.-1.;
    float r=dot(uv,uv);
    #ifdef AURA
      gl_FragColor=vec4(colour,energy*exp(-r*4.)*(1.-smoothstep(.62,1.,r)));
    #else
      float hot=exp(-r*13.);
      float glow=exp(-r*3.4);
      gl_FragColor=vec4(mix(colour,vec3(1.),.38*hot),energy*(1.28*hot+.37*glow));
    #endif
  #endif
}`

function layer(data,type,uniforms){
  const strip=type==='STREAK',count=data.length/12
  const g=strip?new T.InstancedBufferGeometry():new T.BufferGeometry()
  const a=new Float32Array(data)
  const buf=strip?new T.InstancedInterleavedBuffer(a,12):new T.InterleavedBuffer(a,12)
  ;['source','vectorKind','tintSeed'].forEach((name,i)=>g.setAttribute(name,new T.InterleavedBufferAttribute(buf,4,i*4)))
  if(strip){
    const pos=[],index=[]
    for(let i=0;i<=10;i++){
      pos.push(-1,i/10,0,1,i/10,0)
      const k=i*2
      if(i)index.push(k-2,k-1,k,k,k-1,k+1)
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(index);g.instanceCount=count
  }else g.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0))
  const mat=new T.ShaderMaterial({uniforms,defines:{[type]:1},vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending})
  const o=strip?new T.Mesh(g,mat):new T.Points(g,mat)
  o.name=type;o.frustumCulled=false;o.renderOrder=103
  return o
}

export function createFireworks(scene,renderer,audio){
  const group=new T.Group()
  group.name='竹影二中 · 2027 烟花'
  group.position.copy(site)
  const uniforms={clockTime:{value:0},pixels:{value:0},scale:{value:1},localWidth:{value:1}}
  const {beams,stars,mist}=choreography()
  group.add(layer(mist,'AURA',uniforms),layer(beams,'STREAK',uniforms),layer(stars,'SPARK',uniforms))
  scene.add(group)
  const flash=new T.Color(),tint=new T.Color()
  let last=-1,lastBoom=-1
  return {
    get visible(){return group.visible},
    hide(){group.visible=false;last=-1;lastBoom=-1},
    draw(t,camera,cinematic){
      group.visible=true
      group.rotation.y=Math.atan2(camera.position.x-site.x,camera.position.z-site.z)
      uniforms.clockTime.value=t
      uniforms.pixels.value=renderer.domElement.height
      uniforms.scale.value=Math.max(1,renderer.getPixelRatio()*.72)
      uniforms.localWidth.value=cinematic?Math.min(1,Math.max(.69,camera.aspect*1.43)):1
      // Drive the existing shadow-casting light, avoiding extra shadow maps.
      flash.setRGB(0,0,0)
      const decayed=t<last||last<0||t-last>1
      if(decayed)lastBoom=-1
      for(const [,,,r,offset,hue] of shells){
        const round=Math.floor((t-offset)/period)
        const a=t-offset-period*round
        const power=Math.exp(-a*3.8)*r/52
        const c=tint.setHex(palette[hue])
        const phase=((round%4)+4)%4
        if(phase===1)c.setRGB(c.g,c.b,c.r)
        if(phase===2)c.setRGB(c.b,c.r,c.g)
        if(phase===3)c.setRGB(.32*c.r+.68*c.g,.68*c.r+.32*c.g,c.b)
        flash.add(c.multiplyScalar(power))
        if(!decayed&&a<t-last&&t-lastBoom>.36){
          audio.firework(r/52)
          lastBoom=t
        }
      }
      if(t%yearPeriod<1.9)flash.add(tint.setHex(0xffab43).multiplyScalar(1.7*Math.exp(-(t%yearPeriod)*2)))
      last=t
      return flash
    }
  }
}
