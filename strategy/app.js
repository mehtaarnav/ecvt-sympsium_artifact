/* Visitor controls, local personal bests and transitions. */
(function(){
  'use strict';
  const S=window.StrategyRace, race=window.ExhibitRace, $=id=>document.getElementById(id);
  const fields=['launch','target','shiftRate','deadband','anticipate'];
  function settings(){
    return S.normalize({launch:+$('launch').value,rpm:+$('target').value,
      shift:+$('shiftRate').value/100,deadband:+$('deadband').value,anticipate:$('anticipate').checked});
  }
  function refresh(){
    $('launchValue').textContent=$('launch').value+' rpm';
    $('targetValue').textContent=$('target').value+' rpm';
    $('shiftValue').textContent=$('shiftRate').value+'%';
    $('deadbandValue').textContent=$('deadband').value+' rpm';
    $('courseDescription').textContent=S.COURSES[$('courseChoice').value].description;
  }
  function preview(){
    refresh();
    race.startStrategy(settings(),$('courseChoice').value,$('surfaceChoice').value,true);
  }
  function start(instant=false){
    race.startStrategy(settings(),$('courseChoice').value,$('surfaceChoice').value);
    if(instant)race.instant();
  }
  $('presetChoice').addEventListener('change',()=>{
    const p=S.PRESETS[$('presetChoice').value];
    if(p){$('launch').value=p.launch;$('target').value=p.rpm;$('shiftRate').value=p.shift*100;
      $('deadband').value=p.deadband;$('anticipate').checked=p.anticipate}
    refresh();
  });
  fields.forEach(id=>$(id).addEventListener('input',()=>{$('presetChoice').value='custom';refresh()}));
  $('courseChoice').addEventListener('change',preview);
  $('surfaceChoice').addEventListener('change',preview);
  $('strategyForm').addEventListener('submit',e=>{e.preventDefault();start()});
  $('instantStart').addEventListener('click',()=>start(true));
  $('raceInstant').addEventListener('click',race.instant);
  $('raceFast').addEventListener('click',race.speed);
  $('openStrategy').addEventListener('click',preview);
  $('rematch').addEventListener('click',preview);
  $('exitRace').addEventListener('click',race.endRace);
  $('raceSwitch').addEventListener('click',()=>race.mode()==='strategy'?race.startRace():preview());
  window.addEventListener('strategy-finish',({detail})=>{
    const [you,reference]=detail.finish;
    const key='dr27.best.'+detail.course+'.'+detail.surface;
    const splits=detail.splits||[];
    const meaningful=splits.filter(s=>Math.abs(s.delta)>=.01).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
    const biggest=meaningful[0];
    $('splitResult').textContent=biggest?
      (biggest.delta<0?'Biggest gain: ':'Biggest loss: ')+Math.abs(biggest.delta).toFixed(2)+' s between '+Math.round(biggest.start)+' and '+Math.round(biggest.end)+' m.':
      'No substantial split difference.';
    let best=null;
    try{const raw=localStorage.getItem(key);if(raw!==null&&Number.isFinite(+raw))best=+raw}catch{}
    let message=you===null?'Your car did not finish.':reference===null?'You finished; reference did not.':
      Math.abs(you-reference)<.005?'Photo finish.':you<reference?'You gained '+(reference-you).toFixed(2)+' s.':'You lost '+(you-reference).toFixed(2)+' s.';
    if(you!==null){
      if(best===null||you<best){message+=' New personal best for this course and surface.';
        try{localStorage.setItem(key,String(you))}catch{}}
      else message+=' Personal best: '+best.toFixed(2)+' s.';
    }
    $('bestResult').textContent=message;
  });
  const mode=new URLSearchParams(location.search).get('mode');
  if(mode==='mechanical'||new URLSearchParams(location.search).get('race')==='1')race.startRace();
  else if(mode!=='drivetrain')preview();
})();
