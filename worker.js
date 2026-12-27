const FALLBACK = __DATA_JSON__;
const DATA_KEY = "quota-data-v1";
const ICONS = __ICONS_JSON__;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {status, headers: {"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
}
async function getData(env) {
  try {
    const raw = env.QUOTA_KV && await env.QUOTA_KV.get(DATA_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return FALLBACK;
}
function validData(d) {
  return d && d.schema === "ai-quota-dashboard.v1" && Array.isArray(d.services) && d.services.length <= 100;
}
async function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0; for (let i=0;i<x.length;i++) diff |= x[i]^y[i];
  return diff === 0;
}

const manifest = {name:"تابلو سهمیه ارتش هوش مصنوعی",short_name:"سهمیه‌ها",lang:"fa",dir:"rtl",start_url:"/",scope:"/",display:"standalone",background_color:"#10131a",theme_color:"#10131a",icons:[{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any maskable"}]};
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#10131a"/><rect x="64" y="104" width="384" height="64" rx="32" fill="#263044"/><rect x="64" y="104" width="330" height="64" rx="32" fill="#22c55e"/><rect x="64" y="224" width="384" height="64" rx="32" fill="#263044"/><rect x="64" y="224" width="210" height="64" rx="32" fill="#ffc93c"/><rect x="64" y="344" width="384" height="64" rx="32" fill="#263044"/><rect x="64" y="344" width="96" height="64" rx="32" fill="#e8402a"/></svg>`;
const sw = `const C='quota-v11-copilot';self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/google','/others','/icon.svg','/manifest.webmanifest',...Object.keys(ICONS).map(id=>'/icons/'+id)])).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.pathname.startsWith('/api/'))return;e.respondWith(fetch(e.request).then(r=>{const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));return r}).catch(()=>caches.match(e.request)||caches.match('/')))});`;

const escHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const faNum=new Intl.NumberFormat('fa-IR');
const KIND_FA={'5h':'۵ ساعته',weekly:'هفتگی',daily:'روزانه',monthly:'ماهانه',minute:'دقیقه‌ای','one-time':'یک‌باره',unknown:'سهمیه'};
function fmtFa(iso,tz){try{return iso?new Intl.DateTimeFormat('fa-IR',{timeZone:tz,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso)):'نامشخص'}catch(_){return iso||'نامشخص'}}
function countdownFa(iso){if(!iso)return'';let sec=Math.floor((new Date(iso)-Date.now())/1000);if(sec<=0)return'renew رسیده';let d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60);if(d)return faNum.format(d)+' روز و '+faNum.format(h)+' ساعت دیگر';if(h)return faNum.format(h)+' ساعت و '+faNum.format(m)+' دقیقه دیگر';return faNum.format(Math.max(1,m))+' دقیقه دیگر'}
function barColor(p){return p==null?'unknown':p===0?'red':p<30?'orange':p<60?'yellow':p<85?'blue':'green'}
function ssrBar(w){let p=w.percent;let width=p==null?100:Math.max(0,Math.min(100,p));let pct=p==null?'؟':faNum.format(Math.round(p*10)/10)+'٪';let renew=w.reset_at?'<b data-reset="'+escHtml(w.reset_at)+'">'+escHtml(countdownFa(w.reset_at))+'</b> · '+escHtml(fmtFa(w.reset_at,'America/New_York')):escHtml(w.reset_text||'زمان renew نامشخص');return '<div class="bar"><span class="blabel">'+escHtml(KIND_FA[w.kind]||w.label)+'</span><div class="track" role="img" aria-label="'+escHtml(w.label)+' '+escHtml(pct)+'"><div class="fill '+barColor(p)+'" style="width:'+width+'%"></div></div><span class="bpct'+(p===0?' zero':'')+'">'+pct+'</span><span class="renew">'+renew+'</span></div>'}
function ssrRows(data,ids){let services=[...(data.services||[])];if(ids){let m=new Map(services.map(x=>[x.id,x]));services=ids.map(id=>m.get(id)).filter(Boolean)}else services.sort((a,b)=>{let f=s=>{let xs=(s.windows||[]).map(w=>w.percent).filter(x=>x!=null);return xs.length?Math.min(...xs):999};return f(a)-f(b)});return services.map(s=>'<article class="service"><button class="row" data-service="'+escHtml(s.id)+'" aria-label="'+escHtml(s.name)+'"><span class="icon"><img src="/icons/'+escHtml(s.id)+'" alt="'+escHtml(s.name)+'"></span><span class="content"><span class="name">'+escHtml(s.name)+'</span>'+(s.windows||[]).slice(0,2).map(ssrBar).join('')+'</span></button></article>').join('')}


const GOOGLE_GROUPS=[
 {title:'باقی‌ماندهٔ زنده',note:'عدد واقعیِ بررسی‌شده',source:'https://gemini.google.com/usage',sourceLabel:'منبع Gemini',items:[
  {icon:'google-one',name:'Google One Storage',label:'فضا',percent:null,value:'نمونه: فضای اشتراک',end:'renew دوره‌ای ندارد',source:'https://support.google.com/photos/answer/9284827'},
  {icon:'gemini',name:'Gemini',label:'۵ ساعته',percent:null,value:'نمونه',end:'باقی‌مانده نامشخص',source:'https://gemini.google.com/usage'},
  {icon:'gemini',name:'Gemini',label:'هفتگی',percent:null,value:'نمونه',end:'باقی‌مانده نامشخص',source:'https://gemini.google.com/usage'},
  {icon:'google-flow',name:'Google Flow',label:'اعتبار ماهانه',percent:null,value:'سقف ۱٬۰۰۰/ماه',end:'باقی‌مانده نامشخص',source:'https://labs.google/flow/privacy'}
 ]},
 {title:'سقف عددی · باقی‌مانده نامشخص',note:'فقط سقف اشتراک معلوم است؛ مصرف فعلی خوانده نشده',source:'http://one.google.com/about/ai-premium/?hl=en',sourceLabel:'منبع Google One',items:[
  {icon:'google-one',name:'Family sharing',label:'اعضا',percent:null,value:'تا ۵ عضو',end:'باقی‌مانده نامشخص'},
  {icon:'gemini',name:'Gemini context',label:'زمینه',percent:null,value:'۱M توکن',end:'باقی‌مانده نامشخص'},
  {icon:'google-flow',name:'Flow Music',label:'ماهانه',percent:null,value:'۳٬۰۰۰ اعتبار/ماه',end:'باقی‌مانده نامشخص'},
  {icon:'google-cloud',name:'Google Cloud credits',label:'ماهانه',percent:null,value:'$40/ماه',end:'باقی‌مانده نامشخص',source:'https://developers.google.com/profile/help/benefits'},
  {icon:'jules',name:'Jules tasks',label:'روزانه',percent:null,value:'۱۰۰ تسک/روز',end:'باقی‌مانده نامشخص · پنجرهٔ چرخان ۲۴ساعته',source:'https://jules.google/docs/usage-limits'},
  {icon:'jules',name:'Jules concurrent',label:'هم‌زمان',percent:null,value:'۱۵ تسک هم‌زمان',end:'باقی‌مانده نامشخص',source:'https://jules.google/docs/usage-limits'}
 ]},
 {title:'NotebookLM · سقف عددی',note:'باقی‌ماندهٔ هر سقف نامشخص است',source:'https://notebook.google.com/',sourceLabel:'منبع NotebookLM',items:[
  ['دفترها','کل','۵۰۰ دفتر'],['منابع هر دفتر','هر دفتر','۳۰۰ منبع'],['گفت‌وگو','روزانه','۵۰۰/روز'],['Audio Overview','سقف','۵۰'],['Video Overview','سقف','۵۰'],['Reports','سقف','۱۰۰'],['Flashcards','سقف','۱۰۰'],['Quizzes','سقف','۱۰۰'],['Infographics','سقف','۵۰'],['Slide decks','سقف','۵۰'],['Shared notebooks','اشتراکی','۵۰'],['Deep Research','ماهانه','۵۰/ماه'],['Styles','سقف','۵۰'],['Personas','سقف','۵۰'],['Data tables','سقف','۵۰']
 ].map(x=>({icon:'notebooklm',name:'NotebookLM · '+x[0],label:x[1],percent:null,value:x[2],end:'باقی‌مانده نامشخص'}))},
 {title:'Antigravity · سقف عددی',note:'باقی‌ماندهٔ زنده در این صفحه ثبت نشده',source:'https://antigravity.google.com/remote?settingsOpen=true&settingsScreen=Usage',sourceLabel:'منبع Antigravity',items:[
  {icon:'antigravity',name:'Antigravity · Gemini models',label:'۵ ساعته',percent:null,value:'سقف پنجرهٔ ۵ساعته',end:'باقی‌مانده نامشخص'},
  {icon:'antigravity',name:'Antigravity · Gemini models',label:'هفتگی',percent:null,value:'سقف هفتگی',end:'باقی‌مانده نامشخص'},
  {icon:'antigravity',name:'Antigravity · Claude/GPT models',label:'۵ ساعته',percent:null,value:'سقف پنجرهٔ ۵ساعته',end:'باقی‌مانده نامشخص'},
  {icon:'antigravity',name:'Antigravity · Claude/GPT models',label:'هفتگی',percent:null,value:'سقف هفتگی',end:'باقی‌مانده نامشخص'},
  {icon:'antigravity',name:'Antigravity AI credits',label:'ماهانه',percent:null,value:'۱٬۰۰۰ اعتبار/ماه',end:'باقی‌مانده نامشخص'}
 ]},
 {title:'دسترسی گسترده · بدون سقف عددی اعلام‌شده',note:'مزیت فعال است، اما عدد باقی‌مانده/renew ندارد',source:'https://gemini.google/subscriptions/',sourceLabel:'منبع اشتراک Gemini',items:[
  {icon:'gemini',name:'Deep Research',label:'دسترسی',percent:null,expanded:true,value:'گسترده',end:'سقف عددی اعلام نشده'},
  {icon:'gmail',name:'Gemini در Gmail / Docs / Vids',label:'دسترسی',percent:null,expanded:true,value:'گسترده',end:'سقف عددی اعلام نشده'},
  {icon:'google-meet',name:'Meet notes',label:'دسترسی',percent:null,expanded:true,value:'گسترده',end:'سقف عددی اعلام نشده'},
  {icon:'google-photos',name:'Google Photos AI',label:'دسترسی',percent:null,expanded:true,value:'گسترده',end:'سقف عددی اعلام نشده'},
  {icon:'google-flow',name:'Flow / Veo / Whisk',label:'دسترسی',percent:null,expanded:true,value:'گسترده',end:'سقف عددی اعلام نشده'}
 ]}
];
function googleBar(it){
 const p=it.percent, width=p==null?100:Math.max(0,Math.min(100,p));
 const pct=p==null?(it.expanded?'گسترده':'سقف'):faNum.format(Math.round(p*10)/10)+'٪';
 const fill=it.expanded?'expanded':barColor(p);
 const end=it.reset?'<b data-reset="'+escHtml(it.reset)+'">'+escHtml(countdownFa(it.reset))+'</b> · '+escHtml(fmtFa(it.reset,'America/New_York')):escHtml(it.end||'');
 return '<div class="bar"><span class="blabel">'+escHtml(it.label)+'</span><div class="track" role="img" aria-label="'+escHtml(it.name+' '+it.label+' '+it.value)+'"><div class="fill '+fill+'" style="width:'+width+'%"></div></div><span class="bpct">'+escHtml(pct)+'</span><span class="renew">'+end+'</span></div>';
}
function renderGoogleHtml(){
 const total=GOOGLE_GROUPS.reduce((n,g)=>n+g.items.length,0);
 const groups=GOOGLE_GROUPS.map(g=>'<section><div class="ghead"><div><h2>'+escHtml(g.title)+'</h2><p>'+escHtml(g.note)+'</p></div><a target="_blank" rel="noopener" href="'+escHtml(g.source)+'">'+escHtml(g.sourceLabel)+' ↗</a></div>'+g.items.map(it=>'<a class="service" target="_blank" rel="noopener" href="'+escHtml(it.source||g.source)+'"><span class="icon"><img src="/icons/'+escHtml(it.icon)+'" alt=""></span><span class="content"><span class="name"><b>'+escHtml(it.name)+'</b><em>'+escHtml(it.value)+'</em></span>'+googleBar(it)+'</span></a>').join('')+'</section>').join('');
 return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#10131a"><title>سهمیه‌های Google</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"><style>
*{box-sizing:border-box}body{margin:0;min-height:100dvh;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#10131a;color:#f5f7fb;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}header{position:sticky;top:0;z-index:3;background:rgba(16,19,26,.95);backdrop-filter:blur(8px);height:40px;max-width:620px;margin:auto;padding:7px 10px;display:flex;align-items:center;gap:8px}header a{color:#93c5fd;text-decoration:none;font-size:11px;font-weight:800}h1{font-size:15px;margin:0;flex:1}.count{color:#7f8ba3;font-size:10px}main{max-width:620px;margin:auto;padding:4px 8px 12px}.legend{display:flex;gap:5px;flex-wrap:wrap;margin:2px 0 7px}.legend span{font-size:9.5px;color:#aeb8ca;border:1px solid #2b3549;border-radius:999px;padding:2px 7px}.ghead{display:flex;justify-content:space-between;align-items:end;gap:8px;margin:9px 2px 5px}.ghead h2{font-size:13px;margin:0}.ghead p{font-size:9.5px;color:#7f8ba3;margin:1px 0 0}.ghead a{color:#93c5fd;font-size:9.5px;text-decoration:none;white-space:nowrap}.service{height:clamp(54px,calc((100dvh - 132px)/10),68px);display:grid;grid-template-columns:30px minmax(0,1fr);align-items:center;gap:8px;padding:5px 8px;margin-bottom:5px;background:#171d29;border:1px solid #262f42;border-radius:12px;color:inherit;text-decoration:none}.icon{width:30px;height:30px;border-radius:8px;background:#fff;overflow:hidden;display:flex}.icon img{width:100%;height:100%;object-fit:cover}.content{min-width:0;display:flex;flex-direction:column;gap:4px}.name{display:flex;justify-content:space-between;gap:8px;align-items:baseline;min-width:0}.name b{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;direction:ltr;text-align:right}.name em{font-style:normal;color:#aeb8ca;font-size:9.5px;white-space:nowrap}.bar{display:flex;align-items:center;gap:5px}.blabel{flex:0 0 42px;color:#93a1b8;font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.track{flex:1;min-width:34px;height:9px;background:#0b0e14;border:1px solid #2b3549;border-radius:5px;overflow:hidden;position:relative}.fill{position:absolute;top:0;right:0;height:100%;border-radius:4px}.fill.green{background:#22c55e}.fill.blue{background:#3b82f6}.fill.yellow{background:#ffc93c}.fill.orange{background:#f28c28}.fill.red{background:#e8402a}.fill.unknown{background:repeating-linear-gradient(45deg,#46536b 0 6px,#232b3b 6px 12px)}.fill.expanded{background:linear-gradient(90deg,#4285f4,#9b72cb,#d96570)}.bpct{flex:0 0 38px;font-size:10px;font-weight:900;text-align:left}.renew{flex:0 0 142px;color:#aeb8ca;font-size:9px;line-height:1.15;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.renew b{color:#e6edf7}.notes{margin-top:12px;background:#141a26;border:1px solid #262f42;border-radius:14px;padding:11px 12px;color:#aeb8ca;font-size:11px;line-height:1.9}.notes b{color:#fff}.notes a{color:#93c5fd;text-decoration:none;font-weight:800}@media(max-width:390px){.renew{flex-basis:116px}.blabel{flex-basis:36px}.bpct{flex-basis:34px}.name em{display:none}}@media(min-width:700px){main,header{max-width:720px}}</style></head><body><header><a href="/">← همه سهمیه‌ها</a><h1>سهمیه‌های Google</h1><span class="count">${faNum.format(total)} مورد</span></header><main><div class="legend"><span>سبز/آبی: باقی‌ماندهٔ زنده</span><span>هاشور: فقط سقف، باقی‌مانده نامشخص</span><span>رنگی: دسترسی گسترده</span></div>${groups}<div class="notes"><b>اشتراک:</b> وضعیت اشتراک در دادهٔ نمونه ثبت نشده است.<br><b>AI Studio Free</b> جدا از Google AI Pro است و در این ۳۵ مورد حساب نشده؛ در سهمیه‌های گوگل حساب نشده است.<br><a href="/">بازگشت به همهٔ سهمیه‌ها</a></div></main><script>
const fa=new Intl.NumberFormat('fa-IR');function countdown(iso){let s=Math.floor((new Date(iso)-Date.now())/1000);if(s<=0)return'renew رسیده';let d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);if(d)return fa.format(d)+' روز و '+fa.format(h)+' ساعت دیگر';if(h)return fa.format(h)+' ساعت و '+fa.format(m)+' دقیقه دیگر';return fa.format(Math.max(1,m))+' دقیقه دیگر'}function tick(){document.querySelectorAll('[data-reset]').forEach(e=>e.textContent=countdown(e.dataset.reset))}tick();setInterval(tick,1000);if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js');
</script></body></html>`;
}

const OTHER_IDS=['claude','lovable','replit','v0','figma','canva','openrouter','d1'];
function svc(data,id){return (data.services||[]).find(x=>x.id===id)||{id,name:id,plan:'',account:'',windows:[],detail:'',source:'#',checked_at:data.checked_at}}
function mainBar(label,percent,reset,note){
 const width=percent==null?100:Math.max(0,Math.min(100,percent));
 const pct=percent==null?'؟':faNum.format(Math.round(percent*10)/10)+'٪';
 const renew=reset?'<b data-reset="'+escHtml(reset)+'">'+escHtml(countdownFa(reset))+'</b><span>'+escHtml(fmtFa(reset,'America/New_York'))+' نیویورک</span>':'<span>'+escHtml(note||'زمان renew نامشخص')+'</span>';
 return '<div class="mbar"><div class="mbar-top"><span>'+escHtml(label)+'</span><b class="'+(percent===0?'zero':'')+'">'+pct+'</b></div><div class="track"><div class="fill '+barColor(percent)+'" style="width:'+width+'%"></div></div><div class="renew">'+renew+'</div></div>';
}
function winBar(w){return mainBar(w.label,w.percent,w.reset_at,w.reset_text)}
const CARD_CSS=`
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;min-height:100dvh;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:radial-gradient(120% 70% at 50% -10%,#10233f 0,#07111f 55%);color:#f5f7fb;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
header{max-width:620px;margin:auto;padding:14px 14px 4px;display:flex;justify-content:space-between;align-items:center}h1{font-size:20px;margin:0}.checked{color:#8fa3c0;font-size:10px}
main{max-width:620px;margin:auto;padding:8px 10px 18px;display:flex;flex-direction:column;gap:12px}
.card{display:block;width:100%;text-align:right;font:inherit;color:inherit;text-decoration:none;cursor:pointer;background:linear-gradient(160deg,#182a47,#101f36 60%,#0d1a2e);border:1px solid #26395c;border-radius:26px;padding:16px;box-shadow:0 14px 34px rgba(0,0,0,.35);position:relative;overflow:hidden}
.card:before{content:"";position:absolute;inset:0 0 auto;height:5px;background:var(--accent,#3b82f6)}
.card:active{transform:scale(.995)}
.hero{--accent:#f28c28;padding:20px 16px 16px}.muse{--accent:#3b82f6}.codex{--accent:#22c55e}.copilot{--accent:#f778ba}.others{--accent:#a259ff}
.head{display:flex;align-items:center;gap:12px}.icon{flex:0 0 auto;width:58px;height:58px;border-radius:18px;background:#fff;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(0,0,0,.3)}.icon img{width:100%;height:100%;object-fit:cover;display:block}
.hero .icon{width:78px;height:78px;border-radius:24px}.titles{min-width:0;flex:1}.titles h2{margin:0;font-size:24px;line-height:1.25}.hero .titles h2{font-size:30px}.sub{color:#a9bcd8;font-size:12px;margin-top:3px;line-height:1.7}
.badge{flex:0 0 auto;background:#0b1830;border:1px solid #f28c28;color:#ffb15e;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:900}
.bars{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.muse .bars,.codex .bars{grid-template-columns:1fr}
.mbar{background:rgba(7,17,31,.55);border:1px solid #22365a;border-radius:16px;padding:9px 10px}.mbar-top{display:flex;justify-content:space-between;align-items:baseline;font-size:11px;color:#a9bcd8}.mbar-top b{font-size:17px;color:#fff}.mbar-top b.zero{color:#ff6b5e}
.track{height:11px;background:#07111f;border:1px solid #2b4066;border-radius:7px;overflow:hidden;position:relative;margin:6px 0}.fill{position:absolute;top:0;right:0;height:100%;border-radius:6px}.fill.green{background:#22c55e}.fill.blue{background:#3b82f6}.fill.yellow{background:#ffc93c}.fill.orange{background:#f28c28}.fill.red{background:#e8402a}.fill.unknown{width:100%;background:repeating-linear-gradient(45deg,#46536b 0 6px,#232b3b 6px 12px)}
.renew{display:flex;justify-content:space-between;gap:8px;color:#8fa3c0;font-size:10px;line-height:1.5}.renew b{color:#e6edf7}
.tap{margin-top:12px;color:#93c5fd;font-size:12px;font-weight:800}
.other-icons{display:flex;gap:7px;margin-top:13px}.other-icons span{width:34px;height:34px;border-radius:11px;background:#fff;overflow:hidden}.other-icons img{width:100%;height:100%;object-fit:cover}
.overlay{position:fixed;inset:0;background:rgba(3,5,10,.72);display:none;align-items:flex-end;justify-content:center;z-index:10}.overlay.open{display:flex}.sheet{width:min(620px,100%);max-height:84dvh;overflow:auto;background:#101f36;border:1px solid #26395c;border-radius:24px 24px 0 0;padding:18px;color:#aeb8ca;font-size:13px;line-height:1.95}.sheet h2{color:#fff;font-size:20px;margin:0 0 4px}.sheet b{color:#e6edf7}.source{color:#93c5fd;text-decoration:none;font-weight:800}.close{float:left;background:#26395c;color:#fff;border:0;border-radius:10px;padding:5px 12px;font:inherit;cursor:pointer}
@media(max-width:390px){.bars{grid-template-columns:1fr}.hero .titles h2{font-size:26px}.icon{width:52px;height:52px}.hero .icon{width:68px;height:68px}}
@media(min-width:700px){main,header{max-width:720px}}`;
const OVERLAY_JS=`
const fa=new Intl.NumberFormat('fa-IR');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(iso,tz)=>iso?new Intl.DateTimeFormat('fa-IR',{timeZone:tz,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso)):'نامشخص';
function countdown(iso){if(!iso)return'';let s=Math.floor((new Date(iso)-Date.now())/1000);if(s<=0)return'renew رسیده';let d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);if(d)return fa.format(d)+' روز و '+fa.format(h)+' ساعت دیگر';if(h)return fa.format(h)+' ساعت و '+fa.format(m)+' دقیقه دیگر';return fa.format(Math.max(1,m))+' دقیقه دیگر'}
function tick(){document.querySelectorAll('[data-reset]').forEach(e=>e.textContent=countdown(e.dataset.reset))}tick();setInterval(tick,1000);
function closeSheet(){document.querySelector('#overlay').classList.remove('open')}
function openSheet(html){let sh=document.querySelector('#sheet');sh.innerHTML='<button class="close" id="close">بستن</button>'+html;document.querySelector('#overlay').classList.add('open');document.querySelector('#close').onclick=closeSheet;tick()}
document.querySelector('#overlay').addEventListener('click',e=>{if(e.target.id==='overlay')closeSheet()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js');`;
function detailHtml(s,extra){
 const wins=(s.windows||[]).map(w=>'<div><b>'+escHtml(w.label)+':</b> '+escHtml(w.remaining||'')+(w.reset_at?' · renew '+escHtml(fmtFa(w.reset_at,'America/New_York'))+' نیویورک · '+escHtml(fmtFa(w.reset_at,'Asia/Tehran'))+' تهران · <span data-reset="'+escHtml(w.reset_at)+'">'+escHtml(countdownFa(w.reset_at))+'</span>':(w.reset_text?' · '+escHtml(w.reset_text):''))+'</div>').join('');
 return '<h2>'+escHtml(s.name)+'</h2><div><b>'+escHtml(s.plan||'')+'</b>'+(s.account?' · '+escHtml(s.account):'')+'</div>'+wins+(s.detail?'<div>'+escHtml(s.detail)+'</div>':'')+(extra||'')+'<div>بررسی: '+escHtml(fmtFa(s.checked_at,'America/New_York'))+'</div><a class="source" target="_blank" rel="noopener" href="'+escHtml(s.source||'#')+'">صفحه واقعی سهمیه ↗</a>';
}
function renderHtml(initialData){
 const muse=svc(initialData,'muse'), codex=svc(initialData,'codex'), copilot=svc(initialData,'copilot');
 const details={muse:detailHtml(muse),codex:detailHtml(codex,'<div><b>اعتبار اضافه:</b> ۰</div>'),copilot:detailHtml(copilot)};
 const otherIcons=OTHER_IDS.map(id=>'<span><img src="/icons/'+id+'" alt="'+escHtml(svc(initialData,id).name)+'"></span>').join('');
 return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#07111f"><title>سهمیه‌ها</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"><style>${CARD_CSS}</style></head><body>
<header><h1>سهمیه‌ها</h1><span class="checked">بررسی ${escHtml(fmtFa(initialData.checked_at,'America/New_York'))}</span></header><main>
<a class="card hero" href="/google" aria-label="اشتراک گوگل، ۳۵ سهمیه"><span class="head"><span class="icon"><img src="/icons/google-one" alt="Google"></span><span class="titles"><h2>اشتراک گوگل</h2><span class="sub">Google AI Pro / Google One · مهم‌ترین اشتراک</span></span><span class="badge">۳۵ سهمیه</span></span>
<span class="bars">${mainBar('Gemini · ۵ ساعته',null,null,'باقی‌مانده نامشخص')}${mainBar('Gemini · هفتگی',null,null,'باقی‌مانده نامشخص')}${mainBar('Flow credits',null,null,'باقی‌مانده نامشخص')}${mainBar('فضای Google One',null,null,'باقی‌مانده نامشخص')}</span>
<span class="tap">همهٔ ۳۵ سهمیهٔ گوگل ←</span></a>
<button class="card muse" data-detail="muse" aria-label="Muse"><span class="head"><span class="icon"><img src="/icons/muse" alt="Muse"></span><span class="titles"><h2>Muse</h2><span class="sub">${escHtml(muse.plan||'Free')} · ۸۵٪ مصرف شده</span></span></span><span class="bars">${(muse.windows||[]).map(winBar).join('')}</span><span class="tap">جزئیات ←</span></button>
<button class="card codex" data-detail="codex" aria-label="Codex"><span class="head"><span class="icon"><img src="/icons/codex" alt="Codex"></span><span class="titles"><h2>Codex</h2><span class="sub">${escHtml(codex.plan||'Plus')} · مخزن مشترک ChatGPT + Codex · اعتبار اضافه ۰</span></span></span><span class="bars">${(codex.windows||[]).map(winBar).join('')}</span><span class="tap">جزئیات ←</span></button>
<button class="card copilot" data-detail="copilot" aria-label="GitHub Copilot"><span class="head"><span class="icon"><img src="/icons/copilot" alt="GitHub Copilot"></span><span class="titles"><h2>GitHub Copilot</h2><span class="sub">${escHtml(copilot.plan||'Free')} · زمان renew نامشخص</span></span></span><span class="bars">${(copilot.windows||[]).slice(0,2).map(winBar).join('')}</span><span class="tap">جزئیات ←</span></button>
<a class="card others" href="/others" aria-label="سایر سهمیه‌ها"><span class="head"><span class="titles"><h2>سایر</h2><span class="sub">Claude، Lovable، Replit، v0، Figma، Canva، OpenRouter و D1</span></span><span class="badge">۸ سرویس</span></span><span class="other-icons">${otherIcons}</span><span class="tap">همهٔ سایر سهمیه‌ها ←</span></a>
</main><div class="overlay" id="overlay"><div class="sheet" id="sheet" role="dialog" aria-modal="true"></div></div><script>
const DETAILS=${JSON.stringify(details).replace(/</g,'\\u003c')};
${OVERLAY_JS}
document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>openSheet(DETAILS[b.dataset.detail]));
</script></body></html>`;
}
function renderOthersHtml(initialData){
 const services=OTHER_IDS.map(id=>svc(initialData,id));
 const details={}; services.forEach(s=>details[s.id]=detailHtml(s));
 const rows=services.map(s=>'<button class="card svc" data-detail="'+escHtml(s.id)+'" aria-label="'+escHtml(s.name)+'"><span class="head"><span class="icon"><img src="/icons/'+escHtml(s.id)+'" alt="'+escHtml(s.name)+'"></span><span class="titles"><h2>'+escHtml(s.name)+'</h2><span class="sub">'+escHtml(s.plan||'')+(s.account?' · '+escHtml(s.account):'')+'</span></span></span><span class="bars one">'+(s.windows||[]).slice(0,2).map(winBar).join('')+'</span></button>').join('');
 return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#07111f"><title>سایر سهمیه‌ها</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"><style>${CARD_CSS}
header a{color:#93c5fd;text-decoration:none;font-size:12px;font-weight:800}.svc{--accent:#26395c;padding:12px 14px;border-radius:22px}.svc .icon{width:44px;height:44px;border-radius:14px}.svc .titles h2{font-size:18px}.bars.one{grid-template-columns:1fr;margin-top:10px}
</style></head><body><header><a href="/">← سهمیه‌ها</a><h1>سایر</h1><span class="checked">${escHtml(fmtFa(initialData.checked_at,'America/New_York'))}</span></header><main>${rows}</main><div class="overlay" id="overlay"><div class="sheet" id="sheet" role="dialog" aria-modal="true"></div></div><script>
const DETAILS=${JSON.stringify(details).replace(/</g,'\\u003c')};
${OVERLAY_JS}
document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>openSheet(DETAILS[b.dataset.detail]));
</script></body></html>`;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/data" && request.method === "GET") return json(await getData(env));
    if (url.pathname === "/api/data" && request.method === "PUT") {
      const auth = request.headers.get("authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!env.UPDATE_TOKEN || !token || !(await timingSafeEqual(token, env.UPDATE_TOKEN))) return json({ok:false,error:"unauthorized"},401);
      const text = await request.text();
      if (text.length > 200000) return json({ok:false,error:"too_large"},413);
      let data; try { data = JSON.parse(text); } catch (_) { return json({ok:false,error:"invalid_json"},400); }
      if (!validData(data)) return json({ok:false,error:"invalid_schema"},400);
      if (!env.QUOTA_KV) return json({ok:false,error:"kv_not_bound"},500);
      await env.QUOTA_KV.put(DATA_KEY, JSON.stringify(data));
      return json({ok:true,services:data.services.length,checked_at:data.checked_at||null});
    }
    if (url.pathname === "/health") return json({ok:true,service:"ai-quota-dashboard",kv:!!env.QUOTA_KV});
    if (url.pathname === "/manifest.webmanifest") return json(manifest);
    if (url.pathname.startsWith("/icons/")) { const ic = ICONS[url.pathname.slice(7)]; if (!ic) return json({ok:false,error:"not_found"},404); const bin = atob(ic.d); const bytes = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i); return new Response(bytes,{headers:{"content-type":ic.t,"cache-control":"public,max-age=604800,immutable","x-content-type-options":"nosniff"}}); }
    if (url.pathname === "/icon.svg") return new Response(icon,{headers:{"content-type":"image/svg+xml","cache-control":"public,max-age=86400"}});
    if (url.pathname === "/sw.js") return new Response(sw,{headers:{"content-type":"application/javascript","cache-control":"no-cache"}});
    if (url.pathname === "/google" || url.pathname === "/google/") return new Response(renderGoogleHtml(),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-cache","x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});
    if (url.pathname === "/others" || url.pathname === "/others/") return new Response(renderOthersHtml(await getData(env)),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-cache","x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});
    if (url.pathname === "/" || url.pathname === "/index.html") return new Response(renderHtml(await getData(env)),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-cache","x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});
    return json({ok:false,error:"not_found"},404);
  }
};
