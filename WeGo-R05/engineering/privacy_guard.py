"""Local Presidio pattern detector for synthetic Chinese golf queries. Fail closed; do not log input."""
import json,sys,unicodedata
from presidio_analyzer import PatternRecognizer, Pattern
from presidio_anonymizer import AnonymizerEngine
from presidio_anonymizer.entities import RecognizerResult, OperatorConfig

# Conservative patterns, not exhaustive personal-data detection. Names/addresses/obfuscation need separate validation.
PATTERNS={
 'CN_MOBILE':r'(?<!\d)(?:\+?86[ -]?)?1[3-9](?:[ -]?\d){9}(?!\d)',
 'CN_ID':r'(?<!\d)\d{17}[0-9Xx](?!\d)',
 'EMAIL':r'(?i)(?<![\w.])[\w.+-]+@[\w.-]+\.[a-z]{2,}(?![\w.])',
 'LONG_NUMBER':r'(?<!\d)\d(?:[ -]?\d){11,18}(?!\d)',
}
def guard(raw):
 text=unicodedata.normalize('NFKC',raw)
 found=[]
 for typ,regex in PATTERNS.items():
  rec=PatternRecognizer(supported_entity=typ,patterns=[Pattern(typ,regex,0.85)],supported_language='zh')
  found.extend(rec.analyze(text=text,entities=[typ]))
 results=[RecognizerResult(entity_type=r.entity_type,start=r.start,end=r.end,score=r.score) for r in found]
 redacted=AnonymizerEngine().anonymize(text=text,analyzer_results=results,operators={'DEFAULT':OperatorConfig('replace',{'new_value':'[敏感信息]'})}).text if results else text
 return {'blocked':bool(results),'types':sorted({r.entity_type for r in found}),'redacted':redacted}

if __name__=='__main__':
 if '--self-test' in sys.argv:
  cases=[
   ('周三晚上7点南山模拟器，预算200元以内，左手','',False),
   ('18洞，差点28，周六10:30，预算1000','',False),
   ('联系我 13800000000','13800000000',True),
   ('号码 １３８００００００００','13800000000',True),
   ('手机号 138-0000-0000','138-0000-0000',True),
   ('证件 11000020000101000X','11000020000101000X',True),
   ('邮箱 example-test@example.com','example-test@example.com',True),
   ('卡号 0000 0000 0000 0000','0000 0000 0000 0000',True),
  ]
  for n,(raw,secret,expected) in enumerate(cases,1):
   r=guard(raw);assert r['blocked']==expected,(n,r['types']);assert not secret or secret not in r['redacted'],n
   print(f'PASS synthetic PII case {n} expected_block={expected}')
  print('8/8 Presidio cases passed')
 else:
  raw=sys.stdin.read(2404)
  try:
   payload=json.loads(raw)
   if not isinstance(payload,str) or len(payload)>600:raise ValueError()
   r=guard(payload)
   # Only a decision is returned to the provider gateway; never print raw/redacted user input.
   print(json.dumps({'blocked': r['blocked'], 'types':r['types']}))
  except Exception:
   print('{"blocked":true,"types":["GUARD_ERROR"]}')
   sys.exit(1)
