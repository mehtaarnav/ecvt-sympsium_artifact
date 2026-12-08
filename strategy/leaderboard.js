/* Versioned rankings. Local storage is an offline fallback, never shared across phones. */
(function(root){
  'use strict';
  const S=root.StrategyRace;
  const STORE='dr27.scores.'+S.VERSION;
  const category=(course,surface)=>course==='championship'?'championship':course+':'+surface;
  const nickname=value=>String(value??'').trim().replace(/\s+/g,' ').slice(0,18);
  const validName=value=>/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,17}$/.test(value);
  const validCategory=(course,surface)=>course==='championship'||(Object.hasOwn(S.COURSES,course)&&Object.hasOwn(S.SURFACES,surface));
  const rank=rows=>rows.slice().sort((a,b)=>a.time-b.time||a.name.localeCompare(b.name));
  let memory=[];
  function read(){
    try{const raw=JSON.parse(localStorage.getItem(STORE)||'[]');if(Array.isArray(raw))memory=raw.filter(r=>r&&r.version===S.VERSION&&typeof r.name==='string'&&validName(r.name)&&Number.isFinite(r.time)&&r.time>0&&r.settings&&validCategory(r.course,r.surface))}catch{}
    return memory;
  }
  function localRows(course,surface){
    return rank(read().filter(r=>r.category===category(course,surface)&&Number.isFinite(r.time))).slice(0,20);
  }
  function addLocal(entry){
    const rows=read().slice(),key=entry.name.toLowerCase(),cat=entry.category;
    const existing=rows.find(r=>r.category===cat&&r.name.toLowerCase()===key);
    if(!existing||entry.time<existing.time){
      const next=rows.filter(r=>r.category!==cat||r.name.toLowerCase()!==key);
      next.push(entry);
      const cats=[...new Set(next.map(r=>r.category))];
      memory=cats.flatMap(c=>rank(next.filter(r=>r.category===c)).slice(0,100));
      try{localStorage.setItem(STORE,JSON.stringify(memory))}catch{}
    }
  }
  let config=null;
  async function request(path,options){
    const r=await fetch(new URL('api/'+path,location.href),{...options,cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error('Server '+r.status);
    return r.json();
  }
  async function connect(){
    if(!/^https?:$/.test(location.protocol))return null;
    try{const info=await request('info');if(info.version===S.VERSION&&info.shared)config=info}catch{}
    return config;
  }
  async function rows(course,surface){
    if(config){
      try{return {entries:await request('scores?course='+encodeURIComponent(course)+'&surface='+encodeURIComponent(surface)),shared:true}}
      catch{}
    }
    return {entries:localRows(course,surface),shared:false};
  }
  async function save(name,course,surface,settings,time){
    name=nickname(name);
    if(!validName(name)||!validCategory(course,surface)||!Number.isFinite(time)||time<=0)throw Error('Enter a nickname using letters, numbers, spaces or ._-');
    const entry={name,course,surface,category:category(course,surface),settings:S.normalize(settings),time,version:S.VERSION};
    addLocal(entry);
    if(config){
      try{
        const result=await request('scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,course,surface,settings:entry.settings})});
        return {shared:true,time:result.time};
      }catch{return {shared:false,time}}
    }
    return {shared:false,time};
  }
  root.Scoreboard={category,nickname,validName,localRows,addLocal,connect,rows,save,config:()=>config};
})(window);
