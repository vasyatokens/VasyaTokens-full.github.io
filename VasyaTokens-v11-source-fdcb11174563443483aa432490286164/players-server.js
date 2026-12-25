const renameWindow=14*86400000
// A null verification flag preserves badges on pre-existing staff accounts.
function accountMarks(row){
 const role=row.role||'player'
 const extra=row.extra_roles?JSON.parse(row.extra_roles):[]
 const roles=[...(role==='owner'?['owner']:[]),...assignableRoles.filter(key=>role===key||extra.includes(key))]
 const verified=row.verified==null?['owner','admin'].includes(role):!!row.verified
 const nickStyle=canColor({role,roles})&&row.nick_style?nickSettings(JSON.parse(row.nick_style)):null
 return {role,roles,verified,nickStyle}
}
const canRecoverSQL="role IN ('player','tester','betaTester')"
async function updateRoles(db,uid,p){
 if((await publicProfile(db,uid))?.role!=='owner')return bad('Назначать роли и галочки может только владелец.',403)
 const {roles,verified,version}=p
 if(!Array.isArray(roles)||roles.length>assignableRoles.length||new Set(roles).size!==roles.length||
    roles.some(key=>!assignableRoles.includes(key))||typeof verified!=='boolean'||!Number.isSafeInteger(version)||version<0)
    return bad('Проверьте выбранные роли и галочку.')
 const user=clean(p.user),login=clean(p.login)
 const ordered=assignableRoles.filter(key=>roles.includes(key))
 // The role and the optional titles are changed together. Never transfer or revoke ownership.
 const changed=await db.prepare(`UPDATE accounts SET
    role=CASE WHEN role='owner' THEN 'owner' ELSE ? END,
    extra_roles=CASE WHEN role='owner' THEN ? ELSE ? END,
    verified=?,role_version=role_version+1
    WHERE id=? AND login=? AND role_version=?
    AND EXISTS (SELECT 1 FROM accounts WHERE id=? AND role='owner')
    RETURNING role,extra_roles,verified,nick_style,role_version`)
   .bind(ordered[0]||'player',JSON.stringify(ordered),JSON.stringify(ordered.slice(1)),
     Number(verified),user,login,version,uid).first()
 if(!changed)return bad('Аккаунт или роли изменились. Вернитесь к списку и откройте игрока снова.',409)
 return json({...accountMarks(changed),version:changed.role_version,me:user===uid})
}
const staffNames=['reygnj','temmhoi333']
const validLogin=value=>/^[a-zа-яё0-9_]{3,24}$/iu.test(value)
const validEmail=value=>value.length<=254&&/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)
const newLogin=()=>'vt_'+crypto.randomUUID().replaceAll('-','').slice(0,12)
const validPassword=pass=>typeof pass==='string'&&pass.length>=8&&pass.length<=128
async function setupStaff(env){
 const db=env.DB
 if(!env.BOOTSTRAP_ADMINS)return
 const existing=await db.prepare("SELECT count(*) n FROM accounts WHERE id IN ('staff:0','staff:1')").first()
 if(existing.n===2)return
 const seed=JSON.parse(env.BOOTSTRAP_ADMINS)
 await db.batch(staffNames.map((login,i)=>{
   const record=seed.find(r=>r.login===login)
   return db.prepare(`INSERT OR IGNORE INTO accounts(id,login,name,role,method,opening,created,salt,hash)
     VALUES(?,?,?,?,?,25000,?,?,?)`).bind('staff:'+i,login,login,i?'admin':'owner','Логин и пароль',Date.now(),record.salt,record.hash)
 }))
}
async function ensureProfile(db,user){
 const existing=await db.prepare('SELECT login FROM accounts WHERE id=?').bind(user).first()
 if(existing?.login)return
 const login=newLogin()
 if(!existing){
   await db.prepare('INSERT OR IGNORE INTO accounts(id,login,name,method,created) VALUES(?,?,?,?,?)')
   .bind(user,login,'Игрок '+login.slice(3,9),'ChatGPT',0).run()
 }else await db.prepare('UPDATE OR IGNORE accounts SET login=? WHERE id=? AND login IS NULL').bind(login,user).run()
}
async function publicProfile(db,user){
 if(!user)return null
 const row=await db.prepare('SELECT name,login,method,role,extra_roles,verified,nick_style,email,renamed,hash IS NOT NULL hasPassword FROM accounts WHERE id=?').bind(user).first()
 if(!row)return null
 const {extra_roles,nick_style,...profile}=row
 return {...profile,...accountMarks(row),nextRename:row.renamed?row.renamed+renameWindow:0}
}
async function editProfile(request,db,user,p){
 const player=await db.prepare('SELECT * FROM accounts WHERE id=?').bind(user).first()
 if(!player)return bad('Войдите снова.',401)
 const now=Date.now()
 if(p.action==='editProfile'){
   const name=clean(p.name).normalize('NFKC'),login=clean(p.login).normalize('NFKC').toLowerCase()
   if(!/^[\p{L}\p{M}\p{N} _.-]{1,32}$/u.test(name))return bad('Имя может содержать до 32 букв, цифры, пробелы, точку, дефис и _.')
   if(!validLogin(login))return bad('В юзернейме должно быть 3–24 буквы, цифры или _.')
   if(login!==player.login){
     if(player.renamed&&now<player.renamed+renameWindow)return bad('Юзернейм можно менять раз в 14 дней.',409)
     if(staffNames.includes(login))return bad('Этот юзернейм зарезервирован.',409)
     const changed=await db.prepare(`UPDATE OR IGNORE accounts SET name=?,login=?,renamed=?
       WHERE id=? AND (renamed IS NULL OR renamed<=?)`).bind(name,login,now,user,now-renameWindow).run()
     if(!changed.meta.changes)return bad('Юзернейм занят или изменён недавно.',409)
   }else await db.prepare('UPDATE accounts SET name=? WHERE id=?').bind(name,user).run()
   return state(db,user)
 }
 if(!validPassword(p.password))return bad('Пароль должен содержать от 8 до 128 символов.')
 if(player.hash){
   if(!await allowed(db,'change:'+user,10))return bad('Повторите через 5 минут.',429)
   if(!validPassword(p.current)||await passwordHash(p.current,player.salt)!==player.hash)return bad('Неправильный текущий пароль.',403)
 }
 const salt=randomToken(),hash=await passwordHash(p.password,salt)
 const change=await db.prepare('UPDATE accounts SET salt=?,hash=? WHERE id=? AND hash IS ?').bind(salt,hash,user,player.hash).run()
 if(!change.meta.changes)return bad('Данные изменились. Войдите заново.',409)
 await db.batch([db.prepare('DELETE FROM sessions WHERE user=?').bind(user),
  db.prepare('DELETE FROM challenges WHERE kind=?').bind('reset:'+user)])
 return createSession(request,db,user)
}
// Aggregate each activity separately so that joining bets never multiplies rewards.
const scoresSQL=`WITH users AS (
 SELECT id FROM accounts UNION SELECT user FROM bets UNION SELECT user FROM rewards UNION SELECT user FROM flights
), predictions AS (
 SELECT b.user,count(*) total,sum(b.stake) volume,
   sum(CASE WHEN e.result=-1 THEN 0 WHEN e.result=b.choice THEN b.payout-b.stake ELSE -b.stake END) delta
 FROM bets b JOIN events e ON e.id=b.event GROUP BY b.user
), bonus AS (SELECT user,sum(amount) amount FROM rewards GROUP BY user),
 sky AS (SELECT user,sum(CASE WHEN payout IS NOT NULL THEN payout WHEN auto<crash AND auto<=? THEN CAST(stake*target/100 AS INTEGER) ELSE 0 END-stake) change FROM flights GROUP BY user)
 SELECT u.id,a.name,a.login,a.role,a.extra_roles,a.verified,a.nick_style,a.role_version,a.method,(a.hash IS NOT NULL) hasPassword,
 coalesce(a.opening,10000)+coalesce(p.delta,0)+coalesce(s.change,0)+coalesce(r.amount,0) balance,
 coalesce(p.total,0) total,coalesce(p.volume,0) volume FROM users u LEFT JOIN accounts a ON a.id=u.id
 LEFT JOIN predictions p ON p.user=u.id LEFT JOIN bonus r ON r.user=u.id LEFT JOIN sky s ON s.user=u.id`
