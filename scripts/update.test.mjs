import test from 'node:test';import assert from 'node:assert';import {build,good,pick} from './update.mjs';
const J=o=>({ok:true,status:200,json:async()=>o});
const yt=i=>({id:'vid'+i,snippet:{title:'Funny piglet '+i+' #shorts',channelTitle:'Ch',tags:[],description:''},contentDetails:{duration:'PT20S'},status:{embeddable:true,privacyStatus:'public'},player:{embedWidth:'540',embedHeight:'960'}});
let call=0;
globalThis.fetch=async u=>{u=String(u);
 if(u.includes('/search?')&&u.includes('youtube')){const b=call++*10;return J({items:Array.from({length:10},(_,i)=>({id:{videoId:'vid'+(b+i)}}))})}
 if(u.includes('/youtube/v3/videos')){const ids=new URL(u).searchParams.get('id').split(',');const l=ids.map(x=>yt(x.slice(3)));if(l[0])l[0].snippet.title='Pig slaughter';if(l[1])l[1].player={embedWidth:'960',embedHeight:'540'};return J({items:l})}
 if(u.includes('/v1/videos/'))return J({videos:[{id:1,duration:10,width:1080,height:1920,url:'https://www.pexels.com/video/a-cute-piglet-1/',image:'https://i',user:{name:'U'},video_files:[{file_type:'video/mp4',width:540,height:960,link:'https://v'}]}]});
 const p=+new URL(u).searchParams.get('page');return J({photos:Array.from({length:40},(_,i)=>({id:p*1000+i+call*100,alt:i%8?'Cute piglet on a farm':'Roast pig on a grill',width:3,height:4,url:'https://p',photographer:'P',src:{large:'https://s'}}))})};
const cur={photos:Array.from({length:139},(_,i)=>({id:'p'+i})),shorts:Array.from({length:7},(_,i)=>({id:'v-'+i}))},log=()=>{};
test('фильтр',()=>{for(const t of['Cute piglet','Смешной поросёнок','Pig zoomies'])assert(good(t),t);for(const t of['Roast piglet recipe','Guinea pig','Peppa Pig','Свинина на гриле','Забой свиней','Cute dog'])assert(!good(t),t)});
test('30 и 20 каждый час, второй час новый',async()=>{const env={PEXELS_API_KEY:'a',YOUTUBE_API_KEY:'b'};const a=await build({env,state:{},curated:cur,hour:100,log}),b=await build({env,state:a.state,curated:cur,hour:101,log});
 for(const r of[a,b]){assert.equal(r.feed.photos.length,30);assert.equal(r.feed.shorts.length,20);assert(!r.feed.shorts.some(x=>/slaughter/i.test(x.title)))}
 const A=new Set([...a.feed.photos,...a.feed.shorts].map(x=>x.id));assert(![...b.feed.photos,...b.feed.shorts].some(x=>A.has(x.id)))});
test('без ключей хватает запаса',async()=>{const r=await build({env:{},state:{},curated:cur,hour:5,log});assert.equal(r.feed.photos.length,30);assert.equal(r.feed.shorts.length,7)});
test('сбой источника не ломает подборку',async()=>{const f=globalThis.fetch;globalThis.fetch=async()=>({ok:false,status:403});const r=await build({env:{PEXELS_API_KEY:'a',YOUTUBE_API_KEY:'b'},state:{},curated:cur,hour:5,log});globalThis.fetch=f;assert.equal(r.feed.photos.length,30)});
test('давно показанное раньше недавнего',()=>assert.deepEqual(pick([{id:'a'},{id:'b'},{id:'c'}],{a:5,b:2},2).map(x=>x.id),['c','b']));
