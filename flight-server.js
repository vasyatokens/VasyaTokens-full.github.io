const flightDuration=rate=>Math.ceil(Math.log(rate/100)*6000)
const flightRate=elapsed=>Math.min(3000,Math.floor(100*Math.exp(Math.max(0,elapsed)/6000)))
const flightFields='id,stake,start,target,ended,multiplier,payout'
async function currentFlight(db,user,now){
 const flight=await db.prepare('SELECT * FROM flights WHERE user=? AND ended IS NULL LIMIT 1').bind(user).first()
 if(!flight||now<Math.min(flight.crash,flight.auto))return
 const success=flight.auto<flight.crash
 const multiplier=success?flight.target:flightRate(flight.crash-flight.start)
 const payout=success?Math.floor(flight.stake*multiplier/100):0
 await db.prepare('UPDATE flights SET ended=?,multiplier=?,payout=? WHERE user=? AND id=? AND ended IS NULL')
   .bind(Math.min(flight.crash,flight.auto),multiplier,payout,user,flight.id).run()
}
async function flightAPI(db,user,p,now){
 const {id,stake,target,action}=p
 if(action==='launch'){
   if(!Number.isInteger(stake)||stake<1||stake>MAX_STAKE||!Number.isInteger(target)||target<110||target>3000||
      typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return bad('Проверьте сумму и коэффициент.')
   const start=now+1800
   const randomFraction=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296
   const crash=start+flightDuration(Math.min(3100,108+Math.floor(100*randomFraction/(1-randomFraction))))
   const inserted=await db.prepare(`INSERT OR IGNORE INTO flights(user,id,stake,created,start,crash,target,auto)
      SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM flights WHERE user=? AND ended IS NULL)
      AND ?<= (${balanceSQL})`).bind(user,id,stake,now,start,crash,target,start+flightDuration(target),user,stake,user,user,user,user).run()
   if(!inserted.meta.changes)return bad('Запуск отклонён. Проверьте баланс и текущий полёт.',409)
 }else if(action==='cash'){
   const flight=await db.prepare('SELECT start FROM flights WHERE user=? AND id=? AND ended IS NULL').bind(user,clean(id)).first()
   if(flight&&flight.start>now)return bad('Дождитесь старта.')
   if(flight){
     const rate=flightRate(now-flight.start)
     await db.prepare(`UPDATE flights SET ended=?,multiplier=?,payout=CAST(stake*?/100 AS INTEGER)
        WHERE user=? AND id=? AND ended IS NULL AND start<=? AND crash>? AND auto>?`)
        .bind(now,rate,rate,user,id,now,now,now).run()
   }
 }
 const [info,wallet]=await db.batch([
   db.prepare('SELECT '+flightFields+' FROM flights WHERE user=? AND id=?').bind(user,clean(id)),
   db.prepare(balanceSQL).bind(user,user,user,user)])
 const flight=info.results[0]
 if(!flight)return bad('Этот полёт не найден.',404)
 return json({flight,balance:wallet.results[0].balance,now:Date.now()})
}
async function ledger(db,user,p){
 const offset=Number.isSafeInteger(p.offset)&&p.offset>0?p.offset:0
 const filter=p.filter==='in'?'WHERE amount>0':p.filter==='out'?'WHERE amount<0':''
 const groups=[
   [`SELECT 'opening' kind,coalesce((SELECT opening FROM accounts WHERE id=?),10000) amount,
    nullif((SELECT created FROM accounts WHERE id=?),0) moment,'' detail,0 rate,'start' ref
    UNION ALL SELECT 'reward',amount,created,source,0,source FROM rewards WHERE user=?`,3],
   [`SELECT 'bet' kind,-b.stake amount,b.created moment,e.title detail,0 rate,b.event ref,b.choice,e.options
     FROM bets b JOIN events e ON e.id=b.event WHERE b.user=?
     UNION ALL SELECT CASE WHEN e.result=-1 THEN 'refund' ELSE 'win' END,
     CASE WHEN e.result=-1 THEN b.stake ELSE b.payout END,e.resolved,e.title,0,b.event,NULL,NULL
     FROM bets b JOIN events e ON e.id=b.event WHERE b.user=? AND (e.result=b.choice OR e.result=-1)`,2],
   [`SELECT 'launch' kind,-stake amount,created moment,
    CASE WHEN ended IS NULL THEN 'В полёте' WHEN payout=0 THEN 'Крушение' ELSE 'Ставка' END detail,
    CASE WHEN payout=0 THEN multiplier ELSE 0 END rate,id ref FROM flights WHERE user=?
    UNION ALL SELECT 'cash',payout,ended,'',multiplier,id FROM flights WHERE user=? AND payout>0`,2]
 ]
 // Keep compound SELECTs small on D1. Merge each source's newest entries in one consistent snapshot.
 const [marks,wallet,...parts]=await db.batch([
   db.prepare('SELECT role,extra_roles,verified,nick_style FROM accounts WHERE id=?').bind(user),
   db.prepare(balanceSQL).bind(user,user,user,user),
   ...groups.map(([sql,count])=>db.prepare('SELECT * FROM ('+sql+') '+filter+' ORDER BY moment DESC,kind DESC,ref DESC LIMIT ?')
     .bind(...Array(count).fill(user),offset+26))])
 const all=parts.flatMap(r=>r.results).sort((a,b)=>(b.moment||0)-(a.moment||0)||b.kind.localeCompare(a.kind)||b.ref.localeCompare(a.ref))
 const items=all.slice(offset,offset+25).map(({options,choice,...row})=>{
   if(row.kind==='bet'&&options){
     const option=JSON.parse(options)[choice]
     if(option){row.detail+=' · '+option[0];row.rate=option[1]}
   }
   return row
 })
 return json({marks:accountMarks(marks.results[0]||{}),balance:wallet.results[0].balance,items,more:all.length>offset+25})
}
