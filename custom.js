function displayName(a){
 const name=esc(a.name),s=canColor(a)&&nickSettings(a.nickStyle)
 if(!s||s.mode==='plain')return name
 return `<span class="coloredNick ${s.mode}${s.neon?' neon':''}" style="--nickA:${s.start};--nickB:${s.end};--nickGlow:${s.glow}px">${name}</span>`
}
function nicknameDraft(f){
 const {mode,start,end,glow,neon}=f.elements
 return {mode:mode.value,start:start.value,end:end.value,glow:+glow.value,neon:neon.checked}
}
function nicknameEditor(){
 const a=state.account
 if(!canColor(a))return
 const s=a.nickStyle||{...nickDefaults,mode:'gradient',glow:6}
 modal('Стиль ника',`<form id="nickForm">
 <div class="nickPreview" aria-live="polite"></div>
 <label>Цвет ника<select name="mode">${[['plain','Обычный'],['color','Один цвет'],['gradient','Градиент'],['spectrum','Радуга']].map(([key,title])=>`<option value="${key}" ${key===s.mode?'selected':''}>${title}</option>`).join('')}</select></label>
 <div class="splitFields">
 <label>Основной цвет<input type="color" name="start" value="${s.start}"></label>
 <label>Второй цвет<input type="color" name="end" value="${s.end}"></label>
 </div>
 <label>Подсветка <output></output><input type="range" min="0" max="20" name="glow" value="${s.glow}"></label>
 <label class="confirm"><input type="checkbox" name="neon" ${s.neon?'checked':''}>Неоновый контур</label>
 <p class="finePrint">Стиль виден в кабинете и рейтинге. Чтобы убрать эффекты, выберите «Обычный».</p>
 <button class="primary wide">Сохранить стиль</button></form>${backButton}`)
 const f=$('#nickForm')
 function preview(){
   const style=nicknameDraft(f)
   $('.nickPreview').innerHTML=displayName({...a,nickStyle:style})+(a.verified?badge():'')
   f.querySelector('output').textContent=style.glow+' / 20'
   for(const name of ['start','end','glow','neon']){
     f.elements[name].disabled=style.mode==='plain'||name==='end'&&style.mode!=='gradient'
   }
 }
 f.oninput=preview
 preview()
}
async function saveNickname(f){
 state=await api({action:'setNickStyle',style:nicknameDraft(f)})
 render()
 await profile()
}
async function staffDesk(){
 busy=true
 try{
   state=await api()
   render()
   if(!manager())return await profile()
   const active=state.events.filter(e=>e.result===null).sort((a,b)=>a.deadline-b.deadline)
   modal('Панель администратора',`
    <button class="primary wide" data-act="create">${icon('Plus')}Создать событие</button>
    ${manager('settle')?`<h3>Открытые события · ${active.length}</h3>
    <p class="finePrint">Выберите событие и нажмите «Управление событием», чтобы подвести итоги или вернуть ставки.</p>
    <div class="staffList">${active.map(e=>`<button data-act="detail" data-id="${esc(e.id)}"><span>${esc(e.title)}<small>${label(e)} · ${date(e.deadline,true)}</small></span>${icon('ChevronRight')}</button>`).join('')}</div>`:'<p>Вам доступно создание событий.</p>'}
    ${backButton}`)
 }catch(err){error(err.message)}finally{busy=false}
}
let recoverySearch=''
async function recoveryPage(offset=0,search=''){
 if(state.account?.role!=='owner')return
 busy=true
 try{
   recoverySearch=search
   const {rows,more}=await api({action:'players',offset,search})
   modal('Восстановление доступа',`
   <p>Проверьте, что обращается сам игрок. Код для смены пароля работает один раз в течение 10 минут. Пароли игроков скрыты.</p>
   <form id="recoverySearch" class="inlineSearch"><input name="search" type="search" aria-label="Поиск игроков" placeholder="Имя или @юзернейм" maxlength="32" value="${esc(search)}"><button class="primary">Найти</button></form>
   ${search?'<button class="owner" data-act="recoveries">Все игроки</button>':''}
   <div class="staffList">${rows.map(r=>`<div><span>${displayName(r)}<small>@${esc(r.login)}</small></span>
    ${r.canReset?`<button data-act="resetPlayer" data-login="${esc(r.login)}">${icon('KeyRound')}Выдать код</button>`:`<small>${r.admin?'Защищённая роль':'Внешний вход'}</small>`}</div>`).join('')||'<p>Игроков не найдено</p>'}</div>
   <div class="row">${offset?`<button data-act="recoveries" data-i="${offset-50}">Назад</button>`:''}${more?`<button data-act="recoveries" data-i="${offset+50}">Далее</button>`:''}</div>${backButton}`)
 }catch(err){error(err.message)}finally{busy=false}
}
