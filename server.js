// NOVA X V3 backend — Node.js 18+, no third-party packages.
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);
const MIME = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8'};
const hits = new Map();
const WINDOW_MS = 60_000, MAX_REQUESTS = 20, MAX_BODY = 12_000;
function json(res, code, body) { res.writeHead(code, {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}); res.end(JSON.stringify(body)); }
function limited(req) {
  const ip = (req.socket.remoteAddress || 'unknown').replace(/^::ffff:/,'');
  const now = Date.now(); let x = hits.get(ip);
  if (!x || now - x.start > WINDOW_MS) x = {start:now,count:0};
  x.count++; hits.set(ip,x);
  return x.count > MAX_REQUESTS;
}
async function readBody(req) {
  let chunks=[], size=0;
  for await (const chunk of req) { size += chunk.length; if(size > MAX_BODY) throw new Error('Payload prea mare.'); chunks.push(chunk); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}
async function chat(req,res) {
  if (limited(req)) return json(res,429,{error:'Prea multe cereri. Încearcă din nou peste un minut.'});
  let body;
  try { body=await readBody(req); } catch { return json(res,400,{error:'Mesaj JSON invalid sau prea mare.'}); }
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 4000) return json(res,400,{error:'Mesajul trebuie să aibă între 1 și 4000 de caractere.'});
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return json(res,503,{error:'AI-ul nu este încă activ. Administratorul trebuie să configureze OPENAI_API_KEY pe server.'});
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/,'');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  try {
    const upstream = await fetch(base + '/chat/completions', {
      method:'POST',
      headers:{'authorization':'Bearer '+apiKey,'content-type':'application/json'},
      body:JSON.stringify({model, messages:[{role:'system',content:'You are NOVA AI, a helpful assistant. Be clear, accurate, and respectful.'},{role:'user',content:message}],temperature:0.6})
    });
    const data = await upstream.json().catch(()=>({}));
    if (!upstream.ok) {
      const status = upstream.status === 429 ? 503 : 502;
      return json(res,status,{error:'Furnizorul AI nu a acceptat cererea. Verifică setările serverului sau încearcă mai târziu.'});
    }
    const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof reply !== 'string') return json(res,502,{error:'Răspuns AI într-un format neașteptat.'});
    return json(res,200,{reply,model});
  } catch {
    return json(res,502,{error:'Nu s-a putut contacta furnizorul AI.'});
  }
}
const server=http.createServer(async(req,res)=>{
  const url = new URL(req.url,'http://localhost');
  if(req.method==='GET' && url.pathname==='/api/health') return json(res,200,{ok:true,app:'NOVA X',version:'3.0.0',aiConfigured:Boolean(process.env.OPENAI_API_KEY)});
  if(req.method==='POST' && url.pathname==='/api/chat') return chat(req,res);
  if(req.method!=='GET' && req.method!=='HEAD') return json(res,405,{error:'Metodă neacceptată.'});
  const pathname=decodeURIComponent(url.pathname);
  const rel=pathname==='/'?'index.html':pathname.replace(/^\/+/,'');
  const file=path.resolve(root,rel);
  if(!file.startsWith(root+path.sep)) return json(res,403,{error:'Acces interzis.'});
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});return res.end('Not found');}
    res.writeHead(200,{'content-type':MIME[path.extname(file)]||'application/octet-stream','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'});
    if(req.method==='HEAD')return res.end();res.end(data);
  });
});
server.listen(PORT,()=>console.log(`NOVA X V3 listening on port ${PORT}`));
