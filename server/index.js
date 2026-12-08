/* Optional single-instance symposium server. The website itself needs no server. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../strategy/model.js');
const ROOT = path.resolve(__dirname,'..');
const STATIC = new Set(['index.html','strategy/style.css','strategy/model.js','strategy/app.js',
  'strategy/leaderboard.js','race2/index.html','race2/model.js','race2/render.js',
  'race2/exhibit.css','race2/navigation.js']);
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const category=(course,surface)=>course==='championship'?'championship':course+':'+surface;
const validCategory=(course,surface)=>course==='championship'||(Object.hasOwn(S.COURSES,course)&&Object.hasOwn(S.SURFACES,surface));

function configuration(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Missing setup');
  for(const k of ['launch','rpm','shift','deadband'])if(typeof raw[k]!=='number'||!Number.isFinite(raw[k]))throw Error('Invalid setup');
  if(typeof raw.anticipate!=='boolean')throw Error('Invalid look-ahead');
  const p=S.normalize(raw);
  for(const k of ['launch','rpm','shift','deadband'])if(raw[k]!==p[k])throw Error('Setup out of range');
  const grid=(v,step)=>Math.abs(v/step-Math.round(v/step))<1e-8;
  if(!grid(p.launch,100)||!grid(p.rpm,100)||!grid(p.shift,.05)||!grid(p.deadband,25))throw Error('Invalid slider increment');
  return p;
}
function validate(body){
  if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid entry');
  if(typeof body.name!=='string')throw Error('Nickname required');
  const name=body.name.trim().replace(/\s+/g,' ');
  if(!/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,17}$/.test(name))throw Error('Invalid nickname');
  const {course,surface}=body;
  if(typeof course!=='string'||typeof surface!=='string'||!validCategory(course,surface))throw Error('Invalid category');
  return {name,course,surface:course==='championship'?'all':surface,settings:configuration(body.settings)};
}
function calculate(entry){
  return entry.course==='championship'?S.championship(entry.settings).totals[0]:
    S.simulate(entry.settings,entry.course,entry.surface)[0].finish;
}
function createServer(options={}){
  const file=options.dataFile||process.env.SCORE_FILE||path.join(ROOT,'data','scores.json');
  const configured=options.publicUrl??process.env.PUBLIC_URL??'';
  let publicUrl=null;
  if(configured){
    const u=new URL(configured);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error('PUBLIC_URL must be an HTTP(S) exhibit URL');
    publicUrl=u.href;
  }
  let scores=[];
  if(fs.existsSync(file)){
    const stored=JSON.parse(fs.readFileSync(file,'utf8'));
    if(stored.version===S.VERSION&&Array.isArray(stored.scores))scores=stored.scores;
  }
  const buckets=new Map();
  function limit(key,max){
    const now=Date.now(),windowMs=60000;
    for(const [k,b] of buckets)if(now-b.start>=windowMs)buckets.delete(k);
    const b=buckets.get(key)||{start:now,count:0};
    b.count++;buckets.set(key,b);return b.count<=max;
  }
  function save(entry){
    const cat=category(entry.course,entry.surface),key=entry.name.toLowerCase();
    const old=scores.find(r=>r.category===cat&&r.name.toLowerCase()===key);
    if(old&&old.time<=entry.time)return;
    const next=scores.filter(r=>r.category!==cat||r.name.toLowerCase()!==key);
    next.push({...entry,category:cat,version:S.VERSION});
    // Limit by category rather than letting short sprint times displace circuit scores.
    scores=Object.values(Object.groupBy(next,r=>r.category)).flatMap(rows=>rows.sort((a,b)=>a.time-b.time).slice(0,100));
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file+'.tmp',JSON.stringify({version:S.VERSION,scores},null,2),{mode:0o600});
    fs.renameSync(file+'.tmp',file);
  }
  const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
  async function body(req){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw Error('JSON required');
    let size=0,parts=[];
    for await(const chunk of req){
      size+=chunk.length;if(size>4096)throw Error('Request too large');
      parts.push(chunk);
    }
    return JSON.parse(Buffer.concat(parts).toString('utf8'));
  }
  let qrCache=null;
  const server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      const route=url.pathname;
      if(req.method==='GET'&&route==='/api/info')return json(res,200,{version:S.VERSION,shared:true,publicUrl});
      if(req.method==='GET'&&route==='/api/qr'){
        if(!publicUrl)return json(res,404,{error:'No public URL configured'});
        if(!qrCache)qrCache=await require('qrcode').toString(publicUrl,{type:'svg',errorCorrectionLevel:'M',margin:4});
        res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'public,max-age=3600','X-Content-Type-Options':'nosniff'});
        return res.end(qrCache);
      }
      if(route==='/api/scores'&&req.method==='GET'){
        const course=url.searchParams.get('course'),surface=url.searchParams.get('surface');
        if(!course||!surface||!validCategory(course,surface))return json(res,400,{error:'Invalid category'});
        return json(res,200,scores.filter(r=>r.category===category(course,surface)).sort((a,b)=>a.time-b.time).slice(0,20));
      }
      if(route==='/api/scores'&&req.method==='POST'){
        // Anonymous competition, not an authenticated sporting record. Limit work per IP and globally.
        if(!limit('all',90)||!limit('ip:'+req.socket.remoteAddress,18))return json(res,429,{error:'Too many submissions'});
        let entry;
        try{entry=validate(await body(req))}catch(e){return json(res,400,{error:e.message})}
        const time=calculate(entry); // never accepts a client-reported time
        if(!Number.isFinite(time))return json(res,422,{error:'Did not finish'});
        save({...entry,time});
        return json(res,201,{time});
      }
      if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed'});
      const name=route==='/'?'index.html':route.slice(1);
      if(!STATIC.has(name))return json(res,404,{error:'Not found'});
      const data=fs.readFileSync(path.join(ROOT,name));
      res.writeHead(200,{'Content-Type':TYPES[path.extname(name)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});
      res.end(req.method==='HEAD'?undefined:data);
    }catch(e){if(!res.headersSent)json(res,500,{error:'Server error'});else res.end()}
  });
  server.requestTimeout=15000;server.headersTimeout=10000;
  return server;
}
if(require.main===module){
  const port=Number(process.env.PORT||8000),host=process.env.HOST||'127.0.0.1';
  createServer().listen(port,host,()=>console.log('DR27 exhibit on http://'+host+':'+port));
}
module.exports={createServer,validate,calculate};
