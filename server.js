const categories=['Крипто','Спорт','Технологии','Игры','Космос','Кино','Природа','Другое']
const defaultImage=[0,1,2,3,4,5,6,7]
const initial=[
 ['mars',4,4,'Высадится ли человек на Марсе до 2030 года?','2029-12-31',1000,108,'Хотя бы один человек должен ступить на поверхность Марса до 1 января 2030 года по Москве. Подтверждение — официальное сообщение организатора миссии.'],
 ['btc',0,0,'Достигнет ли биткоин $200 000 в 2027 году?','2027-12-31',340,135,'Цена BTC/USDT на Binance должна хотя бы раз достичь 200 000 в течение 2027 года по московскому времени.'],
 ['real',1,1,'Выиграет ли «Реал Мадрид» Лигу чемпионов 2026/27?','2027-05-01',425,120,'Победителя определяют по официальным итогам мужской Лиги чемпионов УЕФА сезона 2026/27.'],
 ['ai',2,2,'Выпустит ли OpenAI GPT-6 до конца 2027 года?','2027-12-31',165,225,'Считается публичный запуск модели с названием GPT-6 в ChatGPT или API. Закрытое тестирование не учитывается.'],
 ['game',3,3,'Выйдет ли GTA VI на ПК до 2028 года?','2027-12-31',245,152,'Игра должна стать доступна для покупки и запуска на ПК по данным Rockstar Games.'],
 ['moon',4,4,'Вернутся ли астронавты NASA на Луну до 2029 года?','2028-12-31',210,175,'NASA должно подтвердить высадку экипажа на поверхность Луны. Облёт Луны не считается.'],
 ['movie',5,5,'Получит ли фильм на иностранном языке «Оскар» за лучший фильм?','2027-03-01',580,113,'На церемонии 2027 года главный приз должен получить фильм преимущественно не на английском языке. Источник — сайт Киноакадемии.'],
 ['nature',6,6,'Увидят ли северное сияние в Москве зимой 2027/28?','2027-11-30',370,130,'С 1 декабря 2027 до 29 февраля 2028 года наблюдение в Москве должен подтвердить Московский планетарий или ИКИ РАН.'],
 ['phone',2,7,'Представит ли Apple складной iPhone в 2027 году?','2027-12-31',195,185,'Нужен официальный анонс смартфона iPhone со складным экраном на сайте Apple.'],
 ['nba',1,8,'Станут ли «Лейкерс» чемпионами НБА в 2027 году?','2027-04-01',810,109,'Учитываются официальные итоги плей-офф НБА сезона 2026/27.']
]
const balanceSQL=`SELECT coalesce((SELECT opening FROM accounts WHERE id=?),10000) + (SELECT coalesce(sum(coalesce(payout,0)-stake),0) FROM flights WHERE user=?) + (SELECT coalesce(sum(amount),0) FROM rewards WHERE user=?) + coalesce(sum(CASE WHEN e.result=-1 THEN stake WHEN e.result=b.choice THEN payout ELSE 0 END - stake),0) AS balance
 FROM bets b JOIN events e ON e.id=b.event WHERE b.user=?`
