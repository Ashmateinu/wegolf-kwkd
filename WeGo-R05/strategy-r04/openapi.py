import json
from pathlib import Path
root=Path(__file__).resolve().parents[1];p=root/'engineering'/'openapi.json';o=json.loads(p.read_text())
def obj(props,required):return {'type':'object','properties':props,'required':required,'additionalProperties':False}
id={'type':'string','pattern':'^[a-zA-Z0-9_-]{1,80}$'};rev={'type':'integer','minimum':1};confirm={'type':'boolean'}
criteria=obj({'area':{'const':'南山'},'kind':{'const':'sim'},'start':{'type':'string','format':'date-time'},'end':{'type':'string','format':'date-time'},'maxCents':{'type':'integer','minimum':0,'maximum':100000000},'left':{'type':'boolean'}},['area','kind','start','end','maxCents','left'])
ops=[]
for action in ['grant','read','cancel','hold','contribute','review','reuse','contributionRead','withdraw']:
 props={'action':{'const':action},'id':id,'revision':rev};req=['action','id']
 if action in ['grant','hold','cancel']:req.append('revision')
 if action=='grant':props.update(criteria=criteria,confirm={'const':True});req.extend(['criteria','confirm'])
 elif action in ['hold','read','cancel']:props['confirm']={'const':True} if action=='hold' else confirm;req+=['confirm'] if action=='hold' else []
 elif action=='contribute':props.update(topic={'enum':['Q001','Q008','Q009','venue_rules','equipment','pace','refund']},consent={'const':True});req.extend(['topic','consent'])
 ops.append(obj(props,req))
common=o['paths']['/demo/readiness']['post']
for name,body,roles in [('seed',obj({},[]),['demo-host']),('step',obj({},[]),['demo-host']),('task',{'oneOf':ops},['demo-host','u1','u2','u3','u4'])]:
 o['paths']['/demo/r04/'+name]={'post':{'operationId':'r04_'+name,'description':'Synthetic local-only R04. Actor header is a demo role selector, not identity authentication. No booking, payment, publication, or real user info.','parameters':[{'name':'x-demo-actor','in':'header','required':True,'schema':{'enum':roles}}],'requestBody':{'required':True,'content':{'application/json':{'schema':body}}},'responses':common['responses']}}
o['info']['version']='0.4.0-research';p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n');(root/'dist'/'engineering'/'openapi.json').write_bytes(p.read_bytes())
