const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('../src/ai-chat.js','utf8');
const calls=[],spoken=[],state={id:'x',rev:1,step:'ask',p:{limit:200},slots:[],thread:[],aiMode:'rules'};
let listener;
const ctx={window:{location:{hostname:'127.0.0.1'}},document:{addEventListener:(name,fn)=>{if(name==='click')listener=fn}},s:state,page:'chat',S:{},pref:{},modal:null,selfName6:()=>'演示球友',startPrompt:(raw)=>calls.push(['rules',raw]),answerCurrent:()=>'',command:()=>{},toast:()=>{},render:()=>{},remember:raw=>state.thread.push(['me',raw]),actLog:()=>{},textbuf:'',say:raw=>spoken.push(raw),editable:()=>true,parsedRequest:()=>({patch:{},intent:'',unknown:''}),dialogueTopic6:()=>false,copy:structuredClone,AbortController,setTimeout,clearTimeout,fetch:async(url,opts)=>{calls.push(['fetch',url,JSON.parse(opts.body)]);return {ok:true,json:async()=>({simulation:true,result:{mode:'rules',reason:'model_not_connected',proposal:{}}})}}};
vm.createContext(ctx);vm.runInContext(source,ctx);
const click=async action=>listener({target:{closest:()=>({isConnected:true,disabled:false,dataset:{wegoAi:action}})}});
(async()=>{
 assert.equal(vm.runInContext('wegoAIEnabled()',ctx),false);
 vm.runInContext("startPrompt('周末深圳')",ctx);assert.deepEqual(calls,[['rules','周末深圳']]);
 ctx.s.aiMode='ai';await vm.runInContext("wegoAIRequest('不允许外发')",ctx);assert(vm.runInContext('answerCurrent()',ctx).includes('本次允许'));assert.equal(calls.filter(x=>x[0]==='fetch').length,0);await click('denyOnce');assert.equal(calls.filter(x=>x[0]==='fetch').length,0);
 ctx.s.aiMode='ai';ctx.window.location.hostname='example.com';await vm.runInContext("wegoAIRequest('线上静态')",ctx);assert(vm.runInContext('answerCurrent()',ctx).includes('本次允许'));await click('allowOnce');assert.equal(calls.filter(x=>x[0]==='fetch').length,0);
 ctx.s.aiMode='ai';ctx.window.location.hostname='localhost';await vm.runInContext("wegoAIRequest('上一句话')",ctx);ctx.textbuf='另一句话';await click('allowOnce');assert.equal(calls.filter(x=>x[0]==='fetch').length,0);
 ctx.textbuf='周三晚南山';await vm.runInContext("wegoAIRequest('周三晚南山')",ctx);await click('allowOnce');
 const req=calls.find(x=>x[0]==='fetch');assert.equal(req[1],'/demo/interpret');assert.equal(JSON.stringify(req[2]),JSON.stringify({input:'周三晚南山',once:true}));assert.equal(ctx.s.p.limit,200);assert.equal(ctx.s.aiMode,'rules');assert(spoken.at(-1).includes('尚未接通'));
 console.log('PASS 主 UI 默认本地、对话中的逐次授权、拒绝/编辑/静态站零外发、实际接口只收当句、已有硬条件保留。');
})().catch(e=>{console.error(e);process.exitCode=1})
