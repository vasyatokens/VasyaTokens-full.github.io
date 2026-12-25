import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
export function localDB(file=':memory:'){
 const db=new DatabaseSync(file)
 const migrations=readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()
 for(const [i,migration] of migrations.entries()){
   if(db.prepare('PRAGMA user_version').get().user_version<=i)
     db.exec('BEGIN;'+readFileSync('drizzle/'+migration,'utf8')+';PRAGMA user_version='+(i+1)+';COMMIT;')
 }
 function prepare(sql,values=[]){
   const stmt=db.prepare(sql)
   return {bind:(...v)=>prepare(sql,v),first:()=>stmt.get(...values),run:()=>({meta:stmt.run(...values)}),all:()=>({results:stmt.all(...values)})}
 }
 return {prepare,batch(stmts){db.exec('BEGIN');try{const results=stmts.map(s=>s.all());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}}
}
