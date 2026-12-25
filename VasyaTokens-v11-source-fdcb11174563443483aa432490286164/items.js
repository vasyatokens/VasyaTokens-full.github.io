// Original vector items. Geometry is shared by the finishes in each family.
let artSerial=0
function itemArt(item){
 const {type,finish}=item,[,a,b]=finishes[finish],u='art'+(++artSerial)
 const paint=k=>'url(#'+u+k+')'
 const path=(d,k='gem',extra='')=>`<path d="${d}" fill="${k.startsWith('#')?k:paint(k)}" ${extra}/>`
 const light=d=>path(d,'#ffffffaa'),dark=d=>path(d,'#080c3880')
 const gem=d=>path(d)+path(d,'grain')
 const dot=(x,y,r,k='gem')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${paint(k)}"/>`
 const spin=(n,body)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n} 80 58)">${body}</g>`).join('')
 const mirror=body=>body+'<g transform="translate(160 0) scale(-1 1)">'+body+'</g>'
 const blade=(body,angle=-32)=>`<g transform="rotate(${angle} 80 58)">${body}</g>`
 const grip=(n=6)=>path('M6 52H'+(10+n*6)+'V64H6Z','iron')+
  Array.from({length:n},(_,i)=>`<rect x="${9+i*6}" y="51" width="5" height="14" rx="1.7" fill="${paint(i%3?'night':'gem')}"/>`).join('')+
  path('M7 49V67L0 63V53Z','iron')
 const crystal=gem('M80 5L110 28 120 67 80 109 40 67 50 28Z')+
  dark('M40 67L67 60 80 109ZM50 28L80 5 67 60ZM93 60L110 28 120 67 80 109Z')+
  light('M50 28L67 60 40 67ZM67 60L80 5 93 60ZM93 60L120 67 110 28Z')+
  path('M80 109L67 60H93Z','#f0ffff46')
 const guard=path('M37 33L52 45V71L37 83 42 61V55Z','iron')+dot(46,58,9,'night')+dot(46,58,6)
 const relic=(x,y,r)=>dot(x,y,r+3,'iron')+dot(x,y,r+1,'night')+dot(x,y,r)+
  light(`M${x-r*.72} ${y-r*.1}q${r*.15} ${-r*.75} ${r*.9} ${-r*.64}l${-r*.22} ${r*.2}Z`)
 const butt=path('M4 43H48L43 64 21 66 8 79H4Z','night')+gem('M8 46H43L29 58 7 66Z')+
  path('M39 59L55 60 49 84H34Z','iron')+dark('M39 67L51 70 48 81H37Z')
 const barrel=path('M79 40H154V50H79Z','iron')+path('M140 37H156V53H140Z','night')
 const core=gem('M32 36H104L112 43 103 58 79 60 66 66 31 60Z')+
  dark('M35 59H77L90 39 104 42 100 58 73 66Z')+path('M38 40H81L73 50H34Z','night')+light('M37 37H104L84 41H40Z')
 const wing=gem('M79 60Q45 57 8 6L14 44 31 58 17 54 30 77 48 83 36 85 59 103 80 82Z')+
   dark('M8 6L36 42 80 72 73 82 35 59 17 54 31 58 14 44ZM30 77L58 76 80 82 36 85 48 83Z')+
   light('M8 6L31 43 59 62 25 46ZM20 58L36 72 62 75 29 75Z')
 const extra=[
  ()=>spin(8,gem('M69 30L80 1 88 30 80 24Z')+light('M80 1L80 24 69 30Z'))+dot(80,58,39,'iron')+dot(80,58,35,'night')+
    gem('M33 58Q80 2 127 58Q80 111 33 58Z')+dot(80,58,23,'night')+relic(80,58,17)+path('M80 42L88 58 80 74 73 58Z','night')+light('M66 51L78 47 74 55Z'),
  ()=>blade(butt+barrel+path('M68 55H86L92 88 75 93Z','iron')+gem('M73 66H86L90 85 78 87Z')+
    path('M56 34V26H85V34Z','iron')+core+relic(54,48,6)+gem('M110 35H133V54H105Z'),-17),
  ()=>mirror(wing)+path('M80 21L103 64 80 109 57 64Z','iron')+gem('M80 28L96 64 80 103 64 64Z')+dark('M80 28V103L64 64Z')+relic(80,64,10),
  ()=>blade(butt+barrel+path('M71 31L151 27 140 38H82ZM77 58L139 52 151 64H68Z','iron')+
    gem('M69 29L137 32 149 18 143 37 67 43ZM78 51H143L151 76 128 60 77 69Z')+core+relic(74,49,13)+light('M86 46H151V48H86Z'),-22),
  ()=>mirror(path('M80 32Q55 13 14 20V92Q45 82 80 104Z','night')+path('M80 28Q54 9 19 14V85Q45 80 80 99Z','iron')+
    gem('M80 25Q50 2 25 11V77Q50 74 80 94Z')+dark('M80 25L71 28V88L80 94Z')+
    light('M31 25L62 31V35L31 28ZM31 37L53 40V44L31 40ZM31 60L59 66V70L31 63Z'))+relic(80,58,19)+path('M80 43L88 59 80 73 72 59Z','iron'),
  ()=>blade(path('M40 43H70L59 95 19 103Q9 92 33 70Z','night')+gem('M42 57L57 62 48 90 23 95 28 81Z')+
    path('M32 30H148V54H80L71 67H37Z','iron')+gem('M72 23H139V50H73Z')+path('M79 39H149V47H79Z','night')+
    path('M127 14H135V24H125Z','iron')+relic(59,47,19)+spinCylinder(),-18),
  ()=>mirror(path('M80 50L8 16 31 73 80 98Z','iron')+gem('M80 55L19 28 37 65 80 92Z')+
    dark('M19 28L56 61 80 59 80 90 37 65Z')+gem('M38 14L74 43 65 67 48 59Z')+light('M38 14L74 43 56 39Z'))+
    path('M80 3L103 54 80 109 57 54Z','iron')+gem('M80 10L96 54 80 103 64 54Z')+light('M80 10V54H64Z')+relic(80,57,9),
  ()=>blade(gem('M6 38L84 49V58L5 53ZM5 66L84 58V70L7 81Z')+path('M78 52H154L122 67H78Z','iron')+
    gem('M87 52L154 51 115 61H87Z')+dark('M10 41L67 49V52L10 49ZM10 68L67 64V68L10 76Z')+relic(77,59,8),-25),
  ()=>blade(grip(16)+path('M81 41L111 36 151 12 135 52 145 73 124 90 83 75Z','iron')+
    gem('M87 49L111 43 146 20 130 49 139 71 122 83 88 72Z')+dark('M89 69L128 45 140 69 122 84Z')+relic(117,59,20),-33),
  ()=>blade(butt+barrel+path('M76 58H90V86H75ZM54 28H63V42H54ZM84 28H93V42H84Z','iron')+core+
    path('M41 16H101V30H41Z','night')+gem('M40 12H54V34H40ZM88 9H107V35H88Z')+light('M55 18H88V21H55Z')+
    path('M97 56L126 89H120L94 64 80 92H74Z','iron'),-14),
  ()=>mirror(gem('M80 35L58 29 22 5 31 48 24 64 51 85 80 110Z')+
    dark('M22 5L42 61 58 30ZM24 64L57 69 80 110 51 85Z')+
    path('M31 16L50 32 40 42ZM40 52L74 62 65 77 47 69Z','night')+light('M44 57L68 64 62 68Z'))+
    path('M69 88H91L80 98Z','night')+relic(80,39,9),
  ()=>blade(path('M27 29L50 43 53 12 72 9 77 25 85 5 101 12 102 35 116 19 133 33 121 72 103 101 62 109 32 84 15 43Z','night')+
    gem('M23 39L44 45 53 59 60 35 77 36 87 28 107 41 125 35 111 73 72 91 45 77Z')+
    path('M46 81L111 65 109 87 56 106Z','iron')+gem('M54 85L105 73 101 84 59 99Z')+relic(81,57,14),-10),
  ()=>mirror(wing+gem('M80 73Q62 93 47 104L79 95Z'))+gem('M80 109Q93 70 92 45L108 35 89 33 82 10 70 37 65 70Z')+
    light('M80 109L82 10 72 40 65 70Z')+dot(85,39,3,'night')+relic(80,67,8),
  ()=>blade(butt+path('M58 31H152V57H57Z','night')+path('M89 34H154V44H89Z','iron')+core+
    gem('M90 46H136L129 65H97Z')+dark('M94 51H134L131 58H95Z')+path('M140 28H154V59H140Z','iron'),-20),
  ()=>spin(6,path('M62 36L80 4 98 36 80 46Z','iron')+gem('M67 32L80 11 92 32 80 43Z')+
    dark('M80 11L92 32 80 43Z'))+relic(80,58,25)+spin(3,light('M80 35L91 56 80 50 69 56Z')),
  ()=>mirror(path('M15 28H76V45H39V73H68V84H26Z','iron')+dot(28,32,21,'night')+relic(28,32,12)+
    dot(36,80,20,'night')+relic(36,80,12))+gem('M80 20L119 51 102 91 80 106 58 91 41 51Z')+
    dark('M41 51H119L80 106Z')+relic(80,58,21)+light('M64 49H96L92 55H68Z')
  ,()=>spin(8,path('M77 26L80 3 84 26Z','iron'))+dot(80,58,43,'iron')+dot(80,58,40,'night')+
    spin(4,gem('M62 36L80 19 98 37 83 55 80 38 76 53Z')+light('M62 36L80 19V38Z'))+relic(80,58,16),
  ()=>blade(grip(16)+path('M93 50Q141 53 157 12Q161 58 112 72L101 90Z','iron')+
    gem('M89 45Q131 51 157 12Q147 50 110 64L98 79Z')+dark('M101 56Q130 51 147 36L107 66 98 79Z')+relic(105,55,7),-20),
  ()=>dot(80,67,43,'iron')+dot(80,67,39)+dot(80,67,32,'night')+
    path('M80 107A40 40 0 0 1 43 52L59 52A29 29 0 0 0 80 98Z','iron')+
    gem('M46 23L61 5H99L114 23 80 61Z')+light('M46 23L74 9 66 23 80 61Z')+dark('M80 61L94 23H114Z'),
  ()=>mirror(gem('M80 25L47 28 17 4 25 57 43 70 52 93 80 109Z')+
    path('M32 43L71 53 64 68 45 63Z','night')+light('M34 47L66 55 58 58ZM21 13L50 35 62 30Z')+
    dark('M41 69L64 78 80 109 52 93Z')+path('M54 68L64 100 59 78Z','iron'))+relic(80,31,11),
  ()=>spin(3,gem('M80 2L112 48 94 46 80 27 66 46 48 48Z')+light('M80 2V27L48 48Z'))+
   dot(80,58,25,'iron')+dot(80,58,22,'night')+gem('M82 34L64 60H78L73 82 96 53H83Z'),
  ()=>mirror(gem('M80 100Q20 110 34 21L21 6 55 20Q25 84 80 78Z')+
    light('M42 25V73H45V25ZM56 28V88H59V28ZM70 30V81H73V30Z')+
    path('M80 27L34 16 41 30 80 35Z','iron'))+relic(80,89,13),
  ()=>Array.from({length:9},(_,i)=>`<g transform="rotate(${(i-4)*14} 80 104)">`+
    gem('M80 105L67 14 82 3 94 14Z')+dark('M80 105V12L94 14Z')+
    light('M70 18L82 10 92 18 82 14Z')+'</g>').join('')+relic(80,103,7),
  ()=>path('M62 18L68 3H92L98 18 92 21 86 9H74L68 21Z','iron')+
    gem('M80 13L125 34 112 91 80 112 48 91 35 34Z')+dark('M80 112L48 91 35 34H125L112 91Z')+
    path('M38 31H122V41H38ZM49 85H111V93H49Z','iron')+relic(80,63,19)+light('M81 44L69 66 79 77 91 68Z'),
  ()=>mirror(gem('M80 107L24 53 26 25 45 9 65 9 80 29Z')+dark('M80 107L49 50 26 25 24 53Z')+
    light('M28 34L49 16H62L51 23ZM80 29L67 51 80 107Z'))+relic(80,53,13),
  ()=>blade(path('M17 16L137 60 17 101 120 59Z','iron')+gem('M9 10Q99 7 125 43L143 59 125 73Q99 111 9 106L50 88Q97 92 112 58Q97 24 50 28Z')+
   dark('M11 11Q109 14 122 59Q94 26 50 28ZM9 106L50 88Q97 92 112 58Q113 99 9 106Z')+path('M2 54H133L128 45 159 58 128 72 133 62H2Z','iron')+relic(111,58,10),-10),
  ()=>mirror(gem('M33 8H80V109H33L56 83 72 57 40 27Z')+path('M31 9H80V19H31ZM31 96H80V106H31Z','iron')+
   dark('M38 19H80V58L65 41H51ZM80 60L71 84 50 96H80Z')+light('M53 33H80V56Z'))+relic(80,58,5),
  ()=>spin(5,gem('M80 1L92 43 80 63 68 43Z')+light('M80 1V57L68 43Z'))+relic(80,58,17),
  ()=>mirror(path('M80 9H47L64 30Q12 66 59 101L48 111H80Z','iron')+
    gem('M80 19H60L71 32Q28 69 62 98H80Z')+dark('M73 33Q51 72 80 96L61 98Q29 68 73 33Z')+
    path('M61 35Q21 17 37 68L47 80 50 67Q23 31 60 42Z','iron'))+relic(80,66,15),
  ()=>blade(grip()+path('M41 51L160 58 42 65Z','iron')+gem('M43 49L155 58 43 58Z')+
    gem('M40 23L56 33 49 53 66 80 49 96 31 74 40 58 27 29Z')+relic(46,57,9),-30),
  ()=>mirror(wing+gem('M80 24L61 4 57 45 46 56 68 87 80 101Z')+
    dark('M80 74L58 53 50 58 80 101Z')+light('M59 49L76 54 70 59Z')+
    path('M64 63L69 88 71 69Z','iron'))+relic(80,35,8),
  ()=>dot(80,58,44,'iron')+dot(80,58,41)+dark('M43 75Q102 85 114 33Q137 92 80 100Z')+
    light('M48 53Q50 20 86 24Q59 36 48 53Z')+path('M29 59Q-4 108 95 59Q154 24 122 27Q176 15 106 64Q-5 119 29 59Z','iron')+relic(83,51,10)
 ]
 function spinCylinder(){
   return Array.from({length:6},(_,i)=>`<g transform="rotate(${i*60} 59 47)">${dot(59,35,3,'night')}</g>`).join('')
 }
 const bodies=type<16?[
  blade(grip()+guard+gem('M51 46H121L157 58 110 72H51L59 63Z')+dark('M51 46L86 58H157L110 72H51L59 63Z')+light('M51 46H121L150 56 117 50 72 51Z')+path('M54 68H104L157 58 110 72H51Z','iron')),
  mirror(gem('M80 6L53 14 38 32 34 60 41 86 66 105 80 101Z')+
   dark('M80 8L59 24 48 41 37 53 38 32 53 14ZM41 78L68 95 73 84 80 81V102L66 105 41 86Z')+
   path('M80 48L42 39 48 62 70 70 80 64Z','night')+light('M45 43L80 51V54L50 49ZM43 68L64 78 69 91Z')+
   path('M80 65L74 72 66 100 80 94Z','iron')+gem('M40 53L20 21 29 66 41 83Z')+light('M40 53L20 21 37 60Z')),
  blade(grip(16)+path('M103 50H148V66H103Z','iron')+
   gem('M93 8Q123 28 150 22L141 44 131 50V67L141 72 150 95Q123 88 93 108L105 78 95 65V51L105 38Z')+
   dark('M93 8L123 38 137 36 123 58 138 77 123 78 93 108 105 78 95 65V51L105 38Z')+
   path('M93 8Q123 28 150 22L141 31Q114 31 93 8M93 108Q123 88 150 95L141 85Q114 85 93 108','iron')+dot(115,58,12,'night')+dot(115,58,8),-17),
  blade(path('M23 45H65V60L49 70 46 99H15L11 92 25 61Z','night')+
   gem('M28 64H48L39 93H17Z')+dark('M23 80L39 93H17Z')+
   path('M56 59Q57 81 78 65V55H82V68Q64 88 51 71Z','iron')+
   path('M14 33H132V56H114L97 65H26L20 54H8Z','iron')+
   gem('M21 25H129L141 32V48L88 49 76 57H15L23 43H9Z')+
   path('M98 31H148V45H88Z','night')+light('M21 25H129L133 28H33L22 40H13Z')+
   dark('M53 41L91 35 76 57H28Z')+
   path('M32 17H48L52 25H29ZM116 18H124L127 25H114Z','night')+dot(36,43,7,'iron')+dot(36,43,5),-18),
  blade(grip(6)+path('M45 49Q119 56 165 34Q146 69 45 63Z','iron')+gem('M45 49Q119 56 165 34Q146 62 45 59Z')+path('M39 41L51 39 49 77 40 76Z','night')+light('M47 58Q135 62 162 37Q136 65 47 61Z')),
  crystal,
  blade(grip(14)+path('M42 60L97 7 110 5 99 24 77 43V73L99 92 110 111 97 109Z','iron')+
   gem('M103 2L97 21 78 46 70 58 78 70 97 95 103 114 87 108 53 67 52 50 87 8Z')+
   dark('M103 2L64 58 103 114 87 108 53 67 52 50 87 8Z')+
   path('M41 54H124L117 44 157 58 117 72 124 62H41Z','iron')+gem('M45 56H133L157 58 123 63 130 60H45Z')+dot(64,58,9,'night')+dot(64,58,5),-26),
  path('M80 3L129 22 121 72 104 94 80 111 56 94 39 72 31 22Z','iron')+gem('M80 10L122 27 114 70 97 91 80 103 63 91 46 70 38 27Z')+
   dark('M80 10V103L63 91 46 70 38 27Z')+mirror(path('M80 79L54 57 49 33 80 50 64 48 80 67Z','iron'))+
   path('M80 26L91 53 80 86 69 53Z','night')+gem('M80 33L86 53 80 70 74 53Z')+light('M80 33L80 53 74 53Z'),
  blade(grip(16)+path('M90 13H144V103H90Z','iron')+gem('M83 23L93 12H133L146 23V93L133 104H93L83 93Z')+dark('M83 23L93 12V103L83 93ZM128 15L146 23V93L128 100Z')+
   path('M80 32H151V42H80ZM80 74H151V84H80Z','night')+dot(113,58,18,'iron')+dot(113,58,14)+light('M104 60L116 45 113 55H123L107 72 111 60Z'),-26),
  blade(grip()+dot(10,58,14,'iron')+dot(10,58,9,'night')+gem('M44 58L71 32 158 58 71 84Z')+
   dark('M44 58H158L71 84Z')+light('M44 58L71 32 158 58 71 39ZM71 39L86 58H61Z')+path('M71 48L80 58 71 68 62 58Z','night')),
  blade(grip(19)+gem('M116 22L154 16 132 45Q114 94 37 107Q101 76 105 41Z')+
   dark('M116 22L154 16 109 65 87 75 105 41Z')+path('M37 107Q114 94 132 45L154 16Q124 97 37 107Z','iron')+dot(118,48,13,'night')+dot(118,48,9),-34),
  mirror(gem('M80 12L55 52 17 26 35 89 80 98Z')+dark('M80 12L55 52 70 74 80 81ZM17 26L35 89 51 79Z')+
   path('M32 80L80 87V101L35 94Z','iron')+dot(17,26,6,'iron'))+dot(80,13,7)+path('M80 39L97 63 80 88 63 63Z','iron')+gem('M80 46L91 63 80 80 69 63Z')+light('M80 46V63H69Z'),
  blade(path('M12 41L73 46 88 68 34 64 18 71Z','night')+dot(15,54,18,'iron')+dot(15,54,12,'night')+dot(15,54,9)+
   gem('M36 49L79 48 81 61 46 57Z')+gem('M70 37Q142 37 145 109Q124 69 74 67L85 57Z')+
   dark('M70 37Q119 59 145 109Q124 69 74 67L85 57Z')+light('M70 37Q142 37 145 109Q138 48 76 42Z')+path('M75 41L90 64 75 74 80 55Z','iron'),-32),
  blade(grip(13)+path('M73 49L99 23 128 23V32H104L85 55V61L104 84H128V93H99L73 67Z','iron')+
   gem('M81 52H129L124 41 161 58 124 75 129 64H81ZM114 27L148 9 135 34H114ZM114 89L148 107 135 82H114Z')+
   dark('M81 58H161L124 75 129 64H81ZM114 27L148 9 135 34ZM114 89L148 107 135 82Z')+dot(82,58,9,'iron')+dot(82,58,6),-29),
  spin(5,gem('M65 47L87 1 91 31 106 45 86 60Z')+light('M65 47L87 1 75 41Z')+dark('M87 1L91 31 106 45 73 48Z'))+dot(80,58,22,'iron')+dot(80,58,17,'night')+dot(80,58,11)+dot(80,58,6,'night'),
  blade(grip()+gem('M47 41L126 47 160 58 126 69 47 75Z')+dark('M47 58H160L126 69 47 75Z')+
   light('M47 41L126 47 160 58 125 50 47 47ZM47 57H142L47 60Z')+
   path('M34 22L68 38 50 43V73L68 78 34 94 42 64V52Z','iron')+guard)
 ]:null
 const pattern=['M0 0L12 12M-6 6L6 18M6 -6L18 6','M0 6L6 0 12 6 6 12Z','M0 3H8V9H12','M0 8L6 3 12 8','M3 3H7V7H3Z'][Math.floor(finish/4)%5]
 const grad=(k,colors)=>`<linearGradient id="${u+k}" x2=".28" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
 return `<svg class="skin" viewBox="0 0 160 116" aria-hidden="true"><defs>
 ${grad('gem',['#fff',`hsl(${a} 100% 74%)`,`hsl(${a} 96% 52%)`,`hsl(${b} 92% 43%)`,`hsl(${b} 100% 75%)`])}
 ${grad('iron',['#fff','#9dadd5','#f2fbff','#6b7291','#c4d2ec'])}
 ${grad('night',['#545675','#202138','#080e22','#484664'])}
 <pattern id="${u}grain" width="12" height="12" patternUnits="userSpaceOnUse"><path d="${pattern}" stroke="#fff" opacity=".23" stroke-width="1.3"/></pattern>
 </defs><g stroke="none">${bodies?bodies[type]:extra[type-16]()}</g></svg>`
}
