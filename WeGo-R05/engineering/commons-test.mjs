import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite(),results=[];
const add=name=>{results.push({name,pass:true});console.log('PASS',name)};
const count=async table=>Number((await db.query('SELECT count(*) FROM '+table)).rows[0].count);
try{
await db.exec(fs.readFileSync('commons.sql','utf8'));
await db.exec("INSERT INTO actor VALUES ('u1','human'),('u2','human'),('reviewer','reviewer'); INSERT INTO grant_scope(id,actor_id,scope,expires_at) VALUES ('g1','u1','match_preferences',now()+interval '1 day'),('g2','u1','gbti_match',now()+interval '1 day'),('g3','u1','public_contribution',now()+interval '1 day'); INSERT INTO preference VALUES ('p1','u1','self_declared','{}','g1'),('p2','u1','GBTI','{}','g2'),('p3','u2','self_declared','{}','g1');");
assert.equal(await count('usable_preferences'),1);add('授权范围、本人身份筛选；GBTI默认不进入匹配');
await db.exec("UPDATE grant_scope SET revoked_at=now() WHERE id='g1'");assert.equal(await count('usable_preferences'),0);add('撤回授权后偏好不再被读取');
await db.exec("INSERT INTO knowledge_question VALUES ('q1','global','booking','synthetic','模拟问题')");
await assert.rejects(db.exec("INSERT INTO knowledge_atom VALUES ('k1',1,'q1','global','模拟','source',null,'published','public')"));add('未审核知识不能公开');
await db.exec("INSERT INTO knowledge_atom VALUES ('k1',1,'q1','global','模拟','source','reviewer','published','public'); INSERT INTO knowledge_atom VALUES ('k1',2,'q1','global','待修正','source',null,'draft','private')");assert.equal(await count('public_knowledge'),0);add('新版本待审核时旧公开版本不继续提供（保守策略）');
await db.exec("INSERT INTO resource_slot VALUES ('s1','mock-a','CN',4,10000,true,'verified',now()+interval '1 minute','synthetic'),('s2','mock-b','CN',4,10000,true,'verified',now()-interval '1 minute','synthetic')");assert.equal(await count('verified_resources'),1);add('失效供给不可调用');
await db.exec("INSERT INTO presence VALUES ('r1','u1',true),('r1','u2',true); INSERT INTO passport_stamp VALUES ('r1','u1',true); INSERT INTO pair_confirmation VALUES ('r1','u1','u2',true)");assert.equal(await count('mutual_same_round'),0);add('到场盖章和双方同场独立');
await db.exec("INSERT INTO pair_confirmation VALUES ('r1','u2','u1',true)");assert.equal(await count('mutual_same_round'),1);add('双方各自确认后关系才成立');
await assert.rejects(db.exec("INSERT INTO passport_stamp VALUES ('r2','u1',true)"));add('未核实到场不可发章');
await db.exec("INSERT INTO task VALUES ('t1','u1','reviewer',null,'accepted','g3',0,'demo'); INSERT INTO contribution VALUES ('c1','u1','t1','g3','public','accepted','reviewer')");assert.equal(await count('public_contributions'),1);await db.exec("UPDATE grant_scope SET revoked_at=now() WHERE id='g3'");assert.equal(await count('public_contributions'),0);add('贡献采纳与公开授权分离，可撤回');
fs.writeFileSync('../dist/engineering/commons-results.js','window.WegoCommons='+JSON.stringify(results)+';\n');
}finally{await db.close()}
