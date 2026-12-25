const promoAmounts=[15000,5000,65000,2500,4000,6000,8000,10000,12000]
const prizes={memory:500,math:400,focus:300}
const limit=3
const day=()=>new Date(Date.now()+10800000).toISOString().slice(0,10)
const dailyKey=game=>'game:'+day()+':'+game+':'
const random=n=>Math.floor(Math.random()*n)
function presentGame(game){
  if(game==='memory'){
    const pattern=[]
    while(pattern.length<5){
      const tile=random(9)
      if(!pattern.includes(tile))pattern.push(tile)
    }
    return {board:pattern,answer:pattern}
  }
  if(game==='focus'){
    const board=Array.from({length:3},()=>random(16))
    return {board,answer:board}
  }
  const answer=[]
  const board=['+','−','×'].map(op=>{
    const a=op==='×'?random(8)+4:random(60)+35
    const b=op==='×'?random(9)+3:random(24)+11
    const result=op==='×'?a*b:op==='+'?a+b:a-b
    const correct=random(4)
    answer.push(correct)
    const choices=[result-3,result+4,result+1]
    choices.splice(correct,0,result)
    return {text:a+' '+op+' '+b,choices}
  })
  return {board,answer}
}
async function play(db,uid,p){
 const game=clean(p.game)
 if(!Object.hasOwn(prizes,game))return bad('Игра не найдена.')
 if(p.action==='start'){
   const id=crypto.randomUUID(),{board,answer}=presentGame(game)
   await db.prepare(`INSERT INTO rounds(user,game,id,answer,expires) VALUES(?,?,?,?,?)
     ON CONFLICT(user,game) DO UPDATE SET id=excluded.id,answer=excluded.answer,expires=excluded.expires`)
     .bind(uid,game,id,JSON.stringify(answer),Date.now()+600000).run()
   return json({id,board})
 }
 if(!Array.isArray(p.answer)||!p.answer.every(Number.isInteger))return bad('Проверьте ответы.')
 const answer=JSON.stringify(p.answer),prefix=dailyKey(game),now=Date.now(),id=clean(p.round)
 // The unique daily reward slot and consumption of the round commit together.
 const [reward,round]=await db.batch([
   db.prepare(`INSERT OR IGNORE INTO rewards(user,source,amount,created)
     SELECT user,? || n,?,? FROM rounds CROSS JOIN
       (SELECT count(*) AS n FROM rewards WHERE user=? AND source GLOB ?)
     WHERE user=? AND game=? AND id=? AND answer=? AND expires>? AND n<? RETURNING amount`)
     .bind(prefix,prizes[game],now,uid,prefix+'*',uid,game,id,answer,now,limit),
   db.prepare('DELETE FROM rounds WHERE user=? AND game=? AND id=? RETURNING answer,expires').bind(uid,game,id)
 ])
 const entry=round.results[0]
 if(!entry||entry.expires<=now)return bad('Раунд завершён или истёк. Начните новый.',409)
 const expected=JSON.parse(entry.answer)
 const score=expected.filter((value,i)=>value===p.answer[i]).length
 return state(db,uid,{amount:reward.results[0]?.amount||0,won:entry.answer===answer,score,total:expected.length,expected})
}
