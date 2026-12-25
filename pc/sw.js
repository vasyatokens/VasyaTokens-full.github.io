// Only provide a retry page. Never cache API responses or account data.
self.addEventListener('fetch',event=>{
 if(event.request.mode!=='navigate'||!event.request.url.startsWith(self.registration.scope))return
 event.respondWith(fetch(event.request).catch(()=>new Response(
  '<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>ВасятТокины</title><body style="background:#100e1a;color:white;font:18px system-ui;text-align:center;padding:15vh"><h1>Нет подключения</h1><p>Проверьте доступ к интернету.</p><a style="color:#ab96ff" href="/pc/">Попробовать снова</a></body></html>',
  {headers:{'Content-Type':'text/html;charset=utf-8'}})))
})
