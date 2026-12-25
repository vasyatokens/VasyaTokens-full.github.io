const $=s=>document.querySelector(s)
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const coin='<img class="coin" src="/coin.webp" alt="ВасятТокины">'
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const number=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')
const date=(t,full=false)=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:full?'long':'short',year:'numeric',...(full?{hour:'2-digit',minute:'2-digit'}:{})}).replace(' г.','').replace('. ',' ')
const odd=n=>'×'+(n/100).toFixed(2)
const pages=['События','Мои ставки','Избранное'],navIcons=['Compass','Ticket','Bookmark']
const topics=['LayoutGrid','Bitcoin','Trophy','Cpu','Gamepad2','Rocket','Clapperboard','Trees','Ellipsis']
let state, page=0, category=0, slide=0, busy=false, timer, adminPass='', focusEvent
const dlg=$('#dialog')
const find=id=>state.events.find(e=>e.id===id)
const openFor=e=>e.result===null&&e.deadline>Date.now()
const label=e=>e.result===-1?'Событие отменено':e.result!==null?'Итог · '+esc(e.options[e.result][0]):!openFor(e)?'Ждём результата':e.stake?'Ставка принята':'Приём ставок'
function toast(msg){
 clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false
 timer=setTimeout(()=>$('#toast').hidden=true,3200)
}
async function api(data){
 const r=await fetch('/api',data?{method:'POST',headers:{'Content-Type':'application/json','X-Game':'1'},body:JSON.stringify(data)}:{})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Ошибка сервера')
 return result
}
function pageSelect(p){
 page=p;category=p?0:design.feed;$('#query').value='';$('#sort').value=p===1?'new':p?'popular':design.order
 render();window.scrollTo(0,0)
}
function renderWallet(){
 const label=$('#wallet b')
 label.textContent=state.signed?number(state.balance):'Войти'
 label.classList.toggle('long',label.textContent.length>=10)
 $('#wallet').setAttribute('aria-label',state.signed?'Игровой баланс · '+label.textContent:'Войти')
}
function render(){
 syncDesign()
 $('#nav').innerHTML=pages.map((p,i)=>`<button data-act="page" data-i="${i}" class="${i===page?'active':''}">${icon(navIcons[i])}${p}</button>`).join('')
 $('#nav').insertAdjacentHTML('beforeend','<button data-act="rank">'+icon('Trophy')+'Рейтинг</button>')
 if(desktopMode)$('#pcPages').innerHTML=$('#nav').innerHTML
 $('.avatar').innerHTML=icon('UserRound')+(state.account?.verified?badge():'')
 renderWallet()
 $('#heading').textContent=pages[page]
 renderHero();list();updateHub()
}
function renderHero(d=design){
 const el=$('#hero')
 el.classList.remove('forgeBanner')
 if(!page&&d.hero==='cases')return caseBanner(el)
 if(!page&&d.hero==='upgrade')return upgradeBanner(el)
 const features=[d.hero,...['mars','btc','real'].filter(id=>id!==d.hero)].map(find).filter(e=>e&&openFor(e))
 el.hidden=page!==0||d.hero==='none'||!features.length
 if(el.hidden)return
 slide=(slide+features.length)%features.length
 const e=features[slide]
 el.style.backgroundImage='url(/'+({mars:'mars',btc:'banner-0',real:'banner-1'})[e.id]+'.webp)'
 el.innerHTML=`<div class="feature" data-id="${e.id}">
 <div class="featureLabel">${icon('Flame')}Главное событие</div>
 <h2><button data-act="detail">${e.id==='mars'?'Высадится ли человек<br>на Марсе до 2030 года?':esc(e.title)}</button></h2>
 <div class="meta">${icon('CalendarDays')}До ${date(e.deadline)}<i></i>${icon('Users')}${number(e.players)} ${plural(e.players)}</div>
 <div class="choices">${choices(e,true)}</div></div>
 ${features.length>1?`<div class="carousel"><button data-act="prev" aria-label="Предыдущее событие">${icon('ChevronLeft')}</button>${features.map((_,i)=>`<button aria-label="Слайд ${i+1}" class="dot ${i===slide?'current':''}" data-act="slide" data-i="${i}"></button>`).join('')}<button data-act="next" aria-label="Следующее событие">${icon('ChevronRight')}</button></div>`:''}`
}
function plural(n){return n%100>=11&&n%100<=14?'участников':n%10===1?'участник':[2,3,4].includes(n%10)?'участника':'участников'}
function choices(e,hero=false){
 if(e.stake||!openFor(e))return `<button class="status" data-act="detail">${icon(e.stake?'Ticket':'Clock3')}${e.stake?esc(e.options[e.choice][0])+' · '+number(e.stake)+' '+coin:label(e)}</button>`
 const opts=e.options.map(([name,rate],i)=>`<button class="outcome o${i}" data-act="bet" data-i="${i}"><span>${esc(name)}</span><b>${odd(rate)}</b></button>`)
 return opts.length>2&&!hero?`<button class="status" data-act="detail">${opts.length} вариантов · до ${odd(Math.max(...e.options.map(o=>o[1])))}</button>`:opts.join('')
}
function favorite(e){
 return `<button class="fav ${e.saved?'marked':''}" data-act="save" aria-pressed="${!!e.saved}" aria-label="${e.saved?'Убрать из избранного':'В избранное'}">${icon('Bookmark')}</button>`
}
function list(){
 const cats=['Все',...state.categories]
 $('#filters').innerHTML=cats.map((c,i)=>`<button data-act="filter" data-i="${i}" class="${category===i?'selected':''}">${icon(topics[i])}${c}</button>`).join('')
 const q=$('#query').value.toLowerCase().trim(),sort=$('#sort').value
 const all=state.events.filter(e=>(!category||cats[category]===e.category)&&(!page||(page===1?e.stake:e.saved))&&e.title.toLowerCase().includes(q)&&(sort!=='done'||e.result!==null))
 const max=e=>Math.max(...e.options.map(o=>o[1]))
 all.sort((a,b)=>(page===0&&(Number(openFor(b))-Number(openFor(a))))||({popular:b.players-a.players,new:(b.placed??b.created)-(a.placed??a.created),soon:a.deadline-b.deadline,high:max(b)-max(a)}[sort]||0))
 if(!page&&sort==='popular'&&!q&&!category&&all[0]?.id==='mars'&&all[0].players===0)all.push(all.shift())
 $('#grid').innerHTML=all.map(e=>`<article data-id="${e.id}">
 <div class="cardTop"><img src="/topic-${e.image}.webp" alt=""><div><small>${e.category}</small><h3><button data-act="detail">${esc(e.title)}</button></h3></div>${favorite(e)}</div>
 <div class="choices">${choices(e)}</div>
 <div class="foot">${e.stake?`<span>${label(e)}</span><span>${e.result===-1?'Возврат '+number(e.stake):e.result===null?'Выплата '+number(e.payout):e.result===e.choice?'Выигрыш '+number(e.payout):'Проигрыш'}</span>`:`<span>${icon('Clock3')}${openFor(e)?'До ':''}${date(e.deadline)}</span><span>${icon('Users')}${number(e.players)} ${plural(e.players)}</span>`}</div></article>`).join('')||
 `<div class="empty">${icon(navIcons[page])}<h3>${q||category||sort==='done'?'Событий не найдено':page===1?'У вас пока нет ставок':'В избранном пока пусто'}</h3><button class="primary" data-act="page" data-i="0">Все события</button></div>`
}
function modal(title,body){
 stopFlight();stopGame()
 dlg.innerHTML=`<div class="modalTitle"><h2>${title}</h2><button data-act="close" aria-label="Закрыть">${icon('X')}</button></div>${body}<div class="error" role="alert"></div>`
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function help(){
 modal('Как играть',`<div class="balance">${coin}<div><small>Игровой баланс</small><strong>${number(state.balance)}</strong></div></div>
 <p>На старте игрок получает 10 000 ВасятТокинов, администратор — 25 000. Купить их за деньги или вывести нельзя.</p>
 <p>Выберите событие, нажмите на вариант и укажите целое число монет. Можно сделать одну ставку на каждое событие. После подтверждения изменить её нельзя.</p>
 <p>При верном прогнозе сумма умножается на коэффициент. Например, 100 при ×10 принесут 1 000 монет, включая ставку. Дробная часть отбрасывается.</p>
 <p>Лимит одной ставки в прогнозах и «Ракете» — 100 млн монет. В апгрейдере шанс равен отношению цены вашего предмета к цене цели. При неудаче предмет сгорает. Предмет из инвентаря можно продать за его полную игровую цену.</p><p>Для открытия кейса купите сам кейс и ключ той же серии. Перед покупкой можно посмотреть все десять призов и шансы на них. Кейс и ключ расходуются при открытии, приз попадает в инвентарь апгрейдера.</p><p>Результат события объявляет владелец или администратор. При проигрыше ставка сгорает, при отмене возвращается. Дополнительные монеты можно получить в мини-играх и по промокодам.</p>${earnButtons()}`)
}
function detail(e,i){
 focusEvent=e.id
 const can=openFor(e)&&!e.stake
 const chosen=can&&i!==undefined
 const winner=e.result===e.choice&&e.stake&&e.result!==null
 modal(chosen?'Сделать ставку':'Событие',`<div data-id="${e.id}">
 <div class="summary"><img src="/topic-${e.image}.webp" alt=""><h3>${esc(e.title)}</h3>${favorite(e)}</div>
 <p class="meta">${icon('Clock3')}До ${date(e.deadline,true)} · ${e.players} ${plural(e.players)}</p>
 ${e.rules?`<p class="rules">${esc(e.rules)}</p>`:''}
 <div class="opts">${e.options.map(([name,rate],j)=>`<button data-act="bet" data-i="${j}" class="${i===j||e.choice===j?'picked':''}" ${can?'':'disabled'}>${e.result===j?icon('Check'):''}${esc(name)}<b>${odd(rate)}</b></button>`).join('')}</div>
 ${chosen?`<form id="bet" data-i="${i}"><label>Сумма ставки <span>Баланс · ${number(state.balance)}</span><input type="number" required id="stake" min="1" max="${Math.min(MAX_STAKE,state.balance)}" value="${Math.min(100,state.balance)}"></label>
 <div class="quick">${[100,500,1000,Math.min(state.balance,MAX_STAKE)].map((n,j)=>`<button type="button" data-act="amount" data-i="${n}" ${n>state.balance?'disabled':''}>${j===3?'Макс.':number(n)}</button>`).join('')}</div>
 <div class="row">Возможная выплата <b id="payout"></b></div>
 <button class="primary wide" ${state.balance<1?'disabled':''}>Подтвердить ставку</button>
 <small>Одна ставка на событие, до 100 млн монет. Отменить или изменить её нельзя.</small></form>`:can?'<p>Выберите вариант, чтобы указать сумму.</p>':`<p>${label(e)}</p>${e.stake?`<p>Ваша ставка · ${number(e.stake)}<br>${e.result===null?'Возможная выплата · '+number(e.payout):e.result===-1?'Возврат · '+number(e.stake):winner?'Выигрыш · '+number(e.payout):'Ставка проиграла'}</p>`:''}`}
 ${!chosen&&e.result===null?`<button class="owner" data-act="settle">${icon('LockKeyhole')}Управление событием</button>`:''}</div>`)
 if(chosen)calc()
}
function calc(){
 const form=$('#bet'),n=Number($('#stake').value)
 $('#payout').innerHTML=($('#stake').checkValidity()?number(Math.floor(n*find(focusEvent).options[form.dataset.i][1]/100)):'—')+' '+coin
}
function unlock(action){
 adminPass=''
 modal('Доступ владельца',`<p>Для этого действия нужны права на ${action==='create'?'создание событий':'подведение итогов'} или пароль владельца.</p><form id="unlock" data-next="${action}"><label>Пароль владельца<input type="password" name="password" required autofocus maxlength="200" autocomplete="current-password"></label><button class="wide primary">${icon('LockKeyhole')}Продолжить</button></form>`)
}
function variant(name='',rate=''){
 return `<div class="variant"><input aria-label="Название варианта" placeholder="Вариант" value="${name}" maxlength="36" required><input aria-label="Коэффициент" type="number" min="1.01" max="30" step=".01" placeholder="×" value="${rate}" required><button type="button" aria-label="Удалить вариант" data-act="remove">${icon('Trash2')}</button></div>`
}
function create(){
 modal('Создать событие',`<form id="new"><label>Вопрос<input name="title" minlength="5" maxlength="130" placeholder="Что произойдёт?" required></label>
 <label>Категория<select name="category">${state.categories.map(c=>'<option>'+c+'</option>').join('')}</select></label>
 <label>Приём ставок до <input name="deadline" type="datetime-local" required></label>
 <label>Условия определения результата<textarea name="rules" placeholder="Как проверить исход?" maxlength="600" rows="2"></textarea></label>
 <div class="row">Варианты и коэффициенты<button data-act="shuffle" type="button">${icon('Shuffle')}Случайные</button></div>
 <div id="variants">${variant('Да',2.4)}${variant('Нет',1.55)}</div>
 <button type="button" data-act="add">${icon('Plus')}Добавить вариант</button><small>От 2 до 6 вариантов. Коэффициенты от 1,01 до 30 должны различаться.</small>
 <button class="primary wide">Опубликовать событие</button></form>`)
}
function settle(){
 const e=find(focusEvent)
 modal('Подвести итоги',`<h3>${esc(e.title)}</h3><p>Приём ставок прекратится сразу. Выплаты будут начислены автоматически. Изменить решение нельзя.</p><form id="result"><label>Результат<select name="choice" required><option value="">Выберите исход</option>${e.options.map(([name],i)=>`<option value="${i}">${esc(name)}</option>`).join('')}<option value="-1">Отмена с возвратом ставок</option></select></label><label class="confirm"><input type="checkbox" required>Подтверждаю окончательный результат</label><button class="primary wide">Завершить событие</button></form>`)
}
function shuffle(){
 const pool=[1.11,1.24,1.53,1.87,2.1,2.7,3.8,4.55,5.25,6.6,7.2,9.5,10,12,15,17.5,20,25,30]
 document.querySelectorAll('.variant input[type=number]').forEach(input=>{input.value=pool.splice(Math.floor(Math.random()*pool.length),1)[0]})
}
function error(msg){if(dlg.open)$('#dialog .error').textContent=msg;else toast(msg)}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-act]')
 if(!b||busy||!state)return
 const action=b.dataset.act,i=Number(b.dataset.i),id=b.closest('[data-id]')?.dataset.id,e=find(id)
 if(!state.signed&&(['save','bet','create','settle','profile','wallet','promo','play','rocket'].includes(action)||(action==='page'&&i)))return login()
 switch(action){
 case 'cases':await loadCases();break
 case 'caseAction':await handleCase(b);break
 case 'nickname':nicknameEditor();break
 case 'staffDesk':await staffDesk();break
 case 'recoveries':await recoveryPage(i||0,b.hasAttribute('data-i')?recoverySearch:'');break
 case 'installPC':await installDesktop();break
 case 'settings':settings();break
 case 'password':passwordScreen();break
 case 'resetCode':passwordScreen(true);break
 case 'rank':await ranking(b.dataset.tab||'balance');break
 case 'players':await ranking('balance',true,i||0,b.hasAttribute('data-i')?playerSearch:'');break
 case 'roleEditor':editRoles(i);break
 case 'rolesBack':await ranking('balance',true,managedOffset,playerSearch);dlg.scrollTop=managedScroll;break
 case 'promoList':await showCodes();break
 case 'selfGrant':case 'selfDebit':grantScreen(null,action==='selfDebit');break
 case 'grant':case 'debit':grantScreen(b.closest('.manageActions'),action==='debit');break
 case 'copyPromo':await copyCode(b);break
 case 'appearance':designScreen();break
 case 'designReset':designScreen(defaults);break
 case 'upgrader':await openUpgrader();break
 case 'forge':await forgeAction(b);break
 case 'resetPlayer':resetScreen(b.dataset.login);break
 case 'exitChat':await api({action:'logout'});window.location.assign('/signout-with-chatgpt?return_to='+(mobileBeta?'/beta':desktopMode?'/pc/':'/'));break
 case 'promo':promo();break
 case 'games':games();break
 case 'play':await startGame(b.dataset.game);break
 case 'answer':await answerGame(i);break
 case 'mobileHome':mobileView(true);break
 case 'mobileSet':await mobilePicker(i);break
 case 'mobileBag':await mobilePicker(null);break
 case 'page':dlg.close();mobileView(false);pageSelect(i);break
 case 'slide':slide=i;renderHero();break
 case 'next':case 'prev':slide+=action==='next'?1:-1;renderHero();break
 case 'filter':category=i;list();break
 case 'detail':detail(e);break
 case 'bet':detail(e,i);break
 case 'amount':$('#stake').value=i;calc();break
 case 'help':help();break
 case 'wallet':case 'profile':await profile();break
 case 'ledger':await profile(b.dataset.filter);break
 case 'ledgerRefresh':await profile(historyFilter);break
 case 'ledgerNext':await profile(historyFilter,historyPage+25);break
 case 'ledgerPrev':await profile(historyFilter,Math.max(0,historyPage-25));break
 case 'login':case 'register':login(action==='register');break
 case 'logout':case 'passkey':case 'steam':await accountAction(action,b.dataset.kind);break
 case 'rocket':await openRocket();break
 case 'fuel':$('#fuel').value=i;break
 case 'cash':await checkFlight(flightUI,true);break
 case 'close':dlg.close();break
 case 'create':case 'settle':
   if(manager(action)){adminPass='';action==='create'?create():settle()}else unlock(action)
   break
 case 'add':if($('#variants').children.length<6){$('#variants').insertAdjacentHTML('beforeend',variant());$('#variants').lastElementChild.firstElementChild.focus()}else error('Максимум 6 вариантов.');break
 case 'remove':if($('#variants').children.length>2)b.parentElement.remove();else error('Оставьте минимум 2 варианта.');break
 case 'shuffle':shuffle();break
 case 'save':
   busy=true
   try{state=await api({action:'save',id,saved:!e.saved});render();if(dlg.open)b.outerHTML=favorite(find(id));else toast(e.saved?'Убрано из избранного':'Добавлено в избранное')}
   catch(err){error(err.message)}finally{busy=false}
 }
})
dlg.onclose=()=>{if(dlg.open)return;endPreview();dlg.innerHTML='';adminPass='';stopFlight();stopGame()}
dlg.oncancel=e=>{if(busy)e.preventDefault()}
dlg.addEventListener('input',ev=>{if(ev.target.id==='stake')calc();$('#dialog .error').textContent=''})
dlg.addEventListener('submit',async ev=>{
 ev.preventDefault();if(busy)return
 const f=ev.target,data=Object.fromEntries(new FormData(f))
 busy=true;dlg.setAttribute('aria-busy','true')
 try{
   if(['playerSearch','newPromo','grant'].includes(f.id))return await ownerSubmit(f,data)
   if(f.id==='nickForm')return await saveNickname(f)
   if(f.id==='recoverySearch')return await recoveryPage(0,data.search)
   if(f.id==='roles')return await saveRoles(f)
   if(f.id==='design')return await saveDesign(f)
   if(['editProfile','changePassword','issueReset','completeReset'].includes(f.id))return await accountSubmit(f.id,data)
   if(f.id==='credentials'){
     if(f.dataset.action==='register'&&data.password!==data.again)return error('Пароли не совпадают.')
     await api({action:f.dataset.action,login:data.login,email:data.email,password:data.password})
     return await authComplete()
   }
   if(f.id==='launch')return await launch(data)
   if(f.id==='promo'){
     state=await api({action:'redeem',code:data.code})
     render();promo(state.bonus.amount)
   }else if(f.id==='unlock'){
     await api({action:'unlock',password:data.password});adminPass=data.password
     return f.dataset.next==='create'?create():settle()
   }
   if(f.id==='bet'){
     state=await api({action:'bet',id:focusEvent,stake:Number($('#stake').value),choice:Number(f.dataset.i)})
     dlg.close();render();toast('Ставка принята')
   }else if(f.id==='new'){
     const options=Array.from(document.querySelectorAll('.variant'),row=>[row.children[0].value,Math.round(Number(row.children[1].value)*100)])
     state=await api({...data,deadline:Date.parse(data.deadline),action:'create',options,password:adminPass})
     dlg.close();mobileView(false);pageSelect(0);$('#sort').value='new';list();toast('Событие опубликовано')
   }else if(f.id==='result'){
     state=await api({action:'settle',password:adminPass,id:focusEvent,choice:Number(data.choice)})
     dlg.close();render();toast('Событие завершено')
   }
 }catch(err){error(err.message)}finally{busy=false;dlg.removeAttribute('aria-busy')}
})
$('#query').oninput=$('#sort').onchange=()=>state&&list()
async function load(){
 const before=state
 try{const data=await api();if(!busy&&!dlg.open&&before===state){state=data;render()}}
 catch(e){if(!state){mobileView(false);$('#grid').innerHTML='<div class="empty">События не загрузились. <a href="">Повторить</a></div>'}}
}
load().then(()=>{
 const params=new URLSearchParams(location.search),status=params.get('login')
 if(!state)return
 if(desktopMode&&['rocket','upgrader','cases'].includes(params.get('mode'))){
   history.replaceState(null,'','/pc/')
   $('.heading [data-act="'+params.get('mode')+'"]').click()
   return
 }
 if(mobileBeta&&['rocket','upgrader','cases'].includes(params.get('mode'))){
   history.replaceState(null,'','/beta')
   $('.mobileHub [data-act="'+params.get('mode')+'"]').click()
   return
 }
 if(!status)return
 history.replaceState(null,'',mobileBeta?'/beta':desktopMode?'/pc/':'/')
 if(status==='ok'&&state.signed)profile()
 else {login();error('Не удалось подтвердить вход через Steam. Повторите попытку.')}
})
setInterval(()=>{if(!document.hidden&&!busy&&!dlg.open)load()},30000)
