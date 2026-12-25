let supply
const caseTint=s=>'--case:'+s.hue+';--edge:'+s.second
const priceTag=n=>'<b class="priceTag">'+number(n)+' '+coin+'</b>'
function caseArt(s){
 const bolt=Array.from({length:3},(_,i)=>`<path d="M${46+15*i} 91l-6 10h8l6-10Z" fill="#141625"/>`).join('')
 const emblem=s.index%2?'M100 48L119 55 124 71 116 84 100 90 84 84 76 71 81 55Z':'M100 44L127 67 100 94 73 67Z'
 return `<svg class="caseArt" style="${caseTint(s)}" viewBox="0 0 200 130" aria-hidden="true">
 <g stroke="none">
 <path fill="#101321" d="M67 28V12L75 5H126L134 12V28H121V17H80V28Z"/>
 <path fill="#aaaeca" d="M68 13L75 5H126L133 13 123 10H78Z"/>
 <path fill="var(--lid)" d="M18 45L33 22H167L182 45V102L171 115H29L18 102Z"/>
 <path fill="#11101d" d="M18 57H182V104L172 115H28L18 104Z"/>
 <path fill="var(--base)" d="M22 66H178V102L168 111H32L22 102Z"/>
 <path fill="var(--brightCase)" d="M20 43L34 23H166L180 43Z"/>
 <path fill="#ffffff38" d="M39 25H160L170 32H30Z"/>
 <path fill="#15192b" d="M18 42H182V48H18ZM16 57H184V67H16Z"/>
 <path fill="var(--shine)" d="M19 58H181V61H19Z"/>
 <path fill="#2c3044" d="M29 40L42 20H58L47 41V113H29ZM171 40L158 20H142L153 41V113H171Z"/>
 <path fill="#9ea8c1" d="M29 40L42 20H58L53 24H46L35 40V111H29ZM171 40L158 20H142L149 24H155L166 40V111H171Z"/>
 <path fill="#141625" d="M15 84H41V117H24L15 108ZM185 84H159V117H176L185 108Z"/>
 <path fill="#777e98" d="M16 85H40V89H21V109L16 105ZM184 85H160V89H179V109L184 105Z"/>
 ${bolt}<path d="${emblem}" fill="#101323" stroke="var(--shine)" stroke-width="3"/>
 <use href="#${s.symbol}" x="87" y="55" width="26" height="26" stroke-width="2" fill="none" stroke="var(--shine)"/>
 <g transform="translate(143 103) rotate(-35)"><path d="M-21 -5H37V10H30V4H23V12H15V4H-21Z" fill="var(--shine)" stroke="#141625" stroke-width="3"/>
 <circle cx="-24" cy="0" r="13" fill="#191a2b" stroke="var(--shine)" stroke-width="6"/><path d="M-9 -2H33" stroke="white" opacity=".8"/></g>
 </g></svg>`
}
function caseAction(cmd,s,body,attrs=''){
 return `<button data-act="caseAction" data-cmd="${cmd}" data-i="${s.index}" ${attrs}>${body}</button>`
}
async function loadCases(){
 busy=true
 try{
   supply=state.signed?await api({action:'caseStock'}):{stock:caseTypes.map(()=>({chest:0,key:0})),recent:[]}
   if(state.signed){state.balance=supply.balance;renderWallet()}
   caseMenu()
 }catch(err){error(err.message)}finally{busy=false}
}
function caseMenu(){
 modal('Кейсы и ключи',`<div id="caseRoom">
 <div class="caseIntro">${state.signed?priceTag(supply.balance):'<button class="owner" data-act="login">Войти в кабинет</button>'}
 <button data-act="upgrader">${icon('Package')}Инвентарь</button></div>
 <p>Для открытия нужны кейс и ключ одной серии. В карточке указана цена комплекта в игровых монетах.</p>
 <div class="caseGrid">${caseTypes.map(s=>{
   const stock=supply.stock[s.index]
   return caseAction('detail',s,`<span class="caseCounts">${icon('Box')}${stock.chest}${icon('KeyRound')}${stock.key}</span>
    ${caseArt(s)}<strong>${s.name}</strong>${priceTag(s.chest+s.key)}`,`class="caseTile" style="${caseTint(s)}"`)
 }).join('')}</div>
 ${supply.recent.length?'<h3>Последние открытия</h3>'+supply.recent.map(row=>`<div class="caseHistory">${itemArt(collection[row.prize])}<div>${collection[row.prize].name}<small>${date(row.created,true)}</small></div>${priceTag(collection[row.prize].price)}</div>`).join(''):''}</div>`)
}
function caseDetail(s,message=''){
 const stock=supply.stock[s.index],ready=stock.chest>0&&stock.key>0
 const part=(kind,label,symbol)=>caseAction(kind,s,`<span>${icon(symbol)}${label} · ${stock[kind]} шт.</span><span>Купить ${priceTag(s[kind])}</span>`,
   `class="componentBuy" ${state.signed&&supply.balance<s[kind]?'disabled':''}`)
 modal('Кейс «'+s.name+'»',`<div id="caseRoom" style="${caseTint(s)}">
  <div class="caseIntro">${caseAction('all',s,icon('Boxes')+'Все кейсы')}${state.signed?priceTag(supply.balance):''}</div>
  <div class="caseStage">${caseArt(s)}<div>
   ${part('chest','Кейс','Box')}${part('key','Ключ','KeyRound')}
   ${state.signed?caseAction('open',s,icon('LockKeyhole')+'Открыть кейс','class="primary wide" '+(ready?'':'disabled')):'<button data-act="login" class="primary wide">Войти для открытия</button>'}
   <small class="caseNote" role="status">${message||(ready?'При открытии спишутся один кейс и один ключ.':state.signed&&(!stock.key?s.key:0)+(!stock.chest?s.chest:0)>supply.balance?'Не хватает монет на комплект.':'Ключ подходит только к этой серии.')}</small></div>
  </div>
  <h3>Что может выпасть</h3><p>Один предмет за открытие. Его можно продать за указанную цену или улучшить.</p>
  <div class="drops">${s.prizes.map(({item,weight})=>{
    const c=collection[item]
    return `<div class="skinCard" style="--metal:${itemColor(c)}"><small>${weight}%</small>${itemArt(c)}<span>${itemTypes[c.type]}</span>${priceTag(c.price)}</div>`
  }).join('')}</div></div>`)
}
async function showDrop(s,reward){
 const c=collection[reward.item]
 const stage=$('.caseStage')
 stage.classList.add('opening')
 stage.innerHTML=`<div class="chestPop">${caseArt(s)}<span>Открываем кейс…</span></div>`
 if(!document.hidden&&design.motion!=='reduced'&&stage.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  await stage.querySelector('svg').animate([{transform:'scale(.82)'},{transform:'scale(1.05) rotate(-5deg)'},{transform:'scale(1.13) rotate(5deg)'},{transform:'scale(1.2)',filter:'brightness(3)'},{transform:'scale(.6)',opacity:0}],{duration:1250,easing:'ease-in'}).finished
 modal('Предмет в инвентаре',`<div class="caseResult" style="${caseTint(s)}">
  <div class="prizeArt">${itemArt(c)}</div><h2>${c.name}</h2>${priceTag(c.price)}
  ${caseAction('use',s,icon('ChevronsUp')+'Улучшить или продать','class="primary wide"')}
  ${caseAction('detail',s,'Вернуться к кейсу','class="owner"')}</div>`)
}
async function handleCase(b){
 const cmd=b.dataset.cmd,s=caseTypes[+b.dataset.i]
 if(cmd==='all')return caseMenu()
 if(cmd==='detail')return caseDetail(s)
 if(!state.signed)return login()
 if(cmd==='use')return openUpgrader(supply.prize.id)
 const action=cmd==='open'?'openCase':'buySupply'
 busy=true
 dlg.setAttribute('aria-busy','true')
 try{
   const id=b.dataset.operation??=crypto.randomUUID()
   supply=await api({action,kind:cmd,id,box:s.index})
   state.balance=supply.balance;renderWallet()
   if(action==='openCase')await showDrop(s,supply.prize)
   else caseDetail(s,cmd==='key'?'Ключ куплен.':'Кейс куплен.')
 }catch(err){
   try{
     supply=await api({action:'caseStock'})
     state.balance=supply.balance;renderWallet()
     caseDetail(s,esc(err.message)+' Запасы обновлены.')
   }catch{error(err.message)}
 }finally{busy=false;dlg.removeAttribute('aria-busy')}
}
function caseBanner(el){
 const s=caseTypes[6]
 el.hidden=false
 el.style.backgroundImage=''
 el.classList.add('forgeBanner')
 el.innerHTML=`<div class="feature"><div class="featureLabel">${icon('Box')}8 серий</div><h2>Кейсы и ключи</h2>
 <p>80 эксклюзивных предметов для апгрейда.</p><button class="primary" data-act="cases">Выбрать кейс</button></div>
 <div class="showSkin caseSkin">${caseArt(s)}</div>`
}
