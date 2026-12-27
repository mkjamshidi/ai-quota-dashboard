import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {execFileSync} from 'node:child_process';

const dir = new URL('.', import.meta.url).pathname;
const data = fs.readFileSync(dir+'data.json','utf8');
JSON.parse(data);
const icons = {};
for (const f of fs.readdirSync(dir+'icons')) {
  const id = f.replace(/\.(png|svg)$/,'');
  icons[id] = {t: f.endsWith('.svg') ? 'image/svg+xml' : 'image/png', d: fs.readFileSync(dir+'icons/'+f).toString('base64')};
}
const worker = fs.readFileSync(dir+'worker.js','utf8').replace('__DATA_JSON__', data).replace('__ICONS_JSON__', JSON.stringify(icons));
const secretPath = process.env.HOME+'/.secrets-quota-token-tmp';
const tokenPath = process.env.QUOTA_UPDATE_TOKEN_PATH || (process.env.HOME+'/.quota-update-token');
let token;
if (fs.existsSync(tokenPath)) token = fs.readFileSync(tokenPath,'utf8').trim();
else { token = crypto.randomBytes(32).toString('base64url'); fs.writeFileSync(tokenPath, token+'\n', {mode:0o600}); }
fs.chmodSync(tokenPath,0o600);

const workerGzip = zlib.gzipSync(worker, {level:9}).toString('base64');
const code = `async () => {
  const accountId = ${JSON.stringify('94828fac68dec2998758d086a6de514c')};
  const zoneId = ${JSON.stringify('b91ae9bc5e3f0adec7e6536790106271')};
  const gz = Uint8Array.from(atob(${JSON.stringify(workerGzip)}), c => c.charCodeAt(0));
  const workerCode = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const token = ${JSON.stringify(token)};
  let namespaces = await cloudflare.request({method:'GET',path:'/accounts/'+accountId+'/storage/kv/namespaces',query:{per_page:100}});
  let kv = namespaces.result.find(x=>x.title==='AI_QUOTA');
  if (!kv) throw new Error('AI_QUOTA KV namespace not found; seed data before deploy');
  const metadata = {main_module:'worker.js',compatibility_date:'2026-12-01',bindings:[{type:'kv_namespace',name:'QUOTA_KV',namespace_id:kv.id},{type:'secret_text',name:'UPDATE_TOKEN',text:token}]};
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)],{type:'application/json'}));
  form.append('worker.js', new Blob([workerCode],{type:'application/javascript+module'}),'worker.js');
  const deployed = await cloudflare.request({method:'PUT',path:'/accounts/'+accountId+'/workers/scripts/ai-quota-dashboard',body:form});
  const subdomain = await cloudflare.request({method:'POST',path:'/accounts/'+accountId+'/workers/scripts/ai-quota-dashboard/subdomain',body:{enabled:true}});
  let domain;
  try {
    domain = await cloudflare.request({method:'PUT',path:'/accounts/'+accountId+'/workers/domains',body:{zone_id:zoneId,hostname:'quota.shoottshoot.com',service:'ai-quota-dashboard',environment:'production'}});
  } catch(e) { domain = {error:String(e)}; }
  return {kv:{id:kv.id,title:kv.title},deployed:{id:deployed.result?.id,modified_on:deployed.result?.modified_on},subdomain:subdomain.result,domain:domain.result||domain};
}`;
const argsPath = '/tmp/quota-deploy-args.json';
fs.writeFileSync(argsPath, JSON.stringify({code}), {mode:0o600});
try {
  const out = execFileSync('/opt/hatch/bin/cloudflare',['execute','--arguments-json',fs.readFileSync(argsPath,'utf8')],{encoding:'utf8',maxBuffer:10*1024*1024});
  console.log(out);
} finally { fs.rmSync(argsPath,{force:true}); }
