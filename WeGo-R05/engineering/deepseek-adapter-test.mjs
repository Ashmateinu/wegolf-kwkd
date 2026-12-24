import assert from 'node:assert/strict';
import {deepseekAdapter,deepseekModel} from './deepseek-adapter.mjs';
import {intentBoundary} from './intent-boundary.mjs';
let requests=[];
const mock=async (url,options)=>{requests.push({url,body:JSON.parse(options.body)});return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'{"suggestion":"周三晚上，南山模拟器"}'}}]})}};
assert.equal(deepseekAdapter(),undefined);
assert.throws(()=>deepseekAdapter({enabled:true,apiKey:'synthetic',maxCalls:0,fetcher:mock}));
let m=deepseekAdapter({enabled:true,apiKey:'synthetic-test-only',maxCalls:1,guard:async()=>true,fetcher:mock});
let b=intentBoundary({model:m,local:async input=>({input})});
let raw='周三晚上南山模拟器';
assert.equal((await b.interpret(raw)).mode,'rules');assert.equal(requests.length,0);
let res=await b.interpret(raw,{ticket:b.consent(raw),locked:{limit:200}});assert.equal(res.mode,'model_suggestion');assert.equal(requests.length,1);
assert.equal(requests[0].url,'https://api.deepseek.com/chat/completions');
let p=requests[0].body;assert.equal(p.model,deepseekModel);assert.deepEqual(p.thinking,{type:'disabled'});assert.deepEqual(p.response_format,{type:'json_object'});assert.equal(p.messages.length,2);assert.equal(p.messages[1].content,raw);assert(!JSON.stringify(p).includes('200'));assert.equal(p.max_tokens,256);assert(!res.applied);
assert.equal((await b.interpret(raw,{ticket:b.consent(raw)})).mode,'rules');assert.equal(requests.length,1);
console.log('PASS DeepSeek 默认未配置；无授权零访问；模拟协议正确；仅一次输入；256输出token上限；有限调用耗尽后规则降级。未真实联网或计费。');
for(const response of [{choices:[{finish_reason:'length',message:{content:'{"suggestion":"abc"}'}}]},{choices:[{finish_reason:'stop',message:{content:'   '}}]},{choices:[{finish_reason:'stop',message:{content:'{"suggestion":"abc","pay":true}'}}]}]){
 const model=deepseekAdapter({enabled:true,apiKey:'mock',maxCalls:1,guard:async()=>true,fetcher:async()=>({ok:true,json:async()=>response})});const bb=intentBoundary({model,local:async x=>({x})});assert.equal((await bb.interpret(raw,{ticket:bb.consent(raw)})).mode,'rules');
}
console.log('PASS 供应商输出截断/空JSON/越权字段，拒绝并本地降级');

let denied=deepseekAdapter({enabled:true,apiKey:'mock',maxCalls:1,guard:async()=>false,fetcher:mock});let db=intentBoundary({model:denied,local:async x=>({x})});assert.equal((await db.interpret(raw,{ticket:db.consent(raw)})).mode,'rules');assert.equal(requests.length,1);console.log('PASS 本机敏感信息门未通过时，供应商请求为零');
