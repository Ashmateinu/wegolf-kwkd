// Local-only synthetic demo storage; production requires authenticated namespace, encryption and device-loss guidance.
export function deviceMemory(storage,actor,now=()=>Date.now()){
 if(!['u1','u2','u3','u4'].includes(actor))throw Error('synthetic actor required');
 const key='wego-r02-device:'+actor,ttl=7*86400000;
 const get=()=>{try{const raw=storage.getItem(key);const s=JSON.parse(raw||'null');if(s?.v===1&&s.expiresAt>now()&&typeof s.draft==='string'&&s.draft.length<=600&&typeof s.note==='string'&&s.note.length<=600)return s; if(raw!==null)storage.removeItem(key)}catch{}return null};
 const save=({draft='',note='',rememberPeriod=false,period=null})=>{if(typeof draft!=='string'||draft.length>600||typeof note!=='string'||note.length>600)throw Error('invalid device note'); if(typeof rememberPeriod!=='boolean'||(period!==null&&!['上午','下午','晚上'].includes(period)))throw Error('invalid period'); const s={v:1,draft,note,period:rememberPeriod?period:null,rememberPeriod,expiresAt:now()+ttl};storage.setItem(key,JSON.stringify(s));return s};
 return {get,save,clear:()=>storage.removeItem(key)};
}
