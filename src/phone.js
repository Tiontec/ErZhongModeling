import {viewport} from './landscape.js'
import {$,icon} from './ui.js'

// Original miniature student portraits. Only the in-game names are drawn here.
// Messages, including user-supplied text, always go through textContent.
function face(p){
  const girl=p.gender==='女',glasses=p.id%4===1
  const hair=['#2e302e','#453232','#323036','#262c33'][p.id%4]
  const skin=['#f9c698','#dc9269','#f5b688'][2-p.variation]
  return `<svg class="face" aria-hidden="true" viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="24" fill="${p.accent}"/>
    <circle cx="11" cy="13" r="15" fill="#fff" opacity=".12"/>
    ${girl?'<path fill="'+hair+'" d="M13 12Q3 11 7 26L5 37Q15 40 16 27L36 27Q39 38 43 36L41 20Q40 9 34 12Z"/>':''}
    <path fill="#f8fffe" d="M5 49Q8 37 24 37T43 49"/>
    <path fill="#1d63ae" d="M17 38L22 45L24 43L26 45L31 38L24 37"/>
    <path fill="${skin}" d="M20 31v8l4 4 4-4v-8M14 24a3 3 0 1 0-4 3L16 30H32L38 27a3 3 0 1 0-4-3Z"/>
    <rect fill="${skin}" x="11" y="11" width="26" height="26" rx="12"/>
    <path fill="${hair}" d="${girl?'M10 26Q4 6 24 5Q43 5 38 29L34 24L30 14L29 20L23 13L16 20L17 15L13 21L12 30Z':'M11 25L7 15L10 16L9 8L14 10L17 4L20 7Q30 1 35 9L39 7L38 13L41 13L37 26L33 16L31 19L28 14L22 19L23 14L17 19L17 15Z'}"/>
    <path d="M18 23v2m12-2v2" stroke="#382e28" stroke-linecap="round" stroke-width="2.7"/>
    ${glasses?'<path d="M14 23a4 4 0 1 0 8 0a4 4 0 1 0-8 0M26 23a4 4 0 1 0 8 0a4 4 0 1 0-8 0M22 23h4" fill="none" stroke="#393532"/>':''}
    <path d="M21 30q3 3 6 0" fill="none" stroke-linecap="round" stroke="#a75a49" stroke-width="1.5"/>
    ${girl?'<path d="M12 15l4-5" stroke="#ffeea4" stroke-width="2.5" stroke-linecap="round"/>':''}</svg>`
}
export function phone({book,cast,openMeet,back,updateBadge,audio}){
  const el=$('phone')
  el.innerHTML=`<div id="chatShell">
   <section id="friendsPane">
     <div class="phoneHead"><b>同学录</b><small id="metCount"></small><button aria-label="关闭同学录" id="bookBack">${icon('close')}</button></div>
     <div id="filterPeople">${['全部','已认识','女生','男生'].map(x=>'<button>'+x+'</button>').join('')}</div>
     <div id="friendList"></div>
   </section>
   <section id="conversation">
     <div class="phoneHead">
       <button id="toList" aria-label="返回名单">‹</button>
       <div id="identity"></div>
       <button id="visit">去见面</button>
       <button id="clearDM" title="清空本对话" aria-label="清空本对话"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16m-11 0V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg></button>
       <button id="closeDM" aria-label="关闭消息">${icon('close')}</button>
     </div>
     <div id="chatLog" role="log" aria-live="polite"></div>
     <div id="dmQuick"></div>
     <form id="sendForm">
       <input id="messageText" type="text" autocomplete="off" maxlength="120" enterkeyhint="send" placeholder="说点什么…" aria-label="输入消息">
       <button id="sendDM" type="submit">发送</button>
     </form>
     <div id="confirmClear" hidden><p>清空这段聊天和对方的聊天记忆？好感和剧情进度会保留。</p><button id="keepChat">取消</button><button id="deleteChat">清空</button></div>
   </section>
  </div>`
  const input=$('messageText'),log=$('chatLog'),list=$('friendList')
  const pending=new Map(),drafts=new Map()
  let active=null,filter=0
  function close(){input.blur();$('confirmClear').hidden=true;back()}
  $('closeDM').onclick=$('bookBack').onclick=close
  const filtered=()=>cast.filter(p=>filter===0||filter===1&&book.entries[p.id].met||filter===2&&p.gender==='女'||filter===3&&p.gender==='男')
   .sort((a,b)=>{
     const order=p=>book.entries[p.id].met?(book.entries[p.id].read?1:0):2
     return order(a)-order(b)||b.id-a.id
   })
  function renderList(){
    $('metCount').textContent='认识 '+book.met+' / '+cast.length
    const old=list.scrollTop
    list.replaceChildren()
    for(const p of filtered()){
      const t=book.entries[p.id],b=document.createElement('button')
      b.className='contact'
      b.dataset.id=p.id
      b.setAttribute('aria-pressed',String(p.id===active))
      b.innerHTML=face(p)+`<span><strong>${p.name}</strong><small></small></span><i></i>`
      b.querySelector('small').textContent=!t.met?p.club+' · '+p.place:pending.has(p.id)?'正在输入…':t.history.at(-1)?.text||p.club
      b.querySelector('i').textContent=t.met?(t.read?'♥ '+t.bond:'●'):'见面'
      if(!t.read)b.classList.add('unread')
      b.onclick=()=>select(p.id)
      list.append(b)
    }
    if(!list.childElementCount)list.textContent='还没有认识同学。点「全部」，挑一位去打个招呼吧。'
    list.scrollTop=old
  }
  function pick(k){
    filter=k
    Array.from($('filterPeople').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)))
    renderList()
  }
  Array.from($('filterPeople').children).forEach((b,i)=>b.onclick=()=>pick(i))
  function line(m,p){
    const b=document.createElement('div')
    b.className=m.me?'bubble mine':'bubble'
    if(!m.me)b.innerHTML=face(p)
    const msg=document.createElement('span')
    msg.textContent=m.text;msg.title=m.at||''
    b.append(msg);log.append(b)
  }
  function renderChat(){
    const p=cast[active],t=book.entries[active]
    const busy=pending.has(active)
    const id=$('identity')
    id.innerHTML=face(p)+`<div><b>${p.name}</b><small></small></div>`
    id.querySelector('small').textContent=busy?'正在输入…':p.club+(t.met?'　♥ '+t.bond:' · '+p.place)
    $('sendForm').hidden=$('dmQuick').hidden=$('clearDM').hidden=!t.met
    $('sendDM').disabled=busy
    log.replaceChildren()
    if(t.met){
      const info=document.createElement('div')
      info.id='privateNote'
      info.textContent=book.writable?'游戏角色 · 消息仅保存在本机':'当前无法保存，聊天仅在本次游戏内有效'
      log.append(info)
      for(const m of busy?t.history.slice(0,-1):t.history)line(m,p)
      if(busy)line({text:'···'},p)
      const quick=$('dmQuick')
      quick.replaceChildren()
      for(const text of ['你好呀',p.question,'你在哪？','猜谜','一起打球吗？']){
        const b=document.createElement('button')
        b.textContent=text;b.disabled=busy;b.onclick=()=>send(text)
        quick.append(b)
      }
      log.scrollTop=log.scrollHeight
    }else{
      const profile=document.createElement('div')
      profile.id='introCard'
      profile.innerHTML=face(p)+`<strong>${p.name}</strong><p>${p.gender}同学　·　${p.club}　·　喜欢${p.hobby}</p>
      <button id="firstMeet">去${p.place}打招呼</button><small>见面交谈后，就能在这里互发消息。</small>`
      log.append(profile)
      $('firstMeet').onclick=()=>openMeet(p.id)
    }
  }
  function select(id){
    if(active!==null)drafts.set(active,input.value)
    active=id;input.value=drafts.get(id)||''
    $('confirmClear').hidden=true;el.classList.add('inThread')
    if($('conversation').offsetWidth)book.read(active)
    updateBadge()
    renderChat();renderList()
  }
  function send(text){
    if(!text.trim()||pending.has(active)||!book.entries[active].met)return
    const id=active
    book.send(id,text)
    input.value='';drafts.delete(id)
    book.read(id);renderChat();renderList();updateBadge()
  }
  $('sendForm').onsubmit=e=>{e.preventDefault();send(input.value)}
  input.onkeydown=e=>{if(e.key==='Enter'&&e.isComposing)e.preventDefault()}
  $('visit').onclick=()=>openMeet(active)
  $('clearDM').onclick=()=>{input.blur();$('confirmClear').hidden=false}
  $('keepChat').onclick=()=>{$('confirmClear').hidden=true}
  $('deleteChat').onclick=()=>{
    clearTimeout(pending.get(active));pending.delete(active)
    book.remove(active);input.value='';drafts.delete(active)
    $('confirmClear').hidden=true;renderChat();renderList();updateBadge()
  }
  $('toList').onclick=()=>{input.blur();el.classList.remove('inThread');renderList()}
  function fit(){
    if(el.hidden)return
    // In forced landscape the on-screen keyboard covers the right of
    // the game. Keep the composer within the remaining visible rectangle.
    const v=window.visualViewport
    const {x,y}=viewport.point({clientX:(v?.offsetLeft||0)+(viewport.rotated?(v?.width||innerWidth):0),clientY:v?.offsetTop||0})
    el.style.left=x+'px'
    el.style.top=y+'px'
    el.style.width=((viewport.rotated?v?.height:v?.width)||viewport.width)+'px'
    el.style.height=((viewport.rotated?v?.width:v?.height)||viewport.height)+'px'
    if(active===null&&$('conversation').offsetWidth)select(filtered()[0]?.id??0)
    log.scrollTop=log.scrollHeight
  }
  window.visualViewport?.addEventListener('resize',fit)
  window.visualViewport?.addEventListener('scroll',fit)
  window.addEventListener('resize',fit)
  return {
    open(id){
      pick(0)
      // On a portrait phone opening the list alone must not mark a thread read.
      el.classList.toggle('inThread',id!=null)
      if(id!=null||$('conversation').offsetWidth)select(id??filtered()[0].id)
      else{
        if(active!==null)drafts.set(active,input.value)
        active=null;renderList()
      }
      fit()
    },
    incoming(id){
      clearTimeout(pending.get(id))
      pending.set(id,setTimeout(()=>{
        pending.delete(id)
        const seen=!el.hidden&&active===id&&$('conversation').offsetWidth>0
        if(seen){book.read(id);renderChat()}
        else book.entries[id].read=false
        book.save()
        if(!el.hidden)renderList()
        updateBadge();audio.message()
      },530+Math.random()*320))
    },
    close,escape(){
      if(!$('confirmClear').hidden){$('confirmClear').hidden=true;return}
      if(el.classList.contains('inThread')&&$('toList').offsetWidth){$('toList').click();return}
      close()
    }
  }
}
