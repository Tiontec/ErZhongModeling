// Three.js uses vertical degrees. Keep the orientation-aware third-person
// default until the player explicitly sets that slider.
export function fieldOfView(byId){
  function setting(id){
    const input=byId(id),output=byId(id+'Value'),key='erzhong.'+id
    const min=Number(input.min),max=Number(input.max)
    let custom=false
    function show(angle){
      input.value=angle
      output.value=angle+'°'
      input.setAttribute('aria-valuetext',angle+' 度')
      state.angle=angle
    }
    const state={
      angle:Number(input.defaultValue),
      auto(angle){if(!custom)show(angle)},
      reset(){
        custom=false
        try{localStorage.removeItem(key)}catch{}
      }
    }
    try{
      const saved=Number(localStorage.getItem(key))
      if(Number.isInteger(saved)&&saved>=min&&saved<=max){
        show(saved)
        custom=true
      }
    }catch{}
    input.oninput=()=>{
      custom=true
      show(input.valueAsNumber)
      try{localStorage.setItem(key,input.value)}catch{}
    }
    return state
  }
  const first=setting('firstFov'),third=setting('thirdFov')
  let portrait=false
  function resize(tall){
    portrait=tall
    first.auto(73)
    third.auto(tall?69:60)
  }
  byId('resetFov').onclick=()=>{
    first.reset()
    third.reset()
    resize(portrait)
  }
  return {resize,first,third}
}
