import {buildSync} from 'esbuild'
import {readFileSync as read, writeFileSync as write, readdirSync, mkdirSync, cpSync} from 'node:fs'
import * as icons from 'lucide'
const files={}
function bundle(sources,format,extra=''){
 const contents=sources.map(f=>read(f,'utf8')).join('\n')+extra
 return buildSync({stdin:{contents,resolveDir:process.cwd()},format,bundle:true,write:false,platform:'browser',target:'es2022',minify:true,charset:'utf8'}).outputFiles[0].contents
}
const add=(name,type,data)=>files['/'+name]=[type,Buffer.from(data).toString('base64')]
for(const f of ['icon192.png','icon512.png','manifest.webmanifest','sw.js'])add('pc/'+f,f.endsWith('.png')?'image/png':f==='sw.js'?'text/javascript; charset=utf-8':'application/manifest+json',read('pc/'+f))
add('android.apk','application/vnd.android.package-archive',read('downloads/android.apk'))
add('android-qr.svg','image/svg+xml',read('downloads/android-qr.svg'))
add('download','text/html; charset=utf-8',read('downloads/index.html'))
add('download.js','text/javascript; charset=utf-8',read('downloads/download.js'))
for(const f of readdirSync('assets')) add(f,'image/webp',read('assets/'+f))
for(const lang of ['latin','cyrillic'])add(lang+'.woff2','font/woff2',read('node_modules/@fontsource-variable/manrope/files/manrope-'+lang+'-wght-normal.woff2'))
const names='Compass Ticket Bookmark Plus Minus UserRound Flame CalendarDays Users ChevronLeft ChevronRight Search ArrowDownWideNarrow ChevronDown LayoutGrid Bitcoin Trophy Cpu Gamepad2 Rocket Clapperboard Trees Ellipsis Clock3 X LockKeyhole Check CircleHelp LogIn LogOut Shuffle Trash2 ShieldCheck Coins Timer CircleCheck Undo2 Sparkles Menu History Wallet RefreshCw Settings2 SlidersHorizontal Gift Brain Calculator ScanEye Star Moon Sun Diamond Heart KeyRound Shapes Target Fingerprint CircleUserRound CircleDollarSign Activity Zap ChartNoAxesCombined CheckCircle2 BadgeCheck Medal Crown PencilLine UserCog Palette ChevronsUp Gem Package ShoppingBag Copy House Box PackageOpen Waves Flower2 Snowflake Leaf Orbit Monitor Download Paintbrush Boxes'.split(' ')
const sprite=names.map(name=>'<symbol id="'+name+'" viewBox="0 0 24 24">'+icons[name][2].map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</symbol>').join('')
add('index.html','text/html; charset=utf-8',read('index.html','utf8').replace('<!--icons-->',sprite))
add('app.js','text/javascript; charset=utf-8',bundle(['shared.js','app.js','rewards.js','account.js','players.js','rocket.js','owner.js','items.js','upgrader.js','appearance.js','cases.js','custom.js','desktop.js','mobile.js'],'iife'))
add('style.css','text/css; charset=utf-8',read('style.css','utf8')+'\n'+read('expansion.css','utf8')+'\n'+read('mobile.css','utf8')+'\n'+read('season.css','utf8'))
mkdirSync('dist/server',{recursive:true})
cpSync('.openai','dist/.openai',{recursive:true})
cpSync('drizzle','dist/drizzle',{recursive:true})
write('dist/server/index.js',bundle(['shared.js','economy-server.js','cases-server.js','auth-server.js','players-server.js','flight-server.js','more-events.js','rewards-server.js','server.js'],'esm','\nconst files='+JSON.stringify(files)+';\n'))
