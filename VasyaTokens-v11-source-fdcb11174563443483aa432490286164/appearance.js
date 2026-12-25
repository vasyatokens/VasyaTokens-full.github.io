let design=defaults,designKey,previewing=false
function readGuestDesign(){
 try{return preferences(JSON.parse(localStorage.getItem('vt-look')))}catch{return defaults}
}
function paint(d){
 const root=document.documentElement
 root.style.setProperty('--h',String(d.hue))
 root.style.setProperty('--depth',d.hue>=40&&d.hue<=197?'35%':'56%')
 root.dataset.edge=d.edge
 root.dataset.font=d.font
 root.dataset.motion=d.motion
 root.dataset.layout=d.layout
 root.dataset.backdrop=d.backdrop
 document.querySelector('meta[name=theme-color]').content='hsl('+d.hue+' 36% 8%)'
}
function syncDesign(){
 const next=state.signed?preferences(state.settings):readGuestDesign()
 const key=JSON.stringify([state.signed,next])
 if(key===designKey)return
 designKey=key
 design=next
 paint(design)
 slide=0
 if(page===0){category=design.feed;$('#sort').value=design.order}
}
function upgradeBanner(el){
 el.hidden=false
 el.style.backgroundImage=''
 el.classList.add('forgeBanner')
 el.innerHTML=`<div class="feature"><div class="featureLabel">${icon('Gem')}${collection.length} предметов</div>
 <h2>Апгрейдер</h2><p>Выберите предмет и попробуйте улучшить его.</p>
 <button class="primary" data-act="upgrader">${icon('ChevronsUp')}Открыть апгрейдер</button></div>
 <div class="showSkin">${itemArt(collection[4])}${itemArt(collection[193])}${itemArt(collection[126])}</div>`
}
function designScreen(d=design){
 const select=(name,label,opts)=>`<label>${label}<select name="${name}">${opts.map(([key,title])=>`<option value="${key}" ${d[name]===key?'selected':''}>${title}</option>`).join('')}</select></label>`
 const hues=[[260,'Аметист'],[215,'Сапфир'],[177,'Лагуна'],[133,'Мята'],[25,'Янтарь'],[337,'Пион']]
 modal('Оформление сайта',`
 <form id="design">
 <div class="mockup"><div>${icon('Palette')}<strong>ВасятТокины</strong></div><b>События</b></div>
 <label for="hue">Цвет сайта</label>
 <div class="swatches">${hues.map(([h,label])=>`<button type="button" title="${label}" aria-label="${label}" data-hue="${h}" style="--swatch:${h}">${icon('Check')}</button>`).join('')}</div>
 <input id="hue" name="hue" aria-label="Свой оттенок" type="range" min="0" max="360" value="${d.hue}">
 <div class="splitFields">
 ${select('backdrop','Фон',[['glow','Свечение'],['stars','Звёзды'],['plain','Однотонный'],['aurora','Северное сияние'],['mesh','Сетка'],['dots','Созвездие']])}
 ${select('layout','Вид событий',[['cards','Карточки'],['compact','Компактный'],['list','Список']])}</div>
 <div class="splitFields">
 ${select('edge','Углы карточек',[['round','Обычные'],['soft','Круглые'],['sharp','Прямые']])}
 ${select('font','Шрифт',[['manrope','Manrope'],['system','Системный'],['mono','Моноширинный']])}</div>
 ${select('motion','Анимации',[['full','Обычные'],['reduced','Минимум движения']])}
 ${select('hero','Главный баннер',[['mars','Марс'],['btc','Биткоин'],['real','Футбол'],['upgrade','Апгрейдер'],['cases','Кейсы и ключи'],['none','Без баннера']])}
 <div class="splitFields">
 ${select('feed','Категория',['Все',...state.categories].map((c,i)=>[i,esc(c)]))}
 ${select('order','Сортировка',[['popular','Популярные'],['new','Новые'],['soon','По сроку'],['high','По коэффициенту']])}</div>
 <button class="primary wide">Сохранить</button>
 <small>${state.signed?'Настройки сохранятся в вашем аккаунте.':'Настройки сохранятся в этом браузере.'}</small>
 </form><button class="owner" data-act="designReset">${icon('Undo2')}Вернуть исходный вид</button>`)
 const form=$('#design')
 previewing=true
 const update=()=>{
   const temp=designValues(form)
   paint(temp)
   renderHero(temp)
   form.querySelectorAll('[data-hue]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.hue)===temp.hue))
 }
 form.oninput=update
 form.querySelectorAll('[data-hue]').forEach(b=>b.onclick=()=>{$('#hue').value=b.dataset.hue;update()})
 update()
}
function designValues(form){
 const obj=Object.fromEntries(new FormData(form))
 return preferences({...obj,hue:+obj.hue,feed:+obj.feed})
}
async function saveDesign(form){
 const settings=designValues(form)
 if(state.signed)state.settings=(await api({action:'appearance',settings})).settings
 else localStorage.setItem('vt-look',JSON.stringify(settings))
 previewing=false
 designKey=null
 dlg.close()
 pageSelect(0)
 toast('Оформление сохранено')
}
function endPreview(){
 if(previewing){previewing=false;paint(design);renderHero()}
}
