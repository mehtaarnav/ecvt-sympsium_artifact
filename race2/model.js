/* DR27 teaching exhibit: reduced longitudinal model, not the private full-vehicle solver. */
(function(root){
  'use strict';

  const TAU=2*Math.PI,G=9.80665, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t, smooth=x=>{
    x=clamp(x,0,1);
    return x*x*(3-2*x)};

  const P={mass:275, radius:.28, wheelInertia:.45, engineInertia:.064, engineFraction:1, gear:9, ratioMin:.9,ratioMax:3.8, air:1.18,cda:1.41,crr:.015,roughCrr:.048, efficiency:.88,frontShare:.442,frontDrive:.30, wheelbase:1.53,track:1.42,rearTrack:1.32,cgHeight:.50, mu:.75,capacity:22,slipScale:4,engageStart:1800,engageFull:2200,shiftRate:3.2,shiftTime:.12, center:.30,beltLength:1.12,actuatorGear:9,sheaveAngle:Math.atan(.0204/(2*.054456)),screwLead:.003175,actuatorMaxSpeed:.025,actuatorMaxAccel:.65,actuatorTime:.065};

  const curve=[[0,0],[1500,20],[1800,23],[2000,24],[2200,25],[2400,25],[2600,24.5],[2800,23.5],[3000,22.5],[3200,21],[3400,19.5],[3600,18.5],[3840,16.5],[4400,0]];

  const wp=[[0,0],[18,0],[38,0],[54,0],[65,8],[64,21],[54,28],[38,27],[29,20],[20,20],[14,31],[1,34],[-11,28],[-16,16],[-12,5]];

  function interp(x,a){
    if(x<=a[0][0])return a[0][1];
    for(let i=1;i<a.length;i++)if(x<=a[i][0])return lerp(a[i-1][1],a[i][1],(x-a[i-1][0])/(a[i][0]-a[i-1][0]));
    return a.at(-1)[1]}

  function cat(a,b,c,d,t){
    return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}

  const points=[],knots=[];
  let L=0;
  for(let i=0;i<wp.length;i++){
    knots.push(L);
    const a=wp[(i+wp.length-1)%wp.length],b=wp[i],c=wp[(i+1)%wp.length],d=wp[(i+2)%wp.length];
    for(let j=0;j<100;j++){
      let t=j/100,x=cat(a[0],b[0],c[0],d[0],t),y=cat(a[1],b[1],c[1],d[1],t);
      if(points.length){
        let q=points.at(-1);
        L+=Math.hypot(x-q.x,y-q.y)}points.push({x,y,s:L})}}L+=Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y);
  points.push({...points[0],s:L});

  const wrap=s=>((s%L)+L)%L;

  function xy(s){
    s=wrap(s);
    let a=0,b=points.length-1;
    while(b-a>1){
      let m=(a+b)>>1;
      if(points[m].s<=s)a=m;
      else b=m}
    let p=points[a],q=points[b],t=(s-p.s)/(q.s-p.s);
    return [lerp(p.x,q.x,t),lerp(p.y,q.y,t)]}

  function patch(s,center,len,h){
    let d=wrap(s-center+L/2)-L/2;
    return Math.abs(d)<len/2?h*.5*(1+Math.cos(TAU*d/len)):0}
  // 30 degree ramp with 2 m eased transitions, symmetric descent.
  const riseStart=18,halfHill=18,ease=2,slope=Math.tan(Math.PI/6);

  function ascent(d){
    d=clamp(d,0,halfHill);
    if(d<ease)return slope*d*d/(2*ease);
    if(d<=halfHill-ease)return slope*(d-ease/2);
    let x=halfHill-d;
    return slope*(halfHill-ease)-slope*x*x/(2*ease)}

  function height(s){
    s=wrap(s);
    let d=s-riseStart;
    return d<0||d>2*halfHill?0:ascent(d<=halfHill?d:2*halfHill-d)}

  function rough(s){
    s=wrap(s);
    return smooth((s-157)/3)*smooth((195-s)/3)}

  function rnd(i){
    let x=Math.sin(i*127.1+311.7)*43758.5453123;
    return x-Math.floor(x)}
  // Fixed gravel stones: rendered and used by the same contact-height function.
  const stones=[];
  for(let i=0;i<380;i++){
    let s=157+38*rnd(i*7+1),y=(rnd(i*7+2)-.5)*4.15,r=.055+.115*rnd(i*7+3),h=.024+.048*rnd(i*7+4);
    stones.push({s,y,r,h})}
  for(let i=0;i<75;i++){
    let s=158+i*.47,y=(i%2?1:-1)*(.67+(rnd(i*11)-.5)*.30),r=.13+.09*rnd(i*13+1),h=.045+.045*rnd(i*13+2);
    stones.push({s,y,r,h})}

  // Representative terrain, not measured soil data. Mud is concentrated on
  // flatter ground; the steep ramp remains wet compacted dirt.
  const terrainNames={dry:'Dry dirt',gravel:'Loose gravel',mud:'Wet mud'};
  function terrain(s,surface){
    if(surface==='gravel')return {mu:.84,extraRoll:.025,wet:0,gravel:1};
    if(surface==='mud'){
      const wet=Math.max(patch(s,10,15,1),patch(s,68,23,1),patch(s,116,42,1),patch(s,183,22,1));
      return {mu:.96-.27*wet,extraRoll:.018+.075*wet,wet,gravel:0};
    }
    return {mu:1,extraRoll:0,wet:0,gravel:0};
  }
  const gravelStones=[];
  for(let i=0;i<Math.ceil(L/.36);i++){
    const s=i*.36,y=(rnd(i*17+41)-.5)*4.1,r=.035+.055*rnd(i*17+42),h=.012+.024*rnd(i*17+43);
    gravelStones.push({s,y,r,h});
  }
  function wheelHeight(s,side,track=P.track,surface='dry'){
    s=wrap(s);
    let y=side*track/2,bump=0;
    if(s>156&&s<196){
      for(let o of stones){
        let dx=Math.abs(s-o.s),dy=Math.max(0,Math.abs(y-o.y)-.09);
        if(dx>o.r+.13||dy>o.r)continue;
        let d=Math.hypot(dx/(o.r+.13),dy/o.r);
        if(d<1)bump=Math.max(bump,o.h*.5*(1+Math.cos(Math.PI*d)))}}
    if(surface==='gravel'){
      const i=Math.floor(s/.36);
      for(let j=Math.max(0,i-1);j<=Math.min(gravelStones.length-1,i+1);j++){
        const o=gravelStones[j],dx=Math.abs(s-o.s),dy=Math.max(0,Math.abs(y-o.y)-.09);
        const d=Math.hypot(dx/(o.r+.13),dy/o.r);
        if(d<1)bump=Math.max(bump,o.h*.5*(1+Math.cos(Math.PI*d)));
      }
    }
    return height(s)+bump}

  function road(s){
    let p=xy(s),a=xy(s-.25),b=xy(s+.25),tx=b[0]-a[0],ty=b[1]-a[1],n=Math.hypot(tx,ty);
    tx/=n;
    ty/=n;
    return {x:p[0],y:p[1],z:height(s),tx,ty,heading:Math.atan2(ty,tx),grade:(height(s+.05)-height(s-.05))/.1}}

  function curvature(s){
    let a=road(s-1),b=road(s+1);
    return Math.atan2(a.tx*b.ty-a.ty*b.tx,a.tx*b.tx+a.ty*b.ty)/2}

  function sector(s){
    s=wrap(s);
    if(s<18)return 'Acceleration';
    if(s<36)return 'Hill climb';
    if(s<54)return 'Descent';
    if(s<80)return 'Flat road';
    if(s<157)return 'Corners';
    if(s<195)return 'Gravel';
    return 'Braking'}

  function desired(s){
    s=wrap(s);
    let speed=s<18?12:s<36?5.4:s<54?7:s<80?11:s<157?8:s<195?5.5:7;
    let k=Math.abs(curvature(s));
    speed=Math.min(speed,Math.sqrt(3.5/Math.max(k,.001)));
    if(s>L-10)speed=Math.min(speed,2+Math.sqrt(Math.max(0,L-s)*2.5));
    return speed}
  // Physics-only station table. The renderer still uses the original continuous geometry.
  const tableN=Math.ceil(L/.01),tableStep=L/tableN,roadTable=new Float64Array(tableN*4);

  for(let i=0;i<tableN;i++){
    let s=i*tableStep,grade=road(s).grade,k=curvature(s),target=desired(s);
    for(let d=2;d<=12;d+=2)target=Math.min(target,Math.sqrt(desired(s+d)**2+6*d));
    roadTable.set([grade,k,target,rough(s)],i*4)}

  function station(s){
    let pos=wrap(s)/tableStep,i=Math.floor(pos),j=(i+1)%tableN,f=pos-i,a=i*4,b=j*4;
    return [lerp(roadTable[a],roadTable[b],f),lerp(roadTable[a+1],roadTable[b+1],f),lerp(roadTable[a+2],roadTable[b+2],f),lerp(roadTable[a+3],roadTable[b+3],f)]}

  function geometry(R){
    let low=.001,high=.20;
    for(let j=0;j<35;j++){
      let r=(low+high)/2,b=r*R,d=b-r,C=P.center,a=Math.asin(clamp(d/C,-.999,.999)),length=2*Math.sqrt(Math.max(0,C*C-d*d))+Math.PI*(r+b)+2*d*a;
      if(length>P.beltLength)high=r;
      else low=r}
    let r=(low+high)/2;
    return {r1:r,r2:r*R}}

  function init(kind="electronic",condition=1){
    return {kind,condition,s:0,total:0,lap:1,v:0,w:1500*Math.PI/30,R:P.ratioMax,x:0,xdot:0,t:0,a:0,throttle:0,brake:0,phase1:0,phase2:0,counterPhase:0,outputPhase:0,belt:0,wheelAngle:0,stats:{maxV:0,minR:4,maxR:0,first30:null,first100:null,laps:0}}}

  function state(q,dt){
    let s=wrap(q.s),[gradient,k,target,roughness]=station(s),grade=Math.atan(gradient),v=q.v,ws=P.gear*v/P.radius,n=q.w*30/Math.PI,mu=(P.mu-.18*roughness)*q.condition;
    const ground=q.surface&&q.surface!=='dry'?terrain(s,q.surface):null;
    if(ground)mu*=ground.mu;
    let u=clamp(.24+(target-v)*.66,0,1),br=clamp((v-target-.25)*.46,0,1);
    if(s<4&&v<3)u=1;
    if(br>0)u=0;

    // Electronic teaching controller: ratio feedforward plus bounded RPM feedback. Do not reuse the stock CVT's unphysical fast fit as actuator rate.
    let rpmTarget=lerp(2450,q.tune?.rpm??3180,u),ratioTarget=clamp((rpmTarget*Math.PI/30)/Math.max(ws,1)+(rpmTarget-n)*.00038,P.ratioMin,P.ratioMax);
    // Player settings alter only the electronic controller, not the vehicle or driver.
    const settings=q.tune?.strategy;
    if(settings && q.kind==='electronic'){
      const error=rpmTarget-n;
      const feedback=Math.sign(error)*Math.max(0,Math.abs(error)-settings.deadband)*.00038;
      let predictedSpeed=v;
      if(settings.anticipate && v>=1.3){
        const upcoming=station(s+Math.max(3,v*.65))[2];
        predictedSpeed=Math.max(1.3,v+clamp(upcoming-v,-3,3)*.35);
      }
      ratioTarget=clamp((rpmTarget*Math.PI/30)/Math.max(P.gear*predictedSpeed/P.radius,1)+feedback,P.ratioMin,P.ratioMax);
    }
    if(v<1.3)ratioTarget=P.ratioMax;
    let xTarget=travelForRatio(ratioTarget),xBefore=q.x,velocityTarget=clamp((xTarget-q.x)/P.actuatorTime,-P.actuatorMaxSpeed,P.actuatorMaxSpeed),oldR=q.R;

    const full=settings && q.kind==='electronic'?settings.launch:P.engageFull;
    const start=full-(P.engageFull-P.engageStart);
    if(settings && q.kind==='electronic') velocityTarget*=settings.shift;
    let engagement=smooth((n-start)/(full-start)),slip=q.w-q.R*ws,T=P.capacity*engagement*Math.tanh(slip/P.slipScale),Te=u*P.engineFraction*interp(n,curve)+(1-u)*clamp(.15*(1500*Math.PI/30-q.w),-6,6);
    let governor=1-smooth((n-3600)/400);
    if(Te>0)Te*=governor;
    if(q.kind==='mechanical'){
      let f=mechanicalForces(q,n,T);
      engagement=smooth((f.primary-f.spring)/170);
      T=Math.min(P.capacity,Math.max(0,(f.primary-f.spring)*.13*geometryFast(q.R).r1/Math.sin(P.sheaveAngle)))*engagement*Math.tanh(slip/P.slipScale);
      f=mechanicalForces(q,n,T);
      let net=f.primary-f.spring-f.secondary;
      velocityTarget=clamp((net-Math.sign(net)*Math.min(Math.abs(net),35))/6500,-.045,.045);
      xTarget=q.x;
      ratioTarget=q.R;
      rpmTarget=0;
      q.mechanical=f;
    }
    // Electric motor torque-speed and screw force screen, representative rather than certified installed forces.
    if(q.kind==='electronic'){
      let load=mechanicalForces(q,n,T).secondary,eff=.35,stall=7.09,free=6000*Math.PI/30;
      let motorTorque=load*P.screwLead/(TAU*eff*P.actuatorGear*.85);
      let vmax=Math.max(0,free*(1-motorTorque/stall))*P.screwLead/(TAU*P.actuatorGear);
      velocityTarget=clamp(velocityTarget,-vmax,vmax);
      q.actuatorPower=Math.abs(load*q.xdot)/eff/.85;
      q.actuatorEnergy=(q.actuatorEnergy??0)+q.actuatorPower*dt;
    }

    let Tsecondary=T*q.R,Twheel=Tsecondary*P.gear*P.efficiency;

    let aero=.5*P.air*P.cda*v*v, roll=(P.crr+(P.roughCrr-P.crr)*roughness+(ground?.extraRoll||0))*P.mass*G*Math.cos(grade)*Math.tanh(v/.15),hill=P.mass*G*Math.sin(grade),lat=P.mass*v*v*k,tractionMax=Math.sqrt(Math.max(0,(mu*P.mass*G*Math.cos(grade))**2-lat*lat)),drive=clamp(Twheel/P.radius,-tractionMax,tractionMax),brake=Math.min(br*P.mass*G*.58,Math.max(0,tractionMax-Math.abs(drive))),massEff=P.mass+4*P.wheelInertia/P.radius**2,acc=(drive-aero-roll-hill-brake)/massEff;
    if(v<=0&&acc<0)acc=0;

    q.w=clamp(q.w+(Te-T)/P.engineInertia*dt,850*Math.PI/30,4300*Math.PI/30);
    q.xdot+=clamp(velocityTarget-q.xdot,-P.actuatorMaxAccel*dt,P.actuatorMaxAccel*dt);
    q.x=clamp(q.x+q.xdot*dt,0,stroke);
    if((q.x===0&&q.xdot<0)||(q.x===stroke&&q.xdot>0))q.xdot=0;
    q.R=ratioForTravel(q.x);
    let rate=(q.R-oldR)/dt;
    q.v=Math.max(0,v+acc*dt);
    let ds=(q.v+v)*.5*dt*Math.cos(grade);
    q.total+=ds;
    q.s+=ds;
    if(q.s>=L){
      q.s-=L;
      q.lap++;
      q.stats.laps++}q.t+=dt;
    q.a=lerp(q.a,acc,1-Math.exp(-dt*7));
    q.throttle=u;
    q.brake=br;
    q.phase1=wrapAngle(q.phase1+q.w*dt);
    q.phase2=wrapAngle(q.phase2+ws*dt);
    q.counterPhase=wrapAngle(q.counterPhase-ws/3*dt);
    q.outputPhase=wrapAngle(q.outputPhase+ws/P.gear*dt);
    q.wheelAngle=wrapAngle(q.wheelAngle-v/P.radius*dt);
    let geo=geometryFast(q.R);
    q.belt=(q.belt+geo.r1*q.R*ws*dt)%P.beltLength;

    let transfer=P.mass*q.a*P.cgHeight/P.wheelbase+hill*P.cgHeight/P.wheelbase,front=clamp(P.mass*G*Math.cos(grade)*P.frontShare-transfer,0,P.mass*G*Math.cos(grade)),rear=P.mass*G*Math.cos(grade)-front;
    let diff=T/geo.r1;

    q.read={actuatorPower:q.actuatorPower??0,...geo,rpm:n,travel:q.x,travelTarget:xTarget,travelSpeed:(q.x-xBefore)/dt,screwRpm:(q.x-xBefore)/dt/P.screwLead*60,motorRpm:(q.x-xBefore)/dt/P.screwLead*60*P.actuatorGear,tractiveTorque:drive*P.radius,enginePower:Te*n*Math.PI/30,secondary:ws*30/Math.PI,primary:oldR*ws*30/Math.PI,ratioTarget,rpmTarget,rate,T,Te,Tsecondary,Twheel,drive,aero,roll,hill,brake,front,rear,grade:gradient,lat,diff,beltSpeed:geo.r1*q.R*ws,inputPower:T*(n*Math.PI/30),outputPower:Tsecondary*ws,slipPower:T*slip,finalDriveLoss:Tsecondary*ws*(1-P.efficiency),tractionLoss:Math.abs((Twheel/P.radius-drive)*v),tractionMax,rough:roughness,target};
    q.stats.maxV=Math.max(q.stats.maxV,q.v);
    q.stats.minR=Math.min(q.stats.minR,q.R);
    q.stats.maxR=Math.max(q.stats.maxR,q.R);
    if(!q.stats.first30&&q.v>=30/2.23694)q.stats.first30=q.t;
    if(!q.stats.first100&&q.total>=30.48)q.stats.first100=q.t;

    return q}
  // Reduced centrifugal/helix force law. Spring rates and preloads from Skinner (2020),
  // representative ramp leverage and effective mass; not an identified GX9 configuration.
  function mechanicalForces(q,n,T){
    let z=clamp(q.x/stroke,0,1),omega=n*Math.PI/30,r=.047625+.011938*z,leverage=(q.tune?.start??.50)-(q.tune?.drop??.38)*z;

    let primary=(q.tune?.mass??.52)*r*omega*omega*leverage, spring=(q.tune?.spring??43.75)*175.1268*(.024765+q.x), torsion=.4644*.112984*(45+40*z);

    let secondary=21.25*175.1268*(.036576+q.x)+(Math.max(0,T*q.R)+torsion)/(2*.036957*Math.tan((q.tune?.helix??36)*Math.PI/180));
    return {primary,spring,secondary,torsion};
  }

  function wrapAngle(a){
    return ((a%TAU)+TAU)%TAU}
  // Fixed geometry lookup, interpolated at 0.005 ratio increments.
  const lut=Array.from({length:581},(_,i)=>geometry(.9+i*.005).r1);
  function geometryFast(R){
    let k=clamp((R-.9)/.005,0,580),i=Math.min(579,Math.floor(k)),r=lerp(lut[i],lut[i+1],k-i);
    return {r1:r,r2:r*R}}

  const baseRadius=lut.at(-1),stroke=2*(lut[0]-baseRadius)*Math.tan(P.sheaveAngle);
  function travelForRatio(R){
    return 2*(geometryFast(R).r1-baseRadius)*Math.tan(P.sheaveAngle)}
  function ratioForTravel(x){
    let target=baseRadius+clamp(x,0,stroke)/(2*Math.tan(P.sheaveAngle)),a=0,b=580;
    while(b-a>1){
      let i=(a+b)>>1;
      if(lut[i]>=target)a=i;
      else b=i}
    return clamp(.9+.005*(a+(lut[a]-target)/(lut[a]-lut[b])),P.ratioMin,P.ratioMax)}
  root.DR27={mechanicalForces,stroke,travelForRatio,ratioForTravel,P,curve,wp,points,knots,L,wrap,xy,road,curvature,sector,desired,height,rough,wheelHeight,stones,gravelStones,terrain,terrainNames,geometry,init,state,clamp,lerp,smooth};
  if(typeof module!=='undefined')module.exports=root.DR27;

})(typeof window!=='undefined'?window:globalThis);
