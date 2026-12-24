import assert from 'node:assert/strict';
import {createLocalApi} from './local-api.mjs';
import {deepseekAdapter} from './deepseek-adapter.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const python=process.env.WEGO_PRIVACY_PYTHON;if(!python)throw Error('set WEGO_PRIVACY_PYTHON');
const guard=async input=>{try{return JSON.parse(execFileSync(python,[fileURLToPath(new URL('./privacy_guard.py',import.meta.url))],{input:JSON.stringify(input),encoding:'utf8',timeout:5000,stdio:['pipe','pipe','pipe']})).blocked===false}catch{return false}}
let hits=0,body;
const model=deepseekAdapter({enabled:true,apiKey:'synthetic-test-only',maxCalls:2,guard,fetcher:async(url,options)=>{hits++;body=JSON.parse(options.body);return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'{"suggestion":"周三南山模拟器"}'}}]})}}});
const api=await createLocalApi({model});try{
 await new Promise(r=>api.server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+api.server.address().port+'/demo/interpret';
 const post=async input=>(await (await fetch(url,{method:'POST',headers:{'content-type':'application/json','x-demo-actor':'u1'},body:JSON.stringify({input,once:true})})).json()).result;
 const blocked=await post('模拟手机号 13800000000，周三想打球');assert.equal(blocked.mode,'rules');assert.equal(hits,0);console.log('PASS 实际 HTTP → Presidio 拦截 → 本地规则；模型供应商零请求');
 const normal='周三晚南山模拟器';const ok=await post(normal);assert.equal(ok.mode,'model_suggestion');assert.equal(hits,1);assert.equal(body.messages[1].content,normal);assert(!ok.applied);console.log('PASS 实际 HTTP → Presidio 放行 → 模拟 DeepSeek JSON 建议，未真实外发、未自动应用');
}finally{await api.close()}
