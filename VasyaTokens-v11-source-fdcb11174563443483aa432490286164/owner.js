async function showCodes(){
 busy=true
 try{promoManager(await api({action:'promoList'}))}catch(err){error(err.message)}finally{busy=false}
}
function promoManager({codes},created=false){
 modal('Промокоды владельца',`
   <form id="newPromo">
    <div class="splitFields">
    <label>Промокод<input name="code" maxlength="64" required placeholder="Например, VASYA" autocapitalize="off" autocomplete="off"></label>
    <label>Награда в монетах<input name="amount" type="number" min="1" step="1" required placeholder="10 000"></label>
    </div>
    <button class="primary wide">${icon('Plus')}Создать промокод</button>
    <small>Один раз на аккаунт. Регистр букв не важен.</small>
   </form>
   ${created?'<p class="got" role="status">Промокод создан и доступен игрокам.</p>':''}
   <div class="row"><h3>Все коды · ${codes.length}</h3></div>
   <div class="standings">${codes.map(c=>`<div class="rankRow">
    <div><strong>${esc(c.code)}</strong><small>Активаций · ${number(c.uses)}</small></div>
    <b>${number(c.amount)} ${coin}</b>
    <button data-act="copyPromo" aria-label="Скопировать код" data-code="${esc(c.code)}">${icon('Copy')}</button>
   </div>`).join('')||'<small>Кодов пока нет</small>'}</div>${backButton}`)
}
async function copyCode(b){
 try{await navigator.clipboard.writeText(b.dataset.code);b.innerHTML=icon('Check')}
 catch{error('Не удалось скопировать. Выделите текст кода вручную.')}
}
function grantScreen(b,debit){
 const self=!b
 const {user,login,balance}=self?{user:'',login:state.account.login,balance:state.balance}:b.dataset
 const verb=debit?'Списать':'Начислить'
 const target=self?(debit?'с моего баланса':'на мой баланс'):(debit?'у игрока @':'игроку @')+esc(login)
 const empty=debit&&Number(balance)<1
 modal(verb+' '+(self?(debit?'у себя':'себе'):'монеты'),`
 <div class="balance personal">${coin}<div><strong>@${esc(login)}</strong><small>Баланс · ${number(balance)}</small></div></div>
 ${empty?'<p>На балансе нет монет для списания.</p>':`
 <form id="grant" data-debit="${debit}" data-self="${self}" data-user="${esc(user)}" data-login="${esc(login)}" data-id="${crypto.randomUUID()}">
  <label>Сколько ${debit?'списать':'добавить'}<input type="number" required name="amount" inputmode="numeric" min="1" step="1" ${debit?'max="'+balance+'"':''} placeholder="Сумма в монетах" autofocus></label>
  ${debit?'<div class="row"><button type="button" class="allCoins">Весь баланс</button><span id="afterDebit" aria-live="polite"></span></div>':''}
  <label class="confirm"><input type="checkbox" required>Подтверждаю ${debit?'списание':'начисление'} ${target}</label>
  <button type="submit" class="primary wide ${debit?'debit':''}">${verb}</button>
 </form>`}
 ${self?backButton:'<button class="owner" data-act="players">К списку игроков</button>'}`)
 if(empty)return
 const input=$('#grant input[name=amount]')
 input.oninput=()=>{
   $('#grant .confirm input').checked=false
   const n=input.valueAsNumber,ok=input.validity.valid&&Number.isSafeInteger(n)
   $('#grant button[type=submit]').textContent=verb+(ok?' '+number(n):'')
   if(debit)$('#afterDebit').textContent=ok?'Останется · '+number(Number(balance)-n):''
 }
 if(debit)$('#grant .allCoins').onclick=()=>{input.value=balance;input.dispatchEvent(new Event('input',{bubbles:true}))}
}
async function ownerSubmit(form,data){
 if(form.id==='playerSearch')return ranking('balance',true,0,data.search)
 if(form.id==='newPromo')return promoManager(await api({action:'newPromo',code:data.code,amount:Number(data.amount)}),true)
 const {id,user,login}=form.dataset
 const self=form.dataset.self==='true',debit=form.dataset.debit==='true'
 const action=debit?(self?'selfDebit':'debit'):(self?'selfGrant':'grant')
 const result=await api({action,id,...(self?{}:{user,login}),amount:Number(data.amount)})
 if(result.balance!=null){state.balance=result.balance;render()}
 modal(debit?'Монеты списаны':'Монеты начислены',`<div class="giftPanel">${coin}<div><strong>${debit?'−':'+'}${number(result.amount)}</strong><small>@${esc(result.login)} · Баланс ${number(result.remaining)}</small></div></div>
 ${self?'<button class="primary wide" data-act="profile">В кабинет</button>':'<button class="primary wide" data-act="players">К списку игроков</button>'+backButton}`)
}
