import test from 'node:test';import assert from 'node:assert';import {build,good,pick,fits} from './update.mjs';
const J=o=>({ok:true,status:200,json:async()=>o});
const yt=i=>({id:'vid'+i,snippet:{title:'Funny piglet '+i+' #shorts',channelTitle:'Ch',tags:[],description:''},contentDetails:{duration:'PT20S'},status:{embeddable:true,privacyStatus:'public'},player:{embedWidth:'540',embedHeight:'960'}});
let call=0;
const score=b=>b.toString()==='pig'?1:0;
globalThis.fetch=async u=>{u=String(u);if(u.includes('/thumb/')||u.includes('ytimg'))return{ok:true,arrayBuffer:async()=>Buffer.from(/-[13]\/|-1\d|vid\d*[2-9]\//.test(u)?'pig':'cat')};
 if(u.includes('/playlistItems')){if(u.includes('UUSH')&&u.includes('UUSHb'))return{ok:false,status:404};const b=call++*50;return J({nextPageToken:'n'+b,items:Array.from({length:50},(_,i)=>({contentDetails:{videoId:'vid'+(b+i)}}))})}
 if(u.includes('/videos?')&&u.includes('part=snippet&'))return J({items:[{id:'s1',snippet:{channelId:'UCa'}},{id:'s2',snippet:{channelId:'UCb'}}]});
 if(u.includes('/youtube/v3/videos')){const ids=new URL(u).searchParams.get('id').split(',');const l=ids.map(x=>yt(x.slice(3)));if(l[0])l[0].snippet.title='Pig slaughter';if(l[1])l[1].player={embedWidth:'960',embedHeight:'540'};return J({items:l})}
 const p=+new URL(u).searchParams.get('page'),q=new URL(u).searchParams.get('q');return J({results:Array.from({length:20},(_,i)=>({id:q+p+'-'+i,title:i%8?'Cute piglet on a farm':'Roast piglet on a grill',tags:[{name:'piglet'}],width:900,height:700,url:'https://s',creator:'P',license:'by',license_version:'2.0',license_url:'https://l',foreign_landing_url:'https://p',source:'flickr'}))})};
const cur={photos:Array.from({length:139},(_,i)=>({id:'p'+i})),shorts:Array.from({length:7},(_,i)=>({id:'v-'+i}))},log=()=>{},channels={channels:[{name:'a',seed:'s1',pigsOnly:true},{name:'b',seed:'s2'}],ok:['okk']};
test('фильтр',()=>{for(const t of['Cute piglet','Смешной поросёнок','Pig zoomies'])assert(good(t),t);for(const t of['Roast piglet recipe','Guinea pig','Peppa Pig','Свинина на гриле','Забой свиней','Cute dog','Mother and baby pig tail macaque','Baby Pig Pillows'])assert(!good(t),t)});
test('30 и 20 каждый час, второй час новый',async()=>{const env={YOUTUBE_API_KEY:'b'};const a=await build({env,state:{shorts:[{id:'yokk',yt:'okk',title:'Piglet'},{id:'ybad',yt:'bad',title:'Piglet'}]},curated:cur,channels,hour:102,log,score}),b=await build({env,state:a.state,curated:cur,channels,hour:103,log,score});
 for(const r of[a,b]){assert.equal(r.feed.photos.length,30);assert.equal(r.feed.shorts.length,20);assert(!r.feed.shorts.some(x=>/slaughter/i.test(x.title)));assert(!r.feed.photos.some(x=>/roast/i.test(x.title)));assert(!r.feed.photos.some(x=>x.v===0));assert(!r.state.shorts.some(x=>x.yt==='bad'));assert(r.state.shorts.some(x=>x.yt==='okk'))}
 assert(a.feed.photos.some(x=>x.id[0]==='o'));
 const A=new Set([...a.feed.photos,...a.feed.shorts].map(x=>x.id));assert(![...b.feed.photos,...b.feed.shorts].some(x=>A.has(x.id)))});
test('без ключей хватает запаса',async()=>{const r=await build({env:{},state:{},curated:cur,channels,hour:5,log});assert.equal(r.feed.photos.length,30);assert.equal(r.feed.shorts.length,7)});
test('сбой источника не ломает подборку',async()=>{const f=globalThis.fetch;globalThis.fetch=async()=>({ok:false,status:403});const r=await build({env:{YOUTUBE_API_KEY:'b'},state:{},curated:cur,channels,hour:5,log});globalThis.fetch=f;assert.equal(r.feed.photos.length,30)});
test('давно показанное раньше недавнего',()=>assert.deepEqual(pick([{id:'a'},{id:'b'},{id:'c'}],{a:5,b:2},2).map(x=>x.id),['c','b']));

test('не больше 4 роликов одного автора, пока хватает других',()=>{const p=[...Array(9)].map((_,i)=>({id:'a'+i,author:i<6?'A':'B'}));assert.equal(pick(p,{},7,4).filter(x=>x.author==='A').length,4)});
test('соседи по ферме не проходят',()=>{assert(!fits({pigsOnly:true},'Our pit bull sounds like a pig'));assert(!fits({},'A 74.3 wind gust'));assert(fits({},'Pigs form friendships'));assert(fits({pigsOnly:true},'Daisy approved'))});
