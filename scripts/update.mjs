// Раз в час собирает подборку: 30 картинок и 20 шортсов. Ключи берутся из секретов репозитория.
// Без ключей работает на проверенном запасе из data/curated.json.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const PHOTOS=30,SHORTS=20,HOUR=36e5;
const PIG=/\b(pig|pigs|piglets?|piggy|piggies|hogs?|boars?|mini ?pigs?)\b|порос|свин(?!ин)|хрюш|хряк|кабанч|ferkel|cochon|cerdit|porcell|maialin/i;
// Отсекаем бойни, еду, охоту, чужих героев и морских свинок
const BAD=/slaughter|butcher|abattoir|\bkill|\bdead\b|\bdie[sd]?\b|blood|cruel|\bpork\b|\bbacon|\bham\b|bbq|barbecu|roast|grill|recipe|cook|lechon|\bmeat|\beat(ing)? pig|mukbang|sausage|hunt|shoot|\btrap|\bgun|farrowing crate|castrat|inject|surger|disease|fever|cull|guinea|peppa|roblox|minecraft|piggy bank|money|cartoon|\bgame|gameplay|fortnite|cop\b|police|человек-свин|свинин|шашлык|забо[йя]|зарез|мяс|сало|рецепт|готов(им|лю)|охот|копилк|морск(ая|ие|ой) свин|пеппа|macaque|monkey|\bfood|dinner|lunch|restaurant|menu|market|carcass|stuffed|taxiderm|museum|statue|sculpt|figurine|pillow|plush|\btoy|costume|cupcake|cake|cookie|drawing|painting|tattoo|embryo|fetal|fetus|dissect|anatom|乳猪|乳豬|烤|sexy|nsfw|porn|hybrid|horror|games|\bsong\b|obese|cuisine|pop the pig|18\+|хоррор|анекдот|казн|брелок|\bарт(икул)?(?![а-яё])|(^|[^а-яё])(вб|озон)(?![а-яё])|\bWW ?\d|totty|тотти|стинт|песенк|мульт|учим |домик|построил дом|ИИ-|\bAI\b|нейросет|украла мой|против бабк|питается/i;
const OTHER=/\b(cows?|bulls?|calf|calves|jersey|turkeys?|chickens?|hens?|roosters?|ducks?|goose|geese|goats?|sheep|lambs?|horses?|donkeys?|dogs?|pupp(y|ies)|cats?|kittens?|alpacas?|llamas?)\b|😞|😢|💔|\b(sponsors?|donat\w*|giving tuesday|calendar|volunteers?|sad|mistreated|rip|rest in peace|passed away|remembering|submit|names? (have|selected)|helping us raise|deserve better|amazon|book)\b|犬|猫|牛/i;
// Ролик с проверенного канала годится, если он про свинью, а не про соседей по ферме
export const fits=(c,title)=>!BAD.test(title)&&!OTHER.test(title)&&(c.pigsOnly||PIG.test(title));
export const good=t=>PIG.test(t)&&!BAD.test(t);
const QP=['piglet','piglets farm','baby pig','cute pig','pig portrait','little pigs','pig farm animal','mini pig','wild boar piglet','pig snout'];
async function j(u,h={}){const r=await fetch(u,{headers:h,signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(`${new URL(u).hostname}: HTTP ${r.status}`);return r.json()}
const secs=d=>{const m=/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d||'');return m?(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0):1e9};
const plain=s=>String(s).replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/#[\p{L}\p{N}_]+/gu,'').replace(/\s+/g,' ').trim();
// 4 поиска в час, это 96 из 100 бесплатных в сутки
// Ролики берём только с проверенных каналов (data/channels.json): поиск по словам приносил мультики, нейросетевые ролики и жестокость
const Y='https://www.googleapis.com/youtube/v3/';
export async function youtube(key,{channels},seen,cursor={},log=()=>{}){
 const get=(m,p)=>j(Y+m+'?'+new URLSearchParams({key,...p})),by=new Map();
 const sv=await get('videos',{part:'snippet',id:channels.map(c=>c.seed).join(',')});
 for(const v of sv.items)by.set(v.id,v.snippet.channelId);
 const lists=await Promise.all(channels.map(async c=>{const ch=by.get(c.seed),out=[];if(!ch)return out;
  try{// UUSH: список только шортсов канала, UU: все загрузки
   const page=async t=>{const p={part:'contentDetails',maxResults:'50',...(t?{pageToken:t}:{})};
    try{return await get('playlistItems',{...p,playlistId:'UUSH'+ch.slice(2)})}catch{return get('playlistItems',{...p,playlistId:'UU'+ch.slice(2)})}};
   const first=await page(),pages=[first];let t=cursor[c.seed]===undefined?first.nextPageToken:cursor[c.seed];
   if(t){const p=await page(t);pages.push(p);t=p.nextPageToken}cursor[c.seed]=t||null;
   for(const p of pages){const ids=p.items.map(i=>i.contentDetails.videoId).filter(i=>!seen.has('y'+i));if(!ids.length)continue;
    const v=await get('videos',{part:'snippet,contentDetails,status,player',id:ids.join(','),maxHeight:'960'});
    for(const x of v.items){const s=x.snippet,d=secs(x.contentDetails.duration);
     if(d<4||d>90||!x.status.embeddable||x.status.privacyStatus!=='public'||x.contentDetails.contentRating?.ytRating||x.contentDetails.regionRestriction?.blocked?.some(c=>c==='PL'||c==='RU'))continue;
     if(+x.player.embedWidth>=+x.player.embedHeight)continue;  // только вертикальные
     if(BAD.test((s.description||'').slice(0,300))||!fits(c,s.title))continue;
     out.push({id:'y'+x.id,yt:x.id,t:1,poster:`https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`,w:9,h:16,title:/\p{L}/u.test(s.title)?plain(s.title).slice(0,110):'Поросёнок',author:s.channelTitle,source:'YouTube',page:'https://www.youtube.com/shorts/'+x.id})}}
  }catch(e){log('::warning::'+c.name+' '+e.message)}
  log(' '+c.name,out.length);return out}));
 const out=[];for(let i=0;lists.some(l=>i<l.length);i++)for(const l of lists)if(l[i])out.push(l[i]);
 return out}
// Openverse: каталог фото с открытыми лицензиями. Без регистрации дают 10 поисков в сутки, берём один раз в 3 часа
const LIC={by:'CC BY','by-sa':'CC BY-SA',cc0:'CC0',pdm:'Public domain'};
export async function openverse(hour){const out=[];
 if(hour%3)return out;
 {const n=Math.floor(hour/3),q=QP[n%QP.length],page=1+Math.floor(n/QP.length)%12;
  const d=await j('https://api.openverse.org/v1/images/?'+new URLSearchParams({q,page,page_size:'20',license:'by,by-sa,cc0,pdm',mature:'false'}),{'User-Agent':'svinstagram/1.0'});
  for(const x of d.results){const title=plain(x.title||''),tags=(x.tags||[]).map(t=>t.name).join(' ');
   if(x.mature||x.source!=='flickr'||!(x.width>=500&&x.height>=400)||!/^https:/.test(x.url)||!LIC[x.license]||!/piglet|baby pig|mini ?pig|порос|ferkel|frischling/i.test(title+' '+tags)||!good(title+' '+tags+' piglet'))continue;
   out.push({thumb:`https://api.openverse.org/v1/images/${x.id}/thumb/`,id:'o'+x.id,src:x.url,w:x.width,h:x.height,title:title.slice(0,110)||'Поросёнок',author:x.creator||'Автор не указан',source:x.source==='flickr'?'Flickr':x.source==='wikimedia'?'Wikimedia Commons':x.source,page:x.foreign_landing_url,license:(LIC[x.license]+(x.license.startsWith('by')?' '+(x.license_version||''):'')).trim(),licenseUrl:x.license_url})}}
 return out}
// Сначала то, чего ещё не было, затем показанное давнее всего
export function pick(pool,shown,n,cap=Infinity){const l=pool.map((x,i)=>[shown[x.id]||0,i,x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]),c={},out=[],rest=[],old=[];
 for(const x of l){const k=x.author||x.id;(shown[x.id]?old:(c[k]=(c[k]||0)+1)<=cap?out:rest).push(x)}
 return[...out,...rest,...old].slice(0,n)}
// Нейросеть смотрит на каждую новую картинку. Фото без свинки выбрасываем, ролики без неё уходят в конец очереди
export async function look(list,score,{aspect,min,drop}){const out=[];
 for(const x of list){const{thumb,...y}=x;let v=0;try{const r=await fetch(thumb||x.poster,{headers:{'User-Agent':'svinstagram/1.0'},signal:AbortSignal.timeout(20000)});if(r.ok&&score(Buffer.from(await r.arrayBuffer()),aspect)>=min)v=1}catch{}
  if(v||!drop)out.push({...y,v})}
 return out}
export async function build({env,state,curated,channels={channels:[],ok:[]},hour,score,log=console.log}){
 // Из накопленного остаются ролики проверенных каналов и просмотренные глазами
 const okay=new Set(channels.ok),chan=new Map(channels.channels.map(c=>[c.name,c]));state={...state,shorts:(state.shorts||[]).filter(x=>okay.has(x.yt)||x.t&&fits(chan.get(x.author.trim())||{},x.title))};const cursor={...state.cursor};
 const pool={photos:new Map(),shorts:new Map()},add=(k,l)=>l.forEach(x=>pool[k].has(x.id)||pool[k].set(x.id,x));
 const seen=new Set((state.shorts||[]).map(x=>x.id)),run=async(name,f)=>{try{const l=await f();log(name,l.length);return l}catch(e){log('::warning::'+name+' '+e.message);return[]}};
 add('photos',await run('Openverse',async()=>{const have=new Set((state.photos||[]).map(x=>x.id));const l=(await openverse(hour)).filter(x=>!have.has(x.id));return score?look(l,score,{min:.2,drop:true}):[]}));
 if(env.YOUTUBE_API_KEY)add('shorts',await run('YouTube',()=>youtube(env.YOUTUBE_API_KEY,channels,seen,cursor,log)));
 add('photos',state.photos||[]);add('photos',curated.photos);add('shorts',state.shorts||[]);add('shorts',curated.shorts);
 const shown=state.shown||{},photos=pick([...pool.photos.values()],shown,PHOTOS),shorts=pick([...pool.shorts.values()],shown,SHORTS,4);
 for(const x of[...photos,...shorts])shown[x.id]=hour;
 const live=new Set(['o','y']),keep=(m,n)=>[...m.values()].filter(x=>live.has(x.id[0])).slice(0,n);
 const st={cursor,photos:keep(pool.photos,1500),shorts:keep(pool.shorts,1500)};
 const ids=new Set([...st.photos,...st.shorts,...curated.photos,...curated.shorts].map(x=>x.id));
 st.shown=Object.fromEntries(Object.entries(shown).filter(([k])=>ids.has(k)));
 return{feed:{hour,photos,shorts},state:st}}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const read=async(f,d)=>{try{return JSON.parse(await readFile(f,'utf8'))}catch(e){if(e.code==='ENOENT')return d;throw e}};
 let score;try{const m=await import('./vision.mjs');await m.loadModel();score=m.pigScore}catch(e){console.log('::warning::Проверка картинок недоступна: '+e.message)}
 const r=await build({env:process.env,score,state:await read('data/state.json',{}),curated:await read('data/curated.json'),channels:await read('data/channels.json'),hour:Math.floor(Date.now()/HOUR)});
 await writeFile('data/state.json',JSON.stringify(r.state)+'\n');
 await writeFile('site/feed.js','window.FEED='+JSON.stringify(r.feed).replace(/</g,'\\u003c')+';\n');
 console.log(`Подборка: ${r.feed.photos.length} картинок, ${r.feed.shorts.length} шортсов`)}
