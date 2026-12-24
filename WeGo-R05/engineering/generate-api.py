import json
from pathlib import Path
string={"type":"string","minLength":1,"maxLength":80}
integer={"type":"integer","minimum":0}
def obj(fields,required=None):
 return {"type":"object","properties":fields,"required":required if required is not None else list(fields),"additionalProperties":False}
base={"round":string,"rev":{"type":"integer","minimum":1}}
quote_line=obj({"lineId":string,"payer":string,"category":string,"channel":{"enum":["platform_mock","venue_direct","third_party_direct"]},"amount":integer,"confirmed":{"type":"boolean"},"mandatory":{"type":"boolean"}})
spec={"openapi":"3.1.0","info":{"title":"WeGo 本地研发 API","version":"0.2.0","description":"可执行合成数据 API。非生产，禁止放到公网；模拟角色头不是身份认证。"},"servers":[{"url":"http://127.0.0.1:8765"}],"paths":{}}
fields={
"plan":obj({"request":{"type":"string","maxLength":300}}),
"quote":obj({**base,"lines":{"type":"array","minItems":1,"maxItems":48,"items":quote_line}}),
"consent":obj({**base,"hash":string}),
"mock-pay":obj({**base,"id":string,"line":string,"amount":integer,"hash":string}),
"carry":obj({**base,"line":string,"receipt":string,"hash":string}),
"venue-receipt":obj({**base,"receiptId":string,"expiresAt":integer}),
"readiness":obj({"round":string}),
"arrive":obj({"round":string,"payer":string,"revision":integer}),
"stamp":obj({"round":string}),
"mutual":obj({"round":string,"other":string}),
"refund-request":obj({"id":string,"receipt":string,"amount":integer}),
"mock-refund-result":obj({"id":string,"status":{"enum":["SUCCESS","CLOSED","ABNORMAL"]}}),
"summary":obj(base),
"interpret":obj({"input":{"type":"string","maxLength":600},"once":{"type":"boolean"}},["input"]),
"privacy":{"oneOf":[
 obj({"action":{"const":"settings"}}),
 obj({"action":{"const":"set"},"purpose":{"enum":["matching","receive_invites","show_common","research"]},"enabled":{"type":"boolean"},"expectedRevision":integer}),
 obj({"action":{"const":"delegate"}}),
 obj({"action":{"enum":["request_status","cancel","view_invite"]},"id":string}),
 obj({"action":{"const":"invite_preview"},"requestId":string,"receiver":{"enum":["u1","u2","u3","u4"]}}),
 obj({"action":{"const":"feedback"},"helpful":{"type":"boolean"}}),
 obj({"action":{"const":"feedback_summary"}})
 ]}
}
for name,schema in fields.items():
 spec["paths"]["/demo/"+name]={"post":{"operationId":name.replace('-','_'),"parameters":[{"name":"x-demo-actor","in":"header","required":True,"schema":{"enum":["demo-host","u1","u2","u3","u4"]}}],"requestBody":{"required":True,"content":{"application/json":{"schema":schema}}},"responses":{"200":{"description":"Synthetic result","content":{"application/json":{"schema":obj({"simulation":{"const":True},"result":{}})}}},"400":{"description":"Rejected safe operation","content":{"application/json":{"schema":obj({"simulation":{"const":True},"error":{"type":"string"}})}}}}}}
Path("openapi.json").write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n')
