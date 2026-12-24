from pathlib import Path
r=Path(__file__).resolve().parents[1]; p=r/'dist'/'index.html';s=r/'strategy-r04'
h=(s/'index-r03-frozen.html').read_text()
assert h.count('</script></body></html>')==1
h=h.replace('WeGo｜策略验证 R03','WeGo｜研究验证 R04',1).replace("'wg-match-strategy-r03'","'wg-match-strategy-r04'")
h=h.replace('</script></body></html>','\n'+(s/'ui.js').read_text()+'\n</script></body></html>')
p.write_text(h)
