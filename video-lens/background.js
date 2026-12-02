import {signWbi,parseVideo,normalize} from './core.js';
chrome.runtime.onInstalled.addListener(()=>chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true}).catch(console.error));
const API='https://api.bilibili.com';
async function json(url,options={}){const r=await fetch(url,{...options,signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(`HTTP ${r.status}：${new URL(url).hostname}`);return r.json();}
async function bili(path){return json(API+path,{credentials:'include'});}
function check(r){if(r.code!==0)throw Error(`B站接口 ${r.code}：${r.message||'请求失败'}`);return r.data;}
async function getDoc(url,trackLang){
 const target=parseVideo(url);if(!target)throw Error('请打开普通 B 站视频播放页（/video/BV…）。');
 const id=target.id.toLowerCase().startsWith('av')?{aid:target.id.slice(2)}:{bvid:target.id};
 const v=check(await bili('/x/web-interface/view?'+new URLSearchParams(id)));
 const page=v.pages?.[target.p-1];if(!page)throw Error('找不到当前分 P。');
 const params={aid:v.aid,bvid:v.bvid,cid:page.cid};
 let data,errors=[];
 try{const nav=await bili('/x/web-interface/nav');const {img_url,sub_url}=nav.data?.wbi_img||{};if(!img_url||!sub_url)throw Error('未取得 WBI key');const key=u=>u.split('/').pop().split('.')[0];data=check(await bili('/x/player/wbi/v2?'+signWbi(params,key(img_url),key(sub_url))));}catch(e){errors.push(e.message);}
 if(!data){try{data=check(await bili('/x/player/v2?'+new URLSearchParams(params)));}catch(e){errors.push(e.message);}}
 if(!data)throw Error('字幕接口不可用：'+errors.join('；'));
 const tracks=(data.subtitle?.subtitles||[]).filter(t=>t.subtitle_url);
 if(!tracks.length)return {key:`${v.bvid}:${page.cid}`,originalId:target.id,url:`https://www.bilibili.com/video/${v.bvid}/?p=${target.p}`,title:v.title+(v.pages.length>1?` · P${target.p} ${page.part}`:''),author:v.owner?.name||'',duration:page.duration,source:'暂无字幕',lines:[],noSub:true,notice:data.need_login_subtitle?'B站字幕需要登录。请先登录，或转写有权使用的本地音视频。':'没有可读取的字幕。可转写有权使用的本地音视频。'};
 const track=tracks.find(t=>t.lan===trackLang)||tracks.find(t=>t.lan==='zh-CN')||tracks.find(t=>/^zh|^ai-zh/i.test(t.lan))||tracks[0];
 const su=new URL(track.subtitle_url.startsWith('//')?'https:'+track.subtitle_url:track.subtitle_url);if(su.protocol!=='https:'||!/(^|\.)(hdslb\.com|bilibili\.com)$/.test(su.hostname))throw Error('字幕地址不在允许的 B站域名中。');
 const payload=await json(su.href,{credentials:'include'});const lines=normalize(payload.body);if(!lines.length)throw Error('字幕轨为空。');
 return {key:`${v.bvid}:${page.cid}`,originalId:target.id,url:`https://www.bilibili.com/video/${v.bvid}/?p=${target.p}`,title:v.title+(v.pages.length>1?` · P${target.p} ${page.part}`:''),author:v.owner?.name||'',duration:page.duration,source:track.lan_doc||track.lan,lang:track.lan,tracks:tracks.map(t=>({lan:t.lan,label:t.lan_doc||t.lan})),lines};
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(msg.type!=='load-video')return;
 getDoc(msg.url,msg.lang).then(doc=>respond({ok:true,doc}),e=>respond({ok:false,error:e.message}));return true;
});
