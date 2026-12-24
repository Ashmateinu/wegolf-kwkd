from pathlib import Path
r=Path(__file__).resolve().parents[1];d=r/'strategy-r05'
h=(d/'index-r04-frozen.html').read_text()
assert h.count('</script></body></html>')==1
h=h.replace('WeGo｜研究验证 R04','WeGo｜相容性研究 R05',1).replace("'wg-match-strategy-r04'","'wg-match-strategy-r05'")
payload=(d/'compatibility-data.json').read_text()
assert '</script>' not in payload.lower()
h=h.replace('</script></body></html>','\n'+(d/'compatibility.cjs').read_text()+'\n;globalThis.WeGoCompatR05=globalThis.WeGoCompatFactoryR05('+payload+');\n'+(d/'ui.js').read_text()+'\n</script></body></html>')
(r/'dist/index.html').write_text(h)
