import assert from 'node:assert/strict';
import {asrLines,validateMedia,cropBounds,transcribe,analyzeFrame} from '../media.js';
assert.deepEqual(asrLines({segments:[{start:5,end:6,text:' B '},{start:1,end:2,text:'A'},{start:3,end:1,text:'bad'}]}),[{id:1,from:1,to:2,text:'A'},{id:2,from:5,to:6,text:'B'}]);
assert.throws(()=>validateMedia({name:'x.mp3',size:25000001}));assert.throws(()=>validateMedia({name:'x.exe',size:1}));
assert.deepEqual(cropBounds({x:100,y:50,width:300,height:200,vw:1000,vh:500},2000,1000),{sx:200,sy:100,sw:600,sh:400});assert.throws(()=>cropBounds({x:-5,y:0,width:200,height:100,vw:1000,vh:500},1000,500));
let request;globalThis.fetch=async(url,o)=>{request={url,o};return {ok:true,json:async()=>({duration:6,segments:[{start:0,end:6,text:'你好'}]})}};
const t=await transcribe(new File(['mock'],'test.mp3'),'test-key','zh');assert.equal(t.lines[0].text,'你好');assert.equal(request.o.body.get('model'),'whisper-1');assert.equal(request.o.body.get('timestamp_granularities[]'),'segment');assert.equal(request.o.body.get('language'),'zh');
globalThis.fetch=async(url,o)=>{request={url,o};return {ok:true,json:async()=>({choices:[{message:{content:'图表说明'}}]})}};assert.equal(await analyzeFrame('data:image/jpeg;base64,AA','key','gpt-4o-mini','context'),'图表说明');assert.equal(JSON.parse(request.o.body).messages[1].content[1].image_url.url,'data:image/jpeg;base64,AA');console.log('PASS: ASR segments, size/format validation, cropping, mocked API request payloads');
