import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import {z} from 'zod';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
// Local transport. No network, credentials, personal data, or write tools.
const db=new PGlite();
await db.exec(fs.readFileSync(path.join(root,'commons.sql'),'utf8'));
await db.exec(`INSERT INTO actor VALUES ('demo-reviewer','reviewer');
 INSERT INTO knowledge_question VALUES ('q-rule','global','booking','synthetic','测试：四人满席是否已成局？');
 INSERT INTO knowledge_atom VALUES ('k-demo',1,'q-rule','global','研发模拟规则：四人满席但没有场馆回执，不能出发。','urn:wego:demo:rule','demo-reviewer','published','public'),('k-private',1,'q-rule','global','此内容不可公开','urn:wego:demo:private',null,'draft','private');
 INSERT INTO resource_slot VALUES ('demo-slot','SIMULATOR-DEMO','CN',4,10000,true,'verified',now()+interval '1 hour','synthetic'),('expired-slot','EXPIRED','CN',4,10000,true,'verified',now()-interval '1 hour','synthetic');`);
if(process.argv.includes('--loop-fixture')){
 const fixture=JSON.parse(fs.readFileSync(path.join(root,'mcp-loop-fixture.json'),'utf8'));
 if(fixture.simulation!==true||fixture.items.length!==1||fixture.items[0].id!=='k-e2e'||!fixture.items[0].source_url.startsWith('urn:wego:demo:'))throw Error('not an approved synthetic fixture');
 const k=fixture.items[0];await db.query("INSERT INTO knowledge_atom VALUES ($1,$2,'q-rule',$3,$4,$5,'demo-reviewer','published','public')",[k.id,k.revision,k.market,k.claim,k.source_url]);
}
const s=new McpServer({name:'wego-readonly-demo',version:'0.1.0'});
const payload=x=>({content:[{type:'text',text:JSON.stringify({simulation:true,notRealBooking:true,...x})}]});
s.registerTool('search_public_knowledge',{description:'读取仅经过演示审核并获许可公开的知识。返回合成测试数据，不是正式球友知识库。',inputSchema:{market:z.enum(['global','CN']).default('global')},annotations:{readOnlyHint:true}},async ({market})=>payload({items:(await db.query("SELECT id,revision,market,claim,source_url FROM public_knowledge WHERE market=$1",[market])).rows}));
s.registerTool('list_verified_demo_slots',{description:'测试环境已核时段，仅合成数据；不代表真实可订。',inputSchema:{market:z.enum(['CN']).default('CN')},annotations:{readOnlyHint:true}},async({market})=>payload({items:(await db.query('SELECT id,venue_code,capacity,price_cents,left_supported FROM verified_resources WHERE market=$1 AND source_type=$2',[market,'synthetic'])).rows}));
s.registerTool('get_demo_round_status',{description:'读取固定匿名模拟委托；无生产身份认证，禁止查询真实委托。',inputSchema:{roundId:z.literal('demo-round')},annotations:{readOnlyHint:true}},async()=>payload({id:'demo-round',revision:1,confirmed:4,paid:4,venueReceipt:null,canDepart:false}));
await s.connect(new StdioServerTransport());
