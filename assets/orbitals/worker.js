/* Normalized hydrogen functions and geometry. No browser or network dependency. */
(function(root){
'use strict';
const PI=Math.PI, TAU=2*PI, factorial=[1];
for(let i=1;i<=24;i++)factorial[i]=factorial[i-1]*i;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function laguerre(k,a,x){let p=1,q=1+a-x;if(!k)return p;for(let j=1;j<k;j++){const t=((2*j+1+a-x)*q-(j+a)*p)/(j+1);p=q;q=t;}return q;}
function legendre(l,m,x){let p=1,s=Math.sqrt(Math.max(0,1-x*x));for(let j=1;j<=m;j++)p*=-(2*j-1)*s;if(l===m)return p;let q=x*(2*m+1)*p;for(let j=m+2;j<=l;j++){const t=((2*j-1)*x*q-(j+m-1)*p)/(j-m);p=q;q=t;}return q;}
function radial(n,l){const k=n-l-1,c=Math.sqrt((2/n)**3*factorial[k]/(2*n*factorial[n+l]));return r=>{const x=2*r/n;return c*Math.exp(-x/2)*x**l*laguerre(k,2*l+1,x);};}
function angularBase(l,m,u){m=Math.abs(m);return Math.sqrt((2*l+1)/(4*PI)*factorial[l-m]/factorial[l+m])*legendre(l,m,clamp(u,-1,1));}
function angular(l,d,theta,phi){
 const m=Math.abs(d.m),b=angularBase(l,m,Math.cos(theta));
 if(d.kind==='complex')return {density:b*b,sign:Math.sign(b)*(d.m<0?(-1)**m:1)};
 const a=m?Math.SQRT2*(-1)**m*b*(d.kind==='sin'?Math.sin(m*phi):Math.cos(m*phi)):b;
 return {density:a*a,sign:Math.sign(a)};
}
function descriptors(l,basis){
 if(basis==='complex')return Array.from({length:2*l+1},(_,i)=>({key:'m'+(i-l),m:i-l,kind:'complex',label:'m = '+(i-l)}));
 const names=l===1?['p_z','p_x','p_y']:l===2?['d_z²','d_xz','d_yz','d_x²−y²','d_xy']:null;
 const a=[{key:'real0',m:0,kind:'cos',label:names?names[0]:'m = 0 (real)'}];
 for(let m=1;m<=l;m++)for(const kind of ['cos','sin'])a.push({key:kind+m,m,kind,label:names?names[a.length]:(kind==='cos'?'cos':'sin')+'('+m+'φ), |m| = '+m});
 if(l===0)a[0].label='s';return a;
}
function gaussLegendre(n){
 const out=[];for(let i=0;i<n;i++){let z=Math.cos(PI*(i+.75)/(n+.5)),p=0,pp=0;for(let it=0;it<20;it++){let a=1,b=0;for(let j=1;j<=n;j++){const c=b;b=a;a=((2*j-1)*z*b-(j-1)*c)/j;}p=a;pp=n*(z*p-b)/(z*z-1);const t=z-p/pp;if(Math.abs(t-z)<1e-15){z=t;break;}z=t;}out.push([z,2/((1-z*z)*pp*pp)]);}return out;
}
function bisect(f,a,b){let fa=f(a);for(let k=0;k<52;k++){const c=(a+b)/2,fc=f(c);if(fa*fc<=0)b=c;else{a=c;fa=fc;}}return (a+b)/2;}
function goldenMax(f,a,b){const g=(Math.sqrt(5)-1)/2;let c=b-g*(b-a),d=a+g*(b-a),fc=f(c),fd=f(d);for(let k=0;k<80;k++){if(fc>fd){b=d;d=c;fd=fc;c=b-g*(b-a);fc=f(c);}else{a=c;c=d;fc=fd;d=a+g*(b-a);fd=f(d);}}return (a+b)/2;}
function interpolate(xs,ys,x){let a=0,b=xs.length-1;if(x<=xs[a])return ys[a];if(x>=xs[b])return ys[b];while(b-a>1){const c=(a+b)>>1;if(xs[c]<x)a=c;else b=c;}const t=(x-xs[a])/(xs[b]-xs[a]);return ys[a]+t*(ys[b]-ys[a]);}
function nice(x){const p=10**Math.floor(Math.log10(x)),f=x/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p;}
function buildOrbital(n,l){
 if(!Number.isInteger(n)||n<1||n>8||!Number.isInteger(l)||l<0||l>=n)throw Error('Invalid quantum numbers');
 const R=radial(n,l),limit=5*n*n+20,N=16384,h=limit/N,cdf=new Float64Array(N+1);let prev=0;
 const nodes=[];let lastR=R(0),lastX=0;
 for(let i=1;i<=N;i++){const r=i*h,v=R(r),p=r*r*v*v;cdf[i]=cdf[i-1]+(prev+p)*h/2;prev=p;if(lastR*v<0)nodes.push(bisect(R,lastX,r));if(v!==0){lastR=v;lastX=r;}}
 const probability=r=>{if(r<=0)return 0;if(r>=limit)return cdf[N];const j=r/h,i=Math.floor(j);return cdf[i]+(cdf[i+1]-cdf[i])*(j-i);};
 let i=0;while(i<N&&cdf[i]<.9995)i++;const rPlot=nice(Math.max(h,i*h)/5)*Math.ceil(Math.max(h,i*h)/nice(Math.max(h,i*h)/5));
 const end=Math.min(limit,rPlot*1.4),bounds=[0,...nodes,end],lobes=[];let maxR=0;
 for(let j=0;j<bounds.length-1;j++){
  const lo=bounds[j],hi=bounds[j+1];let peak=goldenMax(r=>Math.abs(R(r)),lo,hi);
  if(lo===0&&Math.abs(R(0))>Math.abs(R(peak)))peak=0;
  const height=Math.abs(R(peak));maxR=Math.max(maxR,height);
  // Inverse amplitudes use dense monotone radial branches, not a 3D histogram.
  const M=768,leftA=[],leftR=[],rightA=[],rightR=[];
  if(peak>lo)for(let k=0;k<=M;k++){const r=lo+(peak-lo)*k/M;leftA.push(Math.abs(R(r)));leftR.push(r);}
  for(let k=M;k>=0;k--){const r=peak+(hi-peak)*k/M;rightA.push(Math.abs(R(r)));rightR.push(r);}
  const interval=a=>a>=height?null:[peak===0?0:interpolate(leftA,leftR,a),interpolate(rightA,rightR,a)];
  lobes.push({lo,hi,peak,height,interval});
 }
 return {n,l,R,nodes,rPlot,limit,end,maxR,lobes,probability};
}
function prepareDensity(orb,d,nu=112,nphi=72){
 const angles=[],m=Math.abs(d.m),real=d.kind!=='complex'&&m>0;
 for(const [u,w] of gaussLegendre(nu)){
  const b=angularBase(orb.l,m,u),base=b*b;
  if(real)for(let j=0;j<nphi;j++){const a=2*base*Math.cos(TAU*(j+.5)/nphi)**2;angles.push([a,w*TAU/nphi]);}
  else angles.push([base,w*TAU]);
 }
 const maxDensity=orb.maxR**2*(2*orb.l+1)/(4*PI);
 const above=q=>{let sum=0;for(const [a,w] of angles){if(a<=0)continue;const target=Math.sqrt(q/a);let mass=0;for(const lobe of orb.lobes){const p=lobe.interval(target);if(p)mass+=orb.probability(p[1])-orb.probability(p[0]);}sum+=a*w*mass;}return sum;};
 const level=P=>{let a=0,b=maxDensity;for(let k=0;k<38;k++){const q=(a+b)/2;if(above(q)>P)a=q;else b=q;}const q=(a+b)/2;return {q,probability:above(q)};};
 let peakAngular=0,peakIndex=0;const steps=2048;for(let i=0;i<=steps;i++){const u=-1+2*i/steps,v=angularBase(orb.l,m,u)**2*(real?2:1);if(v>peakAngular){peakAngular=v;peakIndex=i;}}
 const peakU=goldenMax(u=>angularBase(orb.l,m,u)**2*(real?2:1),Math.max(-1,-1+2*(peakIndex-1)/steps),Math.min(1,-1+2*(peakIndex+1)/steps));peakAngular=Math.max(peakAngular,angularBase(orb.l,m,peakU)**2*(real?2:1));
 return {above,level,maxDensity,peak:orb.maxR**2*peakAngular};
}
function normalize(v){const r=Math.hypot(...v);return r>1e-20?v.map(x=>x/r):[0,0,1];}
function direction(t,p){return [Math.sin(t)*Math.cos(p),Math.sin(t)*Math.sin(p),Math.cos(t)];}
function densityNormal(orb,d,r,t,p){
 const e=1e-4,hr=Math.max(1e-5,r*1e-4),a=angular(orb.l,d,t,p).density,R=orb.R(r),lo=Math.max(0,r-hr);
 const dr=2*R*(orb.R(r+hr)-orb.R(lo))/(r+hr-lo)*a;
 const dt=R*R*(angular(orb.l,d,t+e,p).density-angular(orb.l,d,t-e,p).density)/(2*e*Math.max(r,1e-8));
 const dp=R*R*(angular(orb.l,d,t,p+e).density-angular(orb.l,d,t,p-e).density)/(2*e*Math.max(r*Math.sin(t),1e-8));
 const st=Math.sin(t),ct=Math.cos(t),sp=Math.sin(p),cp=Math.cos(p);
 return normalize([-(dr*st*cp+dt*ct*cp-dp*sp),-(dr*st*sp+dt*ct*sp+dp*cp),-(dr*ct-dt*st)]);
}
function meshBuilder(){const values=[];return {triangle(a,b,c){
 const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-14)return;
 values.push(...a,...b,...c);
 },finish(){return new Float32Array(values);}};}
function buildIso(orb,d,q){
 const nt=orb.l===0?32:48+6*orb.l,np=orb.l===0?64:72+12*Math.abs(d.m),grid=[];
 for(let j=0;j<=nt;j++)for(let k=0;k<=np;k++){const t=PI*j/nt,p=TAU*k/np,a=angular(orb.l,d,t,p);grid.push({id:grid.length,t,p,a:Math.sqrt(a.density)});}
 const mesh=meshBuilder();let rSurf=0;
 for(const lobe of orb.lobes){
  const critical=Math.sqrt(q)/lobe.height;if(!(critical>0))continue;
  const boundary=new Map(),lifted=new Map();
  const edge=(a,b)=>{const key=Math.min(a.id,b.id)+':'+Math.max(a.id,b.id);if(boundary.has(key))return boundary.get(key);let lo=0,hi=1,fa=a.a-critical;
   for(let k=0;k<26;k++){const f=(lo+hi)/2,t=a.t+(b.t-a.t)*f,p=a.p+(b.p-a.p)*f,g=Math.sqrt(angular(orb.l,d,t,p).density)-critical;if(fa*g<=0)hi=f;else{lo=f;fa=g;}}
   const f=(lo+hi)/2,v={id:'e'+key,t:a.t+(b.t-a.t)*f,p:a.p+(b.p-a.p)*f,a:critical,boundary:true};boundary.set(key,v);return v;
  };
  const lift=v=>{if(lifted.has(v.id))return lifted.get(v.id);const a=angular(orb.l,d,v.t,v.p),interval=v.boundary?[lobe.peak,lobe.peak]:lobe.interval(Math.sqrt(q)/Math.max(v.a,1e-30));
   if(!interval)return null;
   const dir=direction(v.t,v.p),vertices=interval.map(r=>{rSurf=Math.max(rSurf,r);const n=densityNormal(orb,d,r,v.t,v.p),sign=Math.sign(orb.R(r))*a.sign;return [...dir.map(x=>x*r),...n,sign,1];});lifted.set(v.id,vertices);return vertices;
  };
  const triangle=(a,b,c)=>{
   let input=[a,b,c],polygon=[];
   for(let i=0;i<3;i++){const v=input[i],z=input[(i+1)%3],iv=v.a>=critical,iz=z.a>=critical;if(iv)polygon.push(v);if(iv!==iz)polygon.push(edge(v,z));}
   if(polygon.length<3)return;const lifts=polygon.map(lift);if(lifts.some(x=>!x))return;
   for(let j=1;j<lifts.length-1;j++){mesh.triangle(lifts[0][1],lifts[j][1],lifts[j+1][1]);if(lobe.peak>0)mesh.triangle(lifts[0][0],lifts[j+1][0],lifts[j][0]);}
  };
  for(let j=0;j<nt;j++)for(let k=0;k<np;k++){const a=grid[j*(np+1)+k],b=grid[(j+1)*(np+1)+k],c=grid[(j+1)*(np+1)+k+1],d0=grid[j*(np+1)+k+1];triangle(a,b,c);triangle(a,c,d0);}
 }
 return {vertices:mesh.finish(),rSurf};
}
function buildAngular(l,d,sphere){
 const nt=48+6*l,np=72+12*Math.abs(d.m),grid=[],mesh=meshBuilder();let maximum=0;
 for(let j=0;j<=nt;j++)for(let k=0;k<=np;k++)maximum=Math.max(maximum,angular(l,d,PI*j/nt,TAU*k/np).density);
 const e=1e-4,radiusAt=(t,p)=>Math.sqrt(Math.max(0,angular(l,d,t,p).density)/maximum);
 for(let j=0;j<=nt;j++)for(let k=0;k<=np;k++){
  const t=PI*j/nt,p=TAU*k/np,a=angular(l,d,t,p),dir=direction(t,p),r=sphere?1:Math.sqrt(Math.max(0,a.density)/maximum);
  let normal=dir;
  if(!sphere){const dt=(radiusAt(t+e,p)-radiusAt(t-e,p))/(2*e),dp=(radiusAt(t,p+e)-radiusAt(t,p-e))/(2*e*Math.max(Math.sin(t),1e-6));const st=Math.sin(t),ct=Math.cos(t),cp=Math.cos(p),sp=Math.sin(p);normal=normalize([r*dir[0]-dt*ct*cp+dp*sp,r*dir[1]-dt*ct*sp-dp*cp,r*dir[2]+dt*st]);}
  grid.push([...dir.map(x=>x*r),...normal,a.sign,a.density/maximum]);
 }
 for(let j=0;j<nt;j++)for(let k=0;k<np;k++){const a=j*(np+1)+k,b=a+np+1;mesh.triangle(grid[a],grid[b],grid[b+1]);mesh.triangle(grid[a],grid[b+1],grid[a+1]);}
 return {vertices:mesh.finish(),maximum};
}
function densityAt(orb,d,x,y,z){const r=Math.hypot(x,y,z);if(r===0)return orb.l===0?orb.R(0)**2/(4*PI):0;const a=angular(orb.l,d,Math.acos(clamp(z/r,-1,1)),Math.atan2(y,x));return orb.R(r)**2*a.density;}
function revealLevel(peak,target,fraction){return Math.exp(Math.log(.98*peak)+(Math.log(target)-Math.log(.98*peak))*clamp(fraction,0,1));}
root.OrbitalMath={revealLevel,factorial,clamp,radial,legendre,angularBase,angular,descriptors,gaussLegendre,buildOrbital,prepareDensity,buildIso,buildAngular,densityAt};
})(typeof globalThis!=='undefined'?globalThis:this);

