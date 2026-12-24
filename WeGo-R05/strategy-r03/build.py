from pathlib import Path
r=Path(__file__).resolve().parents[1]
s=r/'strategy-r03'; p=r/'dist'/'index.html'
base=s/'index-r02-frozen.html'
if not base.exists(): base.write_bytes(p.read_bytes())
h=base.read_text()
assert h.count('</script></body></html>')==1
h=h.replace('WeGo｜研发验证 R02','WeGo｜策略验证 R03',1)
h=h.replace("'wg-match-6-2'","'wg-match-strategy-r03'")
h=h.replace('</script></body></html>','\n'+(s/'delegation.js').read_text()+'\n'+(s/'ui.js').read_text()+'\n</script></body></html>')
p.write_text(h)
