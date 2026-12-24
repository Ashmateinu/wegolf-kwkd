import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve('mcp-demo.mjs')]});
const client=new Client({name:'wego-local-test',version:'0.1.0'});
const results=[];const yes=name=>{results.push({name,pass:true});console.log('PASS',name)};
try{await client.connect(transport);const t=await client.listTools();assert.equal(t.tools.length,3);assert(t.tools.every(tool=>tool.annotations?.readOnlyHint));yes('MCP SDK 真实握手与只读工具发现');
 const call=async(name,args)=>JSON.parse((await client.callTool({name,arguments:args})).content[0].text);
 const k=await call('search_public_knowledge',{market:'global'});assert(k.simulation&&k.items.length===1&&k.items[0].id==='k-demo');yes('MCP 不读取未审核或非公开知识');
 const v=await call('list_verified_demo_slots',{market:'CN'});assert(v.items.length===1&&v.items[0].id==='demo-slot');yes('MCP 排除过期供给并标注合成样本');
 const r=await call('get_demo_round_status',{roundId:'demo-round'});assert(r.confirmed===4&&!r.canDepart);yes('MCP 四人满员没有回执不可出发');
 const invalid=await client.callTool({name:'get_demo_round_status',arguments:{roundId:'real-any'}});assert(invalid.isError);yes('MCP 拒绝查询非固定演示委托');
 fs.writeFileSync('../dist/engineering/mcp-results.js','window.WegoMcp='+JSON.stringify(results)+';\n');
}finally{await client.close()}
