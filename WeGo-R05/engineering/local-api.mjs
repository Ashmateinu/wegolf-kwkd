// Loopback-only engineering API; intentionally forbids deployment as a real merchant.
import http from 'node:http';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';
const root=path.dirname(fileURLToPath(import.meta.url));const dist=path.resolve(root,'../dist');const require=createRequire(import.meta.url);const Provider=require('./intent-provider.cjs');
const compatibility=require('../strategy-r05/compatibility.cjs')(require('../strategy-r05/compatibility-data.json'));
import {gapR04} from './gap-r04.mjs';
import {ledger} from './payment-ledger.mjs';
import {agentPolicy} from './agent-policy.mjs';
import {intentBoundary} from './intent-boundary.mjs';
import {deepseekAdapter} from './deepseek-adapter.mjs';
export async function createLocalApi({path:dbPath,now=()=>Date.now(),model}={}){
 const l=await ledger(dbPath);
 const policy=await agentPolicy(l.db,now);
 const gap=await gapR04(l.db,now);
 const boundary=intentBoundary({local:async raw=>JSON.parse((await new Provider().callApi(raw)).output),model,timeoutMs:8000});
 const server=http.createServer(async(req,res)=>{
  res.setHeader('content-type','application/json; charset=utf-8');res.setHeader('cache-control','no-store');
  try{
   if(req.method==='GET'){
    const target=path.resolve(dist,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
    if(!target.startsWith(dist+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.statusCode=404;return res.end('Not found')}
    const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml'};
    res.setHeader('content-type',mime[path.extname(target)]||'application/octet-stream');return res.end(fs.readFileSync(target))
   }
   if(req.method!=='POST')throw Error('POST only; demo endpoint');
   if(!['demo-host','u1','u2','u3','u4'].includes(req.headers['x-demo-actor']))throw Error('synthetic actor required');
   let buf='';for await(const c of req){buf+=c;if(buf.length>8192)throw Error('request too large')}
   const a=req.headers['x-demo-actor'],v=JSON.parse(buf||'{}');let result;
   switch(req.url){
    case '/demo/r05/compatibility':if(a!=='demo-host'||Object.keys(v).length!==1||typeof v.scenario!=='string')throw Error('synthetic scenario only');result=compatibility.scenario(v.scenario);break;
    case '/demo/r04/seed':if(a!=='demo-host')throw Error('host required');result=await gap.seed();break;
    case '/demo/r04/task':result=await gap.call(a,v);break;
    case '/demo/r04/step':if(a!=='demo-host')throw Error('host required');result=await gap.step();break;
    case '/demo/privacy':result=await policy.call(a,v);break;
    case '/demo/interpret':{
     if(!['u1','u2','u3','u4'].includes(a))throw Error('synthetic actor required');
     if(Object.keys(v).some(k=>!['input','once'].includes(k))||('once' in v&&typeof v.once!=='boolean'))throw Error('only current utterance and one-time choice allowed');
     const ticket=v.once===true?boundary.consent(v.input):undefined;
     result=await boundary.interpret(v.input,{ticket});break;
    }
    case '/demo/plan':{
      if(a!=='demo-host'||typeof v.request!=='string'||v.request.length>300)throw Error('synthetic plan only');
      // Fixed approved synthetic fixture; unsupported wording is not silently interpreted as a valid booking.
      const fixed='周三晚上7点南山模拟器，预算200元以内，必须支持左手';
      if(v.request!==fixed){result={status:'needs_confirmation',reason:'当前本地联调仅支持标明的固定合成场景；未经过真实需求和供给验证，不生成候选。'};break}
      const parsed=JSON.parse((await new Provider().callApi(v.request)).output).patch;
      const u=[{id:'u1',available:['B'],budget:parsed.limit,left:parsed.left},...['u2','u3','u4'].map(id=>({id,available:['B'],budget:200,left:false}))];
      const payload={users:u,slots:[{id:'B',price:101,left:true,verified:true}]};
      const output=JSON.parse(execFileSync(process.env.WEGO_PYTHON||'python',[path.join(root,'solver.py'),'--stdin-json'],{input:JSON.stringify(payload),encoding:'utf8',timeout:10000,cwd:root}));
      result={status:'candidate',parsed,groups:output,actualReservation:false};break;
    }
    case '/demo/quote':result=await l.publishQuote(a,v.round,v.rev,v.lines);break;
    case '/demo/consent':result=await l.consent(a,v.round,v.rev,v.hash);break;
    case '/demo/mock-pay':result=await l.record(a,v);break;
    case '/demo/venue-receipt':result=await l.verifyVenue(a,v,now());break;
    case '/demo/readiness':result=await l.readiness(a,v.round,now());break;
    case '/demo/carry':result=await l.carry(a,v);break;
    case '/demo/refund-request':result=await l.requestRefund(a,v);break;
    case '/demo/mock-refund-result':result=await l.settleRefund(a,v.id,v.status);break;
    case '/demo/arrive':result=await l.arrive(a,v,now());break;
    case '/demo/stamp':result=await l.stamp(a,v.round);break;
    case '/demo/mutual':result=await l.mutual(a,v.round,v.other);break;
    case '/demo/summary':result=await l.summary(a,v.round,v.rev);break;
    default:res.statusCode=404;return res.end(JSON.stringify({error:'not found'}))
   }res.end(JSON.stringify({simulation:true,result}));
  }catch(e){res.statusCode=400;res.end(JSON.stringify({simulation:true,error:e.message.slice(0,180)}))}
 });
 return {server,ledger:l,gap,close:async()=>{if(server.listening)await new Promise(r=>server.close(r));await l.db.close()}}
}
if(process.argv.includes('--serve')){
 if(process.env.WEGO_DEMO_ONLY!=='1')throw Error('Set WEGO_DEMO_ONLY=1. Never use for production.');
 const piiPython=process.env.WEGO_PRIVACY_PYTHON;
 const guard=piiPython?async input=>{try{const out=JSON.parse(execFileSync(piiPython,[path.join(root,'privacy_guard.py')],{input:JSON.stringify(input),encoding:'utf8',timeout:5000,stdio:['pipe','pipe','pipe']}));return out.blocked===false}catch{return false}}:undefined;
 const model=deepseekAdapter({enabled:process.env.WEGO_ENABLE_PAID_DEEPSEEK==='1',apiKey:process.env.DEEPSEEK_API_KEY||'',maxCalls:Number(process.env.WEGO_DEEPSEEK_CALL_CAP||0),guard});
 const api=await createLocalApi({path:process.env.WEGO_LOCAL_DB||'./demo-db',model});
 const worker=setInterval(()=>api.gap.step().catch(e=>console.error('R04 demo worker:',e.message)),2000);worker.unref();api.server.on('close',()=>clearInterval(worker));api.server.listen(8765,'127.0.0.1',()=>console.log('Synthetic only: http://127.0.0.1:8765'));
}
