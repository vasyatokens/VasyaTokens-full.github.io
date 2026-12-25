import {generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse} from '@simplewebauthn/server'

const sessionName='__Host-vt_session'
const cookie=(name,value,age)=>name+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax'
const bytes=new TextEncoder()
const encodeBytes=v=>btoa(String.fromCharCode(...new Uint8Array(v)))
const digest=async token=>encodeBytes(await crypto.subtle.digest('SHA-256',bytes.encode(token)))
const tokenFrom=(request,name)=>request.headers.get('Cookie')?.split(/;\s*/).find(row=>row.startsWith(name+'='))?.slice(name.length+1)
const randomToken=()=>crypto.randomUUID()+crypto.randomUUID()
const authActions=['completeReset','register','signin','keyOptions','keyVerify','logout','steam']
function originOf(req){
 const url=new URL(req.url)
 if(url.hostname==='localhost'||url.hostname==='127.0.0.1')return url.origin
 return url.hostname==='vasyatokiny.ru'?'https://vasyatokiny.ru':'https://vasyatokiny.majorapron1024.chatgpt.site'
}
async function identity(req,db){
 const token=tokenFrom(req,sessionName)
 if(token){
   const session=await db.prepare('SELECT user FROM sessions WHERE token=? AND expires>?').bind(await digest(token),Date.now()).first()
   if(session)return session.user
 }
 return req.headers.get('oai-authenticated-user-id')
}
async function endSession(req,db){
 const token=tokenFrom(req,sessionName)
 if(token)await db.prepare('DELETE FROM sessions WHERE token=?').bind(await digest(token)).run()
}
async function createSession(req,db,uid,redirect=false){
 await endSession(req,db)
 const token=randomToken(),seconds=30*86400
 await db.batch([
   db.prepare('DELETE FROM sessions WHERE expires<=?').bind(Date.now()),
   db.prepare('INSERT INTO sessions(token,user,expires) VALUES(?,?,?)').bind(await digest(token),uid,Date.now()+seconds*1000)
 ])
 const res=redirect?new Response(null,{status:303,headers:{Location:redirect+'?login=ok','Cache-Control':'no-store'}}):json({ok:true})
 res.headers.append('Set-Cookie',cookie(sessionName,token,seconds))
 return res
}
async function passwordHash(password,salt){
 const key=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveBits'])
 return encodeBytes(await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes.encode(salt),hash:'SHA-256',iterations:100000},key,256))
}
async function allowed(db,key,max){
 const now=Date.now()
 const row=await db.prepare(`INSERT INTO attempts(user,start,count) VALUES(?,?,1)
  ON CONFLICT(user) DO UPDATE SET count=CASE WHEN start<? THEN 1 ELSE count+1 END,
  start=CASE WHEN start<? THEN excluded.start ELSE start END RETURNING count`).bind(key,now,now-300000,now-300000).first()
 return row.count<=max
}
async function saveChallenge(db,kind,data){
 const id=randomToken()
 await db.batch([db.prepare('DELETE FROM challenges WHERE expires<=?').bind(Date.now()),
   db.prepare('INSERT INTO challenges(id,kind,value,expires) VALUES(?,?,?,?)').bind(id,kind,JSON.stringify(data),Date.now()+300000)])
 return id
}
async function takeChallenge(db,kind,id){
 const record=await db.prepare('DELETE FROM challenges WHERE id=? AND kind=? AND expires>? RETURNING value').bind(clean(id),kind,Date.now()).first()
 return record?JSON.parse(record.value):null
}
const steamEndpoint='https://steamcommunity.com/openid/login'
const steamPrefix='https://steamcommunity.com/openid/id/'
const steamNS='http://specs.openid.net/auth/2.0'
async function auth(req,db,p){
 if(p.action==='logout'){
   await endSession(req,db)
   const result=json({ok:true})
   result.headers.append('Set-Cookie',cookie(sessionName,'',0))
   return result
 }
 const ip=req.headers.get('cf-connecting-ip')
 const throttle=()=>bad('Слишком много попыток. Повторите через 5 минут.',429)
 if(ip&&!await allowed(db,'ip:'+await digest(ip),60))return throttle()
 const origin=originOf(req),rpID=new URL(origin).hostname
 if(p.action==='steam'){
   const nonce=randomToken()
   const id=await saveChallenge(db,'steam',{nonce:await digest(nonce),view:p.view==='pc'?'pc':p.view==='beta'?'beta':'web'})
   const endpoint=new URL(steamEndpoint)
   for(const [key,value] of Object.entries({ns:steamNS,mode:'checkid_setup',return_to:origin+'/steam-return?state='+id,realm:origin+'/',claimed_id:steamNS+'/identifier_select',identity:steamNS+'/identifier_select'})){
     endpoint.searchParams.set('openid.'+key,value)
   }
   const result=json({url:endpoint.href})
   result.headers.append('Set-Cookie',cookie('__Host-vt_steam',nonce,300))
   return result
 }
 if(p.action==='keyOptions'){
   const register=p.mode==='register'
   const uid='key:'+crypto.randomUUID(),name='Игрок '+uid.slice(4,10)
   const options=register?await generateRegistrationOptions({
     rpID,rpName:'ВасятТокины',userName:name,userID:bytes.encode(uid),attestationType:'none',
     authenticatorSelection:{residentKey:'required',userVerification:'required'}
   }):await generateAuthenticationOptions({rpID,userVerification:'required'})
   const id=await saveChallenge(db,'passkey',{register,uid,name,challenge:options.challenge})
   return json({id,options})
 }
 if(p.action==='keyVerify'){
   const challenge=await takeChallenge(db,'passkey',p.id)
   if(!challenge)return bad('Запрос устарел. Повторите вход.')
   const {register,uid,name}=challenge
   const params={response:p.credential,expectedOrigin:origin,expectedRPID:rpID,expectedChallenge:challenge.challenge,requireUserVerification:true}
   try{
     if(register){
       const result=await verifyRegistrationResponse(params)
       if(!result.verified)return bad('Не удалось зарегистрировать ключ.')
       const {credential}=result.registrationInfo
       await db.batch([
         db.prepare('INSERT INTO accounts(id,name,method,created) VALUES(?,?,?,?)').bind(uid,name,'Ключ доступа',Date.now()),
         db.prepare('INSERT INTO passkeys(id,user,key,counter) VALUES(?,?,?,?)').bind(credential.id,uid,encodeBytes(credential.publicKey),credential.counter)
       ])
       return createSession(req,db,uid)
     }
     const key=await db.prepare('SELECT * FROM passkeys WHERE id=?').bind(clean(p.credential?.id)).first()
     if(!key)return bad('Ключ не найден для этого сайта.')
     const result=await verifyAuthenticationResponse({...params,credential:{id:key.id,counter:key.counter,publicKey:Uint8Array.from(atob(key.key),c=>c.charCodeAt(0))}})
     if(!result.verified)return bad('Не удалось проверить ключ.')
     await db.prepare('UPDATE passkeys SET counter=max(counter,?) WHERE id=?').bind(result.authenticationInfo.newCounter,key.id).run()
     return createSession(req,db,key.user)
   }catch{return bad('Не удалось подтвердить ключ. Повторите попытку.')}
 }
 if(p.action==='completeReset')return completeReset(db,p)
 const name=clean(p.login).normalize('NFKC'),login=name.toLowerCase(),pass=p.password
 if(!validPassword(pass))return bad('Нужно от 8 до 128 символов в пароле.')
 if(p.action==='register'){
   const email=clean(p.email).toLowerCase()
   if(!validEmail(email))return bad('Введите адрес электронной почты.')
   const username=login||newLogin()
   if(!validLogin(username))return bad('Логин должен содержать 3–24 буквы, цифры или _.')
   if(staffNames.includes(username))return bad('Логин уже занят.',409)
   const uid='player:'+crypto.randomUUID(),salt=randomToken()
   const result=await db.prepare('INSERT OR IGNORE INTO accounts(id,name,login,email,method,salt,hash,created) VALUES(?,?,?,?,?,?,?,?)')
     .bind(uid,name||'Игрок '+username.slice(3,9),username,email,'Почта и пароль',salt,await passwordHash(pass,salt),Date.now()).run()
   if(!result.meta.changes)return bad('Логин или почта уже используются.',409)
   return createSession(req,db,uid)
 }
 if(!validLogin(login)&&!validEmail(login))return bad('Введите логин или почту.')
 const attempt='login:'+await digest(login)
 if(!await allowed(db,attempt,10))return throttle()
 const player=await db.prepare('SELECT * FROM accounts WHERE login=? OR email=?').bind(login,login).first()
 const hash=await passwordHash(pass,player?.salt||randomToken())
 if(!player?.hash||player.hash!==hash)return bad('Неверный логин или пароль.',403)
 await db.prepare('DELETE FROM attempts WHERE user=?').bind(attempt).run()
 return createSession(req,db,player.id)
}
async function steamReturn(request,db){
 const url=new URL(request.url),q=url.searchParams
 let home='/'
 const reject=()=>new Response(null,{status:303,headers:{Location:home+'?login=failed','Cache-Control':'no-store'}})
 const id=q.get('state'),nonce=tokenFrom(request,'__Host-vt_steam')
 if(!nonce||!id||q.get('openid.mode')!=='id_res')return reject()
 const expected=await takeChallenge(db,'steam',id)
 if(!expected||(expected.nonce||expected)!==await digest(nonce))return reject()
 home=expected.view==='pc'?'/pc/':expected.view==='beta'?'/beta':'/'
 const claim=q.get('openid.claimed_id')||''
 const required=['op_endpoint','claimed_id','identity','return_to','response_nonce','assoc_handle']
 const signed=(q.get('openid.signed')||'').split(',')
 if(required.some(k=>!signed.includes(k))||q.get('openid.ns')!==steamNS||
    q.get('openid.op_endpoint')!==steamEndpoint||q.get('openid.identity')!==claim||
    !claim.startsWith(steamPrefix)||!/^\d{17}$/.test(claim.slice(steamPrefix.length))||
    q.get('openid.return_to')!==originOf(request)+'/steam-return?state='+id)return reject()
 const body=new URLSearchParams()
 for(const [k,v] of q)if(k.startsWith('openid.')){
   if(body.has(k))return reject()
   body.set(k,v)
 }
 body.set('openid.mode','check_authentication')
 const verified=await fetch(steamEndpoint,{method:'POST',body,redirect:'error'})
 if(!verified.ok||!/^is_valid:true\s*$/m.test(await verified.text()))return reject()
 const user='steam:'+claim.slice(steamPrefix.length)
 await db.prepare('INSERT OR IGNORE INTO accounts(id,name,method,created) VALUES(?,?,?,?)').bind(user,'Игрок Steam · '+user.slice(-5),'Steam',Date.now()).run()
 return createSession(request,db,user,home)
}
