process.chdir(__dirname);
const fs=require('fs'),icons=require('lucide');
const read=p=>fs.readFileSync(p,'utf8'),img=p=>'data:image/'+(p.endsWith('svg')?'svg+xml':'jpeg')+';base64,'+fs.readFileSync('assets/'+p).toString("base64");
const used='Moon ArrowUpLeft MapPin ChevronDown ChevronLeft ChevronRight ArrowUp SendHorizontal SlidersHorizontal Mic AudioLines MoveUpRight Sparkles Users CalendarDays BookOpen Compass UserRound RefreshCw Plus Minus X Check Ellipsis ArrowLeft Clock Info ShieldCheck CircleCheck BadgeCheck LockKeyhole CircleHelp Ticket MessageCircle History RotateCcw Eye EyeOff Wallet Clock3 Footprints ScanLine Search CheckCheck ChevronsUp Gift UserRoundPlus Flag Map Pin Star Shuffle CirclePlay CalendarCheck Bookmark CalendarClock PencilLine KeyRound CircleStop Settings2 BadgeInfo TriangleAlert ArrowUpRight Waves CheckCircle2 CircleX Phone Ban ScanFace ReceiptText NotebookTabs IdCard Scan ArrowRight Bell ListFilter Flame Trash2 Hand Coins Heart Handshake ContactRound CircleDot Navigation CheckCheck Lightbulb Sparkle MessagesSquare'.split(' ');
const icon={};for(let k of used){if(!icons[k])throw Error(k);icon[k]=icons[k].map(([tag,att])=>'<'+tag+' '+Object.entries(att).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}
const wgBase='../brandref/wegolf-magic18-refinement/.sites-checkout/dist/passport/assets/icons/';
const ownIcons={Ball:'golf-ball',BallTee:'ball-on-tee',CalendarDays:'calendar',BookOpen:'book',MapPin:'location',Pin:'location',MessagesSquare:'chat',MessageCircle:'chat',UserRound:'me',ChevronRight:'chevron',ChevronLeft:'back',ArrowLeft:'back',ChevronDown:'chevron-down',Gift:'gift',LockKeyhole:'lock',Flag:'flag',Info:'info',CircleHelp:'help',Check:'check',X:'close',Ellipsis:'more',CircleCheck:'check-circle',CheckCircle2:'check-circle',Ticket:'ticket',Users:'group',UserRoundPlus:'add-friend',History:'history',TriangleAlert:'warning',Bell:'notification',Clock:'timer',CalendarClock:'tee-time',Map:'map',Shuffle:'swap',RotateCcw:'retake'};
const svgBrand={};
for(const [key,n] of Object.entries(ownIcons)){
 const svg=read(wgBase+'wg-'+n+'.svg').trim();
 svgBrand[key]=svg.replace(/<title>.*?<\/title>/g,'').replace('width="24" height="24"','width="SIZE" height="SIZE" aria-hidden="true"').replace('<svg ','<svg data-wg-icon="'+n+'" ');
 delete icon[key]
}


let code=['geometry','intent','app','flow','sheets','fill','voice6','tabs6','studio','motionRefs','ball','guide','request','match','booking','pairs','tee6','events'].map(k=>read(k+'.js')).join('\n');
new (require('node:vm').Script)(code);
let page='<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><meta name="theme-color" content="#111111"><meta name="color-scheme" content="dark"><title>wegolf club · AI 约球</title><style>:root{--faces:url('+img('faces.jpg')+')}'+read('fonts.css')+read('style.css')+read('identity.css')+read('chat.css')+read('ball.css')+read('digits.css')+read('tabs6.css')+read('studio.css')+read('live6.css')+read('tee6.css')+'</style></head><body><main id="app"></main><div id="layer"></div><div role="status" id="toast"></div><script>\n/*'+read(require.resolve('lucide').split('/dist/')[0]+'/LICENSE')+'*/\nconst WG6='+JSON.stringify(svgBrand)+',ICON='+JSON.stringify(icon)+', LOGO="'+img('wegolf-noTM-dark.svg')+'";\n'+code+'\n</script></body></html>';
for(const p of ['../../outputs/WEGOLF_AI_Match_V6.html','test.html'])fs.writeFileSync(p,page)
console.log(Buffer.byteLength(page))