const insertEvent='INSERT OR IGNORE INTO events(id,title,category,deadline,options,rules,image,created) VALUES(?,?,?,?,?,?,?,?)'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const bad=(message,status=400)=>json({error:message},status)
const clean=(v)=>typeof v==='string'?v.trim():''
async function owner(db,uid,pass,expected) {
  if(!expected) return bad('Для этой версии не задан пароль владельца.',503)
  const now=Date.now()
  const row=await db.prepare(`INSERT INTO attempts(user,start,count) VALUES(?,?,1)
  ON CONFLICT(user) DO UPDATE SET count=CASE WHEN start<? THEN 1 ELSE count+1 END,
  start=CASE WHEN start<? THEN excluded.start ELSE start END RETURNING count`).bind(uid,now,now-300000,now-300000).first()
  if(row.count>8) return bad('Слишком много попыток. Повторите через 5 минут.',429)
  if(typeof pass!=='string'||pass!==expected) return bad('Неверный пароль владельца.',403)
  await db.prepare('DELETE FROM attempts WHERE user=?').bind(uid).run()
}
async function state(db,uid,bonus) {
  if(!await db.prepare("SELECT id FROM events WHERE id='moonbase29'").first()){
    await db.batch(initial.concat(moreEvents).map(([id,c,img,title,date,a,b,rules,options],i)=>db.prepare(insertEvent).bind(
      id,title,categories[c],Date.parse(date+'T23:59:59+03:00'),JSON.stringify(options||[['Да',a],['Нет',b]]),rules,img,i<initial.length?-i:initial.length+moreEvents.length-i)))
  }
  const key=uid||''
  const [events,wallet,history,flights,theme]=await db.batch([
    db.prepare(`SELECT e.*, b.stake,b.choice,b.payout,b.created AS placed,
      (s.event IS NOT NULL) AS saved, (SELECT count(*) FROM bets WHERE event=e.id) AS players
      FROM events e LEFT JOIN bets b ON b.event=e.id AND b.user=?
      LEFT JOIN saved s ON s.event=e.id AND s.user=? ORDER BY e.created DESC`).bind(key,key),
    db.prepare(balanceSQL).bind(key,key,key,key),
    db.prepare('SELECT source,amount FROM rewards WHERE user=? AND (source GLOB ? OR source GLOB ?) ORDER BY created DESC').bind(key,'game:'+day()+':*','promo:*'),
    db.prepare('SELECT '+flightFields+' FROM flights WHERE user=? ORDER BY created DESC LIMIT 6').bind(key),
    db.prepare('SELECT settings FROM appearance WHERE user=?').bind(key)])
  const account=await publicProfile(db,uid)
  const games=Object.entries(prizes).map(([game,amount])=>({game,amount,limit,wins:history.results.filter(r=>r.source.startsWith(dailyKey(game))).length}))
  const redeemed=history.results.filter(r=>r.source.startsWith('promo:')).map(r=>r.amount)
  return json({settings:preferences(JSON.parse(theme.results[0]?.settings||"{}")),events:events.results.map(e=>({...e,options:JSON.parse(e.options)})),balance:wallet.results[0].balance,signed:!!uid,categories,games,redeemed,bonus,account,flights:flights.results,now:Date.now()})
}
async function api(request,env){
  const db=env.DB
  await setupStaff(env)
  if(request.method==='GET'){
    const uid=await identity(request,db)
    if(uid){await ensureProfile(db,uid);await currentFlight(db,uid,Date.now())}
    return state(db,uid)
  }
  if(request.method!=='POST'||request.headers.get('X-Game')!=='1'||!request.headers.get('content-type')?.startsWith('application/json'))return bad('Запрос отклонён.',403)
  const raw=await request.text()
  if(raw.length>32000)return bad('Запрос слишком длинный.')
  let p
  try { p=JSON.parse(raw) }catch { return bad('Неверный запрос.') }
  if(!p?.action)return bad('Укажите действие.')
  const {action,choice,stake,deadline}=p
  if(authActions.includes(action))return auth(request,db,p)
  const now=Date.now(),uid=await identity(request,db)
  if(action==='standings')return standings(db,uid,p)
  if(uid)await currentFlight(db,uid,now)
  if(!uid)return bad('Войдите, чтобы продолжить.',401)
  if(['launch','flight','cash'].includes(action))return flightAPI(db,uid,p,now)
  if(['editProfile','changePassword'].includes(action))return editProfile(request,db,uid,p)
  if(['promoList','newPromo','grant','selfGrant','debit','selfDebit'].includes(action))return ownerTools(env,uid,p)
  if(['caseStock','buySupply','openCase'].includes(action))return caseAPI(db,uid,p)
  if(action==='setNickStyle')return setNickStyle(db,uid,p)
  if(['locker','buy','upgrade','sell'].includes(action))return itemAPI(db,uid,p)
  if(action==='appearance'){
    const settings=preferences(p.settings)
    await db.prepare('INSERT INTO appearance(user,settings) VALUES(?,?) ON CONFLICT(user) DO UPDATE SET settings=excluded.settings')
      .bind(uid,JSON.stringify(settings)).run()
    return json({settings})
  }
  if(action==='updateRoles')return updateRoles(db,uid,p)
  if(action==='players')return standings(db,uid,p,true)
  if(action==='issueReset')return issueReset(env,uid,p)
  if(action==='ledger')return ledger(db,uid,p)
  if(action==='redeem')return redeem(env,uid,p)
  if(action==='start'||action==='finish')return play(db,uid,p)
  if(['unlock','create','settle'].includes(action)){
    const role=(await publicProfile(db,uid))?.role
    const authorized=action==='create'?canCreate(role):canSettle(role)
    const denial=authorized?null:await owner(db,uid,p.password,env.OWNER_PASSWORD)
    if(denial)return denial
    if(action==='unlock')return json({ok:true})
    if(action==='create'){
      const title=clean(p.title),rules=clean(p.rules),category=categories.indexOf(p.category)
      if(title.length<5||title.length>130||rules.length>600||category<0)return bad('Проверьте название, категорию и условия.')
      if(!Number.isSafeInteger(deadline)||deadline<=Date.now()||deadline>Date.UTC(2200,0))return bad('Выберите будущую дату окончания.')
      if(!Array.isArray(p.options)||p.options.length<2||p.options.length>6)return bad('Нужно от 2 до 6 вариантов.')
      const options=p.options.map(o=>[clean(o?.[0]),o?.[1]])
      if(options.some(([label,odd])=>!label||label.length>36||!Number.isInteger(odd)||odd<101||odd>3000)||
         new Set(options.map(o=>o[0].toLowerCase())).size!==options.length||new Set(options.map(o=>o[1])).size!==options.length)
        return bad('Нужны разные варианты и разные коэффициенты от 1,01 до 30.')
      await db.prepare(insertEvent).bind(crypto.randomUUID(),title,p.category,deadline,JSON.stringify(options),rules,defaultImage[category],Date.now()).run()
      return state(db,uid)
    }
  }
  const id=clean(p.id),ev=await db.prepare('SELECT * FROM events WHERE id=?').bind(id).first()
  if(!ev)return bad('Событие не найдено.',404)
  const options=JSON.parse(ev.options)
  if(action==='save'){
    await db.prepare(p.saved?'INSERT OR IGNORE INTO saved(user,event) VALUES(?,?)':'DELETE FROM saved WHERE user=? AND event=?').bind(uid,id).run()
  } else if(action==='settle'){
    if(!Number.isInteger(choice)||choice< -1||choice>=options.length)return bad('Выберите результат.')
    const result=await db.prepare('UPDATE events SET result=?,resolved=? WHERE id=? AND result IS NULL').bind(choice,Date.now(),id).run()
    if(!result.meta.changes)return bad('Результат уже установлен.')
  } else if(action==='bet'){
    if(!Number.isInteger(choice)||!options[choice]||!Number.isInteger(stake)||stake<1||stake>MAX_STAKE)return bad('Проверьте вариант и сумму ставки.')
    const payout=Math.floor(stake*options[choice][1]/100)
    // The balance check and debit share a single SQLite write statement.
    const result=await db.prepare(`INSERT OR IGNORE INTO bets(user,event,choice,stake,payout,created)
      SELECT ?,id,?,?,?,? FROM events WHERE id=? AND result IS NULL AND deadline>unixepoch('subsec')*1000
      AND ?>=1 AND ?<= (${balanceSQL})`).bind(uid,choice,stake,payout,Date.now(),id,stake,stake,uid,uid,uid,uid).run()
    if(!result.meta.changes)return bad('Не удалось принять ставку. Проверьте баланс, срок и предыдущие ставки.',409)
  } else return bad('Неизвестное действие.')
  return state(db,uid)
}
export default {async fetch(request,env){
  const path=new URL(request.url).pathname
  if(path==='/steam-return'){
    try{return await steamReturn(request,env.DB)}catch{return new Response(null,{status:303,headers:{Location:'/?login=failed'}})}
  }
  if(path==='/api'){
    try{return await api(request,env)}catch(err){console.error(err.message);return bad('Не удалось связаться с базой данных. Повторите позже.',503)}
  }
  if(path==='/android.apk'){
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
    const [mime,encoded]=files[path]
    const payload=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    return new Response(request.method==='HEAD'?null:payload,{headers:{
      'Content-Type':mime,'Content-Length':String(payload.byteLength),
      'Content-Disposition':'attachment; filename="VasyaTokiny-0.1-beta.apk"',
      'X-Content-Type-Options':'nosniff','Cache-Control':'public, no-cache'
    }})
  }
  const pagePath=['/','/pc','/pc/','/beta','/beta/','/beta-browser'].includes(path)
  const entry=files[pagePath?'/index.html':path==='/download/'?'/download':path]
  if(!entry)return new Response('Не найдено',{status:404})
  const [type,base64]=entry
  return new Response(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),{headers:{
    'Content-Type':type,'Cache-Control':type.startsWith('image')||type.startsWith('font')?'public,max-age=86400':'no-cache',
    'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'"
  }})
}}
