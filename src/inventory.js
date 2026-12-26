import {$,icon,toast} from './ui.js'
import {weapons} from './arcade.js'

// Compact illustrations share the colours of the equipped light launchers.
function badge(id){
  if(id==='hand')return icon('punch')
  const shape=id==='nova'?`
    <path fill="#87432a" d="M19 26 39 28 26 52 10 47Z"/>
    <path fill="#333e47" d="m16 19 12-3 22 2 1 15-21 2-15-6Z"/>
    <path fill="#63727b" d="M19 14h66v12H47v5H24Z"/>
    <path fill="#dce4e8" d="M23 16h61v3H23Z"/>
    <path stroke="#24313a" stroke-width="3" d="M76 14v-4h5v4M44 31q-3 13-12 3M55 22h26"/>
    <rect x="32" y="13" width="20" height="20" rx="5" fill="#19222b"/>
    <path stroke="#909da4" stroke-width="2" d="M35 17h14M35 23h14M35 29h14"/>
    <circle cx="23" cy="39" r="2.4" fill="#e4b064"/>`:`
    <path fill="#9b512d" d="M4 22h24v6L5 36zm25 8h7l-3 12-6-1Z"/>
    <path fill="#222d35" d="M25 19h29v12H25zm17 11h9q0 8 7 13l-7 5q-8-7-9-18M52 23h40v4H52zm30 2V13h3v12"/>
    <path stroke="#67757c" stroke-width="3" d="M27 21h38l6 5M39 27h8"/>
    <path fill="#ac5c28" d="M51 18h15v10H51z"/>
    <path stroke="#edab65" stroke-width="2" d="M52 20h13M7 24h12"/>`
  return `<svg viewBox="0 0 96 60" fill="none" aria-hidden="true"><g transform="rotate(-14 48 30)">${shape}</g></svg>`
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
