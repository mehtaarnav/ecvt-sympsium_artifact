(function(){
  'use strict';
  const M=DR27,P=M.P,TAU=Math.PI*2,$=id=>document.getElementById(id),INK='#151515',RED='#b51f32',PAPER='#f9f8f4';
  let q=M.init();
  M.state(q,.001);
  const can=['world','map','machine'].map(x=>$(x));
  let cameraAngle=M.road(0).heading,displayTime=0;

  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));

  function canvas(c){
    let b=c.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.75),w=b.width,h=b.height;
    let W=Math.max(1,Math.round(w*d)),H=Math.max(1,Math.round(h*d));
    if(c.width!==W||c.height!==H){
      c.width=W;
      c.height=H}
    let g=c.getContext('2d');
    g.setTransform(d,0,0,d,0,0);
    g.clearRect(0,0,w,h);
    return {g,w,h}}

  function line(g,a,b,col,width=1){
    g.beginPath();
    g.moveTo(a[0],a[1]);
    g.lineTo(b[0],b[1]);
    g.strokeStyle=col;
    g.lineWidth=width;
    g.lineCap='round';
    g.stroke()}

  function path(g,p,fill,stroke,width=1){
    if(!p.length)return;
    g.beginPath();
    p.forEach((x,i)=>i?g.lineTo(x[0],x[1]):g.moveTo(x[0],x[1]));
    g.closePath();
    if(fill){
      g.fillStyle=fill;
      g.fill()}
    if(stroke){
      g.strokeStyle=stroke;
      g.lineWidth=width;
      g.stroke()}}

  function circle(g,x,y,r,fill,stroke,width=1){
    g.beginPath();
    g.arc(x,y,r,0,TAU);
    if(fill){
      g.fillStyle=fill;
      g.fill()}
    if(stroke){
      g.strokeStyle=stroke;
      g.lineWidth=width;
      g.stroke()}}

  function txt(g,s,x,y,size=16,bold=false,align='left',col=INK){
    g.font=`${bold?700:400} ${size}px Arial,Helvetica,sans-serif`;
    g.textAlign=align;
    g.textBaseline='alphabetic';
    g.fillStyle=col;
    g.fillText(s,x,y)}

  function arrow(g,a,b,color=RED,width=2){
    line(g,a,b,color,width);
    let ang=Math.atan2(b[1]-a[1],b[0]-a[0]),s=6+width;
    path(g,[b,[b[0]-s*Math.cos(ang-.48),b[1]-s*Math.sin(ang-.48)],[b[0]-s*Math.cos(ang+.48),b[1]-s*Math.sin(ang+.48)]],color)}

  function noise(i){
    let v=Math.sin(i*127.1+311.7)*43758.5453123;
    return v-Math.floor(v)}
  // Geometry for continuous course and scattered fixed-world features.
  const roadmesh=[];
  for(let s=0;s<M.L;s+=.65){
    let a=M.road(s),b=M.road(s+.65);
    const edge=(r,side,width)=>[r.x-r.ty*width*side,r.y+r.tx*width*side,r.z-.015];
    roadmesh.push({s,pts:[edge(a,-1,2.25),edge(a,1,2.25),edge(b,1,2.25),edge(b,-1,2.25)],center:[(a.x+b.x)/2,(a.y+b.y)/2]})}

  const dirt=[];
  for(let i=0;i<1100;i++){
    let s=i*M.L/1100,rr=M.road(s),lat=(noise(i+123)-.5)*4.15;
    dirt.push([rr.x-rr.ty*lat,rr.y+rr.tx*lat,rr.z+.008,noise(i+994)])}
  const objects=[];
  for(let i=0;i<650;i++){
    let s=i*M.L/650,rr=M.road(s),side=i%2?1:-1,off=3.0+noise(i+27)*5.3;
    let x=rr.x-rr.ty*side*off,y=rr.y+rr.tx*side*off;
    objects.push({x,y,z:rr.z*(1-.76*M.clamp((off-2.7)/5.8,0,1))-.05,r:.025+noise(i+2)*.085,rock:false,i})}

  for(let [i,o] of M.stones.entries()){
    let rr=M.road(o.s);
    objects.push({x:rr.x-rr.ty*o.y,y:rr.y+rr.tx*o.y,z:rr.z,r:o.r,h:o.h,rock:true,i})}

  const extraGravel=M.gravelStones.map((o,i)=>{const r=M.road(o.s);return {...o,x:r.x-r.ty*o.y,y:r.y+r.tx*o.y,z:r.z,rock:true,i:i+10000}});
  function view(q,dt,contest=null){
    const {g,w,h}=canvas($(contest?'raceWorld':'world'));
    const surface=contest?.surface||'dry',mud=surface==='mud',gravelSurface=surface==='gravel';
    let road=M.road(q.s),a=road.heading,da=Math.atan2(Math.sin(a-cameraAngle),Math.cos(a-cameraAngle));
    cameraAngle+=da*Math.min(1,dt*4);
    let f=[Math.cos(cameraAngle),Math.sin(cameraAngle),0],side=[-f[1],f[0],0],base=[road.x,road.y,road.z];
    let swing=.65*Math.sin(q.total/35),hillFocus=M.smooth(Math.abs(road.grade)/.45),rearCam=M.lerp(-2.65,-.9,hillFocus)+swing*.45;
    let cam=add(base,add(mul(f,rearCam),add(mul(side,-3.45),[0,0,2.0]))),look=add(base,add(mul(f,.10),[0,0,.64])),forward=norm(sub(look,cam)),right=norm(cross(forward,[0,0,1])),up=cross(right,forward),focal=h*M.lerp(1.72,1.37,hillFocus),origin=[w*.55,h*M.lerp(.46,.44,hillFocus)];

    if(contest){
      let delta=Math.abs(contest.cars[0].total-contest.cars[1].total),distance=5.8+Math.min(18,delta*.60),station=M.wrap(q.s),grade=Math.abs(road.grade),hill=M.smooth(grade/.45),gravel=M.rough(station),finish=M.smooth((q.total-((contest.distance||M.L)-15))/12),start=1-M.smooth(q.total/12),sideView=Math.max(hill,finish,start*.65),behind=M.lerp(-.96,-.78,sideView),elevation=M.lerp(4.2,3.8,Math.max(hill,gravel*.75))+Math.min(4,delta*.20);
      cam=add(base,add(mul(f,distance*behind),add(mul(side,-distance*.60),[0,0,elevation])));
      look=add(base,[0,0,.52]);
      forward=norm(sub(look,cam));
      right=norm(cross(forward,[0,0,1]));
      up=cross(right,forward);
      focal=Math.min(h*1.52,w*.94);
      origin=[w*.5,h*.50]}

    function project(p){
      let d=sub(p,cam),z=dot(d,forward);
      if(z<.2)return null;
      return [origin[0]+focal*dot(d,right)/z,origin[1]-focal*dot(d,up)/z,z]}

    function zpoly(points,fill,stroke){
      let v=points.map(project);
      if(v.some(x=>!x))return;
      path(g,v,fill,stroke)}
    // Uniform natural light; hills, the ground plane and the road use the same restrained palette.
    let ground=g.createLinearGradient(0,0,0,h);
    ground.addColorStop(0,mud?'#b9c0a9':gravelSurface?'#d4d3c5':'#e1ddc9');
    ground.addColorStop(1,mud?'#8a8a68':gravelSurface?'#b8b5a8':'#c9c1a7');
    g.fillStyle=ground;
    g.fillRect(0,0,w,h);

    // World-fixed road and surrounding shoulder. Close sections occlude distant ones.
    let visible=roadmesh.map(r=>({r,z:dot(sub([r.center[0],r.center[1],0],cam),forward)})).filter(x=>x.z>.7&&x.z<85).sort((a,b)=>b.z-a.z);
    for(let {r,z} of visible){
      let p=r.pts,mid=M.road(r.s+.32),c=M.rough(r.s)>.2?'#aaa397':'#b6a288';
      const wet=M.terrain(r.s+.32,surface).wet;
      if(mud)c=wet>.7?'#574438':wet>.25?'#745c47':'#8f765c';
      if(gravelSurface)c=Math.floor(r.s*2)%2?'#9c988d':'#a5a095';
      let wide=p.map((a,i)=>[a[0]+mid.ty*(i===0||i===3?1:-1)*.45,a[1]-mid.tx*(i===0||i===3?1:-1)*.45,a[2]-.025]);
      for(let sig of [-1,1]){
        let outer=8.5,inner=2.7,aa=M.road(r.s),bb=M.road(r.s+.65);
        let f=(v,d,z)=>[v.x-v.ty*sig*d,v.y+v.tx*sig*d,z];
        let color=mud?(Math.floor(r.s/2)%2?'#8e8d70':'#969579'):(Math.floor(r.s/2)%2)?'#cfc7ad':'#d0c8ae';
        zpoly([f(aa,inner,aa.z-.03),f(bb,inner,bb.z-.03),f(bb,outer,bb.z*.24-.055),f(aa,outer,aa.z*.24-.055)],color)}zpoly(wide,'#a99b80');
      zpoly(p,c);
      if(mud&&wet>.45){
        const aa=M.road(r.s),bb=M.road(r.s+.65),edge=(v,d)=>[v.x-v.ty*d,v.y+v.tx*d,v.z+.008];
        for(const lane of [-1,1]){
          const d=lane*.82+.10*Math.sin(r.s*.7),w=.12+.19*wet;
          zpoly([edge(aa,d-w),edge(aa,d+w),edge(bb,d+w),edge(bb,d-w)],wet>.8?'#716e60':'#655347');
          if(wet>.8&&Math.floor(r.s*3)%4===0)zpoly([edge(aa,d-w*.7),edge(aa,d+w*.3),edge(bb,d+w*.3),edge(bb,d-w*.7)],'#a1aca760');
        }
      }
      if(M.rough(r.s)<.15&&!mud){
        let aa=M.road(r.s),bb=M.road(r.s+.65);
        for(let side of [-1,1]){
          let ruts=(v,d)=>[v.x-v.ty*d,v.y+v.tx*d,v.z+.005];
          zpoly([ruts(aa,side*.71-.10),ruts(aa,side*.71+.10),ruts(bb,side*.71+.10),ruts(bb,side*.71-.10)],'#8e7d651b')}}}

    for(let j=0;j<10;j++)for(let i=0;i<2;i++){
      let a=M.road(.12+i*.26),b=M.road(.38+i*.26),d=-2.25+j*.45;
      let edge=(r,l)=>[r.x-r.ty*l,r.y+r.tx*l,r.z+.014];
      zpoly([edge(a,d),edge(a,d+.45),edge(b,d+.45),edge(b,d)],(i+j)%2?'#252824':'#eeeae0')}

    if(contest){
      if(contest.strategy && contest.distance<M.L){
        const end=contest.distance;
        for(let j=0;j<10;j++)for(let i=0;i<2;i++){
          const a=M.road(end-.26+i*.26),b=M.road(end+i*.26),d=-2.25+j*.45;
          const edge=(r,l)=>[r.x-r.ty*l,r.y+r.tx*l,r.z+.019];
          zpoly([edge(a,d),edge(a,d+.45),edge(b,d+.45),edge(b,d)],(i+j)%2?'#252824':'#eeeae0');
        }
      }
      let rr=M.road(.4);
      for(let sig of [-1,1]){
        let edge=[rr.x-rr.ty*sig*2.42,rr.y+rr.tx*sig*2.42,rr.z],a=project(edge),b=project(add(edge,[0,0,1.7]));
        if(a&&b&&a[2]<45){
          line(g,a,b,'#30302e',Math.max(2,focal/a[2]*.08));
          for(let i=0;i<4;i++){
            let u=project(add(edge,[0,0,.22+i*.34]));
            if(u)circle(g,u[0],u[1],Math.max(1,focal/u[2]*.055),i%2?'#f4f0e7':'#ad1931')}}}}

    for(let p of dirt){
      let v=project(p);
      if(v&&v[2]<21&&v[0]>0&&v[0]<w&&v[1]>0&&v[1]<h){
        let size=Math.max(.65,Math.min(3.6,(.013+.018*p[3])*focal/v[2]));
        g.fillStyle=mud?(p[3]>.5?'#37291f55':'#99816c44'):gravelSurface?(p[3]>.5?'#5a585566':'#e5e1d888'):p[3]>.5?'#7f70594f':'#e4d2b66b';
        g.fillRect(v[0],v[1],size*1.5,size*.65)}}
    // Rocks and tufts are stationary world features, giving a clear sense of speed.
    let ob=(gravelSurface?objects.concat(extraGravel):objects).map(o=>({...o,p:project([o.x,o.y,o.z])})).filter(o=>o.p&&o.p[2]<50&&o.p[0]>-50&&o.p[0]<w+50&&o.p[1]>0&&o.p[1]<h+40).sort((a,b)=>b.p[2]-a.p[2]);
    for(let o of ob){
      let p=o.p,r=Math.max(1,o.r*focal/p[2]);
      if(o.rock){
        let rim=[],c=[o.x,o.y,o.z],peak=[o.x+o.r*.15,o.y-o.r*.12,o.z+o.h];
        for(let j=0;j<6;j++){
          let a=j*TAU/6+o.i*.72,rr=o.r*(.75+.30*noise(o.i*7+j));
          rim.push([o.x+rr*Math.cos(a),o.y+rr*Math.sin(a),o.z+.008])}
        let faces=[];
        for(let j=0;j<6;j++){
          let pts=[rim[j],rim[(j+1)%6],peak],v=pts.map(project);
          if(v.every(Boolean))faces.push({v,z:v.reduce((a,b)=>a+b[2],0)/3,col:['#66645f','#99958a','#c7c1b2','#aaa397','#79766d','#8e897f'][(j+o.i)%6]})}faces.sort((a,b)=>b.z-a.z).forEach(f=>path(g,f.v,f.col,'#6d675b55',.5))}else{
        line(g,[p[0],p[1]],[p[0]-r*.55,p[1]-r*1.8],'#7d8060',Math.max(1,r*.4));
        line(g,[p[0],p[1]],[p[0]+r*.65,p[1]-r*1.3],'#8e916b',Math.max(1,r*.4))}}
    // Vehicles share one camera and world. Lateral offsets are visual lanes only.
    function drawCar(q,lane=0){
      let road=M.road(q.s);
      road={...road,x:road.x-road.ty*lane,y:road.y+road.tx*lane};
      let moo=q.kind==='mechanical',player=q.livery==='player',frame=moo?'#232629':player?'#31587d':'#b51f32',highlight=moo?'#858785':player?'#7aa8c7':'#e06b71';

      // Vehicle local coordinates: x forward, y left, z up. Procedural reconstruction, CAD hardpoint-derived track only.
      const t=[road.tx,road.ty,0],l=[-road.ty,road.tx,0];
      let halfWB=P.wheelbase/2,basePitch=Math.atan(road.grade),dx=halfWB*Math.cos(basePitch);
      let zfl=M.wheelHeight(q.s+dx,1,P.track,surface),zfr=M.wheelHeight(q.s+dx,-1,P.track,surface),zrl=M.wheelHeight(q.s-dx,1,P.rearTrack,surface),zrr=M.wheelHeight(q.s-dx,-1,P.rearTrack,surface);
      let frontZ=(zfl+zfr)/2,rearZ=(zrl+zrr)/2,pitch=Math.atan2(frontZ-rearZ,2*dx)-M.clamp(q.a*.007,-.035,.035),roll=Math.atan2((zfl+zrl-zfr-zrr)/2,(P.track+P.rearTrack)/2)*.46,cz=(frontZ+rearZ)/2+P.radius/Math.cos(basePitch);

      function local(p,body=true){
        let [x,y,z]=p;
        if(body){
          let Y=y*Math.cos(roll)-z*Math.sin(roll),Z=y*Math.sin(roll)+z*Math.cos(roll);
          y=Y;
          z=Z;
          let X=x*Math.cos(pitch)-z*Math.sin(pitch);
          z=x*Math.sin(pitch)+z*Math.cos(pitch);
          x=X;
        }else{
          x*=Math.cos(basePitch)}
        return [road.x+t[0]*x+l[0]*y,road.y+t[1]*x+l[1]*y,cz+z]}

      let draw=[];
      function face(ps,col,stroke){
        let v=ps.map(project);
        if(v.some(p=>!p))return;
        draw.push({z:v.reduce((a,p)=>a+p[2],0)/v.length,fn:()=>path(g,v,col,stroke,.7)})}

      function tube(A,B,r,col,light){
        let a=project(A),b=project(B);
        if(!a||!b)return;
        let d=(a[2]+b[2])/2,ww=Math.max(.8,2*r*focal/d);
        draw.push({z:d,fn:()=>{
            line(g,a,b,'#262525',ww+1.4);
            line(g,a,b,col,ww);
            if(light)line(g,[a[0]-.25*ww,a[1]-.18*ww],[b[0]-.25*ww,b[1]-.18*ww],light,Math.max(.7,ww*.26))}})}

      function box(cx,cy,cz0,dx,dy,dz,colors){
        let ps=[];
        for(let i=0;i<8;i++)ps.push(local([cx+((i&1)?dx:-dx)/2,cy+((i&2)?dy:-dy)/2,cz0+((i&4)?dz:-dz)/2]));
        [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]].forEach((ids,i)=>face(ids.map(j=>ps[j]),colors[i%colors.length],'#383838'))}

      function wheel(x,y,sign,front){
        let s=q.s+x*Math.cos(basePitch),wh=M.wheelHeight(s,sign,front?P.track:P.rearTrack,surface),center=local([x,y,0],false);
        center[2]=wh+P.radius/Math.cos(basePitch);
        let angle=front?M.clamp(Math.atan(P.wheelbase*M.curvature(q.s)),-.42,.42):0,ax=add(mul(l,Math.cos(angle)),mul(t,-Math.sin(angle))),rad=add(mul([t[0]*Math.cos(basePitch),t[1]*Math.cos(basePitch),Math.sin(basePitch)],Math.cos(angle)),mul(l,Math.sin(angle))),r=.28,half=.105;
        let normal=norm(cross(rad,ax));
        ax=norm(cross(normal,rad));
        function p(a,yy,rr){
          return add(center,add(mul(ax,yy),add(mul(rad,rr*Math.cos(a)),mul(normal,rr*Math.sin(a)))))}
        let N=28;
        for(let i=0;i<N;i++){
          let a=i*TAU/N,b=(i+1)*TAU/N,rotation=q.wheelAngle;
          let c='#2b2b2b';
          let shade=29+Math.floor(12*(.5+.5*Math.sin(a)));
          c=`rgb(${shade},${shade},${shade})`;
          face([p(a,-half,r*.98),p(b,-half,r*.98),p(b,half,r*.98),p(a,half,r*.98)],c);
          for(let sig of [-1,1])face([p(a,sig*half,r*.98),p(b,sig*half,r*.98),p(b,sig*(half+.012),r*.52),p(a,sig*(half+.012),r*.52)],'#292929');
          let tt=a+rotation;
          face([p(tt,-half*.84,r*1.015),p(tt+.105,-half*.84,r*1.015),p(tt+.15,half*.84,r*1.015),p(tt+.045,half*.84,r*1.015)],i%2?'#3b3b39':'#42423d')}

        for(let sig of [-1,1]){
          let ps=[];
          for(let i=0;i<24;i++)ps.push(p(i*TAU/24,sig*(half+.014),r*.48));
          face(ps,'#a2a7a5','#333');
          for(let j=0;j<5;j++){
            let a=j*TAU/5+q.wheelAngle;
            tube(p(a,sig*(half+.022),r*.09),p(a,sig*(half+.022),r*.40),.012,'#e1e1dc')}
          let hub=[];
          for(let j=0;j<12;j++)hub.push(p(j*TAU/12,sig*(half+.027),.044));
          face(hub,'#545957')}
        // suspension links and spring/damper, wheel positions follow road height
        let hub=center,knuckleTop=add(hub,mul(normal,.115)),knuckleBottom=add(hub,mul(normal,-.09));
        tube(knuckleBottom,knuckleTop,.028,'#777c7a','#c5c8c2');
        let mountY=sign*.36;
        let lowA=local([x-.17,mountY,.015]),lowB=local([x+.17,mountY,.015]),upA=local([x-.14,mountY,.25]),upB=local([x+.14,mountY,.25]);
        if(front){
          for(let a of [lowA,lowB])tube(a,knuckleBottom,.018,'#515755','#a8aca7');
          for(let a of [upA,upB])tube(a,knuckleTop,.014,'#777e7a','#c1c5bf');
          let steeringIn=local([x-.17,mountY,.14]);
          tube(steeringIn,add(knuckleTop,mul(t,-.085)),.012,'#818985','#d5d8d0')}else{
          let fwd=local([x+.45,mountY,.055]),back=local([x-.08,mountY,.035]),outer=add(knuckleBottom,mul(t,.14));
          tube(fwd,outer,.025,'#515755','#a8aca7');
          tube(back,knuckleBottom,.025,'#515755','#a8aca7');
          tube(outer,knuckleBottom,.023,'#515755','#a8aca7');
          tube(upA,knuckleTop,.015,'#777e7a','#c1c5bf')}tube(local([x,0,.06]),hub,.019,'#59645d','#c6cbc3');
        tube(lowA,upA,.023,'#b51f32','#ed7275');
        tube(lowB,upB,.023,'#b51f32','#ed7275');
        tube(upA,upB,.022,'#b51f32','#ed7275');
        tube(lowA,lowB,.022,'#b51f32','#ed7275');
        let mountZ=front?.45:.49,anchor=local([x-.05,mountY,mountZ]);
        tube(anchor,upA,.025,'#b51f32','#ed7275');
        tube(anchor,upB,.025,'#b51f32','#ed7275');
        let a=anchor,b=add(mul(knuckleBottom,.74),mul(lowA,.26));
        tube(a,b,.022,'#b4b8b6','#f1f1ed');
        let dir=sub(b,a),n=norm(cross(dir,t)),m=norm(cross(dir,n));
        let prev;
        for(let k=0;k<=40;k++){
          let u=.12+.76*k/40,ang=k/40*TAU*6,pt=add(add(a,mul(dir,u)),add(mul(n,.036*Math.cos(ang)),mul(m,.036*Math.sin(ang))));
          if(prev)tube(prev,pt,.009,'#b51f32','#df6b67');
          prev=pt}tube(a,add(a,mul(dir,.25)),.035,'#606663','#c4c6bf');
        circleJoint(a);
        circleJoint(b);
        function circleJoint(v){
          let u=project(v);
          if(u)draw.push({z:u[2],fn:()=>circle(g,u[0],u[1],Math.max(1,.026*focal/u[2]),'#434a46','#bbb',.7)})}}
      // shadow follows pitch-independent wheel footprint
      let sh=[];
      for(let i=0;i<32;i++){
        let a=i*TAU/32,p=local([1.15*Math.cos(a),.8*Math.sin(a),0],false);
        p[2]=M.height(q.s+1.15*Math.cos(a)*Math.cos(basePitch))+.018;
        let pr=project(p);
        if(pr)sh.push(pr)}path(g,sh,'#51493b44');
      if(q.v>1.3){
        for(let k=0;k<12;k++){
          let age=((q.total*.65+k/12)%1),d=1.0+age*1.8,side=(noise(k+41)-.5)*1.5;
          let pp=local([-d,side,.04+age*.2],false);
          pp[2]=M.height(q.s-d)+.04+age*.28;
          let p=project(pp);
          if(p){
            let r=(.03+age*.14)*focal/p[2];
            circle(g,p[0],p[1],r,mud?`rgba(75,53,35,${.30*(1-age)*Math.min(1,q.v/4)*M.terrain(q.s,surface).wet})`:gravelSurface?`rgba(158,155,144,${.15*(1-age)*Math.min(1,q.v/4)})`:`rgba(176,151,114,${.11*(1-age)*Math.min(1,q.v/4)})`)}}}

      for(let x of [-P.wheelbase/2,P.wheelbase/2])for(let sig of [-1,1])wheel(x,sig*(x>0?P.track:P.rearTrack)/2,sig,x>0);

      const cage={};
      for(let sig of [-1,1]){
        let y=sig*.36;
        cage['a'+sig]=[1.08,y,.0];
        cage['b'+sig]=[.44,y,.08];
        cage['c'+sig]=[-.34,y,.02];
        cage['d'+sig]=[-1.04,y,.06];
        cage['e'+sig]=[.69,y,.38];
        cage['f'+sig]=[.13,y*.90,1.05];
        cage['g'+sig]=[-.43,y*.92,1.09];
        cage['h'+sig]=[-.97,y,.37];
        cage['i'+sig]=[.02,y,.47]}

      function ct(a,b){
        tube(local(cage[a]),local(cage[b]),.024,frame,highlight)}
      for(let sig of [-1,1])for(let [a,b] of [['a','b'],['b','c'],['c','d'],['a','e'],['e','f'],['f','g'],['g','h'],['h','d'],['g','c'],['e','i'],['i','g'],['b','i'],['i','c']])ct(a+sig,b+sig);
      for(let a of 'abcdefgh')ct(a+'-1',a+'1');
      ct('f-1','g1');
      ct('f1','g-1');

      box(.02,0,-.015,2.05,.68,.045,['#50534e','#777a73','#383a36']);
      for(let sig of [-1,1])face([[1.08,sig*.36,.02],[.44,sig*.36,.08],[.13,sig*.36,.35],[.65,sig*.36,.37]].map(v=>local(v)),moo?'#f4f1e6':player?'#31587d':sig<0?'#ae1f32':'#87172a',moo?'#373a36':'#752033');
      face([[1.08,-.36,.02],[1.08,.36,.02],[.69,.36,.38],[.69,-.36,.38]].map(v=>local(v)),moo?'#f4f1e6':player?'#31587d':'#c12839',moo?'#343434':'#781826');
      face([[-.42,-.35,.05],[-.42,.35,.05],[-.42,.32,.8],[-.42,-.32,.8]].map(v=>local(v)),'#b6b8b2','#555');
      box(-.78,0,.20,.48,.44,.38,['#343a36','#79817a','#626b64','#4b504d']);
      box(-.77,0,.42,.31,.28,.14,['#414842','#626a64','#4c554e']);
      for(let j=0;j<7;j++){
        let zz=.12+j*.042;
        box(-.78,0,zz,.49,.46,.012,['#3b423d','#929990','#5f685f']);
      }
      for(let sig of [-1,1]){
        tube(local([-.98,sig*.21,.025]),local([-.52,sig*.21,.025]),.025,'#343c35','#9caaa0');
        tube(local([-.78,sig*.22,.06]),local([-.78,sig*.36,.05]),.023,'#303a32','#8b978c');
      }box(-.81,0,.51,.25,.24,.07,['#282e29','#4e564f']);
      box(.05,0,.15,.48,.44,.16,['#292a28','#3b3c3a']);
      box(-.08,0,.39,.16,.43,.55,['#2b2b29','#3f403b']);
      box(.015,0,.46,.20,.30,.37,['#242b26','#4d554e','#343d35']);
      tube(local([.02,0,.60]),local([.04,0,.73]),.065,'#393e39','#6b736c');
      for(let sig of [-1,1]){
        let shoulder=local([.035,sig*.14,.59]),elbow=local([.19,sig*.18,.40]),hand=local([.41,sig*.075,.54]);
        tube(shoulder,elbow,.041,'#343b34','#5d675f');
        tube(elbow,hand,.035,'#3c453d','#68756a');
      }
      let helmet=local([.04,0,.79]);
      let hpr=project(helmet);
      if(hpr){
        let rr=.135*focal/hpr[2];
        draw.push({z:hpr[2],fn:()=>{
            circle(g,hpr[0],hpr[1],rr,'#e7e6df','#262626',1);
            path(g,[[hpr[0]-rr*.5,hpr[1]-rr*.1],[hpr[0]+rr*.8,hpr[1]-rr*.4],[hpr[0]+rr*.7,hpr[1]+rr*.2],[hpr[0]-rr*.35,hpr[1]+rr*.32]],'#24282a')}})}
      // Fitted side skins, with a deliberately stylized black/white Moodoo livery.
      for(let sig of [-1,1]){
        let yy=sig*.367, panel=[[-.39,yy,.045],[.47,yy,.08],[.69,yy,.38],[.18,yy,.47],[-.35,yy,.47]];
        face(panel.map(v=>local(v)),moo?'#f5f2e9':player?'#31587d':sig<0?'#a71930':'#8c1628','#242424');
        let yy2=yy+sig*.002;
        if(moo){
          for(let patch of [[[-.37,.08],[-.18,.07],[-.08,.18],[-.19,.29],[-.36,.26]],[[.35,.10],[.48,.11],[.64,.36],[.43,.36],[.31,.25]],[[-.23,.45],[-.08,.46],[.02,.32],[-.1,.27]]])face(patch.map(([x,z])=>local([x,yy2,z])),'#252729',null)}else{
          face([[-.37,yy2,.075],[.49,yy2,.105],[.39,yy2,.19],[-.36,yy2,.16]].map(v=>local(v)),'#272a2a',null);
          face([[-.31,yy2,.20],[.34,yy2,.22],[.28,yy2,.27],[-.31,yy2,.25]].map(v=>local(v)),'#f3f0e8',null)}
        let a=project(local([-.04,yy+sig*.006,.33]));
        if(a){
          let size=Math.max(9,Math.min(27,focal/a[2]*.082));
          draw.push({z:a[2]-.025,fn:()=>txt(g,moo?'MOODOO':player?'YOU':'DR27',a[0],a[1],size,true,'center',moo?'#111':'#fff')})}}
      // steering wheel and rear mechanical details
      let sw=local([.42,0,.54]);
      tube(local([.83,0,.17]),sw,.016,'#494c48','#aaa');
      let swp=project(sw);
      if(swp)draw.push({z:swp[2],fn:()=>circle(g,swp[0],swp[1],.095*focal/swp[2],null,'#262626',3)});
      draw.sort((a,b)=>b.z-a.z).forEach(x=>x.fn());

      if(contest)return;

      // Force vectors anchored to car and contact patch, not moving labels over the body.
      let gp=local([-.55,-.73,0],false),dp=local([.55,-.73,0],false);
      gp[2]=M.height(q.s-.55*Math.cos(basePitch))+.025;
      dp[2]=M.height(q.s+.55*Math.cos(basePitch))+.025;
      let grip=project(gp);
      if(grip){
        let len=Math.min(100,Math.abs(q.read.drive)/16),dir=project(dp);
        if(dir&&len>5){
          let v2=[dir[0]-grip[0],dir[1]-grip[1]],n=Math.hypot(...v2)||1;
          arrow(g,[grip[0],grip[1]+5],[grip[0]+v2[0]/n*len*Math.sign(q.read.drive),grip[1]+5+v2[1]/n*len*Math.sign(q.read.drive)],RED,3);
          let resistance=q.read.hill+q.read.roll+q.read.aero+q.read.brake,rl=Math.min(100,Math.abs(resistance)/16);
          if(rl>6){
            let px=dir[0],py=dir[1]+8;
            arrow(g,[px,py],[px-v2[0]/n*rl*Math.sign(resistance),py-v2[1]/n*rl*Math.sign(resistance)],INK,2.5)}}}

    }

    if(contest){
      const cars=contest.cars.map((v,i)=>({v,lane:i===0?-.98:.98})).sort((a,b)=>dot(sub([M.road(b.v.s).x,M.road(b.v.s).y,0],cam),forward)-dot(sub([M.road(a.v.s).x,M.road(a.v.s).y,0],cam),forward));
      for(let car of cars)drawCar(car.v,car.lane);
    }else drawCar(q);

  }

  function map(){
    const {g,w,h}=canvas($('map'));
    if(w<20||h<20)return;
    let minX=-18,maxX=68,minY=-2,maxY=37,sc=Math.min((w-18)/(maxX-minX),(h-19)/(maxY-minY)),ox=w/2-(minX+maxX)/2*sc,oy=h/2+(minY+maxY)/2*sc;
    const pr=(x,y)=>[ox+x*sc,oy-y*sc];
    g.beginPath();
    M.points.forEach((p,i)=>{
      let v=pr(p.x,p.y);
      i?g.lineTo(...v):g.moveTo(...v)});
    g.closePath();
    g.lineJoin='round';
    g.lineCap='round';
    g.lineWidth=Math.max(5,sc*4.5);
    g.strokeStyle='#d2c8b4';
    g.stroke();
    g.lineWidth=1;
    g.strokeStyle='#84775f';
    g.stroke();
    let sections=[[0,18,'#b51f32'],[18,53,'#977239'],[157,195,'#4c524c']];
    for(let [a,b,c] of sections){
      g.beginPath();
      for(let s=a;s<=b;s+=.5){
        let p=pr(...M.xy(s));
        s===a?g.moveTo(...p):g.lineTo(...p)}g.lineWidth=Math.max(3,sc*2);
      g.strokeStyle=c;
      g.stroke()}

    let p=pr(...M.xy(q.s)),r=M.road(q.s);
    circle(g,p[0],p[1],Math.max(5,sc*1.4),'#fff');
    circle(g,p[0],p[1],Math.max(3.6,sc*1.05),RED);
    let st=pr(...M.xy(0));
    line(g,[st[0],st[1]-5],[st[0],st[1]+5],INK,2);
  }
  // Orthographic assembly renderer. Separate fixed-label HTML layout; no text over moving parts.
  function assembly(id,W,H,fn){
    const {g,w,h}=canvas($(id));
    if(w<5||h<5)return;
    let k=Math.min(w/W,h/H);
    g.translate((w-W*k)/2,(h-H*k)/2);
    g.scale(k,k);
    fn(g)}

  function metal(g,x,y,r){
    let gr=g.createLinearGradient(x-r,y-r,x+r,y+r);
    gr.addColorStop(0,'#f2f2ed');
    gr.addColorStop(.26,'#b1b7b6');
    gr.addColorStop(.52,'#e1e3de');
    gr.addColorStop(.8,'#899392');
    gr.addColorStop(1,'#b9c1bd');
    return gr}

  function ring(g,pr,x,y,z,r,fill,stroke='#4b5554',n=64){
    let pts=Array.from({length:n},(_,i)=>{
      let a=i*TAU/n;
      return pr(x+r*Math.cos(a),y+r*Math.sin(a),z)});
    path(g,pts,fill,stroke,.8);
    return pts}

  function surface(g,pr,x,y,z1,r1,z2,r2,col){
    let n=56,faces=[];
    for(let i=0;i<n;i++){
      let a=i*TAU/n,b=(i+1)*TAU/n,pts=[[r1,a,z1],[r1,b,z1],[r2,b,z2],[r2,a,z2]].map(([r,t,z])=>pr(x+r*Math.cos(t),y+r*Math.sin(t),z));
      let light=.73+.25*Math.cos(a-.9);
      faces.push({pts,light,z:Math.sin(a)})}faces.sort((a,b)=>a.z-b.z);
    for(let f of faces){
      let v=Math.round(col*f.light);
      path(g,f.pts,`rgb(${v},${v+3},${v+1})`,null)}}

  // Side elevation: actuator thrust is to the right. The belt-facing
  // conical face extends farther toward the opposing sheave at the hub
  // than at the outer rim. Reserve clearance to both stationary supports.
  const actuatorOrigin=210, actuatorScale=2600;
  function actuatorSheaveProfile(travel){
    const x=actuatorOrigin+travel*actuatorScale, y=170;
    return [[x+102,y-80],[x+119,y-52],[x+119,y+52],[x+102,y+80]];
  }

  function machine(){
    const {g,w,h}=canvas($('machine'));
    if(w<10||h<10)return;
    const r=q.read,W=1740,H=342,k=Math.min(w/W,h/H);
    g.translate((w-W*k)/2,(h-H*k)/2);
    g.scale(k,k);
    const text=(s,x,y,size=23,bold=false,align='left',color=INK)=>txt(g,s,x,y,size,bold,align,color);

    const x1=585,x2=945,y=171,S=(x2-x1)/P.center,R1=r.r1*S,R2=r.r2*S,O1=.102*S,O2=.132*S;

    function steel(x,y,r){
      let v=g.createLinearGradient(x-r,y-r,x+r,y+r);
      v.addColorStop(0,'#f4f4f0');
      v.addColorStop(.26,'#b5bdbb');
      v.addColorStop(.48,'#e3e5e1');
      v.addColorStop(.73,'#919b98');
      v.addColorStop(1,'#d1d6d0');
      return v}

    function pulley(x,R,phase){
      g.save();
      g.globalAlpha=.18;
      circle(g,x+5,y+8,R+2,'#373b36');
      g.restore();
      circle(g,x,y,R+3,'#737e79','#252d29',1.6);
      circle(g,x,y,R,steel(x,y,R),'#424c46',1.2);
      for(let i=0;i<24;i++){
        let rad=R*(.28+.71*i/24);
        circle(g,x,y,rad,null,i%3===0?'#4c555326':'#ffffff32',.65)}
      for(let j=0;j<12;j++){
        let a=phase+j*TAU/12;
        line(g,[x+(R-9)*Math.cos(a),y+(R-9)*Math.sin(a)],[x+(R-3)*Math.cos(a),y+(R-3)*Math.sin(a)],'#4a5750',1.8)}circle(g,x,y,R*.27,'#909d97','#4d5750',1.2);
      circle(g,x,y,R*.22,steel(x,y,R*.25),'#45514a',1.2);
      for(let j=0;j<6;j++){
        let a=phase+j*TAU/6;
        circle(g,x+R*.165*Math.cos(a),y+R*.165*Math.sin(a),3.5,'#48524d','#e6e8e2',.8)}circle(g,x,y,R*.085,'#37423d','#222',1.4)}
    pulley(x1,O1,q.phase1);
    pulley(x2,O2,q.phase2);

    // Face-on belt-plane representation. Both full wraps are intentionally visible.
    const C=x2-x1,a=Math.asin((R2-R1)/C),u=-Math.sin(a),v=Math.cos(a),A=[x1+R1*u,y-R1*v],B=[x2+R2*u,y-R2*v],D=[x1+R1*u,y+R1*v],E=[x2+R2*u,y+R2*v],at=-Math.PI/2-a,ab=Math.PI/2+a,st=Math.hypot(B[0]-A[0],B[1]-A[1]),arc2=R2*(Math.PI+2*a),arc1=R1*(Math.PI-2*a),L=2*st+arc1+arc2;

    function pt(s){
      s=(s%L+L)%L;
      if(s<st)return [M.lerp(A[0],B[0],s/st),M.lerp(A[1],B[1],s/st)];
      s-=st;
      if(s<arc2){
        let t=at+s/R2;
        return [x2+R2*Math.cos(t),y+R2*Math.sin(t)]}s-=arc2;
      if(s<st)return [M.lerp(E[0],D[0],s/st),M.lerp(E[1],D[1],s/st)];
      s-=st;
      let t=ab+s/R1;
      return [x1+R1*Math.cos(t),y+R1*Math.sin(t)]}

    function beltPath(){
      g.beginPath();
      g.moveTo(...A);
      g.lineTo(...B);
      g.arc(x2,y,R2,at,ab);
      g.lineTo(...D);
      g.arc(x1,y,R1,ab,at+TAU);
      g.closePath()}
    beltPath();
    g.lineWidth=21;
    g.strokeStyle='#1d2420';
    g.lineJoin='round';
    g.stroke();
    beltPath();
    g.lineWidth=15;
    g.strokeStyle='#535b52';
    g.stroke();
    beltPath();
    g.lineWidth=1.4;
    g.strokeStyle='#a2aaa0';
    g.stroke();

    for(let s=0;s<L;s+=13){
      let p=pt(s+q.belt/P.beltLength*L),n=pt(s+q.belt/P.beltLength*L+1),dx=n[0]-p[0],dy=n[1]-p[1],len=Math.hypot(dx,dy)||1;
      line(g,[p[0]-dy/len*6,p[1]+dx/len*6],[p[0]+dy/len*6,p[1]-dx/len*6],'#b9beb2',1.5)}

    function radius(x,R,ang){
      let p=[x+R*Math.cos(ang),y+R*Math.sin(ang)],c=[x,y];
      arrow(g,c,p,'#252a27',1.7)}radius(x1,R1,-.65);
    radius(x2,R2,-2.43);

    // Labels are fixed outside the moving envelope and use reserved central negative space.
    let topT=r.top,bottomT=r.bottom;
    const mid=(x,z)=>[(x[0]+z[0])/2,(x[1]+z[1])/2];
    for(let [p0,p1,T,isTop] of [[A,B,topT,true],[D,E,bottomT,false]]){
      let p=mid(p0,p1),dx=p1[0]-p0[0],dy=p1[1]-p0[1],len=Math.hypot(dx,dy),U=[dx/len,dy/len],N=[-U[1],U[0]],offset=isTop?-19:19,b=[p[0]+N[0]*offset,p[1]+N[1]*offset],l=18+Math.min(38,T*.035),tight=T>=Math.max(topT,bottomT)-.01,col=tight?RED:INK;
      arrow(g,[b[0]-U[0]*4,b[1]-U[1]*4],[b[0]-U[0]*l,b[1]-U[1]*l],col,2.6);
      arrow(g,[b[0]+U[0]*4,b[1]+U[1]*4],[b[0]+U[0]*l,b[1]+U[1]*l],col,2.6);
    }

    // Actuator, drawn in side elevation to retain visibility of its screw and nut.
    const AY=170;
    function rect(x,y,w,h,fill,stroke='#3b4540'){
      g.fillStyle=fill;
      g.fillRect(x,y,w,h);
      if(stroke){
        g.strokeStyle=stroke;
        g.lineWidth=1.2;
        g.strokeRect(x,y,w,h)}}
    function cyl(x,cy,w,h){
      let gr=g.createLinearGradient(0,cy-h/2,0,cy+h/2);
      gr.addColorStop(0,'#6c7871');
      gr.addColorStop(.23,'#dfe3dd');
      gr.addColorStop(.49,'#acb6ae');
      gr.addColorStop(.76,'#87948a');
      gr.addColorStop(1,'#4f5b53');
      rect(x,cy-h/2,w,h,gr)}
    text('Electric actuator',12,31,25,true);
    text('Right-angle drive · Acme screw',12,58,20,false);

    rect(12,247,395,11,'#a9afa8');
    for(let x of [33,112,180,380])rect(x,213,13,34,'#67716a');
    // Perpendicular motor axis; bevel housing and supported coupling.
    let mx=82,my=116;
    let motorGrad=g.createLinearGradient(mx-35,0,mx+35,0);
    motorGrad.addColorStop(0,'#292f2d');
    motorGrad.addColorStop(.5,'#65706b');
    motorGrad.addColorStop(1,'#222a26');
    rect(mx-34,my-48,68,74,motorGrad);
    for(let j=0;j<9;j++)rect(mx-29+j*7,my-43,2,65,'#78847c',null);
    rect(mx-26,my+26,52,15,'#a5afa7');
    rect(mx-40,AY-26,80,58,steel(mx,AY,45));
    for(let dx of [-29,29])for(let dy of [-16,22])circle(g,mx+dx,AY+dy,4,'#444e48','#ddd',1);
    circle(g,mx,AY,17,'#76847b','#3f4b44',1.5);
    circle(g,mx,AY,8,'#303b34');
    cyl(122,AY,30,30);
    cyl(152,AY,32,35);
    for(let x of [157,174])rect(x,AY-17,5,34,'#414b45');
    rect(185,AY-50,12,100,'#8d9790');
    rect(386,AY-50,12,100,'#8d9790');
    for(let yy of [AY-37,AY+37])cyl(197,yy,189,7);
    cyl(197,AY,189,15);
    let lead=P.screwLead*1000*2.6,ph=(r.travel/P.screwLead)%1;
    g.save();
    g.beginPath();
    g.rect(197,AY-7.5,189,15);
    g.clip();
    for(let j=-1;j<25;j++){
      let x=197+j*lead+ph*lead;
      line(g,[x,AY-7],[x+lead*.7,AY+7],'#38443c',2)}g.restore();
    let base=actuatorOrigin,px=base+r.travel*actuatorScale,tgt=base+r.travelTarget*actuatorScale;
    rect(px-10,AY-40,25,80,'#a78248');
    cyl(px+15,AY,65,23);
    cyl(px+80,AY,12,60);
    rect(px+92,AY-52,10,104,'#aeb8ad');
    path(g,actuatorSheaveProfile(r.travel),steel(px+108,AY,38),'#45514a',1.2);

    let end=base+M.stroke*actuatorScale;
    line(g,[base,92],[end,92],INK,1.2);
    for(let x of [base,end])line(g,[x,85],[x,100],INK,1.2);
    line(g,[tgt,82],[tgt,103],INK,2);
    circle(g,px,92,5,RED);
    g.setLineDash([4,4]);
    line(g,[px,98],[px,AY-43],RED,1.2);
    g.setLineDash([]);
    text('Movable sheave',395,290,22,true,'right');
    text('Actuator side view',12,290,20,false);
    // View link, not an invented mechanical joint.
    line(g,[405,290],[444,290],'#62685f',1.2);
    line(g,[444,290],[x1-O1-7,y+O1*.55],'#62685f',1.2);

    // Exposed representative gear train: two illustrative 3:1 stages, not installed tooth counts or dimensions.
    const gx=1164,gy=38,mod=3.6,pr=(x,y,z)=>[gx+x+z*.53,gy+y*.74+z*.40];

    const p1=14,g1=42,p2=16,g2=48,a0=36,b0=a0+(p1+g1)*mod/2,c0=b0+(p2+g2)*mod/2,cy=105,z1=28,z2=119;

    for(let z of [-10,155]){
      let corners=[[a0-25,cy+108],[c0+29,cy+108],[c0+29,cy+122],[a0-25,cy+122]].map(([x,y])=>pr(x,y,z));
      path(g,corners,'#89978d','#526057',1.2);
      for(let x of [a0,b0,c0]){
        let top=pr(x,cy+14,z),bottom=pr(x,cy+108,z);
        line(g,bottom,top,'#7f8e84',15);
        line(g,bottom,top,'#bac4bb',7);
      }}

    function shaft(x){
      let p=pr(x,cy,-13),e=pr(x,cy,164);
      line(g,p,e,'#414b44',15);
      line(g,p,e,'#bec8bf',7);
      for(let z of [-10,155]){
        ring(g,pr,x,cy,z,17,'#8f9b91');
        ring(g,pr,x,cy,z,11,'#525d54');
        ring(g,pr,x,cy,z,6,'#c1c8be')}}

    for(let x of [a0,b0,c0])shaft(x);

    function teeth(x,z,n,phase){
      let pitch=n*mod/2,root=pitch-1.15*mod,tip=pitch+mod;
      const poly=z0=>Array.from({length:n},(_,i)=>[[-.5,root],[-.28,root],[-.20,tip],[.20,tip],[.28,root],[.5,root]].map(([f,r])=>{
        let a=phase+(i+f)*TAU/n;
        return pr(x+r*Math.cos(a),cy+r*Math.sin(a),z0)})).flat();
      let front=poly(z+10),back=poly(z-10);
      path(g,back,'#77827b','#505952',.7);
      for(let i=0;i<front.length;i++){
        let j=(i+1)%front.length;
        path(g,[back[i],back[j],front[j],front[i]],i%6===2?'#68756c':'#8b978e',null)}
      let c=pr(x,cy,z+10);
      path(g,front,steel(...c,pitch),'#333d36',.8);
      ring(g,pr,x,cy,z+10,pitch*.69,'#c0c9bf');
      ring(g,pr,x,cy,z+10,Math.max(8,pitch*.19),'#535e56');
      if(n>30)for(let i=0;i<6;i++){
        let a=phase+i*TAU/6;
        ring(g,pr,x+pitch*.44*Math.cos(a),cy+pitch*.44*Math.sin(a),z+11,pitch*.095,'#68756c')}}

    for(let [x,n,z,phase] of [[a0,p1,z1,q.phase2],[b0,g1,z1,q.counterPhase+Math.PI-Math.PI/g1],[b0,p2,z2,q.counterPhase],[c0,g2,z2,q.outputPhase+Math.PI-Math.PI/g2]])teeth(x,z,n,phase);

    for(let x of [a0,b0,c0]){
      ring(g,pr,x,cy,155,17,'#8f9b91');
      ring(g,pr,x,cy,155,11,'#525d54');
      ring(g,pr,x,cy,164,6,'#c1c8be')}
    text('Final reduction',gx,30,27,true);
    text('Input',gx+18,287,23,true);
    text(`${Math.round(r.secondary)} rpm`,gx+18,315,24,false);
    text('Output',gx+440,287,23,true,'right');
    text(`${Math.round(r.secondary/P.gear)} rpm`,gx+440,315,24,false,'right');

  }

  function read(){
    let r=q.read;
    const val=(id,v)=>$(id).textContent=v;
    val('speed',Math.round(q.v*2.23694));
    val('lap',String(q.lap).padStart(2,'0'));
    val('sector',M.sector(q.s));
    val('hillLabel',r.hill<-.5?'Gravity assist':'Grade resistance');
    val('tractionLabel',r.drive<-.5?'Engine braking':'Tire traction');
    val('slope',(Math.atan(r.grade)*180/Math.PI).toFixed(0)+'°');
    val('acceleration',(q.a/9.80665).toFixed(2));
    val('roadNote',q.brake>.06?'Braking':q.throttle>.9?'Full throttle':`Throttle ${Math.round(q.throttle*100)}%`);
    val('ratioMain',q.R.toFixed(2)+' : 1');
    val('shift',Math.abs(r.travelSpeed)<.0004?'Holding ratio':r.travelSpeed>0?'Upshifting':'Downshifting');
    val('engineRPM',Math.round(r.rpm));
    val('targetRPM',Math.round(r.rpmTarget));
    val('travel',(r.travel*1000).toFixed(1)+' mm');
    val('travelTarget',(r.travelTarget*1000).toFixed(1)+' mm');
    val('travelSpeed',(r.travelSpeed*1000).toFixed(1)+' mm/s');
    val('primaryRPM',Math.round(r.primary)+' rpm');
    val('secondaryRPM',Math.round(r.secondary)+' rpm');
    val('primaryDetails','r = '+Math.round(r.r1*1000)+' mm · '+r.T.toFixed(1)+' N·m');
    val('secondaryDetails','r = '+Math.round(r.r2*1000)+' mm · '+r.Tsecondary.toFixed(1)+' N·m');
    val('beltSpeed',r.beltSpeed.toFixed(1)+' m/s');
    val('beltDiff',Math.round(Math.abs(r.diff))+' N');
    val('wheelPower',(r.drive*q.v/1000).toFixed(1)+' kW');
    val('wheelTorque',Math.round(r.Twheel)+' N·m');
    val('tractiveTorque',Math.round(r.tractiveTorque)+' N·m');
    val('engineTorque',r.Te.toFixed(1)+' N·m');
    val('enginePower',(r.outputPower/1000).toFixed(1)+' kW');
    val('front',Math.round(r.front)+' N');
    val('rear',Math.round(r.rear)+' N');
    for(let [id,v] of [['traction',r.drive],['hill',r.hill],['air',r.aero],['rolling',r.roll],['brake',r.brake]])val(id,Math.round(Math.abs(v))+' N')}

  let race=null,runNumber=0;
  const strategyUI=()=>Boolean($('strategyPanel'));
  const labels=z=>z.strategy?['YOU',z.opponent?'CHAMPION':'DR27']:['DR27','MOODOO'];
  function updateMode(){
    if(!strategyUI())return;
    const strategy=Boolean(race?.strategy),ready=Boolean(race?.ready);
    $('race').classList.toggle('strategy-ready',ready);
    $('race').classList.toggle('strategy-race',strategy);
    $('strategyPanel').hidden=!ready;
    $('raceTitle').textContent=strategy?(race?.opponent?'YOU / CHAMPION':'YOU / DR27'):'DR27 / MOODOO';
    $('raceSubtitle').textContent=strategy?'Race 1 · Same car, different strategy':'Race 2 · Electronic vs. mechanical CVT';
    $('teamName0').textContent=strategy?'YOU':'DR27';
    $('teamName1').textContent=strategy?(race?.opponent?'CHAMPION':'DR27'):'MOODOO';
    $('teamType0').textContent=strategy?'Your eCVT strategy':'Electronic CVT';
    $('teamType1').textContent=strategy?(race?.opponent?'Saved strategy':'Reference eCVT'):'Mechanical CVT';
    $('raceSwitch').textContent=strategy?'Race 2':'Race 1';
    $('raceFast').hidden=!strategy||ready;
    $('raceInstant').hidden=!strategy||ready;
    $('raceFast').textContent='4× speed';
    $('strategyResult').hidden=true;
  }
  function showRace(cars,condition,options={}){
    for(const c of cars) M.state(c,.001);
    race={cars,condition,clock:options.strategy?0:-3,finish:[null,null],
      hist:[[[0,0]],[[0,0]]],resultClock:0,replay:[],frameCount:0,
      distance:options.distance||M.L,strategy:!!options.strategy,ready:!!options.ready,
      course:options.course,surface:options.surface,speed:1,reported:false};
    $('race').hidden=false;
    $('exhibit').style.visibility='hidden';
    $('raceFinish').hidden=true;
    cameraAngle=M.road(0).heading;
    updateMode();
  }
  function startRace(){
    const condition=[1,.96,1.04][runNumber++%3];
    const cars=[M.init('electronic',condition),M.init('mechanical',condition)];
    cars[0].tune={rpm:3000};
    cars[1].tune={mass:.72,spring:79.89,helix:40};
    showRace(cars,condition);
  }
  function startStrategy(settings,course,surface,ready=false,opponent=null){
    const S=window.StrategyRace,condition=S.SURFACES[surface];
    const cars=S.createCars(S.normalize(settings),condition,surface,opponent);
    showRace(cars,condition,{strategy:true,ready,course,surface,distance:S.COURSES[course].distance});
    race.opponent=opponent;
    updateMode();
  }
  function endRace(){
    race=null;
    $('race').hidden=true;
    $('exhibit').style.visibility='';
    cameraAngle=M.road(q.s).heading;
    updateMode();
  }
  $('raceButton').addEventListener('click',startRace);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&race)endRace()});
  function complete(z){return z.finish.every(v=>v!==null)||z.clock>=65}
  function advanceRace(dt){
    if(!race||race.ready)return;
    const z=race;
    if(z.clock<0){z.clock+=dt;return}
    if(complete(z)){
      if(!z.strategy){z.resultClock+=dt;if(z.resultClock>=10)endRace()}
      return;
    }
    z.clock+=dt;
    for(let i=0;i<2;i++){
      if(z.finish[i]!==null)continue;
      let c=z.cars[i],old=c.total;
      M.state(c,dt);
      if(c.total>=z.distance){
        z.finish[i]=c.t-dt+(z.distance-old)/(c.total-old)*dt;
        c.s=z.distance-.001;
        c.total=z.distance;
        z.hist[i].push([z.distance,z.finish[i]]);
      }else if(Math.floor(c.t*20)!==Math.floor((c.t-dt)*20))z.hist[i].push([c.total,c.t]);
    }
    if(!z.strategy&&(Math.floor(z.clock*30)!==Math.floor((z.clock-dt)*30)||complete(z))){
      z.replay.push({clock:z.clock,cars:z.cars.map(c=>({...c,read:{...c.read}}))});
      if(z.replay.length>150)z.replay.shift();
    }
  }
  function instant(){
    if(!race||!race.strategy||race.ready)return;
    const z=race;
    // The exact same fixed-step integration as the live race; no timing shortcut.
    while(!complete(z))advanceRace(.001);
    drawRace(.016);
  }
  if(strategyUI()){
    window.ExhibitRace={startStrategy,startRace,endRace,instant,
      speed:()=>{if(race&&race.strategy&&!race.ready){
        race.speed=race.speed===1?4:1;
        $('raceFast').textContent=race.speed===1?'4× speed':'1× speed';
      }},
      mode:()=>race?.strategy?'strategy':race?'mechanical':'drivetrain'};
  }
  function crossing(hist,d){
    for(let i=1;i<hist.length;i++)if(hist[i][0]>=d){
      let a=hist[i-1],b=hist[i];
      return M.lerp(a[1],b[1],(d-a[0])/Math.max(.00001,b[0]-a[0]))}
    return hist.at(-1)[1]}

  function drawRace(dt){
    if(!race)return;
    let z=race,ended=complete(z),replaying=!z.strategy&&ended&&z.resultClock>=4&&z.replay.length>0,frame=replaying?z.replay[Math.min(z.replay.length-1,Math.floor((z.resultClock-4)*z.replay.length/6))]:null,cars=frame?frame.cars:z.cars,a=cars[0],b=cars[1],leader=ended&&!replaying&&z.finish.every(v=>v!==null)?(z.finish[0]<=z.finish[1]?0:1):a.total>=b.total?0:1,center={...cars[leader],s:M.wrap(Math.min(z.distance-.001,(a.total+b.total)/2)),total:(a.total+b.total)/2};
    view(center,dt,{...z,cars});
    $('replayFlag').hidden=!replaying;
    const fm=t=>t==null?'—':t.toFixed(2)+' s';
    $('raceClock').textContent=Math.max(0,frame?frame.clock:z.clock).toFixed(1);
    $('raceSector').textContent=z.ready?'Starting grid':ended&&!replaying?'Finish':M.sector(center.s);
    let gates=z.strategy?[18,36,54,157,z.distance]:[54,157,M.L];
    let gate=gates.filter((v,i,arr)=>v<=z.distance&&arr.indexOf(v)===i&&Math.min(a.total,b.total)>=v).sort((a,b)=>a-b).at(-1);
    $('raceSplit').hidden=gate===undefined||z.clock<0||ended&&!replaying;
    if(gate!==undefined){
      let x=crossing(z.hist[0],gate),y=crossing(z.hist[1],gate);
      $('raceSplit').textContent=(z.strategy?Math.round(gate)+' m':'Split '+(gate===54?'1':gate===157?'2':'3'))+' · '+labels(z)[x<=y?0:1]+' −'+Math.abs(x-y).toFixed(2)+' s';
    }$('raceCondition').textContent=z.strategy?M.terrainNames[z.surface]:z.condition<1?'Loose surface':z.condition>1?'Firm surface':'Dry surface';
    $('raceGap').textContent=z.ready||z.clock<0?'—':(ended&&!replaying&&z.finish.every(v=>v!==null)?Math.abs(z.finish[0]-z.finish[1]):Math.max(0,cars[1-leader].t-crossing(z.hist[leader],cars[1-leader].total))).toFixed(2)+' s';
    for(let i=0;i<2;i++){
      let c=cars[i];
      $('rSpeed'+i).textContent=Math.round(c.v*2.23694);
      $('rRatio'+i).textContent=c.R.toFixed(2);
      $('rRPM'+i).textContent=Math.round(c.read.rpm);
      $('rPos'+i).textContent=leader===i?'01':'02';
      $('rProgress'+i).style.width=Math.min(100,c.total/z.distance*100)+'%';
      $('rTime'+i).textContent=!replaying&&z.finish[i]!==null?fm(z.finish[i]):Math.round(c.total)+' m';
    }
    $('countdown').hidden=z.strategy||z.clock>=.7;
    $('countdown').textContent=z.clock<0?String(Math.ceil(-z.clock)):'GO';
    $('raceFinish').hidden=!ended||replaying;
    if(ended){
      let winner=z.finish[0]===null?1:z.finish[1]===null?0:z.finish[0]<=z.finish[1]?0:1;
      $('winner').textContent=z.finish.every(v=>v===null)?'No finish':z.finish.every(v=>v!==null)&&Math.abs(z.finish[0]-z.finish[1])<.005?'Photo finish':labels(z)[winner]+' wins';
      $('finishTimes').textContent=labels(z)[0]+'  '+fm(z.finish[0])+'   /   '+labels(z)[1]+'  '+fm(z.finish[1]);
      $('returnIn').textContent=z.strategy?'Same vehicle and course; compare your time against the reference.':'Finish replay follows';
      if(z.strategy&&strategyUI()){
        $('raceFast').hidden=true;
        $('raceInstant').hidden=true;
        $('strategyResult').hidden=false;
        if(!z.reported){
          z.reported=true;
          const gates=[0,18,36,54,157,z.distance].filter((v,i,a)=>v<=z.distance&&a.indexOf(v)===i).sort((a,b)=>a-b);
          const splits=[];
          for(let i=1;i<gates.length;i++){
            const start=gates[i-1],end=gates[i];
            if(!z.cars.every(c=>c.total>=end))continue;
            const a=crossing(z.hist[0],end)-crossing(z.hist[0],start);
            const b=crossing(z.hist[1],end)-crossing(z.hist[1],start);
            splits.push({start,end,delta:a-b});
          }
          window.dispatchEvent(new CustomEvent('strategy-finish',{detail:{course:z.course,surface:z.surface,finish:[...z.finish],splits,opponent:!!z.opponent}}));
        }
      }
    }

    let {g,w,h}=canvas($('raceMap')),sc=Math.min((w-24)/86,(h-14)/39),ox=w/2-25*sc,oy=h/2+17*sc,pr=(x,y)=>[ox+x*sc,oy-y*sc];
    g.beginPath();
    M.points.forEach((p,i)=>{
      let v=pr(p.x,p.y);
      i?g.lineTo(...v):g.moveTo(...v)});
    g.closePath();
    g.strokeStyle='#a8a9a4';
    g.lineWidth=5;
    g.stroke();
    for(let i of [0,1]){
      let v=pr(...M.xy(cars[i].s));
      circle(g,v[0],v[1]+(i?4:-4),5,z.strategy?(i?RED:'#6fa6d0'):(i?'#f5f1e8':RED),'#101010',1.2)}}

  let last=performance.now(),accum=0;
  function tick(now){
    let dt=Math.max(0,(now-last)/1000);
    last=now;
    accum+=Math.min(dt,.25)*(race?.speed||1);
    let steps=0;
    while(accum>=.001&&steps<1000){
      if(race)advanceRace(.001);
      else M.state(q,.001);
      accum-=.001;
      steps++}
    if(race)drawRace(Math.min(dt,.1));
    else{
      view(q,Math.min(dt,.1));
      map();
      machine();
      if(now-displayTime>150){
        read();
        displayTime=now}}requestAnimationFrame(tick)}
  // Test-only interface; not a user control. The exhibit itself has no interaction.
  if(location.hash==='#test')window.__DR27={race:()=>race,startRace,endRace,actuatorSheaveProfile,advanceRace:s=>{
      for(let i=0;i<Math.round(s*1000);i++)advanceRace(.001);
      return race},drawRace:()=>drawRace(.016),state:()=>q,advance:s=>{
      for(let i=0;i<Math.round(s*1000);i++)M.state(q,.001);
      return q},draw:()=>{
      view(q,.016);
      map();
      machine();
      read()}};
  requestAnimationFrame(tick);

})();
