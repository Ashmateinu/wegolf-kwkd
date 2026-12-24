from pathlib import Path
root=Path(__file__).resolve().parents[1];base=root/'engineering'/'baseline'
text=(base/'index.html').read_text()
for name in ('sheets.js','events.js'):
 old=(base/name).read_text();assert text.count(old)==1,name
 text=text.replace(old,(root/'src'/name).read_text())
old=(base/'ai-chat-r01.js').read_text();assert text.count(old)==1,'ai-chat-r01'
text=text.replace(old,(root/'src/ai-chat.js').read_text())
text=text.replace('<title>WeGo Beta 1.3 R03｜从想约到同组</title>','<title>WeGo｜研发验证 R02</title>',1)
assert text.count('window.WEGO_AI_ENABLED=false;') == 1
text=text.replace('window.WEGO_AI_ENABLED=false;', 'window.WEGO_AI_ENABLED=true;', 1) # enables choice UI, not provider access
(root/'dist'/'index.html').write_text(text)
