async function caseStock(db,uid,prize=null){
 const [purchases,opened,recent,wallet]=await db.batch([
   db.prepare(`SELECT substr(source,1,instr(source,':')-1) kind,
     CAST(substr(source,instr(source,':')+1) AS INTEGER) box,count(*) qty FROM rewards
     WHERE user=? AND (source GLOB 'chest:*' OR source GLOB 'key:*') GROUP BY kind,box`).bind(uid),
   db.prepare('SELECT box,count(*) qty FROM openings WHERE user=? GROUP BY box').bind(uid),
   db.prepare('SELECT box,prize,created FROM openings WHERE user=? ORDER BY created DESC LIMIT 8').bind(uid),
   db.prepare(balanceSQL).bind(uid,uid,uid,uid)
 ])
 const stock=caseTypes.map(()=>({chest:0,key:0}))
 for(const {box,kind,qty} of purchases.results)stock[box][kind]=qty
 for(const {box,qty} of opened.results){stock[box].chest-=qty;stock[box].key-=qty}
 return json({stock,recent:recent.results,balance:wallet.results[0].balance,prize})
}
async function caseAPI(db,uid,p){
 const {action,id,box,kind}=p
 if(action==='caseStock')return caseStock(db,uid)
 if(!Number.isInteger(box)||!caseTypes[box]||!validRequestId(id))return bad('Проверьте выбранный кейс.')
 const series=caseTypes[box],now=Date.now()
 if(action==='buySupply'){
   if(!['chest','key'].includes(kind))return bad('Выберите кейс или ключ.')
   const price=series[kind]
   const res=await db.prepare(`INSERT OR IGNORE INTO rewards(user,source,amount,created)
     SELECT ?,?,?,? WHERE (${balanceSQL})>=?`)
     .bind(uid,kind+':'+box+':'+id,-price,now,uid,uid,uid,uid,price).run()
   if(!res.meta.changes)return bad('Покупка не выполнена. Проверьте баланс и запасы.',409)
   return caseStock(db,uid)
 }
 let roll=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*100
 const {item}=series.prizes.find(p=>(roll-=p.weight)<0)
 const instance=crypto.randomUUID()
 // Each confirmed opening consumes one purchase of each type in this series.
 // Both counts and the write are in one transaction, including delivery to the inventory.
 const [used]=await db.batch([
   db.prepare(`INSERT OR IGNORE INTO openings(user,id,box,prize,instance,created)
     SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM openings WHERE user=? AND box=?) <
     min((SELECT count(*) FROM rewards WHERE user=? AND source GLOB ?),
         (SELECT count(*) FROM rewards WHERE user=? AND source GLOB ?)) RETURNING id`)
     .bind(uid,id,box,item,instance,now,uid,box,uid,'chest:'+box+':*',uid,'key:'+box+':*'),
   db.prepare(`INSERT INTO inventory(user,id,item,updated)
     SELECT user,instance,prize,created FROM openings WHERE instance=? AND user=? AND id=?`)
     .bind(instance,uid,id)
 ])
 if(!used.results.length)return bad('Нужны кейс и ключ одной серии. Проверьте инвентарь.',409)
 return caseStock(db,uid,{item,id:instance})
}
