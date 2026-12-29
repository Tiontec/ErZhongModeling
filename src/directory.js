import {wings,wingRooms,floorHeight} from './school.js'
import {wingTitle,term} from './term.js'
import {officeDoorOffset} from './officeFront.js'

// Columns always run west to east, even when the entrance faces north.
export function directoryRow(id,floor){
  const [cx,cz,s]=wings.find(w=>w[3]===id)
  return wingRooms.get(id)[floor-1].slice().sort((a,b)=>(a.u-b.u)*s).map(r=>{
    const office=r.kind==='office'
    const x=cx+s*(r.u+(office?officeDoorOffset:0))
    const z=cz+s*(r.front+(r.kind==='class'?1.95:office?2.06:1.44))
    const label=wingTitle(id)+' · '+floor+'层 '+r.name
    return {...r,label,stop:[label,x,z,s>0?0:Math.PI,office ? .14 : .39,(floor-1)*floorHeight]}
  })
}

export function classStop(key){
  const match=/^([12356])-([1-6])-([1-4])$/.exec(key)
  if(!match)return
  const r=directoryRow(+match[1],+match[2]).filter(r=>r.kind==='class')[match[3]-1]
  return r.assigned?r.stop:undefined
}

export function initDirectory(go){
  const el=id=>document.getElementById(id)
  const atlas=el('atlas'),panel=el('directory'),open=el('lookup'),title=el('atlasTitle')
  const tabs=el('wingTabs'),grid=el('roomGrid'),zoom=el('planZoom')
  el('term').textContent=term
  const button=(name,run)=>{
    const b=document.createElement('button')
    b.textContent=name;b.onclick=run
    return b
  }
  function paint(id){
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(+b.dataset.wing===id))
    grid.replaceChildren()
    for(let floor=6;floor>=1;floor--){
      const row=document.createElement('div')
      row.className='roomRow'
      const n=document.createElement('strong')
      n.textContent=floor+'F';row.append(n)
      for(const r of directoryRow(id,floor)){
        const {kind,assigned,label,stop}=r
        const restroom=kind==='male'||kind==='female'
        const name=restroom?r.name.slice(0,2):kind==='office'?'办':
          assigned?assigned.replace('班',''):id===4?'实验室':'—'
        const b=button(name,()=>go(stop))
        b.className='roomCell '+kind
        if(assigned){
          const grade=document.createElement('span'),n=document.createElement('span')
          grade.textContent=name.slice(0,2)
          n.textContent=name.slice(2)
          b.replaceChildren(grade,n)
        }
        b.disabled=name==='—'
        b.setAttribute('aria-label',b.disabled?label+' 未标班别':label)
        b.title=b.getAttribute('aria-label')
        row.append(b)
      }
      grid.append(row)
    }
  }
  for(const id of [1,2,3,4,5,6]){
    const b=button(id===4?'实验楼':id+' 栋',()=>paint(id))
    b.dataset.wing=id
    tabs.append(b)
  }
  function toggle(show){
    atlas.classList.toggle('listing',show)
    panel.hidden=!show
    atlas.querySelector('.atlasbody').hidden=show
    atlas.querySelector('.foot').hidden=show
    zoom.hidden=show
    open.textContent=show?'返回地图':'查班级'
    open.setAttribute('aria-expanded',String(show))
    title.textContent=show?'楼层索引':'校园地图'
    atlas.scrollTop=0
  }
  open.onclick=()=>toggle(panel.hidden)
  return pos=>{
    toggle(false)
    const wing=wings.find(([cx,cz])=>Math.abs(pos.x-cx)<27&&Math.abs(pos.z-cz)<12)
    paint(wing?.[3]??1)
  }
}
