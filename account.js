import {startAuthentication,startRegistration} from '@simplewebauthn/browser'

function login(register=false){
 modal(register?'Создать аккаунт':'Войти в кабинет',`
 <div class="switchBar"><button data-act="login" class="${register?'':'on'}">Вход</button><button data-act="register" class="${register?'on':''}">Регистрация</button></div>
 <form id="credentials" data-action="${register?'register':'signin'}">
 ${register?'<label>Почта<input type="email" name="email" autocomplete="email" autocapitalize="off" required maxlength="254" placeholder="name@example.com"></label><label>Юзернейм<input name="login" autocomplete="username" autocapitalize="off" minlength="3" maxlength="24" placeholder="Можно оставить пустым"></label>':'<label>Логин или почта<input name="login" required maxlength="254" autocomplete="username" autocapitalize="off" placeholder="Ваш юзернейм или почта"></label>'}
 <label>Пароль<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="${register?'new-password':'current-password'}" placeholder="От 8 символов"></label>
 ${register?'<label>Повторите пароль<input name="again" type="password" required autocomplete="new-password"></label><small>Можно войти по почте или юзернейму. Почта не отображается в рейтинге.</small>':''}
 <button class="wide primary">${register?'Зарегистрироваться':'Войти'}</button>
 </form>
 ${register?'':'<button class="owner" data-act="resetCode">У меня есть код восстановления</button>'}
 <div class="divider">или</div>
 <div class="methods">
 <button data-act="passkey" data-kind="${register?'register':'login'}">${icon('Fingerprint')}${register?'Создать аккаунт с ключом доступа':'Войти по ключу доступа'}</button>
 <button data-act="steam">${icon('Gamepad2')}Steam</button>
 <a href="/signin-with-chatgpt?return_to=${mobileBeta?'/beta':desktopMode?'/pc/':'/'}" target="_top">${icon('LogIn')}ChatGPT</a></div>
 <p class="finePrint">У каждого способа входа свой баланс. Чтобы видеть прежние ставки, выберите тот же способ, что и раньше.</p>`)
 if(mobileBeta&&navigator.userAgent.includes('VTAndroid/')){
   $('.methods').innerHTML='<a href="/beta-browser">Открыть в браузере</a>'
   $('.finePrint').textContent='Для входа в приложение используйте игровой пароль. Если входили через ChatGPT, Steam или ключ доступа, откройте сайт в браузере и задайте пароль в настройках своего кабинета.'
 }
}
async function authComplete(){
 const data=await api()
 if(!data.signed)throw Error('Не удалось сохранить вход. Проверьте разрешение на использование cookie.')
 state=data
 pageSelect(0)
 await profile()
}
async function accountAction(action,kind){
 busy=true
 dlg.setAttribute('aria-busy','true')
 try{
   if(action==='steam'){
     const res=await api({action:'steam',view:desktopMode?'pc':mobileBeta?'beta':'web'})
     if(new URL(res.url).origin==='https://steamcommunity.com')window.location.assign(res.url)
   }else if(action==='logout'){
     await api({action})
     window.location.assign(mobileBeta?'/beta':desktopMode?'/pc/':'/')
   }else{
     if(!window.PublicKeyCredential)throw Error('На этом устройстве ключи доступа недоступны.')
     const {options,id}=await api({action:'keyOptions',mode:kind})
     const credential=kind==='register'?await startRegistration({optionsJSON:options}):await startAuthentication({optionsJSON:options})
     await api({action:'keyVerify',credential,id})
     await authComplete()
   }
 }catch(err){
   error(err.name==='NotAllowedError'||err.name==='AbortError'?'Подтверждение отменено. Вы можете повторить попытку.':err.message)
 }finally{busy=false;dlg.removeAttribute('aria-busy')}
}
let historyPage=0,historyFilter=''
async function profile(filter='',offset=0,fresh=null){
 const player=state.account
 if(!player)return login()
 historyFilter=filter;historyPage=offset
 const tabs=[['','Все'],['in','Начисления'],['out','Списания']]
 modal('Личный кабинет',`
   <div class="balance personal">${coin}<div>
   <span class="playerName">${displayName(player)} ${player.verified?badge():''}</span>
   <small>@${esc(player.login)} · ${esc(player.method)}</small>
   ${roleTags(player.roles)}
   <strong id="myBalance">${number(state.balance)}</strong><small>ВасятТокины</small></div>
   ${player.method==='ChatGPT'?'<button data-act="exitChat">'+icon('LogOut')+'Выйти</button>':'<button data-act="logout">'+icon('LogOut')+'Выйти</button>'}</div>
   ${player.role==='owner'?`<div class="ownerCredit"><button data-act="selfGrant" class="primary">${icon('Plus')}Начислить себе</button><button data-act="selfDebit" class="debit">${icon('Minus')}Списать у себя</button></div>`:''}
   <div class="myActions">
    ${navigator.userAgent.includes('VTAndroid/')?'':'<a class="getAndroid" href="/download">Скачать для Android</a>'}
    ${desktopMode?'<button data-act="installPC">'+icon('Download')+'Установить на ПК</button>':!mobileBeta?'<a class="getDesktop" href="/pc/">'+icon('Monitor')+'Версия для ПК</a>':''}
    <button data-act="settings">${icon('Settings2')}Настройки</button><button data-act="rank">${icon('Trophy')}Рейтинг</button>
    <button data-act="appearance">${icon('Palette')}Оформление</button>
    <button data-act="login">${icon('UserRound')}Другой аккаунт</button>
    ${manager()?'<button data-act="staffDesk">'+icon('ShieldCheck')+'Панель администратора</button>':''}
    ${canColor(player)?'<button data-act="nickname">'+icon('Paintbrush')+'Стиль ника</button>':''}
    ${player.role==='owner'?'<button data-act="recoveries">'+icon('KeyRound')+'Восстановление</button>':''}
    ${player.role==='owner'?'<button data-act="players">'+icon('Users')+'Игроки</button><button data-act="promoList">'+icon('Gift')+'Промокоды</button>':''}
   </div>
   ${earnButtons()}
   <div class="row"><h3>История операций</h3><button data-act="ledgerRefresh" aria-label="Обновить историю">${icon('RefreshCw')}</button></div>
   <div class="switchBar filtersLedger">${tabs.map(([v,label])=>`<button data-act="ledger" data-filter="${v}" class="${filter===v?'on':''}">${label}</button>`).join('')}</div>
   <div class="ledger" aria-live="polite"><p>Загружаем операции…</p></div>
   <div class="ledgerFooter"></div>
   <div class="profileLinks"><button data-act="page" data-i="1">${icon('Ticket')}Мои ставки</button><button data-act="page" data-i="2">${icon('Bookmark')}Избранное</button><button data-act="help">${icon('CircleHelp')}Правила</button></div>`)
 const content=$('.ledger')
 try{
   const ledger=fresh||await api({action:'ledger',filter,offset})
   if(!content.isConnected)return
   if(!fresh&&ledger.marks&&JSON.stringify([player.role,player.roles,player.verified,player.nickStyle])!==JSON.stringify([ledger.marks.role,ledger.marks.roles,ledger.marks.verified,ledger.marks.nickStyle])){
     Object.assign(player,ledger.marks)
     state.balance=ledger.balance
     render()
     return profile(filter,offset,ledger)
   }
   state.balance=ledger.balance
   renderWallet()
   $('#myBalance').textContent=number(state.balance)
   content.innerHTML=ledger.items.map(operation).join('')||'<p>Здесь появятся операции с монетами.</p>'
   $('.ledgerFooter').innerHTML=(offset?'<button data-act="ledgerPrev">Назад</button>':'')+(ledger.more?'<button data-act="ledgerNext">Дальше</button>':'')
 }catch{
   content.innerHTML='<p>Не удалось загрузить историю. Остальные функции кабинета доступны.</p><button class="owner" data-act="ledgerRefresh">Повторить</button>'
 }
}
function operation(item){
 const {kind,amount,moment,rate}=item
 let text=item.detail
 const labels={opening:'Стартовый баланс',bet:'Ставка',win:'Выигрыш',refund:'Возврат ставки',launch:'Ракета · ставка',cash:'Ракета · выплата',reward:'Мини-игра'}
 const symbols={opening:'Coins',bet:'Ticket',win:'Trophy',refund:'Undo2',launch:'Rocket',cash:'Rocket',reward:'Gamepad2'}
 if(kind==='reward'){
   if(text.startsWith('promo:')){labels.reward='Промокод';symbols.reward='Gift';text=''}
   else if(text.startsWith('debit:')){labels.reward='Списание владельцем';symbols.reward='Minus';text=''}
   else if(text.startsWith('grant:')){labels.reward='Начисление владельца';symbols.reward='Coins';text=''}
   else if(/^(chest|key):/.test(text)){
     const [kind,idx]=text.split(':')
     labels.reward=kind==='chest'?'Покупка кейса':'Покупка ключа'
     symbols.reward=kind==='chest'?'Box':'KeyRound';text=caseTypes[idx]?.name||''
   }
   else if(/^(buy|sell):/.test(text)){
     labels.reward=text.startsWith('buy:')?'Покупка предмета':'Продажа предмета'
     symbols.reward='Gem';text=collection.find(c=>c.price===Math.abs(amount))?.name||'Апгрейдер'
   }
   else text=gameInfo[text.split(':')[2]]?.[0]||'Награда'
 }
 if(kind==='launch'&&text==='Ставка')text=''
 const details=[text,rate?odd(rate):''].filter(Boolean).join(' · ')
 const when=moment?date(moment,true):kind==='opening'?'При создании аккаунта':'Дата не сохранена'
 return `<div class="operation ${amount>0?'plus':'minus'}"><span>${icon(symbols[kind])}</span><div><strong>${labels[kind]}</strong>
 ${details?`<small>${esc(details)}</small>`:''}<small>${esc(when)}</small></div><b>${amount>0?'+':'−'}${number(Math.abs(amount))} ${coin}</b></div>`
}
