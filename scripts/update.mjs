// Раз в час собирает подборку: 30 картинок и 20 шортсов. Ключи берутся из секретов репозитория.
// Без ключей работает на проверенном запасе из data/curated.json.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const PHOTOS=30,SHORTS=20,HOUR=36e5;
const PIG=/\b(pig|pigs|piglets?|piggy|piggies|hogs?|boars?|mini ?pigs?)\b|порос|свин(?!ин)|хрюш|хряк|кабанч|ferkel|cochon|cerdit|porcell|maialin/i;
// Отсекаем бойни, еду, охоту, чужих героев и морских свинок
const BAD=/slaughter|butcher|abattoir|\bkill|\bdead\b|\bdie[sd]?\b|blood|cruel|\bpork\b|\bbacon|\bham\b|bbq|barbecu|roast|grill|recipe|cook|lechon|\bmeat|\beat(ing)? pig|mukbang|sausage|hunt|shoot|\btrap|\bgun|farrowing crate|castrat|inject|surger|disease|fever|cull|guinea|peppa|roblox|minecraft|piggy bank|money|cartoon|\bgame|gameplay|fortnite|cop\b|police|человек-свин|свинин|шашлык|забо[йя]|зарез|мяс|сало|рецепт|готов(им|лю)|охот|копилк|морск(ая|ие|ой) свин|пеппа|sexy|nsfw|porn/i;
export const good=t=>PIG.test(t)&&!BAD.test(t);
const QY=['funny piglets shorts','cute piglet shorts','смешные поросята','baby pig zoomies','mini pig funny','piglet running funny','поросёнок прикол','pig and dog friends funny','piglet bath time','teacup pig cute','pet pig funny moments','микро пиг смешной','piglet snoring sleeping','hungry piglets funny','pig tricks smart pig','piglet and cat friends','хрюшка смешное видео','baby pig first time','piglet playing in mud','happy pig zoomies','pig swimming funny','мини пиг дома','wild boar piglets cute','piglet belly rub'];
const QP=['piglet','piglets farm','baby pig','cute pig','pig portrait','little pigs','pig farm animal','mini pig','wild boar piglet','pig snout'];
const ORDER=['relevance','viewCount','date','rating'];
async function j(u,h={}){const r=await fetch(u,{headers:h,signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(`${new URL(u).hostname}: HTTP ${r.status}`);return r.json()}
const secs=d=>{const m=/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d||'');return m?(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0):1e9};
const plain=s=>String(s).replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/#[\p{L}\p{N}_]+/gu,'').replace(/\s+/g,' ').trim();
// 4 поиска в час, это 96 из 100 бесплатных в сутки
export async function youtube(key,hour,seen){const out=[];
 for(let k=0;k<4;k++){const n=hour*4+k,q=QY[n%QY.length],order=ORDER[Math.floor(n/QY.length)%4];
  const p=new URLSearchParams({key,part:'snippet',type:'video',q,order,maxResults:'50',videoDuration:'short',videoEmbeddable:'true',safeSearch:'strict'});
  // каждый час другое окно по дате, чтобы не получать одно и то же
  const w=hour*7+k*13,to=Date.now()-(w%48)*30*864e5;if(order!=='date'&&w%3)p.set('publishedBefore',new Date(to).toISOString());
  const ids=(await j('https://www.googleapis.com/youtube/v3/search?'+p)).items.map(i=>i.id.videoId).filter(i=>i&&!seen.has('y'+i));
  if(!ids.length)continue;
  const v=await j('https://www.googleapis.com/youtube/v3/videos?'+new URLSearchParams({key,part:'snippet,contentDetails,status,player',id:ids.join(','),maxHeight:'960'}));
  for(const x of v.items){const s=x.snippet,d=secs(x.contentDetails.duration);
   if(d<4||d>90||!x.status.embeddable||x.status.privacyStatus!=='public'||x.contentDetails.contentRating?.ytRating||x.contentDetails.regionRestriction?.blocked?.some(c=>c==='PL'||c==='RU'))continue;
   if(+x.player.embedWidth>=+x.player.embedHeight)continue;  // только вертикальные
   if(!good(s.title+' '+(s.tags||[]).slice(0,12).join(' '))||BAD.test((s.description||'').slice(0,400)))continue;
   out.push({id:'y'+x.id,yt:x.id,poster:`https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`,w:9,h:16,title:plain(s.title).slice(0,110)||'Поросёнок',author:s.channelTitle,source:'YouTube',page:'https://www.youtube.com/shorts/'+x.id})}}
 return out}
export async function pexelsPhotos(key,hour){const q=QP[hour%QP.length],page=1+Math.floor(hour/QP.length)%8;
 const d=await j('https://api.pexels.com/v1/search?'+new URLSearchParams({query:q,per_page:'80',page}),{Authorization:key});
 return d.photos.filter(x=>good(x.alt||'')).map(x=>({id:'x'+x.id,src:x.src.large,w:x.width,h:x.height,title:x.alt.slice(0,140),author:x.photographer,source:'Pexels',page:x.url}))}
export async function pexelsVideos(key,hour){const q=QP[hour%QP.length],page=1+Math.floor(hour/QP.length)%4;
 const d=await j('https://api.pexels.com/v1/videos/search?'+new URLSearchParams({query:q,per_page:'80',page,orientation:'portrait'}),{Authorization:key});
 return d.videos.filter(x=>x.duration<=60&&x.height>x.width&&good(x.url.replace(/[-/]/g,' '))).map(x=>{const f=x.video_files.filter(f=>f.file_type==='video/mp4'&&f.width>=360).sort((a,b)=>a.width-b.width);const b=f.find(f=>f.width>=540)||f.at(-1);return b&&{id:'z'+x.id,src:b.link,poster:x.image,w:b.width,h:b.height,title:'Поросята',author:x.user.name,source:'Pexels',page:x.url}}).filter(Boolean)}
// Сначала то, чего ещё не было, затем показанное давнее всего
export function pick(pool,shown,n){return pool.map((x,i)=>[shown[x.id]||0,i,x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,n).map(x=>x[2])}
export async function build({env,state,curated,hour,log=console.log}){
 const pool={photos:new Map(),shorts:new Map()},add=(k,l)=>l.forEach(x=>pool[k].has(x.id)||pool[k].set(x.id,x));
 const seen=new Set((state.shorts||[]).map(x=>x.id)),run=async(name,f)=>{try{const l=await f();log(name,l.length);return l}catch(e){log('::warning::'+name+' '+e.message);return[]}};
 if(env.PEXELS_API_KEY){add('photos',await run('Pexels фото',()=>pexelsPhotos(env.PEXELS_API_KEY,hour)))}
 if(env.YOUTUBE_API_KEY)add('shorts',await run('YouTube',()=>youtube(env.YOUTUBE_API_KEY,hour,seen)));
 if(env.PEXELS_API_KEY)add('shorts',await run('Pexels видео',()=>pexelsVideos(env.PEXELS_API_KEY,hour)));
 add('photos',state.photos||[]);add('photos',curated.photos);add('shorts',state.shorts||[]);add('shorts',curated.shorts);
 const shown=state.shown||{},photos=pick([...pool.photos.values()],shown,PHOTOS),shorts=pick([...pool.shorts.values()],shown,SHORTS);
 for(const x of[...photos,...shorts])shown[x.id]=hour;
 const live=new Set(['x','y','z']),keep=(m,n)=>[...m.values()].filter(x=>live.has(x.id[0])).slice(0,n);
 const st={photos:keep(pool.photos,1500),shorts:keep(pool.shorts,1500)};
 const ids=new Set([...st.photos,...st.shorts,...curated.photos,...curated.shorts].map(x=>x.id));
 st.shown=Object.fromEntries(Object.entries(shown).filter(([k])=>ids.has(k)));
 return{feed:{hour,photos,shorts},state:st}}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const read=async(f,d)=>{try{return JSON.parse(await readFile(f,'utf8'))}catch(e){if(e.code==='ENOENT')return d;throw e}};
 const r=await build({env:process.env,state:await read('data/state.json',{}),curated:await read('data/curated.json'),hour:Math.floor(Date.now()/HOUR)});
 await writeFile('data/state.json',JSON.stringify(r.state)+'\n');
 await writeFile('site/feed.js','window.FEED='+JSON.stringify(r.feed).replace(/</g,'\\u003c')+';\n');
 console.log(`Подборка: ${r.feed.photos.length} картинок, ${r.feed.shorts.length} шортсов`)}
