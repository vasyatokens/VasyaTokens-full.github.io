const badge=()=>`<span class="verified" role="img" aria-label="Подтверждённый аккаунт" title="Подтверждённый аккаунт">${icon('BadgeCheck')}</span>`
const manager=(action='create')=>(action==='settle'?canSettle:canCreate)(state.account?.role)
function roleTags(roles){
 if(!roles?.length)return ''
 return '<div class="roleTags">'+roles.map(key=>`<span class="roleTag ${key}">${roleTitles[key]}</span>`).join('')+'</div>'
}
const backButton='<button class="owner" data-act="profile">'+icon('UserRound')+'В кабинет</button>'
function settings(){
 const a=state.account,locked=a.nextRename>Date.now()
 modal('Настройки профиля',`
 <form id="editProfile">
 <label>Имя<input name="name" maxlength="32" autocomplete="nickname" value="${esc(a.name)}" required></label>
 <small>Это имя видно в рейтинге. Его можно менять в любое время.</small>
 <label>Юзернейм для входа<input name="login" value="${esc(a.login)}" maxlength="24" minlength="3" autocapitalize="off" autocomplete="username" ${locked?'readonly':''} required></label>
 <small>${locked?'Следующее изменение · '+date(a.nextRename,true):'Менять можно раз в 14 дней. Доступны буквы, цифры и _.'}</small>
 ${a.email?'<p class="finePrint">Почта для входа · '+esc(a.email)+'</p>':''}
 <button class="primary wide">Сохранить изменения</button></form>
 <div class="opts"><button data-act="password">${icon('KeyRound')}${a.hasPassword?'Изменить пароль':'Установить пароль для входа'}</button>
 <button data-act="login">${icon('UserRound')}Войти в другой аккаунт</button></div>
 ${backButton}`)
}
function passwordScreen(reset=false){
 const has=state.account?.hasPassword
 modal(reset?'Восстановить доступ':has?'Сменить пароль':'Создать пароль',`
 <form id="${reset?'completeReset':'changePassword'}">
 ${reset?'<label>Одноразовый код от владельца<input name="code" autocomplete="one-time-code" required></label>':has?'<label>Текущий пароль<input name="current" type="password" autocomplete="current-password" required></label>':'<p>Пароль для ВасятТокинов позволит входить по юзернейму @'+esc(state.account.login)+'. Пароль стороннего сервиса останется прежним.</p>'}
 <label>Новый пароль<input type="password" name="password" minlength="8" maxlength="128" required autocomplete="new-password"></label>
 <label>Повторите пароль<input type="password" name="again" minlength="8" maxlength="128" required autocomplete="new-password"></label>
 <small>Не менее 8 символов. Остальные игровые сеансы завершатся.</small>
 <button class="primary wide">Сохранить пароль</button>
 </form>${reset?'<button class="owner" data-act="login">Вернуться ко входу</button>':backButton}`)
}
function resetScreen(login){
 modal('Код восстановления',`<p>Код для @${esc(login)} действует 10 минут. Передавайте его только самому игроку после подтверждения личности.</p>
 <form id="issueReset"><input type="hidden" name="login" value="${esc(login)}"><label>Пароль владельца<input type="password" name="ownerPassword" required autocomplete="off"></label>
 <button class="primary wide">Создать одноразовый код</button></form><button data-act="recoveries" class="owner">К восстановлению доступа</button>`)
}
async function accountSubmit(form,data){
 if(form==='issueReset'){
   const res=await api({action:form,...data})
   modal('Код для @'+esc(data.login),`<p>Игроку нужно нажать «У меня есть код восстановления» при входе и выбрать новый пароль.</p>
   <label>Действует 10 минут<input readonly value="${esc(res.code)}"></label><button data-act="recoveries" class="owner">К восстановлению доступа</button>`)
   return
 }
 if(form==='editProfile'){
   state=await api({action:form,...data});render()
   await profile();return
 }
 if(data.password!==data.again)return error('Пароли не совпадают.')
 await api({action:form,...data})
 if(form==='completeReset'){login();$('.finePrint').textContent='Пароль изменён. Войдите с новым паролем.';return}
 state=await api();render()
 modal('Пароль сохранён',`<p>Теперь можно войти по юзернейму @${esc(state.account.login)} и новому паролю.</p>${backButton}`)
}
let playerSearch='',managedPlayers=[],managedOffset=0,managedScroll=0
async function ranking(tab='balance',manage=false,offset=0,search='',savedUser=''){
 if(manage)playerSearch=search
 busy=true
 try{
   const {rows,more}=await api({action:manage?'players':'standings',tab,offset,search})
   if(manage){managedPlayers=rows;managedOffset=offset}
   const bets=tab==='bets'
   modal(manage?'Управление игроками':'Рейтинг игроков',`
   ${manage?`<form id="playerSearch" class="inlineSearch"><input name="search" type="search" aria-label="Поиск игроков" placeholder="Имя или @юзернейм" maxlength="32" value="${esc(search)}"><button class="primary">Найти</button></form>
   ${search?'<button class="owner" data-act="players">Все игроки</button>':''}`:`
   <div class="switchBar"><button data-act="rank" data-tab="balance" class="${bets?'':'on'}">${icon('Coins')}По монетам</button><button data-act="rank" data-tab="bets" class="${bets?'on':''}">${icon('Ticket')}По ставкам</button></div>
   <p class="finePrint">${bets?'Количество ставок на события за всё время. При равенстве выше игрок с большей суммой ставок.':'Игроки с самым большим балансом ВасятТокинов.'}</p>`}
   <div class="standings">${rows.map((player,i)=>`<div class="rankRow ${manage?'manageRow':''} ${player.me?'self':''}">
   ${!manage?`<span class="place">${i<3?icon('Medal'):''}${i+1}</span>`:''}
   <div><strong>${displayName(player)} ${player.verified?badge():''}</strong>
   <small>${player.login?'@'+esc(player.login):'Игрок'}${player.me?' · Вы':''}${manage?' · '+esc(player.method||'ChatGPT'):''}</small>${roleTags(player.roles)}</div>
   <b>${number(bets?player.bets:player.balance)} ${bets?icon('Ticket'):coin}</b>
   ${manage&&player.user===savedUser?'<div role="status" class="roleSaved">Изменения сохранены</div>':''}
   ${manage?`<section class="manageActions" data-user="${esc(player.user)}" data-login="${esc(player.login)}" data-balance="${player.balance}">
    <button data-act="roleEditor" data-i="${i}">${icon('UserCog')}Роли и галочка</button>
    <button data-act="grant">${icon('Plus')}Начислить</button>
    <button class="debit" data-act="debit">${icon('Minus')}Списать</button>`:''}
   ${manage&&player.canReset?`<button data-act="resetPlayer" data-login="${esc(player.login)}" aria-label="Выдать код восстановления">${icon('KeyRound')}Код</button>`:''}${manage?'</section>':''}</div>`).join('')||(manage?'<p>Игроки не найдены.</p>':'<p>Ставок пока нет.</p>')}</div>
   ${manage?`<div class="ledgerFooter">${offset?'<button data-act="players" data-i="'+(offset-50)+'">Назад</button>':''}${more?'<button data-act="players" data-i="'+(offset+50)+'">Дальше</button>':''}</div>${backButton}`:more?'<small>Показаны первые 50 игроков.</small>':''}`)
   if(savedUser){
     dlg.scrollTop=managedScroll
     $('.roleSaved')?.scrollIntoView?.({block:'nearest'})
   }
 }catch(err){error(err.message)}finally{busy=false}
}

