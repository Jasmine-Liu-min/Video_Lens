// Pure utilities shared by the extension and its tests.
export function md5(input) {
  const bytes = new TextEncoder().encode(input), n = Math.ceil((bytes.length + 9) / 64) * 64;
  const buffer = new Uint8Array(n); buffer.set(bytes); buffer[bytes.length] = 128;
  const view = new DataView(buffer.buffer); view.setUint32(n-8, (bytes.length*8)>>>0, true); view.setUint32(n-4, Math.floor(bytes.length/536870912), true);
  const k = Array.from({length:64}, (_,i)=>Math.floor(Math.abs(Math.sin(i+1))*4294967296)>>>0);
  const shifts = [[7,12,17,22],[5,9,14,20],[4,11,16,23],[6,10,15,21]];
  let h = [0x67452301,0xefcdab89,0x98badcfe,0x10325476];
  for(let off=0;off<n;off+=64){
    let [a,b,c,d]=h;
    for(let i=0;i<64;i++){
      let f,g;
      if(i<16){f=(b&c)|(~b&d);g=i;}
      else if(i<32){f=(d&b)|(~d&c);g=(5*i+1)%16;}
      else if(i<48){f=b^c^d;g=(3*i+5)%16;}
      else{f=c^(b|~d);g=(7*i)%16;}
      const x=(a+f+k[i]+view.getUint32(off+g*4,true))>>>0,s=shifts[Math.floor(i/16)][i%4];
      [a,b,c,d]=[d,(b+((x<<s)|(x>>>(32-s))))>>>0,b,c];
    }
    h=h.map((v,i)=>(v+[a,b,c,d][i])>>>0);
  }
  return h.map(v=>[0,8,16,24].map(s=>((v>>>s)&255).toString(16).padStart(2,'0')).join('')).join('');
}
const MIX=[46,47,18,2,53,8,23,32,15,50,10,31,58,3,45,35,27,43,5,49,33,9,42,19,29,28,14,39,12,38,41,13,37,48,7,16,24,55,40,61,26,17,0,1,60,51,30,4,22,25,54,21,56,59,6,63,57,62,11,36,20,34,44,52];
export function signWbi(params,img,sub,now=Math.round(Date.now()/1000)){
  const key=MIX.map(i=>(img+sub)[i]).join('').slice(0,32);
  const p={...params,wts:now};
  const query=Object.keys(p).sort().map(k=>`${encodeURIComponent(k)}=${encodeURIComponent(String(p[k]).replace(/[!'()*]/g,''))}`).join('&');
  return `${query}&w_rid=${md5(query+key)}`;
}
export function parseVideo(url){try{const u=new URL(url);if(u.hostname!=='www.bilibili.com')return null;const m=u.pathname.match(/^\/video\/(BV[0-9A-Za-z]+|av\d+)/i);return m?{id:m[1],p:Math.max(1,parseInt(u.searchParams.get('p'),10)||1)}:null;}catch{return null;}}
export function stamp(t){if(t===null||t===undefined||!Number.isFinite(Number(t)))return '—';const s=Math.max(0,Math.floor(Number(t)));return s>=3600?`${Math.floor(s/3600)}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`:`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
export function normalize(body){return (Array.isArray(body)?body:[]).filter(x=>x&&typeof (x.content??x.text)==='string'&&(x.content??x.text).trim()).map((x,i)=>({id:i+1,from:x.from===null||x.from===undefined||!Number.isFinite(Number(x.from))?null:Number(x.from),to:x.to===null||x.to===undefined||!Number.isFinite(Number(x.to))?null:Number(x.to),text:(x.content??x.text).trim()}));}
export function importText(raw){
  const text=raw.replace(/^\uFEFF/,'').trim(); if(!text)return [];
  try{const j=JSON.parse(text);if(Array.isArray(j)||Array.isArray(j.body))return normalize(j.body??j);}catch{}
  const blocks=text.replace(/\r/g,'').split(/\n\s*\n/), result=[];
  function seconds(t){return t.replace(',','.').split(':').reduce((a,b)=>a*60+Number(b),0);}
  for(const b of blocks){const lines=b.split('\n');const i=lines.findIndex(l=>l.includes('-->'));if(i<0)continue;const m=lines[i].match(/([\d:.,]+)\s*-->\s*([\d:.,]+)/);if(m)result.push({from:seconds(m[1]),to:seconds(m[2]),text:lines.slice(i+1).join(' ').replace(/<[^>]*>/g,'')});}
  if(result.length)return normalize(result);
  return normalize(text.split('\n').filter(l=>l.trim()).map(l=>{const m=l.match(/^\[?(\d{1,3}:\d{2}(?::\d{2})?)\]?\s+(.+)$/);return {from:m?seconds(m[1]):null,text:m?m[2]:l};}));
}
export function cleanAI(raw,lines){
  raw=raw&&typeof raw==='object'?raw:{};
  const ids=new Set(lines.map(l=>l.id)); const clip=(v,n)=>String(v??'').trim().slice(0,n);
  const highlights=(Array.isArray(raw.highlights)?raw.highlights:[]).filter(h=>h&&typeof h==='object').map(h=>({id:Number(h?.line_id??h?.id),title:clip(h.title,80),reason:clip(h.reason,350),type:clip(h.type,20)||'重点'})).filter(h=>ids.has(h.id)&&h.title);
  const chapters=(Array.isArray(raw.chapters)?raw.chapters:[]).filter(h=>h&&typeof h==='object').map(h=>({id:Number(h?.line_id??h?.id),title:clip(h.title,80),summary:clip(h.summary,500)})).filter(h=>ids.has(h.id)&&h.title);
  return {summary:clip(raw.summary,5000),takeaways:(Array.isArray(raw.takeaways)?raw.takeaways:[]).map(t=>clip(t,500)).filter(Boolean).slice(0,10),highlights:[...new Map(highlights.map(h=>[h.id,h])).values()].slice(0,20),chapters:chapters.slice(0,20)};
}
export function formatMarkdown(doc,notes){const byId=new Map(doc.lines.map(l=>[l.id,l]));const a=doc.ai;return [`# ${doc.title}`,`来源：${doc.url||'手动导入'}`,`字幕来源：${doc.source||'未知'}`,a?`\n## 内容总结\n${a.summary}\n\n${a.takeaways.map(t=>'- '+t).join('\n')}\n\n## Highlights\n${a.highlights.map(h=>{const l=byId.get(h.id);return `- [${stamp(l?.from)}] **${h.title}**：${h.reason}\n  > ${l?.text||''}`;}).join('\n')}`:'',`\n## 我的收藏\n${notes.map(n=>`- [${stamp(n.from)}] ${n.text}`).join('\n')}`,`\n## 逐字稿\n${doc.lines.map(l=>`[${stamp(l.from)}] ${l.text}`).join('\n')}`].join('\n');}
