// One layout coordinate system for the renderer, responsive HUD and controls.
// In portrait a clockwise quarter turn maps (x,y) onto (height-y,x). Leave
// native button hit testing, scrolling and pointer capture to the browser.
export const viewport={
  forced:false,
  get rotated(){return this.forced&&innerWidth<innerHeight},
  get width(){return this.rotated?innerHeight:innerWidth},
  get height(){return this.rotated?innerWidth:innerHeight},
  point(e){
    return this.rotated?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}
  },
  rect(node){
    const r=node.getBoundingClientRect()
    return this.rotated?{left:r.top,top:innerWidth-r.right,width:r.height,height:r.width}:r
  }
}

export function landscapeControls(){
  const quick=document.getElementById('turnScreen')
  const landscape=document.getElementById('landscape')
  const restore=document.getElementById('restoreScreen')
  function fit(){
    const {forced,rotated,width,height}=viewport
    document.body.classList.toggle('quarterTurn',rotated)
    if(rotated){
      document.body.style.width=width+'px'
      document.body.style.height=height+'px'
    }else{
      document.body.style.removeProperty('width')
      document.body.style.removeProperty('height')
    }
    landscape.setAttribute('aria-pressed',String(forced))
    restore.disabled=!forced
    quick.hidden=!rotated&&width>=height
    quick.setAttribute('aria-pressed',String(rotated))
    quick.title=quick.ariaLabel=rotated?'恢复屏幕方向':'一键横屏'
  }
  function choose(force){
    viewport.forced=force
    // Use the same resize path as rotating the phone. This also clears any
    // held movement and recalculates the editor's safe area before drawing.
    window.dispatchEvent(new Event('resize'))
  }
  quick.onclick=()=>choose(!viewport.forced)
  landscape.onclick=()=>choose(true)
  restore.onclick=()=>choose(false)
  window.addEventListener('resize',fit,{capture:true})
  fit()
}
