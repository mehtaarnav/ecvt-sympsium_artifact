/* Track-side controls, championships, score submission and exhibition mode. */
(function(){
  'use strict';
  const S=window.StrategyRace, M=window.DR27, B=window.Scoreboard, race=window.ExhibitRace, $=id=>document.getElementById(id);
  const fields=['launch','target','shiftRate','deadband','anticipate'];
  let active=null,pending=null,boardGeneration=0,champion=null,referenceCache=new Map();
  let spectator=false,spectatorTimer=0,boardTimer=0;
  const course=()=>$('courseChoice').value,surface=()=>$('surfaceChoice').value;
  function settings(){
    return S.normalize({launch:+$('launch').value,rpm:+$('target').value,shift:+$('shiftRate').value/100,
      deadband:+$('deadband').value,anticipate:$('anticipate').checked});
  }
  function setSettings(p){
    $('launch').value=p.launch;$('target').value=p.rpm;$('shiftRate').value=p.shift*100;
    $('deadband').value=p.deadband;$('anticipate').checked=p.anticipate;
  }
  function benchmark(c,s){
    const key=c+':'+s;
    if(!referenceCache.has(key)){
      let value;
      if(c==='championship')value=S.CHAMPIONSHIP.reduce((sum,k)=>sum+benchmark('circuit',k),0);
      else{
        const car=M.init('electronic',S.SURFACES[s]);car.tune={rpm:3000};
        if(s!=='dry')car.surface=s;
        const finish=S.COURSES[c].distance;
        value=null;
        while(car.t<65&&value===null){const old=car.total;M.state(car,.001);if(car.total>=finish)value=S.finishTime(car,old,finish,.001)}
      }
      referenceCache.set(key,value);
    }
    return referenceCache.get(key);
  }
  function refresh(){
    $('launchValue').textContent=$('launch').value+' rpm';
    $('targetValue').textContent=$('target').value+' rpm';
    $('shiftValue').textContent=$('shiftRate').value+'%';
    $('deadbandValue').textContent=$('deadband').value+' rpm';
    $('surfaceChoice').disabled=course()==='championship';
    $('courseDescription').textContent=course()==='championship'?'One setup. Three full laps: dirt, gravel and mud. Lowest combined time wins.':S.COURSES[course()].description;
    const value=benchmark(course(),surface());
    $('referenceTime').textContent=Number.isFinite(value)?value.toFixed(2)+' s':'DNF';
  }
  async function updateChampion(){
    const c=course(),s=surface();
    champion=null;$('challengeChampion').disabled=true;
    if(c==='championship')return;
    const r=await B.rows(c,s);
    if(c!==course()||s!==surface())return;
    champion=r.entries[0]||null;
    $('challengeChampion').disabled=!champion;
  }
  function preview(){
    active=null;pending=null;
    $('nextRound').hidden=true;$('saveResult').hidden=true;$('championshipResult').hidden=true;
    refresh();
    race.startStrategy(settings(),course()==='championship'?'circuit':course(),course()==='championship'?'dry':surface(),true);
    updateChampion();
  }
  function beginRound(){
    const a=active;
    if(!a)return;
    $('nextRound').hidden=true;$('saveResult').hidden=true;$('championshipResult').hidden=true;
    const round=a.rounds[a.index];
    race.startStrategy(a.settings,a.course==='championship'?'circuit':a.course,round,false,a.opponent);
    if(a.instant)race.instant();
  }
  function start(instant=false,opponent=null){
    if(spectator)stopSpectating(false);
    active={settings:settings(),course:course(),surface:surface(),rounds:course()==='championship'?S.CHAMPIONSHIP.slice():[surface()],index:0,results:[],instant,opponent};
    pending=null;beginRound();
  }
  function reset(){if(spectator)stopSpectating(false);active=null;pending=null;race.endRace()}
  $('presetChoice').addEventListener('change',()=>{
    const p=S.PRESETS[$('presetChoice').value];
    if(p)setSettings(p);
    refresh();
  });
  fields.forEach(id=>$(id).addEventListener('input',()=>{$('presetChoice').value='custom';refresh()}));
  $('courseChoice').addEventListener('change',preview);
  $('surfaceChoice').addEventListener('change',preview);
  $('strategyForm').addEventListener('submit',e=>{e.preventDefault();start()});
  $('instantStart').addEventListener('click',()=>start(true));
  $('raceInstant').addEventListener('click',()=>{if(active)active.instant=true;race.instant()});
  $('raceFast').addEventListener('click',race.speed);
  $('openStrategy').addEventListener('click',()=>{if(spectator)stopSpectating(false);preview()});
  $('rematch').addEventListener('click',preview);
  $('exitRace').addEventListener('click',reset);
  $('raceSwitch').addEventListener('click',()=>{if(spectator)stopSpectating(false);if(race.mode()==='strategy'){active=null;pending=null;race.startRace()}else preview()});
  $('challengeChampion').addEventListener('click',()=>{if(champion)start(false,S.normalize(champion.settings))});
  $('nextRound').addEventListener('click',()=>{if(active&&active.index<active.rounds.length){active.index++;beginRound()}});
  function outcome(you,reference){
    return you===null?'Your car did not finish.':reference===null?'You finished; opponent did not.':
      Math.abs(you-reference)<.005?'Photo finish.':you<reference?'You gained '+(reference-you).toFixed(2)+' s.':'You lost '+(you-reference).toFixed(2)+' s.';
  }
  function showSave(a,time){
    if(time===null||spectator||a.opponent)return;
    pending={course:a.course,surface:a.surface,settings:a.settings,time};
    $('saveResult').hidden=false;$('saveScore').disabled=false;$('saveStatus').textContent='';
  }
  window.addEventListener('strategy-finish',({detail})=>{
    const [you,reference]=detail.finish;
    const a=active;
    const splits=detail.splits||[],biggest=splits.filter(s=>Math.abs(s.delta)>=.01).sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta))[0];
    $('splitResult').textContent=biggest?(biggest.delta<0?'Biggest gain: ':'Biggest loss: ')+Math.abs(biggest.delta).toFixed(2)+' s between '+Math.round(biggest.start)+' and '+Math.round(biggest.end)+' m.':'No substantial split difference.';
    $('bestResult').textContent=outcome(you,reference);
    if(!a)return;
    a.results.push({surface:detail.surface,times:[you,reference]});
    if(spectator){spectatorTimer=setTimeout(spectatorBoard,6000);return}
    if(a.course==='championship'){
      const done=a.index+1===a.rounds.length;
      $('championshipResult').hidden=false;
      $('championshipResult').textContent=a.results.map(r=>M.terrainNames[r.surface]+': '+(r.times[0]===null?'DNF':r.times[0].toFixed(2)+' s')).join(' · ');
      if(!done){
        $('nextRound').hidden=false;
        $('nextRound').textContent='Next: '+M.terrainNames[a.rounds[a.index+1]]+' →';
        if(a.instant)queueMicrotask(()=>{if(active===a){a.index++;beginRound()}});
        return;
      }
      const totals=[0,1].map(i=>a.results.every(r=>r.times[i]!==null)?a.results.reduce((sum,r)=>sum+r.times[i],0):null);
      $('bestResult').textContent='Championship: '+(totals[0]===null?'DNF':totals[0].toFixed(2)+' s')+' vs '+(totals[1]===null?'DNF':totals[1].toFixed(2)+' s')+'. '+outcome(...totals);
      showSave(a,totals[0]);
    }else showSave(a,you);
  });
  $('saveScore').addEventListener('click',async()=>{
    if(!pending)return;
    const item=pending,name=B.nickname($('driverName').value);
    if(!B.validName(name)){$('saveStatus').textContent='Enter a nickname (letters, numbers, spaces or ._-).';return}
    $('saveScore').disabled=true;$('saveStatus').textContent='Saving…';
    try{
      const result=await B.save(name,item.course,item.surface,item.settings,item.time);
      if(pending===item)$('saveStatus').textContent=result.shared?'Saved to shared leaderboard.':'Saved on this device.';
      updateChampion();
    }catch(e){if(pending===item){$('saveStatus').textContent=e.message;$('saveScore').disabled=false}}
  });
  // A setup is a compact, portable code; it contains no name or score.
  const code=p=>[p.launch,p.rpm,Math.round(p.shift*100),p.deadband,p.anticipate?1:0].join('-');
  function loadCode(value){
    const parts=value.trim().split('-').map(Number);
    if(parts.length!==5||parts.some(v=>!Number.isFinite(v)))return false;
    setSettings(S.normalize({launch:parts[0],rpm:parts[1],shift:parts[2]/100,deadband:parts[3],anticipate:parts[4]===1}));
    $('presetChoice').value='custom';refresh();return true;
  }
  $('copySetup').addEventListener('click',async()=>{
    $('setupCode').value=code(settings());$('setupCode').select();
    try{await navigator.clipboard.writeText($('setupCode').value);$('setupStatus').textContent='Copied.'}
    catch{$('setupStatus').textContent='Copy the selected code.'}
  });
  $('loadSetup').addEventListener('click',()=>{$('setupStatus').textContent=loadCode($('setupCode').value)?'Setup loaded.':'Invalid setup code.'});
  function setBoardCategory(c,s){$('boardCourse').value=c;$('boardSurface').value=s}
  async function renderBoard(){
    const id=++boardGeneration,c=$('boardCourse').value,s=$('boardSurface').value;
    $('boardSurface').disabled=c==='championship';
    const result=await B.rows(c,s);
    if(id!==boardGeneration)return;
    $('boardStatus').textContent=result.shared?'Shared · verified simulations':'Local · this device only';
    $('boardRows').replaceChildren();$('emptyBoard').hidden=result.entries.length>0;
    result.entries.forEach((entry,i)=>{
      const row=document.createElement('tr');
      for(const v of [String(i+1).padStart(2,'0'),entry.name,entry.time.toFixed(3)+' s']){
        const cell=document.createElement('td');cell.textContent=v;row.append(cell);
      }
      const cell=document.createElement('td'),button=document.createElement('button');
      button.type='button';button.textContent='Try setup';button.addEventListener('click',()=>{
        stopSpectating(false);closeBoard();
        $('courseChoice').value=c;$('surfaceChoice').value=s;setSettings(S.normalize(entry.settings));$('presetChoice').value='custom';preview();
      });cell.append(button);row.append(cell);$('boardRows').append(row);
    });
  }
  function openBoard(c=course(),s=surface()){
    setBoardCategory(c,s);$('scoreboard').hidden=false;renderBoard();
    clearInterval(boardTimer);boardTimer=setInterval(renderBoard,12000);
  }
  function closeBoard(){$('scoreboard').hidden=true;clearInterval(boardTimer);boardGeneration++}
  $('openBoard').addEventListener('click',()=>openBoard());
  $('raceBoard').addEventListener('click',()=>openBoard());
  $('closeBoard').addEventListener('click',()=>{stopSpectating(false);closeBoard()});
  $('boardCourse').addEventListener('change',renderBoard);
  $('boardSurface').addEventListener('change',renderBoard);
  function stopSpectating(restore=true){
    spectator=false;clearTimeout(spectatorTimer);$('stopSpectator').hidden=true;
    if(restore){closeBoard();preview()}
  }
  function spectatorBoard(){
    if(!spectator)return;
    openBoard('circuit','dry');
    spectatorTimer=setTimeout(()=>{if(!spectator)return;closeBoard();race.endRace();spectatorTimer=setTimeout(spectatorRace,15000)},12000);
  }
  async function spectatorRace(){
    if(!spectator)return;
    const r=await B.rows('circuit','dry');if(!spectator)return;
    const top=r.entries[0];
    if(top){
      active={settings:S.normalize(top.settings),course:'circuit',surface:'dry',rounds:['dry'],index:0,results:[],instant:false,opponent:null};
      beginRound();
      $('raceSubtitle').textContent='Spectator · '+top.name+' vs reference';
    }else{
      race.startRace();spectatorTimer=setTimeout(spectatorBoard,50000);
    }
  }
  $('spectate').addEventListener('click',()=>{spectator=true;active=null;pending=null;$('stopSpectator').hidden=false;spectatorBoard()});
  $('stopSpectator').addEventListener('click',()=>stopSpectating());
  B.connect().then(info=>{
    if(info?.publicUrl){
      $('qrPanel').hidden=false;$('qrUnavailable').hidden=true;
      $('qrImage').src=new URL('api/qr',location.href).href;
      $('publicLink').href=info.publicUrl;$('publicLink').textContent=info.publicUrl;
    }
    updateChampion();
    if(!$('scoreboard').hidden)renderBoard();
  });
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&spectator)stopSpectating()});
  const mode=new URLSearchParams(location.search).get('mode');
  if(mode==='mechanical'||new URLSearchParams(location.search).get('race')==='1')race.startRace();
  else if(mode==='spectator'){$('spectate').click()}
  else if(mode!=='drivetrain')preview();
})();
