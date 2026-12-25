let forge
const itemColor=c=>'hsl('+finishes[c.finish][1]+' 95% 70%)'
const itemPrice=c=>number(c.price)+' '+coin
const itemHint=c=>`<span class="skinName">${c.name}</span><b>${itemPrice(c)}</b>`
const forgeButton=(action,text,attr='')=>`<button data-act="forge" data-cmd="${action}" ${attr}>${text}</button>`
function setInput(item,id){
 const c=!id&&collection[item].caseId!==undefined?byPrice[0]:collection[item]
 forge.base=c
 forge.id=id
 forge.target=byPrice.find(o=>o.price>=c.price*2)||byPrice.at(-1)
 if(c===forge.target)forge.target=null
}
function refreshPocket(data){
 forge.items=data.items
 state.balance=data.balance
 renderWallet()
}
async function openUpgrader(selectedId){
 busy=true
 try{
   forge={items:[],message:'',set:-1}
   if(state.signed)refreshPocket(await api({action:'locker'}))
   const owned=forge.items.find(i=>i.id===selectedId)||forge.items[0]
   setInput(owned?.item??0,owned?.id)
   modal('Апгрейдер',`<div id="forge"><div id="machine"></div><div id="picker"></div></div>`)
   showMachine()
   picker(owned?'bag':'shop')
 }catch(err){error(err.message)}finally{busy=false}
}
function showMachine(){
 const {base,target,id,items,message}=forge
 const pct=target?100*chance(base.id,target.id):0
 const value=pct===0?'—':(pct<0.01?'&lt;0,01':pct>99.99?'&gt;99,99':Number(pct.toFixed(2)).toLocaleString('ru-RU'))+'%'
 const slot=(c,label,cmd)=>forgeButton(cmd,`<small>${label}</small>${c?itemArt(c)+itemHint(c):'<strong>Максимальный уровень</strong>'}`,
   `class="slot" style="--metal:${c?itemColor(c):'var(--accent)'}" ${!c?'disabled':''}`)
 $('#machine').innerHTML=`
 <div class="forgeTop">${state.signed?`<b>${number(state.balance)} ${coin}</b>`:'<button data-act="login">Войти в кабинет</button>'}
 ${forgeButton('bag',icon('Package')+'Инвентарь · '+items.length)}</div>
 <div class="machinePanel">
 ${slot(base,id?'Ваш предмет':'К покупке',id?'bag':'shop')}
 <div class="meter" style="--chance:${pct}%"><div class="hand"></div><strong>${value}</strong><small>Шанс</small></div>
 ${slot(target,'Цель','target')}
 </div>
 <div class="multiples">${[1.5,2,3,5,10].map(n=>forgeButton('multiple','×'+String(n).replace('.',','),`data-n="${n}" ${base.price*n>byPrice.at(-1).price?'disabled':byPrice.find(o=>o.price>=base.price*n)===target?'class="on"':''}`)).join('')}</div>
 <div class="forgeActions">${!state.signed?'<button class="primary" data-act="login">Войти для игры</button>':
 id?forgeButton('upgrade',icon('ChevronsUp')+'Улучшить',`class="primary" ${!target?'disabled':''}`)+forgeButton('sell','Продать за '+itemPrice(base),'class="secondary"'):
 forgeButton('buy',icon('ShoppingBag')+'Купить за '+itemPrice(base),`class="primary" ${base.price>state.balance?'disabled':''}`)}</div>
 <div class="notice" role="status">${message?'<div>'+message+'</div>':''}${state.signed&&!id&&base.price>state.balance?'Недостаточно монет. Выберите более дешёвый предмет.':
 !target?'Это самый дорогой предмет коллекции.':id?'При успехе получите цель, при неудаче потеряете свой предмет.':'Купите предмет или выберите его в инвентаре. При неудаче он сгорит.'}</div>`
}
function picker(mode){
 if(mode!==forge.mode)forge.set=-1
 forge.mode=mode
 forge.page=0
 $('#picker').innerHTML=`<div class="switchBar">
 ${[['shop','Магазин'],['bag','Инвентарь'],['target','Цель']].map(([key,title])=>forgeButton(key,title,`class="${mode===key?'on':''}"`)).join('')}</div>
 <div class="setTabs">${['Все',...sets.slice(0,mode==='bag'?5:4)].map((name,i)=>forgeButton('set',name,`data-n="${i-1}" aria-pressed="${i-1===forge.set}"`)).join('')}</div>
 <div class="forgeSearch">
 <input id="itemQuery" aria-label="Поиск по названию" type="search" placeholder="Поиск предметов">
 <select id="rarity" aria-label="Редкость"><option value="">Все редкости</option>${grades.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>
 <select id="priceOrder" aria-label="Сортировка по цене"><option value="1">Сначала дешёвые</option><option value="-1">Сначала дорогие</option></select>
 </div><div id="shelf"></div>`
 $('#itemQuery').oninput=$('#rarity').onchange=$('#priceOrder').onchange=()=>{forge.page=0;shelf()}
 shelf()
}
function shelf(){
 const {mode,items,base,target,id,page}=forge
 const q=$('#itemQuery').value.toLowerCase().trim(),rarity=$('#rarity').value
 const list=(mode==='bag'?items.map(i=>({...collection[i.item],key:i.id})) :byPrice)
  .filter(c=>(forge.set===-1||setOf(c)===forge.set)&&(mode!=='target'||c.price>base.price)&&(rarity===''||c.grade===Number(rarity))&&c.name.toLowerCase().includes(q))
  .sort((a,b)=>(a.price-b.price)*Number($('#priceOrder').value))
 const size=12,selected=mode==='target'?target:base
 const controls=`<div class="shelfTop"><small>${mode==='bag'?'У вас':mode==='shop'?'В магазине':'Дороже вашего'} · ${list.length}</small>
 ${list.length>size?`<div>${forgeButton('prev',icon('ChevronLeft'),'aria-label="Предыдущая страница" '+(page?'':'disabled'))}
 ${page+1} / ${Math.ceil(list.length/size)}
 ${forgeButton('next',icon('ChevronRight'),'aria-label="Следующая страница" '+((page+1)*size>=list.length?'disabled':''))}</div>`:''}</div>`
 $('#shelf').innerHTML=controls+'<div class="itemGrid">'+list.slice(page*size,(page+1)*size).map(c=>{
   const picked=mode==='bag'?c.key===id:selected?.id===c.id&&(mode==='target'||!id)
   return forgeButton('pick',(setOf(c)?'<span class="itemSet">'+sets[setOf(c)]+'</span>':'<span class="itemSet">Классика</span>')+itemArt(c)+itemHint(c),
     `class="skinCard" aria-pressed="${picked}" style="--metal:${itemColor(c)}" data-n="${c.id}" data-key="${c.key||''}"`)
 }).join('')+'</div>'+(!list.length?(mode==='bag'&&!items.length?`<p>Инвентарь пуст. Выберите первый предмет в магазине.</p>${forgeButton('shop','В магазин','class="owner"')}`:'<p>Подходящих предметов нет.</p>'):'')
}
async function forgeAction(b){
 const cmd=b.dataset.cmd,n=Number(b.dataset.n),{id,base,target,mode}=forge
 $('#dialog .error').textContent=''
 if(['shop','bag','target'].includes(cmd)){
   picker(cmd)
   if(b.closest('#machine'))$('#picker').scrollIntoView?.({block:'nearest'})
   return
 }
 if(cmd==='set'){
   forge.set=n;forge.page=0
   document.querySelectorAll('.setTabs button').forEach(el=>el.setAttribute('aria-pressed',el===b))
   return shelf()
 }
 if(cmd==='prev'||cmd==='next'){forge.page+=cmd==='next'?1:-1;return shelf()}
 if(cmd==='pick'||cmd==='multiple'){
   forge.message=''
   if(cmd==='multiple')forge.target=byPrice.find(o=>o.price>=base.price*n)
   else if(mode==='target')forge.target=collection[n]
   else setInput(n,b.dataset.key||null)
   showMachine();shelf()
   dlg.scrollTop=0
   return
 }
 if(cmd==='sell'){
   $('.forgeActions').innerHTML=forgeButton('confirmSale','Подтвердить продажу · '+itemPrice(base),'class="primary"')+forgeButton('cancel','Отмена','class="secondary"')
   return
 }
 if(cmd==='cancel')return showMachine()
 if(!['buy','upgrade','confirmSale'].includes(cmd))return
 busy=true
 dlg.setAttribute('aria-busy','true')
 const action=cmd==='confirmSale'?'sell':cmd
 const requestId=action==='buy'?(forge.purchaseId??=crypto.randomUUID()):id
 try{
   const result=await api({action,id:requestId,item:base.id,target:target?.id})
   if(action==='upgrade'){
     $('.notice').textContent='Идёт улучшение…'
     const hand=$('.hand')
     if(design.motion!=='reduced'&&hand.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
       await hand.animate([{transform:'rotate(0)'},{transform:`rotate(${1080+360*result.roll}deg)`}],{duration:1600,easing:'cubic-bezier(.15,.55,.18,1)',fill:'forwards'}).finished
   }
   refreshPocket(result)
   forge.purchaseId=null
   if(action==='buy'){
     forge.id=requestId
     forge.message='<strong class="got">Покупка в инвентаре.</strong>'
   }else if(result.won){
     setInput(target.id,id)
     forge.message='<strong class="got">Успех! '+target.name+' в инвентаре.</strong>'
   }else{
     const owned=forge.items[0]
     setInput(owned?.item??base.id,owned?.id)
     forge.message=action==='sell'?'<strong class="got">Предмет продан. +'+number(base.price)+' монет</strong>':
       '<strong class="lost">Неудача. '+base.name+' сгорел.</strong>'
   }
   showMachine()
   picker(forge.id&&forge.target?'target':forge.id?'bag':'shop')
   dlg.scrollTop=0
 }catch(err){
   $('.notice').textContent=err.message
   try{
     refreshPocket(await api({action:'locker'}))
     const owned=forge.items.find(i=>i.id===requestId)
     setInput(owned?.item??base.id,owned?.id)
     forge.purchaseId=null
     forge.message=esc(err.message)+' Инвентарь обновлён.'
     showMachine();picker('bag')
   }catch{}
 }finally{busy=false;dlg.removeAttribute('aria-busy')}
}
