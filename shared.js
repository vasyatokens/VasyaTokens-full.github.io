// Item IDs and the price curve are persistent. New collections should append IDs.
const MAX_STAKE=100_000_000
const itemTypes=['Кинжал','Шлем','Топор','Бластер','Катана','Кристалл','Арбалет','Щит','Молот','Кунай','Коса','Корона','Керамбит','Трезубец','Сюрикен','Меч']
const finishes=[
 ['Пульсар',190,245],['Лава',10,40],['Голограмма',270,184],['Полынь',146,78],
 ['Буря',221,192],['Сакура',328,7],['Янтарь',36,57],['Яд',87,148],
 ['Космос',253,314],['Лагуна',179,211],['Спектр',312,190],['Рубин',348,15],
 ['Малахит',158,193],['Сверхнова',22,331],['Ультрафиолет',277,233],['Мороз',201,169],
 ['Затмение',237,35],['Вишня',340,285],['Аврора',167,268],['Солярис',42,17]
]
const grades=['Обычные','Редкие','Эпические','Мифические','Легендарные']
const collection=Array.from({length:320},(_,id)=>{
 const type=id%16, finish=(Math.floor(id/16)+7*type)%20
 const price=Math.round(50*(100_000_000/50)**(id/319))
 return {id,type,finish,grade:Math.floor(id/64),name:itemTypes[type]+' · '+finishes[finish][0],price}
})
// Keep all 320 existing IDs and prices, then add two independently priced sets.
itemTypes.push('Око бури','Карабин','Крылья','Рейлган','Гримуар','Револьвер','Диадема','Балисонг',
 'Скипетр','Винтовка','Дух лисы','Перчатка','Феникс','Дробовик','Талисман','Дрон')
finishes.push(['Призма',281,124],['Пепел',15,215],['Мираж',49,176],['Кобальт',234,265],
 ['Молния',55,280],['Кораллы',6,170],['Бездна',209,321],['Морок',269,340],['Тайга',118,204],['Комета',189,32])
const sets=['Классика','Арканы','Арсенал']
const usedPrices=new Set(collection.map(o=>o.price))
for(let n=0;n<480;n++){
 const type=16+n%16,finish=(Math.floor(n/16)+7*type)%30
 let price=Math.round(100*960000**(n/479))
 while(usedPrices.has(price))price++
 usedPrices.add(price)
 collection.push({id:320+n,type,finish,grade:Math.floor(n/96),name:itemTypes[type]+' · '+finishes[finish][0],price})
}
sets.push('Реликвии','Из кейсов')
grades.push('Реликтовые')
itemTypes.push('Астролябия','Глефа','Кольцо','Маска','Руна','Лира','Веер','Фонарь',
 'Сердце','Кристальный лук','Часы','Звезда','Амфора','Рапира','Мантикора','Сфера')
for(let n=0;n<480;n++){
 const type=32+n%16,finish=(Math.floor(n/16)+7*type)%30,price=Math.round(101000000*(10000/101)**(n/479))
 usedPrices.add(price)
 collection.push({id:800+n,type,finish,grade:5,name:itemTypes[type]+' · '+finishes[finish][0],price})
}
const odds=[26,20,16,12,9,7,4,3,2,1]
const prizeValues=[.22,.35,.5,.75,1,1.4,2,3,5,12]
const caseTypes=[
 ['Прилив',250,186,225,'Waves'],['Цветение',1000,335,288,'Flower2'],['Вулкан',5000,15,44,'Flame'],
 ['Полярная ночь',25000,221,175,'Snowflake'],['Змеиный сад',100000,122,68,'Leaf'],
 ['Гипноз',1000000,280,213,'Moon'],['Корона солнца',10000000,43,12,'Crown'],['Сингулярность',100000000,255,325,'Orbit']
].map(([name,total,hue,second,symbol],index)=>{
 const finish=finishes.push([name,hue,second])-1
 const prizes=odds.map((weight,j)=>{
   const type=32+((index*3+j)%16),id=collection.length
   let price=Math.round(total*prizeValues[j])
   while(usedPrices.has(price))price++
   usedPrices.add(price)
   collection.push({id,type,finish,grade:Math.floor(j/2),name:itemTypes[type]+' · '+name,price,caseId:index})
   return {item:id,weight}
 })
 return {index,name,hue,second,symbol,prizes,chest:total*0.8,key:total*0.2}
})
const setOf=c=>c.caseId!==undefined?4:c.type>=32?3:c.type<16?0:1+c.type%2
const byPrice=collection.filter(c=>c.caseId===undefined).sort((a,b)=>a.price-b.price)
const chance=(base,target)=>collection[base].price/collection[target].price
const defaults={hue:260,hero:'mars',layout:'cards',backdrop:'glow',feed:0,order:'popular',edge:'round',font:'manrope',motion:'full'}
function preferences(raw){
 const pick=(key,values)=>values.includes(raw?.[key])?raw[key]:defaults[key]
 return {
   hue:Number.isInteger(raw?.hue)&&raw.hue>=0&&raw.hue<=360?raw.hue:defaults.hue,
   hero:pick('hero',['mars','real','btc','upgrade','cases','none']),
   layout:pick('layout',['cards','compact','list']),
   backdrop:pick('backdrop',['glow','stars','plain','mesh','aurora','dots']),
   edge:pick('edge',['round','sharp','soft']),
   font:pick('font',['manrope','system','mono']),
   motion:pick('motion',['full','reduced']),
   feed:pick('feed',[0,1,2,3,4,5,6,7,8]),
   order:pick('order',['popular','new','soon','high'])
 }
}

// Highest privilege first. The primary owner never appears in the assignment list.
const roleTitles={
 owner:'Владелец',secondOwner:'Второй владелец',deputyOwner:'Зам. владельца',
 admin:'Администратор',deputyAdmin:'Зам. администратора',
 betaTester:'Бета-тестер',tester:'Тестер',player:'Игрок'
}
const assignableRoles=['secondOwner','deputyOwner','admin','deputyAdmin','betaTester','tester']
const canSettle=role=>['owner','secondOwner','deputyOwner','admin'].includes(role)
const canCreate=role=>canSettle(role)||role==='deputyAdmin'
const canColor=a=>a?.role==='owner'||a?.roles?.includes('admin')===true
const nickDefaults={mode:'plain',start:'#ad89ff',end:'#63ffe3',glow:0,neon:false}
function nickSettings(raw){
 const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
 if(!raw||!['plain','color','gradient','spectrum'].includes(raw.mode)||!color(raw.start)||!color(raw.end)||
    !Number.isInteger(raw.glow)||raw.glow<0||raw.glow>20||typeof raw.neon!=='boolean')return null
 const {mode,start,end,glow,neon}=raw
 return {mode,start,end,glow,neon}
}
