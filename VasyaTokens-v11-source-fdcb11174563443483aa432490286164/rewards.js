const gameInfo={
 memory:['Звёздная память','Brain','Повторите 5 вспышек в том же порядке.'],
 math:['Устный счёт','Calculator','Решите три примера без ошибок.'],
 focus:['Найди лишнее','ScanEye','Найдите отличающийся знак на трёх полях.']
}
const earnButtons=()=>'<div class="earn">'+$('.heading .earn').innerHTML+'</div>'
let round=null
function stopGame(){
 if(round)clearTimeout(round.timer)
 round=null
}
function promo(amount=0){
 modal('Промокод',`<div class="giftPanel">${amount?coin:icon('Gift')}
 <div><strong>${amount?'+'+number(amount)+' ВасятТокинов':'Бонус к балансу'}</strong>
 <small>${amount?'Новый баланс · '+number(state.balance):'Каждый код действует один раз на аккаунт.'}</small></div></div>
 ${state.account?.role==='owner'?'<button class="owner" data-act="promoList">'+icon('Gift')+'Все коды и создание</button>':''}
 <form id="promo"><label>Введите промокод<input name="code" maxlength="100" placeholder="Ваш код" required autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off"></label>
 <button class="wide primary">Активировать</button></form>
 ${state.redeemed.length?`<p class="historyLabel">Полученные бонусы</p><div class="history">${state.redeemed.map(n=>`<span>${icon('Check')}+${number(n)} ${coin}</span>`).join('')}</div>`:''}
 <button data-act="games" class="owner">${icon('Gamepad2')}К мини-играм</button>`)
}
function games(){
 modal('Мини-игры',`<p>Три бесплатные игры дают монеты за первые три победы в каждой игре за день.</p>
 <div class="gameList"><button class="gameCard" data-act="cases"><span class="gameArt">${icon('PackageOpen')}</span><span class="gameText"><strong>Кейсы и ключи</strong><small>Соберите восемь серий предметов.</small></span><span class="prize">80 шт.</span></button><button class="gameCard upgradeCard" data-act="upgrader"><span class="gameArt">${icon('ChevronsUp')}</span><span class="gameText"><strong>Апгрейдер</strong><small>Прокачайте предмет или продайте его за монеты.</small></span><span class="prize">${collection.length} шт.</span></button><button class="gameCard rocketCard" data-act="rocket"><span class="gameArt">${icon('Rocket')}</span><span class="gameText"><strong>Ракета</strong><small>Поставьте монеты и заберите их до крушения.</small></span><span class="prize">до ×30</span></button>${state.games.map(({game,amount,limit,wins})=>{
   const [name,art,desc]=gameInfo[game]
   return `<button data-act="play" data-game="${game}" class="gameCard ${game}">
    <span class="gameArt">${icon(art)}</span>
    <span class="gameText"><strong>${name}</strong><small>${desc}</small>
    <span class="progress">${Array.from({length:limit},(_,i)=>`<i class="${i<wins?'won':''}"></i>`).join('')} ${wins} из ${limit}</span></span>
    <span class="prize">${wins<limit?'+'+amount+' '+coin:'Практика'}</span></button>`
 }).join('')}</div><small>В бесплатных играх награды обновляются в 00:00 по Москве. На раунд даётся 10 минут. После трёх побед можно играть без наград.</small>
 <button data-act="promo" class="owner">${icon('Gift')}Ввести промокод</button>`)
}
async function startGame(game){
 if(!gameInfo[game])return
 busy=true;dlg.setAttribute('aria-busy','true')
 try{
   const {id,board}=await api({action:'start',game})
   const g=state.games.find(x=>x.game===game)
   modal(gameInfo[game][0],`<div class="roundLine"><span id="hint"></span><span class="prize">${g.wins<g.limit?'+'+g.amount+' '+coin:'Практика'}</span></div><div id="board" class="${game}"></div><button class="owner" data-act="games">${icon('Gamepad2')}К мини-играм</button>`)
   round={id,game,board,answer:[],ready:false}
   if(game==='memory')showPattern(round)
   else drawPuzzle()
 }catch(err){error(err.message)}finally{busy=false;dlg.removeAttribute('aria-busy')}
}
function showPattern(current){
 const board=$('#board')
 $('#hint').textContent='Запомните порядок вспышек'
 board.innerHTML=Array.from({length:9},(_,i)=>`<button disabled data-act="answer" data-i="${i}" aria-label="Звезда ${i+1}">${icon('Star')}</button>`).join('')
 let pos=0
 function blink(){
   if(current!==round)return
   if(pos===current.board.length){
     current.ready=true
     $('#hint').textContent='Повторите · 0 из 5'
     for(const tile of board.children)tile.disabled=false
     return
   }
   const tile=board.children[current.board[pos++]]
   tile.classList.add('flash')
   current.timer=setTimeout(()=>{
     tile.classList.remove('flash')
     current.timer=setTimeout(blink,200)
   },650)
 }
 current.timer=setTimeout(blink,900)
}
function drawPuzzle(){
 const {game,board,answer}=round
 const step=answer.length
 const item=board[step]
 const hint=game==='focus'?'Найдите лишнее':'Решите пример'
 $('#hint').textContent=hint+' · '+(step+1)+' из 3'
 if(game==='math'){
   $('#board').innerHTML=`<strong>${item.text} = ?</strong>`+item.choices.map((n,i)=>`<button data-act="answer" data-i="${i}">${n}</button>`).join('')
 }else{
   const [regular,other]=[['Sun','Sparkles'],['Diamond','Heart'],['Moon','Star']][step]
   $('#board').innerHTML=Array.from({length:16},(_,i)=>`<button data-act="answer" data-i="${i}" aria-label="Символ ${i+1}">${icon(i===item?other:regular)}</button>`).join('')
 }
 round.ready=true
}
async function answerGame(index){
 if(!round?.ready)return
 round.ready=false
 const {answer,game,board,id}=round
 answer.push(index)
 if(game==='memory'){
   const tile=$('#board').children[index]
   tile.textContent=answer.length;tile.disabled=true;tile.classList.add('chosen')
   $('#hint').textContent='Повторите · '+answer.length+' из 5'
 }
 if(answer.length<board.length){
   if(game==='memory')round.ready=true
   else drawPuzzle()
   return
 }
 busy=true
 $('#hint').textContent='Проверяем ответы…'
 try{
   state=await api({action:'finish',round:id,game,answer})
   render()
   const {won,amount,score,total,expected}=state.bonus
   const info=state.games.find(g=>g.game===game)
   const recap=game==='math'&&!won?'<p>'+board.map((q,i)=>q.text+' = '+q.choices[expected[i]]).join('<br>')+'</p>':''
   modal(gameInfo[game][0],`<div class="resultGame">${won?coin:icon('RefreshCw')}
   <h3>${won?(amount?'+'+number(amount)+' ВасятТокинов':'Все ответы верны!'):'Верно · '+score+' из '+total}</h3>
   <p>${won?(amount?'Баланс · '+number(state.balance):'Это была тренировка. Новые награды в 00:00 по Москве.'):'Попробуйте ещё раз. Монеты не списываются.'}</p>${recap}
   <small>Наград за сегодня · ${info.wins} из ${info.limit}</small></div>
   <button class="wide primary" data-act="play" data-game="${game}">${info.wins<info.limit?'Сыграть ещё':'Тренироваться без наград'}</button>
   <button class="owner" data-act="games">${icon('Gamepad2')}Все мини-игры</button>`)
 }catch(err){games();error(err.message)}finally{busy=false}
}
