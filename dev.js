import {createServer} from 'node:http'
import {localDB} from './local-db.js'
import './build.js'
const {default:worker}=await import('./dist/server/index.js')
const env={DB:localDB('preview.sqlite'),OWNER_PASSWORD:process.env.OWNER_PASSWORD,PROMO_CODES:process.env.PROMO_CODES}
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback
createServer(async(req,res)=>{
 const headers=new Headers(req.headers)
 headers.set('oai-authenticated-user-id','local-preview')
 const request=new Request('http://localhost'+req.url,{headers,method:req.method,body:req.method==='POST'?req:undefined,duplex:'half'})
 const response=await worker.fetch(request,env)
 res.writeHead(response.status,Object.fromEntries(response.headers))
 res.end(Buffer.from(await response.arrayBuffer()))
}).listen(Number(process.env.PORT||arg('--port',4173)),'0.0.0.0')

