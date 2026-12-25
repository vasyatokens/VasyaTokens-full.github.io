let flightUI=null
function stopFlight(){
 if(flightUI){
   clearTimeout(flightUI.poll)
   cancelAnimationFrame(flightUI.frame)
   flightUI=null
 }
}
const spaceship=`<svg class="ship" viewBox="0 0 80 112" aria-hidden="true">
 <defs>
 <linearGradient id="alloy"><stop stop-color="#b39ef6"/><stop offset=".47" stop-color="#fff"/><stop offset="1" stop-color="#7e68ca"/></linearGradient>
 <linearGradient id="visor" x2="0.5" y2="1"><stop stop-color="#90fcff"/><stop offset="1" stop-color="#3669fc"/></linearGradient>
 <linearGradient id="fire" x2="0" y2="1"><stop stop-color="white"/><stop offset=".4" stop-color="#ffe979"/><stop offset="1" stop-color="#fd5187"/></linearGradient>
 </defs>
 <g stroke="none">
 <path class="plume" fill="url(#fire)" d="M29 70Q23 88 40 112Q57 88 51 70Z"/>
 <path fill="#8949fa" d="M24 43Q3 55 6 79L28 67H52L74 79Q77 55 56 43Z"/>
 <path fill="url(#alloy)" d="M40 1Q11 25 25 67H55Q69 25 40 1"/>
 <path fill="#bd62ff" d="M40 1Q32 8 27 19Q40 15 53 19Q48 8 40 1"/>
 <rect x="25" y="65" width="30" height="8" rx="3" fill="#7954de"/>
 <circle cx="40" cy="38" r="13" fill="#352261"/><circle cx="40" cy="38" r="10" fill="url(#visor)"/>
 <path fill="#fff" d="M32 37Q37 27 44 31Z"/></g></svg>`