(function workerMain(){
 const M=OrbitalMath;let current=null,prepared=[],activeJob=0;
 onmessage=e=>{const c=e.data;try{
  if(c.type==='init'){
   current=M.buildOrbital(c.n,c.l);prepared=[];activeJob=c.job;const cache=new Map();
   for(const d of c.descriptors){
    const key=(d.kind==='complex'?'c':'r')+Math.abs(d.m);let density=cache.get(key);if(!density){density=M.prepareDensity(current,d);cache.set(key,density);}
    const target=density.level(c.P),finalIso=M.buildIso(current,d,target.q),polar=M.buildAngular(c.l,d,false),sphere=M.buildAngular(c.l,d,true);
    const q=M.revealLevel(density.peak,target.q,c.frac),iso=c.frac===1?finalIso:M.buildIso(current,d,q);
    prepared.push({d,density,target:target.q,targetRadius:finalIso.rSurf,peak:density.peak});
    postMessage({job:c.job,key:d.key,q,enclosed:density.above(q),peak:density.peak,targetRadius:finalIso.rSurf,rSurf:iso.rSurf,angularMax:polar.maximum,hyd:iso.vertices,polar:polar.vertices,sphere:sphere.vertices},[iso.vertices.buffer,polar.vertices.buffer,sphere.vertices.buffer]);
   }
   postMessage({job:c.job,done:true,initial:true,frac:c.frac});
  }else if(c.type==='frame'&&c.job===activeJob){
   for(const row of prepared){const q=M.revealLevel(row.peak,row.target,c.frac),iso=M.buildIso(current,row.d,q);postMessage({job:c.job,key:row.d.key,q,enclosed:row.density.above(q),rSurf:iso.rSurf,hyd:iso.vertices},[iso.vertices.buffer]);}
   postMessage({job:c.job,done:true,initial:false,frac:c.frac});
  }
 }catch(err){postMessage({job:c.job,error:err.message});}};
})();
