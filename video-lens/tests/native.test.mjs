import assert from 'node:assert/strict';
import {ensureLocal} from '../native.js';
let running=false, connections=0, fail=false, current;
function event(){const f=[];return {addListener(fn){f.push(fn)},emit(m){for(const fn of f)fn(m)}}}
globalThis.fetch=async()=>{if(!running)throw Error('offline');return {ok:true,json:async()=>({service:'video-lens-local-asr',version:1,model:'small'})}};
globalThis.chrome={runtime:{connectNative(name){assert.equal(name,'com.videolens.asr');connections++;const p={onMessage:event(),onDisconnect:event(),postMessage(m){assert.deepEqual(m,{op:'start'});queueMicrotask(()=>{if(fail){chrome.runtime.lastError={message:'Specified native messaging host not found'};p.onDisconnect.emit();delete chrome.runtime.lastError;}else{running=true;p.onMessage.emit({ok:true});}})},disconnect(){p.onDisconnect.emit()}};current=p;return p}}};
const [a,b]=await Promise.all([ensureLocal(),ensureLocal()]);assert.equal(a.model,'small');assert.equal(b.model,'small');assert.equal(connections,1);await ensureLocal();assert.equal(connections,1);
running=false;current.disconnect();fail=true;await assert.rejects(ensureLocal(),/Setup_Video_Lens_AutoStart/);assert.equal(connections,2);
fail=false;await ensureLocal();assert.equal(connections,3);
console.log('PASS: automatic startup, reuse, concurrent calls, missing host, retry');
