const desktopMode=['/pc','/pc/'].includes(location.pathname)
let installRequest
if(desktopMode){
 document.title='ВасятТокины · Версия для ПК'
 document.body.classList.add('desktop')
 $('.logo').href='/pc/'
 const manifest=document.createElement('link')
 manifest.rel='manifest'
 manifest.href='/pc/manifest.webmanifest'
 document.head.append(manifest)
 const side=document.createElement('aside')
 side.id='pcSide'
 side.setAttribute('aria-label','Разделы')
 side.innerHTML=`<div class="pcBrand">${icon('Monitor')}Версия для ПК</div>
  <div id="pcPages"></div><small>Игры</small>
  ${[['cases','Box','Кейсы и ключи'],['upgrader','ChevronsUp','Апгрейдер'],['rocket','Rocket','Ракета'],['games','Gamepad2','Мини-игры'],['promo','Gift','Промокод']].map(([act,sym,text])=>`<button data-act="${act}">${icon(sym)}${text}</button>`).join('')}
  <small>Профиль</small>
  <button data-act="profile">${icon('UserRound')}Личный кабинет</button>
  <button data-act="appearance">${icon('Palette')}Оформление</button>
  <button data-act="installPC">${icon('Download')}Установить на ПК</button>`
 $('header').after(side)
 $('footer a[href="/pc/"]').outerHTML='<button data-act="installPC">'+icon('Download')+'Установить на ПК</button>'
 window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installRequest=ev})
 window.addEventListener('appinstalled',()=>{installRequest=null;toast('Приложение установлено')})
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/pc/sw.js',{scope:'/pc/'}).catch(()=>{})
}
async function installDesktop(){
 if(window.matchMedia?.('(display-mode: standalone)').matches)return toast('Вы уже в приложении для ПК')
 if(installRequest){
   const request=installRequest
   installRequest=null
   try{await request.prompt();await request.userChoice;return}catch{}
 }
 modal('Установить на ПК',`<p>Откройте эту страницу в Chrome или Edge на компьютере.</p>
 <p><b>В Chrome</b> нажмите значок установки в адресной строке или выберите в меню «Транслировать, сохранять и делиться» → «Установить страницу как приложение».</p>
 <p><b>В Edge</b> откройте меню «Приложения» и выберите установку сайта как приложения.</p>
 <small>Приложение откроется в своём окне. Для игры нужен интернет. Войдите в привычный аккаунт, чтобы продолжить с тем же балансом и инвентарём.</small>`)
}