async function standings(db,uid,p,manage=false){
 if(manage&&(await publicProfile(db,uid))?.role!=='owner')return bad('Доступ только для владельца.',403)
 const byBets=p.tab==='bets'
 const search=manage?clean(p.search).toLowerCase().replace(/^@/,'').slice(0,32):''
 const filter=search?' WHERE instr(a.login,?)>0 OR instr(lower(a.name),?)>0 OR instr(a.name,?)>0 OR instr(a.name,?)>0 ':' '
 const order=manage?'ORDER BY a.created DESC,u.id':byBets?'WHERE p.total>0 ORDER BY total DESC,volume DESC,u.id':'ORDER BY balance DESC,total DESC,u.id'
 const offset=manage&&Number.isSafeInteger(p.offset)&&p.offset>0?p.offset:0
 const {results}=await db.prepare(scoresSQL+filter+order+' LIMIT 51 OFFSET ?').bind(Date.now(),...(search?[search,search,clean(p.search).slice(0,32),search[0].toUpperCase()+search.slice(1)]:[]),offset).all()
 const legacy=results.filter(r=>!r.login)
 if(legacy.length){
   // Older ChatGPT players have activity but no local profile yet.
   const inserts=legacy.map(r=>{
     const login=newLogin()
     return !r.method
       ?db.prepare('INSERT OR IGNORE INTO accounts(id,login,name,method,created) VALUES(?,?,?,?,?)').bind(r.id,login,'Игрок '+login.slice(3,9),'ChatGPT',0)
       :db.prepare('UPDATE OR IGNORE accounts SET login=? WHERE id=? AND login IS NULL').bind(login,r.id)
   })
   for(let i=0;i<inserts.length;i+=20)await db.batch(inserts.slice(i,i+20))
   const profiles=await db.prepare('SELECT id,name,login FROM accounts WHERE id IN ('+legacy.map(()=>'?').join(',')+')').bind(...legacy.map(r=>r.id)).all()
   for(const r of legacy)Object.assign(r,profiles.results.find(row=>r.id===row.id))
 }
 const rows=results.slice(0,50).map(r=>({
   name:r.name||'Игрок',login:r.login,...accountMarks(r),admin:canCreate(r.role),me:r.id===uid,
   bets:r.total,balance:r.balance,volume:r.volume,
   ...(manage?{user:r.id,version:r.role_version??0,method:r.method,canReset:!!r.hasPassword&&!canCreate(r.role)}:{})
 }))
 return json({rows,more:results.length>50})
}
async function issueReset(env,uid,p){
 const db=env.DB
 if((await publicProfile(db,uid))?.role!=='owner')return bad('Доступ только для владельца.',403)
 const denied=await owner(db,uid,p.ownerPassword,env.OWNER_PASSWORD)
 if(denied)return denied
 const target=await db.prepare(`SELECT id FROM accounts WHERE login=? AND ${canRecoverSQL} AND hash IS NOT NULL`).bind(clean(p.login)).first()
 if(!target)return bad('Сброс недоступен для этой записи.')
 const code=crypto.randomUUID().replaceAll('-',''),kind='reset:'+target.id
 await db.batch([db.prepare('DELETE FROM challenges WHERE kind=? OR expires<=?').bind(kind,Date.now()),
  db.prepare('INSERT INTO challenges(id,kind,value,expires) VALUES(?,?,?,?)').bind(await digest(code),kind,'reset',Date.now()+600000)])
 return json({code})
}
async function completeReset(db,p){
 if(!validPassword(p.password))return bad('Пароль должен содержать 8–128 символов.')
 const record=await db.prepare("DELETE FROM challenges WHERE id=? AND kind LIKE 'reset:%' AND expires>? RETURNING kind").bind(await digest(clean(p.code)),Date.now()).first()
 if(!record)return bad('Код недействителен или устарел.')
 const uid=record.kind.slice(6),salt=randomToken()
 const [updated]=await db.batch([
   db.prepare(`UPDATE accounts SET salt=?,hash=? WHERE id=? AND ${canRecoverSQL} RETURNING id`).bind(salt,await passwordHash(p.password,salt),uid),
   db.prepare(`DELETE FROM sessions WHERE user=? AND EXISTS (SELECT 1 FROM accounts WHERE id=? AND ${canRecoverSQL})`).bind(uid,uid)])
 if(!updated.results.length)return bad('Для этой роли сброс по коду недоступен.',403)
 return json({ok:true})
}

async function setNickStyle(db,uid,p){
 const profile=await publicProfile(db,uid)
 if(!canColor(profile))return bad('Стиль ника доступен владельцу и администраторам.',403)
 const style=nickSettings(p.style)
 if(!style)return bad('Проверьте цвета и параметры свечения.')
 const changed=await db.prepare(`UPDATE accounts SET nick_style=? WHERE id=?
   AND (role IN ('owner','admin') OR EXISTS(SELECT 1 FROM json_each(accounts.extra_roles) WHERE value='admin'))`)
   .bind(JSON.stringify(style),uid).run()
 if(!changed.meta.changes)return bad('Роль изменилась. Откройте кабинет заново.',403)
 return state(db,uid)
}
