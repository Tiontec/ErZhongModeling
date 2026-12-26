import {chromium} from 'playwright'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5253,hmr:false}})
await server.listen()
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']})
try{
 const p=await b.newPage({viewport:{width:880,height:464}})
 p.on('pageerror',e=>console.log(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await p.route('**/model-preview',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style>'}))
 await p.goto(server.resolvedUrls.local[0]+'model-preview')
 await p.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js'),{model3}=await import('/src/model3.js')
  const scene=new T.Scene(),c=new T.PerspectiveCamera(34,880/464,.05,300)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(880,464);document.body.append(renderer.domElement)
  const sky=await new T.TextureLoader().loadAsync('/src/assets/sky.jpg');sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping
  scene.add(model3(sky).root,new T.HemisphereLight(0xdfedff,0xf3eee8,1.58))
  const light=new T.DirectionalLight(0xfff6e3,2.95);light.position.set(4,6,-2);scene.add(light)
  renderer.shadowMap.enabled=true;light.castShadow=true
  const g=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({color:0x7c898d}))
  g.rotation.x=-Math.PI/2;scene.add(g);g.receiveShadow=true;scene.background=new T.Color(0xb5c3ca)
  window.shot=pose=>{c.position.set(...pose);c.lookAt(0,.78,0);renderer.render(scene,c)}
 })
 for(const [k,pose] of Object.entries({front:[4,2.19,-4.64],tail:[-3.84,1.81,4.72],side:[5.76,1.17,.14]})){
  await p.evaluate(a=>shot(a),pose);await p.screenshot({path:'generated/'+k+'.jpg',quality:94})
 }
}finally{await b.close();await server.close()}
