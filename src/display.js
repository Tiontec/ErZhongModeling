// A page cannot read the pixels that the browser compositor actually presented.
// Some Android shells composite a blank WebGL layer even though a photo taken
// synchronously after render is valid. Use the same frame as the photo path,
// presented through an ordinary opaque 2D canvas, on affected browser families.
const pref='erzhong.compatDisplay'
function preferred(){
  const override=new URLSearchParams(location.search).get('compat')
  if(override==='1'||override==='0')return override==='1'
  try{
    const saved=localStorage.getItem(pref)
    if(saved!==null)return saved==='1'
  }catch{}
  const ua=navigator.userAgent
  return /Android/i.test(ua)&&/; wv\)|Version\/4\.0|MiuiBrowser|HeyTapBrowser|OppoBrowser|VivoBrowser|HuaweiBrowser|HonorBrowser|SamsungBrowser|UCBrowser|MQQBrowser|Quark/i.test(ua)
}

export function createDisplay(source,host){
  const toggle=document.getElementById('compatDisplay')
  const warning=document.getElementById('displayWarning')
  const message=document.getElementById('displayMessage')
  let copy,dirty=true,lost=false
  function switchDisplay(enabled){
    if(enabled&&!copy){
      const visible=document.createElement('canvas')
      copy=visible.getContext('2d',{alpha:false})
    }
    const active=!!(enabled&&copy)
    if(!active)copy=null
    const target=active?copy.canvas:source
    if(target!==host.firstChild)host.replaceChildren(target)
    document.body.classList.toggle('compatDisplay',active)
    toggle.checked=active
    dirty=true
  }
  switchDisplay(preferred())
  toggle.onchange=()=>{
    switchDisplay(toggle.checked)
    try{localStorage.setItem(pref,toggle.checked?'1':'0')}catch{}
    // Explicit settings take precedence over a one-off recovery link.
    try{
      const url=new URL(location.href)
      if(url.searchParams.has('compat')){
        url.searchParams.delete('compat')
        history.replaceState(history.state,'',url)
      }
    }catch{}
  }
  source.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    lost=true
    message.textContent='图形连接中断，正在恢复画面…'
    warning.hidden=false
  })
  source.addEventListener('webglcontextrestored',()=>{
    lost=false
    dirty=true
    warning.hidden=true
  })
  const invalidate=()=>{dirty=true}
  window.addEventListener('pageshow',invalidate)
  document.addEventListener('visibilitychange',invalidate)
  return {
    invalidate,
    get dirty(){return dirty},
    get lost(){return lost},
    present(){
      if(lost)return
      if(copy){
        const dest=copy.canvas
        if(dest.width!==source.width)dest.width=source.width
        if(dest.height!==source.height)dest.height=source.height
        // No JPEG, CPU pixel reads, extra scene render, or resolution change.
        copy.drawImage(source,0,0)
      }
      dirty=false
    }
  }
}