function sky(){
 return `<div class="sky"><div class="planet"></div>
 <svg class="trajectory" viewBox="0 0 100 100" preserveAspectRatio="none"><path pathLength="100" d="M13 85 Q65 83 87 14"/></svg>
 <div class="craft">${spaceship}</div>
 <div class="rocketMessage"><div id="phase">Готова к старту</div><strong id="rate">×1.00</strong><div id="yield">Только игровые монеты</div></div></div>`
}
function recentFlights(){
 return `<div class="recent">${state.flights.filter(f=>f.ended).slice(0,5).map(f=>`<span class="${f.payout?'got':'lost'}">${odd(f.multiplier)}</span>`).join('')}</div>`
}
async function openRocket(){
 busy=true
 try{
   state=await api();render()
   const active=state.flights.find(f=>!f.ended)
   if(!state.signed)return login()
   if(active)return inFlight(active,state.now)
   rocketLobby()
 }catch(err){error(err.message)}finally{busy=false}
}
function rocketLobby(done){
 const max=Math.min(MAX_STAKE,state.balance)
 modal('Ракета',`${sky()}${recentFlights()}
 <form id="launch">
 <label>Ставка <span>Баланс · ${number(state.balance)}</span><input id="fuel" name="stake" type="number" step="1" inputmode="numeric" min="1" max="${max}" value="${Math.min(done?.stake||100,max)}" required></label>
 <div class="quick">${[50,100,1000,max].map((n,j)=>`<button type="button" data-act="fuel" data-i="${n}" ${n>max?'disabled':''}>${j===3?'Макс.':number(n)}</button>`).join('')}</div>
 <label>Забрать автоматически<select name="target">${[125,150,175,200,250,300,400,500,750,1000,1500,2000,3000].map(n=>`<option value="${n}" ${n===(done?.target||3000)?'selected':''}>${odd(n)}${n===3000?' · максимум':''}</option>`).join('')}</select></label>
 <button class="wide primary" ${!max?'disabled':''}>${icon('Rocket')}Запустить ракету</button>
 </form>
 <p class="finePrint">Лимит ставки — 100 млн монет. Заберите монеты до крушения, иначе ставка сгорит. Сервер фиксирует коэффициент при получении запроса. При закрытии игры автовывод остаётся в силе.</p>
 <button class="owner" data-act="games">${icon('Gamepad2')}Все мини-игры</button>`)
 if(done){
   $('.sky').classList.add(done.payout?'success':'crashed')
   $('#rate').textContent=odd(done.multiplier)
   $('#phase').textContent=done.payout?'Монеты получены':'Крушение'
   $('#yield').textContent=done.payout?'Выплата · '+number(done.payout):'Ставка сгорела · −'+number(done.stake)
 }
}
async function launch(data){
 const id=crypto.randomUUID()
 try{
   const result=await api({action:'launch',stake:Number(data.stake),target:Number(data.target),id})
   updateFlight(result)
   inFlight(result.flight,result.now)
 }catch(err){
   await openRocket();error(err.message)
 }
}
function updateFlight({flight,balance}){
 state.flights=[flight,...state.flights.filter(f=>f.id!==flight.id)].slice(0,6)
 state.balance=balance
 renderWallet()
}
function inFlight(flight,now){
 modal('Ракета',`${sky()}<div class="row">Ставка <b>${number(flight.stake)} ${coin}</b></div>
 <div class="row">Автовывод <b>${odd(flight.target)}</b></div>
 <button disabled id="take" class="wide primary" data-act="cash">Подготовка…</button>
 <p class="finePrint">Коэффициент растёт до случайного момента крушения. Закрытие окна не отменяет полёт.</p>`)
 const ui=flightUI={id:flight.id,offset:now-performance.now(),sync:performance.now(),taking:false}
 const path=$('.trajectory path'),ship=$('.craft'),btn=$('#take'),rateEl=$('#rate'),phase=$('#phase'),amount=$('#yield')
 function paint(){
   if(ui!==flightUI)return
   const elapsed=performance.now()+ui.offset-flight.start
   const rate=Math.min(flight.target,Math.floor(100*Math.exp(Math.max(0,elapsed)/6000)))
   const point=Math.max(0,Math.min(1,Math.log(rate/100)/Math.log(flight.target/100)))
   const t=Math.sqrt(point)
   const x=13+104*t-30*t*t,y=85-4*t-67*t*t
   ship.style.left=x+'%';ship.style.top=y+'%'
   ship.style.transform='translate(-50%,-55%) rotate('+(66-44*t)+'deg)'
   path.style.strokeDashoffset=100-t*100
   const stale=performance.now()-ui.sync>2500
   const payout=Math.floor(flight.stake*rate/100)
   rateEl.textContent=odd(rate)
   phase.textContent=stale?'Проверяем связь…':elapsed<0?'Старт через '+Math.ceil(-elapsed/1000):rate===flight.target?'Проверяем итог…':'В полёте'
   amount.textContent='Возможная выплата · '+number(payout)
   btn.disabled=elapsed<0||ui.taking
   btn.textContent=ui.taking?'Проверяем…':elapsed<0?'Подготовка…':'Забрать · '+number(payout)
   ui.frame=requestAnimationFrame(paint)
 }
 paint()
 ui.poll=setTimeout(()=>checkFlight(ui,false),400)
}
async function checkFlight(ui,cash){
 if(!ui||ui!==flightUI||ui.taking)return
 if(cash){ui.taking=true;clearTimeout(ui.poll);$('#take').disabled=true}
 try{
   const res=await api({action:cash?'cash':'flight',id:ui.id})
   if(ui!==flightUI||(!cash&&ui.taking))return
   updateFlight(res)
   if(res.flight.ended)return rocketLobby(res.flight)
   ui.sync=performance.now();ui.offset=res.now-ui.sync
 }catch(err){if(ui===flightUI&&cash)error('Проверяем итог на сервере. Если полёт продолжается, нажмите ещё раз.')}
 if(ui===flightUI&&(cash||!ui.taking)){
   ui.taking=false
   clearTimeout(ui.poll);ui.poll=setTimeout(()=>checkFlight(ui,false),420)
 }
}