function editRoles(index){
 const player=managedPlayers[index]
 if(!player||state.account?.role!=='owner')return
 managedScroll=dlg.scrollTop
 const descriptions={
   admin:'Создание и завершение событий, оформление ника',
   deputyAdmin:'Создание событий',
   betaTester:'Метка участника бета-теста',
   tester:'Метка участника тестирования'
 }
 modal('Роли и галочка',`
   <form id="roles" data-index="${index}">
    <div class="rolePreview">
     <strong>${displayName(player)} <span id="previewBadge"></span></strong>
     <small>@${esc(player.login)}</small>
     <div id="previewRoles"></div>
    </div>
    <label class="roleChoice badgeChoice">
     <input type="checkbox" name="verified" ${player.verified?'checked':''}>
     <div>Синяя галочка ${badge()}<small>Показывается рядом с именем. Дополнительных прав не даёт.</small></div>
    </label>
    <div class="row"><h3>Роли</h3><button type="button" class="clearRoles">Снять все роли</button></div>
    <p class="roleHelp">Можно выбрать несколько. Только основной владелец управляет ролями, галочками, монетами и промокодами.</p>
    ${player.role==='owner'?'<p class="roleHelp">Основная роль владельца сохранится при любых изменениях.</p>':''}
    <div class="roleList">
    ${assignableRoles.map(key=>`<label class="roleChoice">
     <input type="checkbox" name="roles" value="${key}" ${player.roles.includes(key)?'checked':''}>
     <div>${roleTitles[key]}<small>${descriptions[key]||'Создание событий и подведение итогов'}</small></div>
    </label>`).join('')}
    </div>
    <button class="primary wide" type="submit">${icon('Check')}Сохранить</button>
   </form>
   <button class="owner" data-act="rolesBack">К списку игроков</button>`)
 const form=$('#roles')
 function preview(){
   const data=new FormData(form),roles=data.getAll('roles')
   const checked=data.has('verified')
   if(player.role==='owner')roles.unshift('owner')
   $('#previewRoles').innerHTML=roleTags(roles.length?roles:['player'])
   $('#previewBadge').innerHTML=checked?badge():''
   form.querySelector('button[type=submit]').disabled=checked===player.verified&&roles.join()===player.roles.join()
   form.querySelector('.clearRoles').disabled=!data.has('roles')
 }
 form.onchange=preview
 form.querySelector('.clearRoles').onclick=()=>{
   for(const box of form.querySelectorAll('input[name=roles]'))box.checked=false
   preview()
 }
 preview()
}
async function saveRoles(form){
 const player=managedPlayers[form.dataset.index]
 const data=new FormData(form)
 const {user,login,version}=player
 const updated=await api({action:'updateRoles',user,login,version,roles:data.getAll('roles'),verified:data.has('verified')})
 if(updated.me){
   const {role,roles,verified}=updated
   Object.assign(state.account,{role,roles,verified})
   render()
 }
 await ranking('balance',true,managedOffset,playerSearch,user)
}
