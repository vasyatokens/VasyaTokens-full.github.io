const validRequestId=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
const positiveAmount=n=>Number.isSafeInteger(n)&&n>0
const normalizeCode=value=>clean(value).normalize('NFKC').toLowerCase()
function originalCodes(env){
 const codes=JSON.parse(env.PROMO_CODES||'[]').concat(JSON.parse(env.EXTRA_PROMOS||'[]'))
 return codes.map((code,i)=>({code,amount:promoAmounts[i],source:'promo:'+i})).filter(c=>c.amount&&clean(c.code))
}
async function ownerTools(env,uid,p){
 const db=env.DB
 const profile=await publicProfile(db,uid)
 if(profile?.role!=='owner')return bad('Доступ только для владельца.',403)
 const {action,amount}=p
 if(action!=='promoList'&&!positiveAmount(amount))return bad('Нужно положительное целое число до 9 007 199 254 740 991.')
 if(['grant','selfGrant','debit','selfDebit'].includes(action)){
   if(!validRequestId(p.id))return bad('Повторите операцию.')
   const self=action==='selfGrant'||action==='selfDebit',debit=action==='debit'||action==='selfDebit'
   const user=self?uid:clean(p.user),login=self?profile.login:clean(p.login)
   if(debit&&user!==uid)await currentFlight(db,user,Date.now())
   const source=(debit?'debit:':'grant:')+p.id
   const check=debit?'>=':'<='
   // The account check, available balance and unique operation ID belong to one write.
   const [result,wallet]=await db.batch([
     db.prepare(`INSERT OR IGNORE INTO rewards(user,source,amount,created)
       SELECT id,?,?,? FROM accounts WHERE id=? AND login=? AND (${balanceSQL})${check}? RETURNING amount`)
       .bind(source,debit?-amount:amount,Date.now(),user,login,user,user,user,user,debit?amount:Number.MAX_SAFE_INTEGER-amount),
     db.prepare(balanceSQL).bind(user,user,user,user)
   ])
   if(!result.results.length)return bad(debit?'Списание отклонено. Проверьте остаток, получателя и историю операций.':'Начисление не выполнено. Обновите список игроков и проверьте сумму и историю.',409)
   const balance=wallet.results[0].balance
   return json({login,amount,balance:user===uid?balance:undefined,remaining:balance})
 }
 const original=originalCodes(env)
 if(action==='newPromo'){
   const code=clean(p.code).normalize('NFKC'),key=normalizeCode(code)
   if(!/^[\p{L}\p{N}_-]{1,64}$/u.test(code))return bad('Используйте до 64 букв, цифр, дефисов или знаков _.')
   if(original.some(c=>normalizeCode(c.code)===key))return bad('Этот код уже существует.',409)
   const res=await db.prepare('INSERT OR IGNORE INTO promos(key,code,source,amount,created) VALUES(?,?,?,?,?)')
     .bind(key,code,'promo:'+crypto.randomUUID(),amount,Date.now()).run()
   if(!res.meta.changes)return bad('Этот код уже существует.',409)
 }
 const [custom,uses]=await db.batch([
   db.prepare('SELECT code,source,amount FROM promos ORDER BY created DESC'),
   db.prepare("SELECT source,count(*) n FROM rewards WHERE source GLOB 'promo:*' GROUP BY source")
 ])
 const counts=new Map(uses.results.map(r=>[r.source,r.n]))
 return json({codes:custom.results.concat(original).map(({code,amount,source})=>({code,amount,uses:counts.get(source)||0}))})
}
async function redeem(env,uid,p){
 const db=env.DB,key=normalizeCode(p.code)
 const entry=originalCodes(env).find(c=>normalizeCode(c.code)===key)||
   await db.prepare('SELECT source,amount FROM promos WHERE key=?').bind(key).first()
 if(!entry)return bad('Такого промокода нет. Проверьте написание.')
 const {amount,source}=entry
 const result=await db.prepare(`INSERT OR IGNORE INTO rewards(user,source,amount,created)
   SELECT ?,?,?,? WHERE (${balanceSQL})<=?`).bind(uid,source,amount,Date.now(),uid,uid,uid,uid,Number.MAX_SAFE_INTEGER-amount).run()
 if(!result.meta.changes)return bad('Вы уже использовали этот промокод или достигли предела баланса.',409)
 return state(db,uid,{amount})
}
async function locker(db,uid,result={}){
 const [items,wallet]=await db.batch([
   db.prepare('SELECT id,item FROM inventory WHERE user=? AND item>=0 ORDER BY updated DESC').bind(uid),
   db.prepare(balanceSQL).bind(uid,uid,uid,uid)
 ])
 return json({...result,items:items.results,balance:wallet.results[0].balance})
}
async function itemAPI(db,uid,p){
 const {id,action,item,target}=p,now=Date.now()
 if(action==='locker')return locker(db,uid)
 if(!validRequestId(id)||!Number.isInteger(item)||!collection[item])return bad('Выберите предмет.')
 const {price}=collection[item]
 if(action==='buy'){
   if(collection[item].caseId!==undefined)return bad('Этот предмет выпадает только в кейсе.')
   // IDs are never reused, including after a sale or a failed upgrade.
   const [insert]=await db.batch([
     db.prepare(`INSERT OR IGNORE INTO inventory(user,id,item,updated)
       SELECT ?,?,?,? WHERE (${balanceSQL})>=? RETURNING id`).bind(uid,id,item,now,uid,uid,uid,uid,price),
     db.prepare(`INSERT OR IGNORE INTO rewards(user,source,amount,created)
       SELECT user,?,?,? FROM inventory WHERE user=? AND id=?
       AND NOT EXISTS(SELECT 1 FROM openings WHERE instance=?)`).bind('buy:'+id,-price,now,uid,id,id)
   ])
   if(!insert.results.length)return bad('Покупка не выполнена. Проверьте баланс и инвентарь.',409)
   return locker(db,uid)
 }
 // Compare the exact item and owner at write time. Upgrades can only increase the price.
 if(action==='sell'){
   const [credit]=await db.batch([
     db.prepare(`INSERT OR IGNORE INTO rewards(user,source,amount,created)
       SELECT user,?,?,? FROM inventory WHERE user=? AND id=? AND item=? AND (${balanceSQL})<=? RETURNING amount`)
       .bind('sell:'+id,price,now,uid,id,item,uid,uid,uid,uid,Number.MAX_SAFE_INTEGER-price),
     db.prepare(`UPDATE inventory SET item=-2,updated=? WHERE user=? AND id=? AND item=?
       AND EXISTS(SELECT 1 FROM rewards WHERE user=? AND source=?)`).bind(now,uid,id,item,uid,'sell:'+id)
   ])
   if(!credit.results.length)return bad('Продажа не выполнена. Проверьте баланс и инвентарь.',409)
   return locker(db,uid)
 }
 if(!Number.isInteger(target)||!collection[target]||collection[target].caseId!==undefined||collection[target].price<=price)return bad('Выберите более дорогую цель.')
 const roll=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296
 const won=roll<chance(item,target)
 const changed=await db.prepare('UPDATE inventory SET item=?,updated=? WHERE user=? AND id=? AND item=?')
   .bind(won?target:-1,now,uid,id,item).run()
 if(!changed.meta.changes)return bad('Предмет уже использован или отсутствует. Обновите инвентарь.',409)
 return locker(db,uid,{won,roll})
}
