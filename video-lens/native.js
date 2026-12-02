import {localHealth} from './media.js';
let port=null, pending=null;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function startHost(){return new Promise((resolve,reject)=>{
 let p;try{p=chrome.runtime.connectNative('com.videolens.asr');}catch(e){reject(Error('本地连接组件未注册：请首次运行 Setup_Video_Lens_AutoStart.bat。'+e.message));return;}
 port=p;let settled=false;const finish=(err)=>{if(settled)return;settled=true;clearTimeout(timer);err?reject(err):resolve();};
 const timer=setTimeout(()=>{finish(Error('本地组件启动超时，请检查安装或 asr.log。'));try{p.disconnect();}catch{}if(port===p)port=null;},15000);
 p.onMessage.addListener(m=>{if(m?.ok)finish();else{finish(Error(m?.error||'本地组件返回错误'));try{p.disconnect();}catch{}if(port===p)port=null;}});
 p.onDisconnect.addListener(()=>{const err=chrome.runtime.lastError?.message;if(port===p)port=null;finish(Error('无法连接本地组件：'+(err||'连接已关闭')+'。首次使用请运行 Setup_Video_Lens_AutoStart.bat，并核对扩展 ID。'));});
 try{p.postMessage({op:'start'});}catch(e){finish(e);try{p.disconnect();}catch{}if(port===p)port=null;}
});}
export async function ensureLocal(onStatus=()=>{}){
 if(pending)return pending;
 pending=(async()=>{
  try{return await localHealth();}catch(e){if(e.code!=='offline')throw e;}
  onStatus('正在自动启动本地 Whisper 服务…');
  // A connection may remain from an earlier attempt. Replace it if service is gone.
  if(port){try{port.disconnect();}catch{}port=null;}
  await startHost();
  for(let i=0;i<40;i++){try{return await localHealth();}catch(e){if(e.code!=='offline')throw e;if(!port)throw Error('本地连接组件提前退出，请检查 asr.log。');await delay(500);}}
  if(port){try{port.disconnect();}catch{}port=null;}
  throw Error('本地服务未就绪，请查看 %LOCALAPPDATA%\\VideoLens\\native-host\\asr.log，或确认端口 8765 未被占用。');
 })();try{return await pending;}finally{pending=null;}
}
