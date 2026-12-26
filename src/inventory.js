import {$,icon,toast} from './ui.js'
import {weapons} from './arcade.js'

// Compact illustrations share the colours of the equipped light launchers.
function badge(id){
  if(id==='hand')return icon('punch')
  return `<svg viewBox="0 0 96 60" fill="none" aria-hidden="true">
  <g transform="rotate(-15 48 30)">
   <path d="M26 31h14l-7 20H19z" fill="#243e4e"/>
   <rect x="32" y="15" width="49" height="23" rx="8" fill="#1e394b"/>
   <rect x="70" y="14" width="11" height="25" rx="5" fill="currentColor"/>
   <rect x="13" y="20" width="14" height="12" rx="5" fill="#456275"/>
   <rect x="19" y="13" width="45" height="26" rx="10" fill="#fff"/>
   <path d="M26 34h13l-2 5H24z" fill="#acb9c8"/>
   <path d="M32 10h15m-17 9h9" stroke="#1b4548" stroke-width="4" stroke-linecap="round"/>
   ${id==='nova'?'<circle cx="53" cy="26" r="15" fill="#263749"/><circle cx="53" cy="26" r="11" fill="currentColor"/><path d="M53 18l5 8-5 8-5-8z" fill="#fff3b5"/>':'<rect x="40" y="19" width="25" height="14" rx="7" fill="#1b3650"/><path d="M46 26h13" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>'}
  </g></svg>`
}
export function inventory(arcade,panel,sync){
  const choices=[...weapons,{id:'hand',name:'空手',description:'收起装备，自由漫游'}]
  return function open(){
    $('myCoins').textContent=arcade.coins
    $('loadout').replaceChildren(...choices.map(({id,name,description})=>{
      const item=document.createElement('button')
      const active=arcade.weapon===id
      item.setAttribute('aria-pressed',active)
      item.dataset.item=id
      item.innerHTML=`<i>${badge(id)}</i><span><b>${name}</b><small>${description}</small></span><em>${active?'已选择':id==='hand'?'收起':'装备'}</em>`
      item.onclick=()=>{
        arcade.equip(id)
        sync()
        panel('close')
        toast(id==='hand'?'已收起装备':name+' · 按住射击')
      }
      return item
    }))
    panel('inventory')
  }
}
