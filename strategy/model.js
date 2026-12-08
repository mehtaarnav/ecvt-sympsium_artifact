/* The strategy race uses the same vehicle solver as the drivetrain and Race 2. */
(function(root){
  'use strict';
  const M=typeof module!=='undefined'&&module.exports?require('../race2/model.js'):root.DR27;
  const COURSES={
    sprint:{name:'Sprint',distance:18,description:'From the starting line to the foot of the hill.'},
    climb:{name:'Hill climb',distance:36,description:'Launch and climb the 30-degree ramp.'},
    circuit:{name:'Full circuit',distance:M.L,description:'Hills, corners and gravel in one lap.'}
  };
  const PRESETS={
    balanced:{launch:2200,rpm:3000,shift:1,deadband:0,anticipate:false},
    sprint:{launch:2500,rpm:3400,shift:1,deadband:50,anticipate:false},
    traction:{launch:2000,rpm:2800,shift:.85,deadband:100,anticipate:true},
    smooth:{launch:1900,rpm:2800,shift:.55,deadband:200,anticipate:true}
  };
  const SURFACES={dry:1,gravel:1,mud:1};
  const CHAMPIONSHIP=['dry','gravel','mud'];
  const VERSION='terrain-v1';
  function normalize(raw={}){
    const number=(v,lo,hi,d)=>Number.isFinite(Number(v))?M.clamp(Number(v),lo,hi):d;
    return {launch:number(raw.launch,1800,2800,2200),rpm:number(raw.rpm,2400,3800,3000),
      shift:number(raw.shift,.35,1,1),deadband:number(raw.deadband,0,250,0),anticipate:raw.anticipate===true};
  }
  function createCars(settings,condition,surface='dry',opponent=null){
    const cars=[M.init('electronic',condition),M.init('electronic',condition)];
    cars[0].tune={rpm:settings.rpm,strategy:settings};
    cars[0].livery='player';
    cars[1].tune=opponent?{rpm:opponent.rpm,strategy:opponent}:{rpm:3000};
    if(surface!=='dry')for(const c of cars)c.surface=surface;
    cars[1].livery='reference';
    return cars;
  }
  // Interpolate the threshold crossing, not the nearest numerical time step.
  function finishTime(car,oldDistance,distance,dt){
    return car.t-dt+(distance-oldDistance)/(car.total-oldDistance)*dt;
  }
  function simulate(settings,course='circuit',surface='dry'){
    const config=normalize(settings),distance=COURSES[course].distance;
    if(!COURSES[course]||!Object.hasOwn(SURFACES,surface))throw new Error('Unknown course or surface');
    return createCars(config,SURFACES[surface],surface).map(car=>{
      let finish=null;
      while(car.t<65&&finish===null){
        const old=car.total;
        M.state(car,.001);
        if(car.total>=distance)finish=finishTime(car,old,distance,.001);
      }
      return {finish,car};
    });
  }
  function championship(settings){
    const rounds=CHAMPIONSHIP.map(surface=>({surface,times:simulate(settings,'circuit',surface).map(r=>r.finish)}));
    const totals=[0,1].map(i=>rounds.every(r=>r.times[i]!==null)?rounds.reduce((sum,r)=>sum+r.times[i],0):null);
    return {rounds,totals};
  }
  const api={COURSES,PRESETS,SURFACES,CHAMPIONSHIP,VERSION,normalize,createCars,finishTime,simulate,championship};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.StrategyRace=api;
})(typeof window!=='undefined'?window:globalThis);
