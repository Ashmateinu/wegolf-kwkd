import {PGlite} from '@electric-sql/pglite';
import {btree_gist} from '@electric-sql/pglite/contrib/btree_gist';
import {createHash} from 'node:crypto';
// Explicitly synthetic payment ledger; never stores payment credentials.
const categories=new Set(['platform_service','green_fee','simulator_room','range_bay','practice_balls','cart','caddie','locker','club_rental','shoe_rental','insurance','deposit','tax','other_required','optional','discount','coach','tour','late_fee']);
const channels=new Set(['platform_mock','venue_direct','third_party_direct']);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
function need(b,m){if(!b)throw Error(m)}
const cents=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
export function split(total,people){need(cents(total)&&Array.isArray(people)&&people.length>0&&people.length<=4&&new Set(people).size===people.length&&people.every(id),'invalid split');const sorted=[...people].sort(),base=Math.floor(total/sorted.length),left=total%sorted.length;return sorted.map((payer,i)=>({payer,amount:base+(i<left?1:0)}))}
export const quoteHash=x=>createHash('sha256').update(JSON.stringify([...x].sort((a,b)=>a.lineId.localeCompare(b.lineId)).map(l=>[l.lineId,l.payer,l.category,l.channel,l.amount,l.mandatory,l.confirmed]))).digest('hex');
export async function ledger(path){
 const db=new PGlite({dataDir:path,extensions:{btree_gist}});await db.exec(`
 CREATE TABLE IF NOT EXISTS quote(round_id text,revision int,hash text,currency text,PRIMARY KEY(round_id,revision));
 CREATE TABLE IF NOT EXISTS fee(round_id text,revision int,line_id text,payer text,category text,channel text,amount int,mandatory bool,confirmed bool,PRIMARY KEY(round_id,revision,line_id),FOREIGN KEY(round_id,revision) REFERENCES quote(round_id,revision));
 CREATE TABLE IF NOT EXISTS consent(round_id text,revision int,payer text,hash text,PRIMARY KEY(round_id,revision,payer),FOREIGN KEY(round_id,revision) REFERENCES quote(round_id,revision));
 CREATE TABLE IF NOT EXISTS receipt(id text PRIMARY KEY,round_id text,revision int,line_id text,payer text,hash text,amount int,created_at timestamptz DEFAULT now(),UNIQUE(round_id,revision,line_id),FOREIGN KEY(round_id,revision,line_id) REFERENCES fee(round_id,revision,line_id));
 CREATE TABLE IF NOT EXISTS carry_credit(round_id text,revision int,line_id text,receipt_id text REFERENCES receipt(id),PRIMARY KEY(round_id,revision,line_id),UNIQUE(receipt_id,revision),FOREIGN KEY(round_id,revision,line_id) REFERENCES fee(round_id,revision,line_id));
 CREATE TABLE IF NOT EXISTS round_presence(round_id text,payer text,revision int,verified bool NOT NULL CHECK(verified),PRIMARY KEY(round_id,payer),FOREIGN KEY(round_id,revision) REFERENCES quote(round_id,revision));
 CREATE TABLE IF NOT EXISTS round_stamp(round_id text,payer text,PRIMARY KEY(round_id,payer),FOREIGN KEY(round_id,payer) REFERENCES round_presence(round_id,payer));
 CREATE TABLE IF NOT EXISTS round_pair(round_id text,payer text,other text,PRIMARY KEY(round_id,payer,other),CHECK(payer<>other),FOREIGN KEY(round_id,payer) REFERENCES round_presence(round_id,payer),FOREIGN KEY(round_id,other) REFERENCES round_presence(round_id,payer));
 CREATE TABLE IF NOT EXISTS venue_receipt(round_id text,revision int,receipt_id text UNIQUE,expires_at bigint,PRIMARY KEY(round_id,revision),FOREIGN KEY(round_id,revision) REFERENCES quote(round_id,revision));
 CREATE TABLE IF NOT EXISTS refund(id text PRIMARY KEY,receipt_id text REFERENCES receipt(id),amount int,status text CHECK(status IN ('PROCESSING','SUCCESS','CLOSED','ABNORMAL')),created_at timestamptz DEFAULT now());
 `);
 let queue=Promise.resolve();function run(f){const next=queue.then(()=>db.transaction(f));queue=next.catch(()=>{});return next}
 const q=async (tx,sql,p=[]) => (await tx.query(sql,p)).rows;
 const one=async(tx,sql,p=[]) => (await q(tx,sql,p))[0];
 const host=actor=>need(actor==='demo-host','host required');
 async function computeReadiness(tx,round,now){
  const quote=await one(tx,'SELECT * FROM quote WHERE round_id=$1 ORDER BY revision DESC LIMIT 1',[round]);need(quote,'quote missing');
  const fees=await q(tx,'SELECT * FROM fee WHERE round_id=$1 AND revision=$2 AND mandatory=true',[round,quote.revision]);
  const payers=[...new Set(fees.map(f=>f.payer))];let confirmed=0,paid=0;
  for(const p of payers){const yes=await one(tx,'SELECT * FROM consent WHERE round_id=$1 AND revision=$2 AND payer=$3 AND hash=$4',[round,quote.revision,p,quote.hash]);if(yes)confirmed++;
   const required=fees.filter(f=>f.payer===p&&f.channel==='platform_mock');let ok=!!yes;
   for(const f of required){const r=await one(tx,'SELECT * FROM receipt WHERE round_id=$1 AND revision=$2 AND line_id=$3 AND hash=$4',[round,quote.revision,f.line_id,quote.hash])||await one(tx,'SELECT r.* FROM carry_credit c JOIN receipt r ON c.receipt_id=r.id WHERE c.round_id=$1 AND c.revision=$2 AND c.line_id=$3',[round,quote.revision,f.line_id]);if(!r){ok=false;continue}
    const reserved=await one(tx,"SELECT COALESCE(sum(amount),0)::int AS total FROM refund WHERE receipt_id=$1 AND status IN ('PROCESSING','SUCCESS','ABNORMAL')",[r.id]);if(r.amount!==f.amount||reserved.total>0)ok=false;
   }if(ok)paid++;
  }
  const receipt=await one(tx,'SELECT * FROM venue_receipt WHERE round_id=$1 AND revision=$2',[round,quote.revision]);const venue=!!receipt&&Number(receipt.expires_at)>now;
  return {round,revision:quote.revision,expected:4,participants:payers.length,confirmed,paid,venue,canDepart:payers.length===4&&confirmed===4&&paid===4&&venue,simulation:true};

 }
 const result={db,
 publishQuote:(actor,round,rev,lines)=>run(async tx=>{
  host(actor);need(id(round)&&Number.isSafeInteger(rev)&&rev>0&&Array.isArray(lines)&&lines.length>0&&lines.length<=48,'invalid quote');
  need(lines.every(l=>id(l.lineId)&&id(l.payer)&&categories.has(l.category)&&channels.has(l.channel)&&cents(l.amount)&&typeof l.confirmed==='boolean'&&typeof l.mandatory==='boolean'),'invalid fee line');
  need(new Set(lines.map(l=>l.lineId)).size===lines.length,'duplicate line');
  need(lines.every(l=>!l.mandatory||l.confirmed),'mandatory fees unknown; quote not bookable');
  need(lines.every(l=>l.category!=='discount'),'discounts require net verified charge lines');
  need(!await one(tx,'SELECT * FROM round_presence WHERE round_id=$1 LIMIT 1',[round]),'round has verified attendance; do not revise');
  const prev=await one(tx,'SELECT max(revision) AS rev FROM quote WHERE round_id=$1',[round]);need(rev===(prev.rev??0)+1,'revision must advance exactly once');
  const hash=quoteHash(lines);await tx.query('INSERT INTO quote VALUES ($1,$2,$3,$4)',[round,rev,hash,'CNY']);
  for(const l of lines)await tx.query('INSERT INTO fee VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',[round,rev,l.lineId,l.payer,l.category,l.channel,l.amount,l.mandatory,l.confirmed]);return {round,rev,hash};
 }),
 consent:(actor,round,rev,hash)=>run(async tx=>{
  need(id(actor),'invalid actor');const quote=await one(tx,'SELECT * FROM quote WHERE round_id=$1 ORDER BY revision DESC LIMIT 1',[round]);need(quote&&quote.revision===rev&&quote.hash===hash,'stale version');
  need(await one(tx,'SELECT line_id FROM fee WHERE round_id=$1 AND revision=$2 AND payer=$3',[round,rev,actor]),'not payer');
  await tx.query('INSERT INTO consent VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',[round,rev,actor,hash]);return {accepted:true};
 }),
 record:(actor,{id:rid,round,rev,line,amount,hash})=>run(async tx=>{
  host(actor);need(id(rid)&&cents(amount),'invalid receipt');
  const old=await one(tx,'SELECT * FROM receipt WHERE id=$1',[rid]);if(old){need(old.round_id===round&&old.revision===rev&&old.line_id===line&&old.amount===amount&&old.hash===hash,'idempotency conflict');return old}
  const quote=await one(tx,'SELECT * FROM quote WHERE round_id=$1 ORDER BY revision DESC LIMIT 1',[round]);need(quote&&quote.revision===rev&&quote.hash===hash,'stale version');
  const f=await one(tx,'SELECT * FROM fee WHERE round_id=$1 AND revision=$2 AND line_id=$3',[round,rev,line]);need(f&&f.confirmed&&f.channel==='platform_mock'&&f.amount===amount,'not an approved platform payment');
  need(await one(tx,'SELECT * FROM consent WHERE round_id=$1 AND revision=$2 AND payer=$3 AND hash=$4',[round,rev,f.payer,hash]),'payer did not consent');
  const outstanding=await one(tx,`SELECT r.id FROM receipt r JOIN fee f ON (r.round_id=f.round_id AND r.revision=f.revision AND r.line_id=f.line_id) WHERE r.round_id=$1 AND r.payer=$2 AND f.category=$3 AND f.channel=$4 AND r.revision<>$5 AND r.amount>(SELECT COALESCE(sum(amount),0) FROM refund WHERE receipt_id=r.id AND status='SUCCESS') LIMIT 1`,[round,f.payer,f.category,f.channel,rev]);need(!outstanding,'old payment unresolved; manual carry/reconciliation required');
  need(!await one(tx,'SELECT * FROM carry_credit WHERE round_id=$1 AND revision=$2 AND line_id=$3',[round,rev,line]),'fee already covered by carried receipt');
  await tx.query('INSERT INTO receipt(id,round_id,revision,line_id,payer,hash,amount) VALUES ($1,$2,$3,$4,$5,$6,$7)',[rid,round,rev,line,f.payer,hash,amount]);return {id:rid,status:'MOCK_SUCCESS'};
 }),
 carry:(actor,{round,rev,line,receipt:rid,hash})=>run(async tx=>{
  host(actor);const quote=await one(tx,'SELECT * FROM quote WHERE round_id=$1 ORDER BY revision DESC LIMIT 1',[round]);need(quote&&quote.revision===rev&&quote.hash===hash,'stale version');
  const f=await one(tx,'SELECT * FROM fee WHERE round_id=$1 AND revision=$2 AND line_id=$3',[round,rev,line]);
  const r=await one(tx,'SELECT r.*,f.category,f.channel FROM receipt r JOIN fee f ON (r.round_id=f.round_id AND r.revision=f.revision AND r.line_id=f.line_id) WHERE r.id=$1',[rid]);need(f&&r&&f.confirmed&&f.channel==='platform_mock'&&r.round_id===round&&r.revision<rev&&r.payer===f.payer&&r.category===f.category&&r.channel===f.channel&&r.amount===f.amount,'not same approved fee');
  need(await one(tx,'SELECT * FROM consent WHERE round_id=$1 AND revision=$2 AND payer=$3 AND hash=$4',[round,rev,f.payer,hash]),'payer did not consent');
  need(!await one(tx,"SELECT * FROM refund WHERE receipt_id=$1 AND status IN ('PROCESSING','SUCCESS','ABNORMAL') LIMIT 1",[rid]),'receipt refund unresolved');
  need(!await one(tx,'SELECT * FROM receipt WHERE round_id=$1 AND revision=$2 AND line_id=$3',[round,rev,line]),'new payment already recorded');
  const prior=await one(tx,'SELECT * FROM carry_credit WHERE round_id=$1 AND revision=$2 AND line_id=$3',[round,rev,line]);if(prior){need(prior.receipt_id===rid,'carry conflict');return {carried:true,receipt:rid}}
  await tx.query('INSERT INTO carry_credit VALUES ($1,$2,$3,$4)',[round,rev,line,rid]);return {carried:true,receipt:rid};
 }),
 requestRefund:(actor,{id:fid,receipt,amount})=>run(async tx=>{
  need(id(fid)&&cents(amount)&&amount>0,'invalid refund');
  const r=await one(tx,'SELECT * FROM receipt WHERE id=$1',[receipt]);need(r&&(actor===r.payer||actor==='demo-host'),'not authorized');
  const old=await one(tx,'SELECT * FROM refund WHERE id=$1',[fid]);if(old){need(old.receipt_id===receipt&&old.amount===amount,'refund idempotency conflict');return old}
  const n=await one(tx,"SELECT COALESCE(sum(amount),0)::int as reserved FROM refund WHERE receipt_id=$1 AND status IN ('PROCESSING','SUCCESS','ABNORMAL')",[receipt]);need(n.reserved+amount<=r.amount,'refund exceeds original receipt');
  await tx.query('INSERT INTO refund(id,receipt_id,amount,status) VALUES ($1,$2,$3,$4)',[fid,receipt,amount,'PROCESSING']);return {id:fid,status:'PROCESSING'};
 }),
 settleRefund:(actor,fid,status)=>run(async tx=>{
  host(actor);need(['SUCCESS','CLOSED','ABNORMAL'].includes(status),'invalid terminal status');
  const r=await one(tx,'SELECT * FROM refund WHERE id=$1',[fid]);need(r,'refund missing');if(r.status===status)return r;need(r.status==='PROCESSING'||r.status==='ABNORMAL'&&status==='SUCCESS','invalid transition');
  await tx.query('UPDATE refund SET status=$2 WHERE id=$1',[fid,status]);return {id:fid,status};
 }),
 verifyVenue:(actor,{round,rev,receiptId,expiresAt},now=Date.now())=>run(async tx=>{
  host(actor);need(id(receiptId)&&Number.isSafeInteger(expiresAt)&&expiresAt>now,'invalid or expired venue receipt');
  const quote=await one(tx,'SELECT * FROM quote WHERE round_id=$1 ORDER BY revision DESC LIMIT 1',[round]);need(quote&&quote.revision===rev,'stale version');
  await tx.query('INSERT INTO venue_receipt VALUES ($1,$2,$3,$4) ON CONFLICT (round_id,revision) DO UPDATE SET receipt_id=excluded.receipt_id,expires_at=excluded.expires_at',[round,rev,receiptId,expiresAt]);return {verified:true};
 }),
 readiness:(actor,round,now=Date.now())=>run(async tx=>{host(actor);return computeReadiness(tx,round,now);}),
 arrive:(actor,{round,payer,revision},now=Date.now())=>run(async tx=>{
  host(actor);const g=await computeReadiness(tx,round,now);need(g.canDepart&&g.revision===revision,'not eligible for verified arrival');
  need(await one(tx,'SELECT * FROM fee WHERE round_id=$1 AND revision=$2 AND payer=$3 AND mandatory=true',[round,revision,payer]),'not a participant');
  await tx.query('INSERT INTO round_presence VALUES ($1,$2,$3,true) ON CONFLICT DO NOTHING',[round,payer,revision]);return {arrived:true};
 }),
 stamp:(actor,round)=>run(async tx=>{
  need(await one(tx,'SELECT * FROM round_presence WHERE round_id=$1 AND payer=$2 AND verified=true',[round,actor]),'verified arrival required');
  await tx.query('INSERT INTO round_stamp VALUES ($1,$2) ON CONFLICT DO NOTHING',[round,actor]);return {stamp:true};
 }),
 mutual:(actor,round,other)=>run(async tx=>{
  need(actor!==other,'distinct players');
  need(await one(tx,'SELECT * FROM round_presence WHERE round_id=$1 AND payer=$2 AND verified=true',[round,actor]),'own verified arrival required');
  need(await one(tx,'SELECT * FROM round_presence WHERE round_id=$1 AND payer=$2 AND verified=true',[round,other]),'other verified arrival required');
  await tx.query('INSERT INTO round_pair VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',[round,actor,other]);
  return {mutual:!!await one(tx,'SELECT * FROM round_pair WHERE round_id=$1 AND payer=$2 AND other=$3',[round,other,actor])};
 }),
 summary:(actor,round,rev)=>run(async tx=>{
  const quote=await one(tx,'SELECT * FROM quote WHERE round_id=$1 AND revision=$2',[round,rev]);need(quote,'quote missing');const all=await q(tx,'SELECT * FROM fee WHERE round_id=$1 AND revision=$2 ORDER BY line_id',[round,rev]);need(actor==='demo-host'||all.some(l=>l.payer===actor),'not authorized');const own=actor==='demo-host'?all:all.filter(l=>l.payer===actor);
  const lines=[];for(const f of own){
   const direct=await one(tx,'SELECT * FROM receipt WHERE round_id=$1 AND revision=$2 AND line_id=$3',[round,rev,f.line_id]);const r=direct||await one(tx,'SELECT r.* FROM carry_credit c JOIN receipt r ON c.receipt_id=r.id WHERE c.round_id=$1 AND c.revision=$2 AND c.line_id=$3',[round,rev,f.line_id]);
   const rf=r?await q(tx,'SELECT id,amount,status,created_at FROM refund WHERE receipt_id=$1 ORDER BY id',[r.id]):[];
   lines.push({...f,carried:!!r&&!direct,receipt:r?{id:r.id,amount:r.amount,created_at:r.created_at}:null,refunds:rf,paidNet:r?r.amount-rf.filter(a=>a.status==='SUCCESS').reduce((a,b)=>a+b.amount,0):0});
  }
  return {quote,lines};
 })};
 return result
}
