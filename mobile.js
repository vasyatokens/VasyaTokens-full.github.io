const mobileBeta=['/beta','/beta/','/beta-browser'].includes(location.pathname)
function initMobile(){
 if(!mobileBeta)return
 document.title='ВасятТокины · Мобильная бета'
 document.body.classList.add('mobileBeta')
 document.querySelector('.logo').href='/beta'
 document.querySelector('header').insertAdjacentHTML('beforeend',`<div id="mobileTabs">
   <button data-act="mobileHome">${icon('House')}Главная</button>
   <button data-act="page" data-i="0">${icon('Compass')}События</button>
   <button data-act="rank">${icon('Trophy')}Рейтинг</button>
   <button data-act="profile">${icon('UserRound')}Кабинет</button></div>`)
 $('main').insertAdjacentHTML('beforebegin',`<section class="mobileHub">
 <div class="hubLine"><span class="testTag">БЕТА</span><button data-act="appearance">${icon('Palette')}Оформление</button></div>
 <button class="featureGame" data-act="upgrader">
   <span class="featuredCopy"><small>${collection.length} предметов</small><strong>Апгрейдер</strong><span class="startGame">${icon('ChevronsUp')}Играть</span></span>
   <span class="gemRays">${itemArt(collection[332])}</span>
 </button>
 <button data-act="cases" class="mobileCases" style="${caseTint(caseTypes[4])}">${caseArt(caseTypes[4])}<span>Кейсы и ключи<small>8 серий · 80 эксклюзивов</small></span></button>
 <div class="duoGames">
   <button data-act="rocket"><span class="orbRocket">${spaceship.replaceAll('id="','id="mobile-').replaceAll('url(#','url(#mobile-')}</span><strong>Ракета</strong><small>До ×30</small></button>
   <button data-act="games"><span class="orbPad">${icon('Gamepad2')}</span><strong>Мини-игры</strong><small>Ежедневные награды</small></button>
 </div>
 <div class="hubLine"><h2>Коллекции</h2><button data-act="mobileBag">${icon('Package')}Инвентарь</button></div>
 <div class="hubSets">${[1,2,0,3].map((s,i)=>`<button data-act="mobileSet" data-i="${s}">${itemArt(collection[[324,329,4,1254][i]])}<strong>${sets[s]}</strong><small>${[320,240,240,480][s]} шт.</small></button>`).join('')}</div>
 <div class="hubTools">
   <button data-act="promo">${icon('Gift')}Промокод</button>
   <button data-act="page" data-i="1">${icon('Ticket')}Мои ставки</button>
 </div>
 <div class="hubLine"><h2>События</h2><button data-act="page" data-i="0">Смотреть все</button></div>
 <div id="hubEvent"></div>
 ${navigator.userAgent.includes('VTAndroid/')?'':'<a class="getAndroid" href="/download">Скачать для Android</a>'}
 <p class="hubNote">ВасятТокины — игровые монеты без обмена на деньги</p>
 </section>`)
 mobileView(true)
}
function mobileView(home){
 if(!mobileBeta)return
 document.body.classList.toggle('atHub',home)
 $('#mobileTabs [data-act=mobileHome]').classList.toggle('chosen',home)
 $('#mobileTabs [data-act=page]').classList.toggle('chosen',!home)
 window.scrollTo(0,0)
}
function updateHub(){
 if(!mobileBeta)return
 const active=state.events.filter(openFor).sort((a,b)=>b.players-a.players)[0]
 $('#hubEvent').innerHTML=active?`<button class="hubLink" data-act="detail" data-id="${active.id}"><img alt="" src="/topic-${active.image}.webp"><span>${esc(active.title)}<small>До ${date(active.deadline)}</small></span></button>`:'<small>Сейчас нет открытых событий</small>'
}
async function mobilePicker(set){
 if(set===null&&!state.signed)return login()
 await openUpgrader()
 if(!$('#forge'))return
 forge.set=-1
 picker(set===null?'bag':'shop')
 if(set!==null){
   const b=$('.setTabs button[data-n="'+set+'"]')
   if(b)await forgeAction(b)
 }
 $('#picker').scrollIntoView?.({block:'start'})
}
initMobile()
