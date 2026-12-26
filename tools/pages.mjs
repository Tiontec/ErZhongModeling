// Keep the offline build self-contained. Publish the same game as two files
// so browsers can paint the loading screen before downloading the scene.
import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs'
import {createHash} from 'node:crypto'
const source=readFileSync('dist/index.html','utf8')
const modules=[...source.matchAll(/<script type="module" crossorigin>([\s\S]*?)<\/script>/g)]
if (modules.length!==1 || !modules[0][1]) throw Error('Expected a single inlined Vite module')
const [tag,code]=modules[0]
const filename='campus-'+createHash('sha256').update(code).digest('hex').slice(0,12)+'.js'
const page=source.replace(tag,()=>`<script type="module" src="./${filename}" id="campus"></script>`)
  .replace('<div class="line"></div>',`<div class="line"></div>
    <p hidden id="slow"><a href="../world/index.html" style="color:inherit">加载太慢？打开单文件版</a></p>
    <script>
      const slowLink = document.getElementById('slow')
      document.getElementById('campus').addEventListener('error', function () {
        document.getElementById('status').textContent='游戏资源下载失败，请刷新页面或切换版本。'
        slowLink.hidden = false
      })
      setTimeout(function(){ slowLink.hidden = false }, 16000)
    </script>`)
if (!page.includes('id="slow"')) throw Error('Missing loading screen')
mkdirSync('generated/play',{recursive:true})
writeFileSync('generated/play/'+filename,code)
writeFileSync('generated/play/index.html',page)
cpSync('docs/licenses','generated/play/licenses',{recursive:true})
console.log(filename,Buffer.byteLength(code),'bytes, launcher',Buffer.byteLength(page),'bytes')
