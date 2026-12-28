// Local-only character memory, separate from the existing campus and race saves.
const key='erzhong.classmates.v1'
const freshStory=()=>({stage:0,idea:'',route:'',caption:'',picture:'',ending:''})
const freshThread=()=>({met:false,bond:0,flags:[],history:[],memory:{},read:true})
export function notebook(cast,respond,context,notify){
  const entries=cast.map(freshThread)
  const story=freshStory()
  let writable=true,best=0
  try{
    const data=JSON.parse(localStorage.getItem(key))
    if(data){
      if(Number.isInteger(data.story?.stage)&&data.story.stage>=0&&data.story.stage<=4){
        for(const k of Object.keys(story))if(typeof data.story[k]===typeof story[k])story[k]=data.story[k]
        if(story.stage>=2&&!['hoop','pool'].includes(story.route))story.stage=1
        if(!story.picture.startsWith('data:image/jpeg;base64,'))story.picture=''
        if(story.stage===3&&!story.picture)story.stage=2
      }
      best=Math.max(0,Math.min(5,Number(data.best)||0))
      for(const [id,entry] of entries.entries()){
        const saved=data.entries?.[id]
        if(!saved?.met||!Array.isArray(saved.history))continue
        entry.met=true;entry.read=saved.read!==false
        entry.flags=Array.isArray(saved.flags)?saved.flags.filter(k=>typeof k==='string').slice(-40):[]
        entry.bond=Math.min(100,Math.max(0,Number(saved.bond)||0))
        entry.history=saved.history.filter(m=>typeof m?.text==='string'&&typeof m.me==='boolean').slice(-48)
        if(saved.memory&&typeof saved.memory==='object'&&!Array.isArray(saved.memory))entry.memory=saved.memory
      }
    }
  }catch{writable=false}
  function save(){
    try{
      localStorage.setItem(key,JSON.stringify({story,entries,best}))
      writable=true
    }catch{writable=false}
  }
  function bond(id,flag,amount){
    const t=entries[id]
    if(t.flags.includes(flag))return false
    t.flags.push(flag)
    t.bond=Math.min(100,t.bond+amount)
    save()
    return true
  }
  function post(id,text,me=false){
    const t=entries[id],{day,time}=context()
    t.history.push({me,text,at:'第 '+day+' 天  '+String(Math.floor(time/60)).padStart(2,'0')+':'+String(Math.floor(time%60)).padStart(2,'0')})
    if(t.history.length>48)t.history.shift()
    t.read=me
  }
  function meet(id){
    const t=entries[id]
    if(t.met)return false
    t.met=true
    post(id,cast[id].hello);t.read=true
    bond(id,'meet',10)
    return true
  }
  // A reply is computed and saved in the same turn, so closing the page
  // while the typing indicator is showing cannot lose the other half.
  function send(id,text){
    text=text.trim().slice(0,120)
    const t=entries[id]
    if(!text||!t?.met)return
    const result=respond(cast[id],text,t.memory,{...context(),stage:story.stage,met:true})
    post(id,text,true)
    post(id,result)
    if(!bond(id,'message'+Math.min(6,t.history.filter(m=>m.me).length),3))save()
    notify(id)
    return result
  }
  return {
    entries,story,save,bond,meet,send,
    incoming(id,text){
      if(!entries[id].met)return
      post(id,text);save();notify(id)
    },
    read(id){if(!entries[id].read){entries[id].read=true;save()}},
    remove(id){const t=entries[id];t.history=[];t.memory={};t.read=true;save()},
    restart(){Object.assign(story,freshStory());save()},
    record(score){best=Math.max(best,score);save()},
    get best(){return best},
    get writable(){return writable},
    get met(){return entries.filter(t=>t.met).length},
    get unread(){return entries.filter(t=>!t.read).length}
  }
}
