/* 1D TDSE, hbar = 1. Three-point Hamiltonian + Crank–Nicolson.
 * Static real potentials, optional absorbing-edge CAP, no frame renormalization.
 * Original implementation for Talipov Lab; no external dependencies or eval.
 */
(function(scope){
'use strict';
const fail=m=>{throw new Error(m);};
function expression(source){
 if(typeof source!=='string'||!source.trim()||source.length>1000)fail('Enter an expression of 1–1000 characters.');
 const tokens=[];let pos=0;
 while(pos<source.length){const s=source.slice(pos),ws=s.match(/^\s+/);if(ws){pos+=ws[0].length;continue;}
  const m=s.match(/^(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*|<=|>=|==|!=|[+\-*/^(),<>])/);
  if(!m)fail('Unexpected character at position '+(pos+1)+'. Use arithmetic, x, and the listed functions.');tokens.push(m[0]);pos+=m[0].length;if(tokens.length>512)fail('Expression is too long.');
 }
 let i=0,depth=0;
 const functions={sin:[1,Math.sin],cos:[1,Math.cos],tan:[1,Math.tan],tanh:[1,Math.tanh],exp:[1,Math.exp],log:[1,Math.log],sqrt:[1,Math.sqrt],abs:[1,Math.abs],min:[2,Math.min],max:[2,Math.max],step:[1,x=>x<0?0:x>0?1:.5],if:[3,(c,a,b)=>c?a:b]};
 function primary(){if(++depth>40)fail('Expression is nested too deeply.');let f;const t=tokens[i++];
  if(t==='('){f=compare();if(tokens[i++]!==')')fail('Missing closing parenthesis.');}
  else if(t==='x')f=x=>x;
  else if(t==='pi')f=()=>Math.PI;
  else if(t==='e')f=()=>Math.E;
  else if(t&&/^(\d|\.)/.test(t)){const n=Number(t);if(!Number.isFinite(n))fail('Number is not finite.');f=()=>n;}
  else if(Object.prototype.hasOwnProperty.call(functions,t)){if(tokens[i++]!=='(')fail('Use parentheses after '+t+'.');const args=[];if(tokens[i]!==')'){do{args.push(compare());if(tokens[i]!==',')break;i++;}while(true);}
   if(tokens[i++]!==')')fail('Missing closing parenthesis in '+t+'.');const [count,fn]=functions[t];if(args.length!==count)fail(t+' needs '+count+' argument(s).');f=x=>fn(...args.map(a=>a(x)));
  }else fail('Unknown symbol '+(t||'(end)')+'. Use x, pi, e, and the listed functions.');depth--;return f;
 }
 function power(){const a=primary();if(tokens[i]==='^'){i++;const b=unary();return x=>Math.pow(a(x),b(x));}return a;}
 function unary(){if(tokens[i]==='-'){i++;const a=unary();return x=>-a(x);}if(tokens[i]==='+'){i++;return unary();}return power();}
 function product(){let a=unary();while(['*','/'].includes(tokens[i])){const op=tokens[i++],l=a,r=unary();a=op==='*'?x=>l(x)*r(x):x=>l(x)/r(x);}return a;}
 function sum(){let a=product();while(['+','-'].includes(tokens[i])){const op=tokens[i++],l=a,r=product();a=op==='+'?x=>l(x)+r(x):x=>l(x)-r(x);}return a;}
 function compare(){let a=sum();if(['<','>','<=','>=','==','!='].includes(tokens[i])){const op=tokens[i++],l=a,r=sum();a=x=>Number(op==='<'?l(x)<r(x):op==='>'?l(x)>r(x):op==='<='?l(x)<=r(x):op==='>='?l(x)>=r(x):op==='=='?l(x)===r(x):l(x)!==r(x));}return a;}
 const fn=compare();if(i!==tokens.length)fail('Unexpected '+tokens[i]+'. Write multiplication explicitly, such as 2*x.');return fn;
}
function number(v,name,lo,hi){if(typeof v==='boolean'||v===null||v==='')fail(name+' must be a number.');const n=Number(v);if(!Number.isFinite(n)||n<lo||n>hi)fail(name+' must be between '+lo+' and '+hi+'.');return n;}
function normalizeConfig(raw){
 if(!raw||typeof raw!=='object')fail('Invalid setup.');
 const c={version:1,xmin:number(raw.xmin,'Left boundary',-1000,1000),xmax:number(raw.xmax,'Right boundary',-1000,1000),n:number(raw.n,'Grid points',129,2049),mass:number(raw.mass,'Mass',.01,100),dt:number(raw.dt,'Time step',.00001,.2),end:number(raw.end,'End time',.001,2000),potential:raw.potential,packet:raw.packet,regionA:number(raw.regionA,'Window left edge',-1000,1000),regionB:number(raw.regionB,'Window right edge',-1000,1000)};
 c.boundary=raw.boundary??'walls';if(!['walls','absorbing','infinite'].includes(c.boundary))fail('Choose infinite line, reflecting walls, or absorbing edges.');
 c.view=raw.view??'expand';if(!['expand','fixed'].includes(c.view))fail('Choose an expanding or fixed view.');
 c.absorbFraction=number(raw.absorbFraction??.2,'Absorbing edge fraction',.05,.3);c.absorbStrength=number(raw.absorbStrength??4,'Absorbing strength',.01,100);
 if(c.xmax-c.xmin<.1)fail('Right boundary must exceed the left boundary by at least 0.1.');
 if(!Number.isInteger(c.n))fail('Grid points must be an integer.');if(c.dt>c.end)fail('Time step must not exceed the end time.');if(c.end/c.dt>2000000)fail('Use at most two million time steps per run.');
 if(c.regionA>=c.regionB||c.regionA<c.xmin||c.regionB>c.xmax)fail('The probability window must lie inside the box, with its left edge smaller than its right edge.');
 if(c.packet==='gaussian'){c.x0=number(raw.x0,'Initial position',c.xmin,c.xmax);c.sigma=number(raw.sigma,'Initial width',.0001,c.xmax-c.xmin);c.p0=number(raw.p0,'Initial momentum',-1000,1000);c.chirp=number(raw.chirp??0,'Quadratic phase',-100,100);}
 else if(c.packet==='custom'){c.real=raw.real;c.imag=raw.imag;}else fail('Choose Gaussian or custom wavefunction.');
 const potentialFn=expression(c.potential);if(c.boundary==='infinite'){if(c.packet!=='gaussian'||/\bx\b/.test(c.potential))fail('Infinite-line mode supports a Gaussian and a constant potential, such as 0. Use an edge mode for a position-dependent potential or custom wavefunction.');const v0=potentialFn(0);if(!Number.isFinite(v0)||Math.abs(v0)>1e5)fail('The constant potential must be finite and within ±100,000.');}
 if(c.packet==='custom'){expression(c.real);expression(c.imag);}return c;
}
class Simulation{
 constructor(raw){this.config=normalizeConfig(raw);if(this.config.boundary==='infinite')return new InfiniteGaussian(this.config);const c=this.config,N=c.n;this.dx=(c.xmax-c.xmin)/(N-1);this.x=new Float64Array(N);this.v=new Float64Array(N);this.re=new Float64Array(N);this.im=new Float64Array(N);this.time=0;this.steps=0;this.absorbedLeft=0;this.absorbedRight=0;this.off=-1/(2*c.mass*this.dx*this.dx);this.diag=new Float64Array(N);this.absorber=new Float64Array(N);
  const pot=expression(c.potential),real=c.packet==='custom'?expression(c.real):null,imag=c.packet==='custom'?expression(c.imag):null;let peak=0;
  if(c.packet==='gaussian'&&c.sigma/this.dx<3)fail('The Gaussian width must span at least three grid spacings. Increase the grid or width.');
  for(let j=0;j<N;j++){const x=c.xmin+j*this.dx;this.x[j]=x;const v=pot(x);if(!Number.isFinite(v)||Math.abs(v)>1e5)fail('Potential must be finite and within ±100,000 on the grid. Check x = '+x.toPrecision(6)+'.');this.v[j]=v;this.diag[j]=-2*this.off+v;
   if(c.boundary==='absorbing'){const width=(c.xmax-c.xmin)*c.absorbFraction,depth=Math.max(0,1-Math.min(x-c.xmin,c.xmax-x)/width);this.absorber[j]=c.absorbStrength*depth**4;}
   if(real){this.re[j]=real(x);this.im[j]=imag(x);}else{const d=x-c.x0,a=Math.exp(-d*d/(4*c.sigma*c.sigma)),phase=c.p0*d+c.chirp*d*d;this.re[j]=a*Math.cos(phase);this.im[j]=a*Math.sin(phase);}
   if(!Number.isFinite(this.re[j])||!Number.isFinite(this.im[j])||Math.abs(this.re[j])>1e100||Math.abs(this.im[j])>1e100)fail('Initial wavefunction is not finite on the grid at x = '+x.toPrecision(6)+'.');peak=Math.max(peak,this.re[j]**2+this.im[j]**2);
  }
  if(!peak)fail('The initial wavefunction is zero on the grid.');this.endpointRatio=Math.max(this.re[0]**2+this.im[0]**2,this.re[N-1]**2+this.im[N-1]**2)/peak;
  this.re[0]=this.im[0]=this.re[N-1]=this.im[N-1]=0;
  const norm=this.re.reduce((a,r,j)=>a+(r*r+this.im[j]**2)*this.dx,0);if(!Number.isFinite(norm)||norm<1e-280)fail('Initial wavefunction has no usable norm inside the box.');const scale=1/Math.sqrt(norm);for(let j=0;j<N;j++){this.re[j]*=scale;this.im[j]*=scale;}
  this.initialRe=this.re.slice();this.initialIm=this.im.slice();this.forwardR=new Float64Array(N-2);this.forwardI=new Float64Array(N-2);this.factor=this.makeFactor(c.dt);this.initial=this.observe();
 }
 makeFactor(dt){const M=this.config.n-2,b=dt*this.off/2,ir=new Float64Array(M),ii=new Float64Array(M),cr=new Float64Array(M),ci=new Float64Array(M);
  for(let j=0;j<M;j++){const ar=1+dt*this.absorber[j+1]/2+(j?b*ci[j-1]:0),ai=dt*this.diag[j+1]/2-(j?b*cr[j-1]:0),den=ar*ar+ai*ai;ir[j]=ar/den;ii[j]=-ai/den;cr[j]=-b*ii[j];ci[j]=b*ir[j];}return {ir,ii,cr,ci,b,dt};
 }
 advance(count){if(!Number.isInteger(count)||count<1||count>500)fail('Advance requires 1–500 time steps.');
  const N=this.config.n,r=this.re,q=this.im;
  for(let k=0;k<count&&this.time<this.config.end-1e-12;k++){
   const dt=Math.min(this.config.dt,this.config.end-this.time),f=Math.abs(dt-this.config.dt)<1e-12?this.factor:this.makeFactor(dt),a=dt/2;
   for(let i=1;i<N-1;i++){const j=i-1,rr=(1-a*this.absorber[i])*r[i]+a*(this.diag[i]*q[i]+this.off*(q[i-1]+q[i+1]))+(j?f.b*this.forwardI[j-1]:0),ri=(1-a*this.absorber[i])*q[i]-a*(this.diag[i]*r[i]+this.off*(r[i-1]+r[i+1]))-(j?f.b*this.forwardR[j-1]:0);this.forwardR[j]=rr*f.ir[j]-ri*f.ii[j];this.forwardI[j]=rr*f.ii[j]+ri*f.ir[j];}
   for(let i=N-2;i>0;i--){const j=i-1,nr=this.forwardR[j]-(f.cr[j]*r[i+1]-f.ci[j]*q[i+1]),nq=this.forwardI[j]-(f.cr[j]*q[i+1]+f.ci[j]*r[i+1]);const loss=dt*this.dx*this.absorber[i]*((r[i]+nr)**2+(q[i]+nq)**2)/2;if(this.x[i]<(this.config.xmin+this.config.xmax)/2)this.absorbedLeft+=loss;else this.absorbedRight+=loss;r[i]=nr;q[i]=nq;}
   this.time+=dt;this.steps++;
  }return this.time;
 }
 observe(){const N=this.config.n,dx=this.dx,c=this.config;let norm=0,mx=0,mxx=0,E=0,E2=0,kin=0,left=0,inside=0,right=0,edge=0,layer=0,peak=0;const edgeWidth=(c.xmax-c.xmin)*.05;
  for(let i=0;i<N;i++){const r=this.re[i],q=this.im[i],rho=r*r+q*q,p=rho*dx,x=this.x[i];norm+=p;mx+=p*x;mxx+=p*x*x;peak=Math.max(peak,rho);if(x<c.regionA)left+=p;else if(x<=c.regionB)inside+=p;else right+=p;if(x<c.xmin+edgeWidth||x>c.xmax-edgeWidth)edge+=p;if(this.absorber[i]>0)layer+=p;
   if(i>0&&i<N-1){const hr=this.diag[i]*r+this.off*(this.re[i-1]+this.re[i+1]),hi=this.diag[i]*q+this.off*(this.im[i-1]+this.im[i+1]);E+=(r*hr+q*hi)*dx;E2+=(hr*hr+hi*hi)*dx;}
   if(i>0)kin+=((r-this.re[i-1])**2+(q-this.im[i-1])**2)/(2*c.mass*dx);
  }
  const denom=Math.max(norm,1e-300),mean=mx/denom;return {time:this.time,norm,mean,width:Math.sqrt(Math.max(0,mxx/denom-mean*mean)),energy:E/denom,rmsEnergy:Math.sqrt(E2/denom),kinetic:kin/denom,left,inside,right,edge,layer,absorbed:this.absorbedLeft+this.absorbedRight,absorbedLeft:this.absorbedLeft,absorbedRight:this.absorbedRight,peak};
 }
 snapshot(){return {config:this.config,time:this.time,steps:this.steps,x:this.x,v:this.v,re:this.re,im:this.im,initialRe:this.initialRe,initialIm:this.initialIm,initial:this.initial,endpointRatio:this.endpointRatio,stats:this.observe()};}
}

// Normal CDF via the convergent series / continued fraction for gamma(1/2).
// This is used only for probabilities, never to normalize plotted samples.
function normalCDF(z){
 if(z===0)return .5;if(z>38)return 1;if(z<-38)return 0;
 const t=z*z/2,scale=Math.exp(-t+.5*Math.log(t)-.5*Math.log(Math.PI));let q;
 if(t<1.5){let a=.5,term=2,sum=2;for(let i=1;i<256;i++){a++;term*=t/a;sum+=term;if(Math.abs(term)<Math.abs(sum)*2e-16)break;}q=1-scale*sum;}
 else{let b=t+.5,c=1e300,d=1/b,h=d;for(let i=1;i<256;i++){const an=-i*(i-.5);b+=2;d=an*d+b;if(Math.abs(d)<1e-300)d=1e-300;c=b+an/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;const delta=d*c;h*=delta;if(Math.abs(delta-1)<2e-15)break;}q=scale*h;}
 return Math.min(1,Math.max(0,z>0?1-q/2:q/2));
}
class InfiniteGaussian{
 constructor(config){this.config=config;this.time=0;this.steps=0;this.v0=expression(config.potential)(0);this.momentumVariance=1/(4*config.sigma**2)+4*config.chirp**2*config.sigma**2;this.kinetic=(config.p0**2+this.momentumVariance)/(2*config.mass);this.energy=this.kinetic+this.v0;this.rmsEnergy=Math.sqrt(this.energy**2+(config.p0**2*this.momentumVariance+.5*this.momentumVariance**2)/config.mass**2);this.sample();this.initial=this.observe();}
 geometry(t=this.time){const c=this.config,u=1+2*c.chirp*t/c.mass,v=t/(2*c.mass*c.sigma**2),r=Math.hypot(u,v);return {u,v,r,D:r*r,mean:c.x0+c.p0*t/c.mass,width:c.sigma*r};}
 valueAt(x,t=this.time){const c=this.config,g=this.geometry(t),z=x-g.mean,alpha=1/(4*c.sigma**2),amplitude=Math.exp(-.25*Math.log(2*Math.PI*c.sigma**2)-.5*Math.log(g.r)-alpha*z*z/g.D),phase=-.5*Math.atan2(g.v,g.u)+(c.chirp*g.u+alpha*g.v)*z*z/g.D+c.p0*(x-c.x0)-c.p0*c.p0*t/(2*c.mass)-this.v0*t;return [amplitude*Math.cos(phase),amplitude*Math.sin(phase)];}
 sample(){const c=this.config,g=this.geometry();this.viewMin=c.view==='expand'?Math.min(c.xmin,g.mean-5*g.width):c.xmin;this.viewMax=c.view==='expand'?Math.max(c.xmax,g.mean+5*g.width):c.xmax;this.dx=(this.viewMax-this.viewMin)/(c.n-1);this.x=new Float64Array(c.n);this.v=new Float64Array(c.n).fill(this.v0);this.re=new Float64Array(c.n);this.im=new Float64Array(c.n);this.initialRe=new Float64Array(c.n);this.initialIm=new Float64Array(c.n);
  for(let i=0;i<c.n;i++){const x=this.viewMin+i*this.dx;this.x[i]=x;[this.re[i],this.im[i]]=this.valueAt(x);[this.initialRe[i],this.initialIm[i]]=this.valueAt(x,0);}
 }
 setView(view){if(!['expand','fixed'].includes(view))fail('Choose an expanding or fixed view.');this.config.view=view;this.sample();}
 advance(count){if(!Number.isInteger(count)||count<1||count>500)fail('Advance requires 1–500 time increments.');const c=this.config,remaining=Math.max(0,Math.ceil((c.end-this.time)/c.dt-1e-10));this.steps+=Math.min(count,remaining);this.time=Math.min(c.end,this.steps*c.dt);this.sample();return this.time;}
 observe(){const c=this.config,g=this.geometry(),cdf=x=>normalCDF((x-g.mean)/g.width),left=cdf(c.regionA),right=1-cdf(c.regionB),visible=Math.max(0,cdf(this.viewMax)-cdf(this.viewMin));return {time:this.time,norm:1,mean:g.mean,width:g.width,energy:this.energy,rmsEnergy:this.rmsEnergy,kinetic:this.kinetic,left,inside:Math.max(0,1-left-right),right,visible,outside:Math.max(0,1-visible),edge:0,layer:0,absorbed:0,absorbedLeft:0,absorbedRight:0,peak:1/(Math.sqrt(2*Math.PI)*g.width)};}
 snapshot(){return {config:this.config,solver:'infinite-gaussian',time:this.time,steps:this.steps,viewMin:this.viewMin,viewMax:this.viewMax,x:this.x,v:this.v,re:this.re,im:this.im,initialRe:this.initialRe,initialIm:this.initialIm,initial:this.initial,endpointRatio:0,stats:this.observe()};}
}
const api={expression,normalizeConfig,Simulation,normalCDF,InfiniteGaussian};if(typeof module!=='undefined'&&module.exports)module.exports=api;scope.Wavepacket=api;
})(typeof self!=='undefined'?self:globalThis);
