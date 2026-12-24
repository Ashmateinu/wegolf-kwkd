from pathlib import Path
import re
base=Path('../wego-beta13-r02')
h=(base/'dist/index.html').read_text()
for p in Path('src').glob('*.js'):
 if not (base/p).exists() or p.read_bytes()==(base/p).read_bytes():continue
 old=(base/p).read_text()
 assert h.count(old)==1,p
 h=h.replace(old,p.read_text())
h=re.sub(r'<title>.*?</title>','<title>WeGo Beta 1.3 R03｜从想约到同组</title>',h,count=1)
Path('dist/index.html').write_text(h)
Path('/tmp/wego-r03.js').write_text(h.rsplit('<script>',1)[-1].split('</script>',1)[0])
