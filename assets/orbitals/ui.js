(() => {
'use strict';
/* Exact selected-state formulas. Native MathML; no downloaded math renderer. */
const W=(() => {
 'use strict';
 const abs=x=>x<0n?-x:x;
 function gcd(a,b){a=abs(a);b=abs(b);while(b){const t=a%b;a=b;b=t;}return a;}
 function Q(n,d=1n){n=BigInt(n);d=BigInt(d);if(d===0n)throw Error('Zero denominator');if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return {n:n/g,d:d/g};}
 const mul=(a,b)=>Q(a.n*b.n,a.d*b.d),square=a=>mul(a,a);
 const factorial=[1n];for(let i=1;i<=28;i++)factorial[i]=factorial[i-1]*BigInt(i);
 const choose=(n,k)=>factorial[n]/(factorial[k]*factorial[n-k]);
 const xml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const mi=s=>'<mi>'+xml(s)+'</mi>',mn=n=>'<mn>'+xml(n)+'</mn>',mo=s=>'<mo>'+xml(s)+'</mo>',row=s=>'<mrow>'+s+'</mrow>';
 const fraction=(n,d)=>'<mfrac>'+row(n)+row(d)+'</mfrac>',power=(base,p)=>'<msup>'+row(base)+row(p)+'</msup>',root=s=>'<msqrt>'+s+'</msqrt>';
 const sub=(base,index)=>'<msub>'+base+row(index)+'</msub>',a0=sub(mi('a'),mn(0)),rho=mi('ρ'),theta=mi('θ'),phi=mi('φ');
 const join=parts=>parts.filter(Boolean).join('<mspace width="0.16em"/>');
 const one={type:'one'},variable=name=>({type:'variable',name});
 function product(factors){return {type:'product',factors:factors.filter(x=>x.type!=='one')};}
 function pow(base,n){return n===0?one:n===1?base:{type:'power',base,n};}
 function laguerre(k,a){return Array.from({length:k+1},(_,j)=>Q((j%2?-1n:1n)*choose(k+a,k-j),factorial[j]));}
 function legendreDerivative(l,m){
  const coefficients=Array.from({length:l-m+1},()=>Q(0));
  for(let j=0;j<=Math.floor(l/2);j++){
   const p=l-2*j;if(p<m)continue;
   coefficients[p-m]=Q((j%2?-1n:1n)*factorial[2*l-2*j],2n**BigInt(l)*factorial[j]*factorial[l-j]*factorial[p-m]);
  }
  return coefficients;
 }
 function primitive(coefficients){
  let denominator=1n;for(const q of coefficients)denominator=denominator/gcd(denominator,q.d)*q.d;
  const values=coefficients.map(q=>q.n*(denominator/q.d));let common=0n;for(const c of values)common=gcd(common,c);
  return {scale:Q(common,denominator),values:values.map(c=>c/common)};
 }
 function polynomial(values,base,descending=false){if(values.length===1&&values[0]===1n)return one;return {type:'polynomial',values,base,descending};}
 function make(n,l,d){
  const m=Math.abs(d.m),real=d.kind!=='complex';
  if(!Number.isInteger(n)||n<1||n>8||!Number.isInteger(l)||l<0||l>=n||!Number.isInteger(d.m)||m>l||!['complex','cos','sin'].includes(d.kind)||real&&d.m<0)throw Error('Invalid orbital equation');
  const k=n-l-1,alpha=2*l+1,lag=laguerre(k,alpha),lp=primitive(lag),ap=primitive(legendreDerivative(l,m)),shortRadial=k<=2;
  const radialQ=mul(Q(4n*factorial[k],BigInt(n)**4n*factorial[n+l]),shortRadial?square(lp.scale):Q(1));
  const angularQ=mul(Q(BigInt((2*l+1)*(real&&m?2:1))*factorial[l-m],4n*factorial[l+m]),square(ap.scale));
  const radialShape=[pow(variable('rho'),l),{type:'radialExponential'},shortRadial?polynomial(lp.values,variable('rho')):{type:'laguerre',k,alpha,coefficients:lag}];
  const angularShape=[pow({type:'trig',fn:'sin',angle:'theta'},m),polynomial(ap.values,{type:'trig',fn:'cos',angle:'theta'},true)];
  if(m)angularShape.push(real?{type:'trig',fn:d.kind==='sin'?'sin':'cos',angle:'phi',multiple:m}:{type:'phase',m:d.m});
  const negative=!real&&d.m>0&&m%2===1,sign=negative?[{type:'negative'}]:[];
  const radial=product([{type:'normalization',q:radialQ,pi:false,units:true},...radialShape]);
  const angular=product([...sign,{type:'normalization',q:angularQ,pi:true,units:false},...angularShape]);
  const full=product([...sign,{type:'normalization',q:mul(radialQ,angularQ),pi:true,units:true},...radialShape,...angularShape]);
  return {n,l,d:{...d},radial,angular,full,laguerre:shortRadial?null:{type:'product',factors:[{type:'rational',q:lp.scale},polynomial(lp.values,variable('rho'))]},k,alpha};
 }
 function squareParts(n){
  let outside=1n,inside=1n;
  for(let p=2n;p*p<=n;p++){
   let count=0;while(n%p===0n){n/=p;count++;}
   if(count){outside*=p**BigInt(Math.floor(count/2));if(count%2)inside*=p;}
  }
  if(n>1n)inside*=n;return [outside,inside];
 }
 function coefficient(q,pi=false,units=false){
  const [a,b]=squareParts(q.n),[c,d]=squareParts(q.d);
  const numerator=join([a!==1n||b===1n?mn(a):'',b!==1n?root(mn(b)):'']);
  const denominator=join([c!==1n?mn(c):'',d!==1n||pi?root(join([d!==1n?mn(d):'',pi?mi('π'):''])):'',units?power(a0,fraction(mn(3),mn(2))):'']);
  return denominator?fraction(numerator||mn(1),denominator):numerator||mn(1);
 }
 function trig(node,p=1){
  const name='<mi mathvariant="normal">'+node.fn+'</mi>',arg=join([node.multiple&&node.multiple!==1?mn(node.multiple):'',node.angle==='theta'?theta:phi]);
  return join([p===1?name:power(name,mn(p)),arg]);
 }
 function render(node){
  switch(node.type){
   case 'one':return mn(1);
   case 'variable':return node.name==='rho'?rho:mi(node.name);
   case 'negative':return mo('−');
   case 'rational':return node.q.d===1n?mn(node.q.n):fraction(mn(node.q.n),mn(node.q.d));
   case 'normalization':return coefficient(node.q,node.pi,node.units);
   case 'trig':return trig(node);
   case 'power':return node.base.type==='trig'?trig(node.base,node.n):power(render(node.base),mn(node.n));
   case 'radialExponential':return power('<mi mathvariant="normal">e</mi>',mo('−')+fraction(rho,mn(2)));
   case 'phase':return power('<mi mathvariant="normal">e</mi>',join([node.m<0?mo('−'):'',Math.abs(node.m)!==1?mn(Math.abs(node.m)):'',mi('i'),phi]));
   case 'laguerre':return row('<msubsup><mi>L</mi>'+mn(node.k)+mn(node.alpha)+'</msubsup>'+args(['ρ']));
   case 'product':return join(node.factors.map(render));
   case 'polynomial':{
    let indices=node.values.map((_,i)=>i).filter(i=>node.values[i]!==0n);if(node.descending)indices.reverse();let text='';
    for(const i of indices){const c=node.values[i],n=abs(c);text+=(c<0n?mo('−'):text?mo('+'):'')+join([n!==1n||i===0?mn(n):'',i?render(pow(node.base,i)):'']);}
    return indices.length>1?row(mo('(')+text+mo(')')):text;
   }
   default:throw Error('Unknown equation term');
  }
 }
 function evaluate(equation,node,r,t,p,a=1){
  const rho=2*r/(equation.n*a),number=q=>Number(q.n)/Number(q.d),complexMul=(x,y)=>[x[0]*y[0]-x[1]*y[1],x[0]*y[1]+x[1]*y[0]];
  const value=e=>{
   switch(e.type){
    case 'one':return [1,0];case 'negative':return [-1,0];case 'variable':return [e.name==='rho'?rho:NaN,0];
    case 'rational':return [number(e.q),0];case 'normalization':return [Math.sqrt(number(e.q)/(e.pi?Math.PI:1))/(e.units?a**1.5:1),0];
    case 'trig':return [Math[e.fn]((e.multiple||1)*(e.angle==='theta'?t:p)),0];
    case 'power':return [value(e.base)[0]**e.n,0];case 'radialExponential':return [Math.exp(-rho/2),0];
    case 'phase':return [Math.cos(e.m*p),Math.sin(e.m*p)];
    case 'polynomial':{const x=value(e.base)[0];let sum=0;for(let i=e.values.length-1;i>=0;i--)sum=sum*x+Number(e.values[i]);return [sum,0];}
    case 'laguerre':{let sum=0;for(let i=e.coefficients.length-1;i>=0;i--)sum=sum*rho+number(e.coefficients[i]);return [sum,0];}
    case 'product':return e.factors.reduce((v,f)=>complexMul(v,value(f)),[1,0]);
    default:throw Error('Unknown equation term');
   }
  };return value(node);
 }
 function psiLabel(e){
  const {n,l,d}=e;
  if(d.kind!=='complex'&&l<=2){const letter=['s','p','d'][l],suffix=l?d.label.split('_')[1]:null;return sub(mi('ψ'),mn(n)+(suffix?sub(mi(letter),mi(suffix)):mi(letter)));}
  const index=mn(n)+mo(',')+mn(l)+mo(',')+(d.m<0?mo('−'):'')+mn(Math.abs(d.m));
  return d.kind==='complex'?sub(mi('ψ'),index):'<msubsup><mi>ψ</mi>'+row(index)+'<mtext>real '+(d.kind==='sin'?'sin':'cos')+'</mtext></msubsup>';
 }
 function yLabel(e){const index=mn(e.l),m=(e.d.m<0?mo('−'):'')+mn(Math.abs(e.d.m));return e.d.kind==='complex'||e.d.m===0?'<msubsup><mi>Y</mi>'+index+row(m)+'</msubsup>':'<msubsup><mi>Y</mi>'+row(index+mo(',')+m)+'<mtext>real '+(e.d.kind==='sin'?'sin':'cos')+'</mtext></msubsup>';}
 const args=names=>row(mo('(')+names.map(mi).join(mo(','))+mo(')'));
 function equation(e,which){
  const label=which==='radial'?sub(mi('R'),mn(e.n)+mo(',')+mn(e.l))+args(['r']):which==='angular'?yLabel(e)+args(['θ','φ']):psiLabel(e)+args(['r','θ','φ']);
  return label+mo('=')+render(e[which]);
 }
 function rhoDefinition(n){const g=gcd(2n,BigInt(n)),top=2n/g,bottom=BigInt(n)/g;return rho+mo('=')+fraction(join([top===1n?'':mn(top),mi('r')]),join([bottom===1n?'':mn(bottom),a0]));}
 function math(body,label,display='block'){return '<math xmlns="http://www.w3.org/1998/Math/MathML" display="'+display+'" aria-label="'+xml(label)+'">'+row(body)+'</math>';}
 function expandedLaguerre(e){return row('<msubsup><mi>L</mi>'+mn(e.k)+mn(e.alpha)+'</msubsup>'+args(['ρ']))+mo('=')+render(e.laguerre);}
 function realCombination(e){
  if(e.d.kind==='complex'||e.d.m===0)return '';
  const y=m=>'<msubsup><mi>Y</mi>'+mn(e.l)+row((m<0?mo('−'):'')+mn(Math.abs(m)))+'</msubsup>',m=e.d.m;
  const numerator=(m%2?mo('−'):'')+y(m)+mo(e.d.kind==='sin'?'−':'+')+y(-m);
  return yLabel(e)+mo('=')+fraction(numerator,join([e.d.kind==='sin'?mi('i'):'',root(mn(2))]));
 }
 return {make,render,evaluate,equation,rhoDefinition,math,expandedLaguerre,realCombination};
})();

const appRoot=document.getElementById('orbital-app');if(!appRoot)return;const assetBase=new URL('.',document.currentScript.src);
const M=OrbitalMath,$=s=>appRoot.querySelector(s),PI=Math.PI,TAU=2*PI;
const letters=['s','p','d','f','g','h','i','k'],mobile=()=>innerWidth<=650;
const state={n:2,l:1,basis:'real',selection:'real0',picker:'name',compare:false,color:'phase',P:.8,scale:'shared',extent:15,lock:false,slice:'xz',offset:0,angular:'phase',radialMode:'amplitude',nodes:true,cut:true,spin:false,playing:false,frac:1,az:-.9,el:.4};
let orb=M.buildOrbital(state.n,state.l),rows=[],worker=null,job=0,dirty=true,needLayout=false,timer=0,drag=null,colors={},last=performance.now(),workerBusy=false,shownFrac=state.frac,lastFrameSent=0,frameBatch=new Map();
const dpr=()=>Math.min(2,devicePixelRatio||1),fmt=x=>x===0?'0':Math.abs(x)>=100?x.toFixed(0):Math.abs(x)>=10?x.toFixed(1):x.toFixed(2),percent=x=>x>=.999?'≥99.9%':x<=0?'0%':x<.0001?'<0.01%':(100*M.clamp(x,0,1)).toFixed(x<.01?2:1)+'%';
function S(tag,attrs,parent,text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;if(parent)parent.append(e);return e;}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const fallbackPalette={panel:'#f5f8f3',ink:'#27312d',axis:'#53604f',positive:'#3e6534',negative:'#a43c68',red:'#386a91'};
function rgb(css,fallback='#53604f'){
 const value=String(css||'').trim();let result=null,match;
 if((match=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value))){const hex=match[1].length===3?match[1].split('').map(c=>c+c).join(''):match[1];result=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);}
 else if((match=/^rgba?\(([^)]+)\)$/i.exec(value))){const parts=match[1].split(/[,\s/]+/).filter(Boolean).slice(0,3);if(parts.length===3&&parts.every(p=>/^[-+]?(?:\d*\.)?\d+%?$/.test(p)))result=parts.map(p=>parseFloat(p)/(p.endsWith('%')?100:255));}
 if(result&&result.every(v=>Number.isFinite(v)&&v>=0&&v<=1))return result;
 return rgb(fallback,'#53604f');
}
function theme(){
 const c=getComputedStyle(appRoot),get=k=>c.getPropertyValue(k).trim(),color=k=>rgb(get('--'+k),fallbackPalette[k]);
 colors={panel:color('panel'),ink:color('ink'),axis:color('axis'),blue:color('positive'),gold:color('negative'),red:color('red')};
 colors.axisCss='rgb('+colors.axis.map(v=>Math.round(v*255)).join(',')+')';
 for(const row of rows)row.sliceKey='';needLayout=true;dirty=true;
}
function visibleDescriptors(){let ds=M.descriptors(state.l,state.basis);if(!state.compare)return [ds.find(d=>d.key===state.selection)||ds.find(d=>d.m===0)];if(state.basis==='complex'&&state.color==='density')ds=ds.filter(d=>d.m>=0).map(d=>({...d,label:d.m?'m = ±'+d.m+' (equal density)':'m = 0'}));return ds;}
const signed=m=>m>0?'+'+m:m<0?'−'+Math.abs(m):'0';
function selectedDescriptor(){return M.descriptors(state.l,state.basis).find(d=>d.key===state.selection)||M.descriptors(state.l,state.basis)[0];}
function orbitalName(d,html=false){
 const family=state.n+letters[state.l];
 if(d.kind==='complex'&&d.label.includes('equal density'))return family+' · m = ±'+d.m+' (equal density)';
 // The m=0 member is the same function in both bases. Nonzero complex m
 // states have no single Cartesian orbital name such as p_x or d_xy.
 const label=d.m===0?M.descriptors(state.l,'real')[0].label:d.label;
 if(state.l===0)return family;
 if((d.kind!=='complex'||d.m===0)&&state.l<=2){const suffix=label.split('_')[1];return html?family+'<sub>'+esc(suffix)+'</sub>':family+'_'+suffix;}
 return family+' · '+esc(d.kind==='complex'?'m = '+signed(d.m):label);
}
function quantumLabel(d){return d.kind==='complex'||d.m===0?signed(d.m):'±'+d.m+', '+(d.kind==='cos'?'cosine':'sine');}
function syncSelection(){
 const d=selectedDescriptor(),byName=state.picker==='name',combined=d.kind!=='complex'&&d.m!==0;
 $('#namePicker').hidden=!byName;$('#quantumPicker').hidden=byName;
 for(const b of $('#pickerMode').children){const on=b.dataset.mode===state.picker;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;}
 $('#mLabel').innerHTML=state.basis==='real'?'<span class="math">m</span> components':'<span class="math">m</span> <span class="field-hint">magnetic</span>';
 $('#selectionResultLabel').textContent=byName?'Matching quantum numbers':state.compare?'Orbital names':'Orbital name';
 if(byName){
  const m=state.compare?(state.basis==='real'?'all components':'−'+state.l+' … +'+state.l):combined?'±'+d.m+' <small>combined</small>':signed(d.m);
  $('#selectionResult').innerHTML='<span class="quantum-chip"><span class="math">n</span> = '+state.n+'</span><span class="quantum-chip"><span class="math">ℓ</span> = '+state.l+'</span><span class="quantum-chip"><span class="math">m</span>: '+m+'</span>';
 }else{
  $('#selectionResult').innerHTML=state.compare?M.descriptors(state.l,state.basis).map(item=>'<span class="orbital-name">'+orbitalName(item,true)+'</span>').join('<span class="name-divider"> · </span>'):'<span class="orbital-name">'+orbitalName(d,true)+'</span>';
 }
 let note;
 if(state.compare)note='Comparing all '+(2*state.l+1)+' '+(state.basis==='real'?'real orbitals':'complex m states')+' in the '+state.n+letters[state.l]+' family.'+(state.basis==='complex'&&state.color==='density'?' Equal-density +m and −m partners share a view.':'')+' Select an individual orbital to return to one view.';
 else if(combined)note='This real orbital combines m = +'+d.m+' and m = −'+d.m+' ('+(d.kind==='cos'?'cosine':'sine')+' combination). It does not have a single definite m.';
 else if(d.m===0)note='This orbital has m = 0 and is the same in the real and complex bases.';
 else note='This complex state has a definite m = '+signed(d.m)+'. It has no single Cartesian name; real orbital shapes combine the +m and −m states.';
 $('#basisNote').textContent=note;
 $('#compare').textContent=state.compare?'Show selected orbital':'Compare '+(2*state.l+1)+' '+letters[state.l]+' orbital'+(state.l?'s':'');
 $('#compare').disabled=state.l===0;
}
function syncText(){
 const real=state.basis==='real',rindex='<mrow><mn>'+state.n+'</mn><mo>,</mo><mn>'+state.l+'</mn></mrow>',yindex=real?'<mn>'+state.l+'</mn>':'<mrow><mn>'+state.l+'</mn><mo>,</mo><mi>m</mi></mrow>';
 $('#formula').innerHTML='<math aria-label="The wavefunction equals the radial factor times the angular factor"><mrow><mi>ψ</mi><mo>(</mo><mi>r</mi><mo>,</mo><mi>θ</mi><mo>,</mo><mi>φ</mi><mo>)</mo><mo>=</mo><msub><mi>R</mi>'+rindex+'</msub><mo>(</mo><mi>r</mi><mo>)</mo><msub><mi>Y</mi>'+yindex+'</msub><mo>(</mo><mi>θ</mi><mo>,</mo><mi>φ</mi><mo>)</mo></mrow></math>';
 $('#modelSummary').innerHTML=state.compare?state.n+letters[state.l]+' · comparing '+(2*state.l+1)+' states':orbitalName(selectedDescriptor(),true);
 syncSelection();
 syncEquation();
 $('#isoOut').textContent=Math.round(state.P*100)+'%';$('#extent').value=fmt(state.extent);$('#extentLabel').hidden=state.scale!=='shared';
 $('#compare').setAttribute('aria-pressed',state.compare);$('#nodes').setAttribute('aria-pressed',state.nodes);$('#spin').setAttribute('aria-pressed',state.spin);
 const count=state.n-state.l-1;$('#nodeCount').textContent=count+' radial node'+(count===1?'':'s')+(count?' at r = '+orb.nodes.map(fmt).join(', ')+' a₀.':'.');
 $('#radialShared').textContent='Shared radial factor · n = '+state.n+', ℓ = '+state.l;
 radialText();syncPlay();
}
function radialText(){
 const mode=state.radialMode,amplitude=mode==='amplitude',squared=mode==='squared';
 $('#plotR').hidden=!amplitude;$('#plotR2').hidden=!squared;$('#plotP').hidden=amplitude||squared;
 $('#radialQuantity').innerHTML=amplitude?'R<sub>'+state.n+','+state.l+'</sub>(r) · a₀<sup>−3/2</sup>':squared?'|R<sub>'+state.n+','+state.l+'</sub>(r)|² · a₀⁻³':'P(r) = r²|R<sub>'+state.n+','+state.l+'</sub>(r)|² · a₀⁻¹';
 $('#radialExplanation').textContent=amplitude?'The radial wavefunction can be positive or negative. Its zeros at r > 0 mark radial nodes; its sign also contributes to the color of the full orbital.':squared?'Squaring removes the sign of R. This factor contributes to the volume density; multiply by r² to obtain the probability density for a spherical shell.':'The area under this curve between two distances is the probability in that spherical shell, summed over every direction. The total area is 1.';
}
function syncPickers(){for(const [id,value] of Object.entries({family:state.n+':'+state.l,quantumN:state.n,quantumL:state.l,quantumM:state.selection,orbital:state.selection,basis:state.basis}))$('#'+id).value=String(value);}
function setOrbital(n,l){state.n=n;state.l=Math.min(l,n-1);if(state.l===0)state.compare=false;orb=M.buildOrbital(n,state.l);if(!M.descriptors(state.l,state.basis).some(d=>d.key===state.selection))state.selection=state.basis==='real'?'real0':'m0';if(!state.lock)state.extent=orb.rPlot;buildSelect();syncPickers();syncText();rebuild();}
function addOption(parent,value,label){const o=document.createElement('option');o.value=String(value);o.textContent=label;parent.append(o);}
function buildPickers(){
 for(let n=1;n<=8;n++){
  addOption($('#quantumN'),n,String(n));const group=document.createElement('optgroup');group.label='n = '+n;
  for(let l=0;l<n;l++)addOption(group,n+':'+l,n+letters[l]);$('#family').append(group);
 }
 const mode=$('#pickerMode');for(const b of mode.children)b.addEventListener('click',()=>{state.picker=b.dataset.mode;syncSelection();});
 mode.addEventListener('keydown',e=>{if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const buttons=[...mode.children],i=buttons.indexOf(document.activeElement),j=e.key==='Home'?0:e.key==='End'?1:(i+1)%2;buttons[j].click();buttons[j].focus();});
 $('#family').addEventListener('change',e=>{const [n,l]=e.target.value.split(':').map(Number);setOrbital(n,l);});
 $('#quantumN').addEventListener('change',e=>setOrbital(+e.target.value,state.l));
 $('#quantumL').addEventListener('change',e=>setOrbital(state.n,+e.target.value));
}
function buildSelect(){
 $('#quantumL').replaceChildren();for(let l=0;l<state.n;l++)addOption($('#quantumL'),l,String(l));
 $('#orbital').replaceChildren();$('#quantumM').replaceChildren();
 for(const d of M.descriptors(state.l,state.basis)){addOption($('#orbital'),d.key,orbitalName(d));addOption($('#quantumM'),d.key,quantumLabel(d));}
 syncPickers();
}
let equationKey='';
function equationBody(d){
 const pair=d.kind==='complex'&&d.m>0&&d.label.includes('equal density'),descriptors=pair?[d,{...d,m:-d.m}]:[d],equations=descriptors.map(item=>W.make(state.n,state.l,pair?{...item,label:'m = '+signed(item.m)}:item)),first=equations[0];
 const full=equations.map(e=>'<div class="equation-line full-wavefunction">'+W.math(W.equation(e,'full'),'Normalized spatial wavefunction for '+orbitalName(e.d))+'</div>').join('');
 const angular=equations.map(e=>'<div class="equation-line">'+W.math(W.equation(e,'angular'),'Angular factor for '+orbitalName(e.d))+'</div>').join('');
 const combination=W.realCombination(first);
 const polynomial=first.laguerre?'<div class="equation-polynomial"><p class="factor-label">Generalized Laguerre polynomial</p><div class="equation-line">'+W.math(W.expandedLaguerre(first),'Expanded radial Laguerre polynomial')+'</div></div>':'';
 return full+'<p class="equation-key">'+W.math(W.rhoDefinition(state.n),'Scaled radial coordinate rho','inline')+'<span> · a₀ is the Bohr radius.</span><span class="equation-scroll-hint">Long equations scroll sideways.</span></p>'+(pair?'<p class="equation-note">These two states have the same probability density and opposite phase winding.</p>':'')+'<details class="equation-factors"><summary>Radial and angular factors</summary><div class="factor-grid"><div><p class="factor-label">Radial factor</p><div class="equation-line">'+W.math(W.equation(first,'radial'),'Normalized radial factor')+'</div></div><div><p class="factor-label">Angular factor</p>'+angular+'</div></div>'+polynomial+(combination?'<p class="factor-label">Combination of complex states</p><div class="equation-line">'+W.math(combination,'Real angular factor as a normalized combination of complex states')+'</div>':'')+'<p class="equation-note">Normalized spatial wavefunction for hydrogen (Z = 1). The overall sign and phase match the plots. The time factor is omitted for these stationary states.</p></details>';
}
function syncEquation(){
 $('#wavefunctionPanel').hidden=state.compare;
 const key=[state.n,state.l,state.basis,state.selection].join(':');if(key===equationKey)return;equationKey=key;
 const expanded=$('#wavefunctionEquation').querySelector('.equation-factors')?.open;
 $('#wavefunctionName').innerHTML=orbitalName(selectedDescriptor(),true);$('#wavefunctionEquation').innerHTML=equationBody(selectedDescriptor());
 if(expanded)$('#wavefunctionEquation').querySelector('.equation-factors').open=true;
}

/* One shared WebGL context, copied to the visible canvases. */
const glc=document.createElement('canvas');let gl=glc.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
let surfaceProgram,lineProgram,axes,sphereGrid;
const VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;layout(location=2) in float aSign;layout(location=3) in float aValue;
uniform mat3 uRot;uniform float uExtent;out vec3 vWorld;out vec3 vNormal;out float vSign;out float vValue;
void main(){vWorld=aPos;vNormal=uRot*aNormal;vSign=aSign;vValue=aValue;vec3 v=uRot*aPos;gl_Position=vec4(v.xy/uExtent,-v.z/(uExtent*3.),1.);}`;
const FS=`#version 300 es
precision highp float;in vec3 vWorld;in vec3 vNormal;in float vSign;in float vValue;uniform int uCut;uniform int uPhase;uniform int uComplex;uniform float uM;uniform int uSphere;uniform vec3 uPositive;uniform vec3 uNegative;uniform vec3 uPanel;uniform vec3 uInk;out vec4 outColor;
vec3 phaseColor(float h){h=fract(h)*4.;if(h<1.)return mix(uPositive,vec3(.157,.404,.478),h);if(h<2.)return mix(vec3(.157,.404,.478),uNegative,h-1.);if(h<3.)return mix(uNegative,vec3(.706,.443,.141),h-2.);return mix(vec3(.706,.443,.141),uPositive,h-3.);}
void main(){if(uCut==1&&vWorld.x>0.&&vWorld.y<0.)discard;vec3 base=uPositive;
 if(uPhase==1){if(uComplex==1){float p=uM*atan(vWorld.y,vWorld.x)+(vSign<0.?3.14159265359:0.);base=phaseColor(p/6.28318530718);}else base=vSign>=0.?uPositive:uNegative;if(uSphere==1)base=mix(uPanel,base,sqrt(clamp(vValue,0.,1.)));else if(vValue<.00001)base=uPanel;}
 else if(uSphere==1)base=mix(uPanel,uPositive,clamp(vValue,0.,1.));
 vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;float light=uSphere==1?1.:.64+.30*max(dot(n,normalize(vec3(-.4,.7,.7))),0.)+.06*max(dot(n,normalize(vec3(.7,-.1,.5))),0.);outColor=vec4(base*light,1.);}`;
const LVS=`#version 300 es
layout(location=0) in vec3 aPos;uniform mat3 uRot;uniform float uExtent;uniform float uLength;void main(){vec3 v=uRot*aPos*uLength;gl_Position=vec4(v.xy/uExtent,-v.z/(3.*uExtent),1.);}`;
const LFS=`#version 300 es
precision mediump float;uniform vec3 uColor;out vec4 outColor;void main(){outColor=vec4(uColor,1.);}`;
function program(vs,fs){const p=gl.createProgram();for(const [type,text] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const info=gl.getActiveUniform(p,i);u[info.name]=gl.getUniformLocation(p,info.name);}return {p,u};}
function upload(a,surface=true){if(!gl)return null;const vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);if(surface){for(const [loc,size,offset] of [[0,3,0],[1,3,12],[2,1,24],[3,1,28]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset);}}else{gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);}gl.bindVertexArray(null);return {vao,vbo,count:a.length/(surface?8:3)};}
function dispose(mesh){if(mesh&&gl){gl.deleteVertexArray(mesh.vao);gl.deleteBuffer(mesh.vbo);}}
function initGL(){if(!gl)return;surfaceProgram=program(VS,FS);lineProgram=program(LVS,LFS);axes=upload(new Float32Array([-1,0,0,1,0,0,0,-1,0,0,1,0,0,0,-1,0,0,1]),false);const lines=[],point=(t,p)=>[Math.sin(t)*Math.cos(p),Math.sin(t)*Math.sin(p),Math.cos(t)];for(let j=1;j<6;j++)for(let k=0;k<144;k++)lines.push(...point(PI*j/6,TAU*k/144),...point(PI*j/6,TAU*(k+1)/144));for(let j=0;j<12;j++)for(let k=0;k<72;k++)lines.push(...point(PI*k/72,TAU*j/12),...point(PI*(k+1)/72,TAU*j/12));sphereGrid=upload(new Float32Array(lines),false);gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);}
function rotMatrix(){const ca=Math.cos(state.az),sa=Math.sin(state.az),t=state.el-PI/2,ct=Math.cos(t),st=Math.sin(t);return new Float32Array([ca,ct*sa,st*sa,-sa,ct*ca,st*ca,0,-st,ct]);}
function extent(row){return state.scale==='shared'?state.extent:Math.max(.1,row.targetRadius||row.rSurf||orb.rPlot)*1.18;}
const maxCanvasPixels=gl?Math.min(4096,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||2048):4096;
function canvasPixels(canvas,rect=canvas.getBoundingClientRect()){
 const width=Math.min(rect.width,canvas.parentElement.clientWidth||innerWidth,innerWidth);
 return Math.max(2,Math.min(maxCanvasPixels,Math.round(width*dpr())));
}
function sizeDrawingBuffer(){
 if(!gl)return;
 let size=2;
 for(const row of rows)if(row.ready)for(const view of row.views){const rect=view.canvas.getBoundingClientRect();if(rect.width>=2&&rect.height>=2)size=Math.max(size,canvasPixels(view.canvas,rect));}
 // Fit the current layout, including shrinking after a late stylesheet arrives.
 if(glc.width!==size||glc.height!==size){glc.width=size;glc.height=size;}
}
function drawView(v,rot){
 if(!gl||!v.row.ready)return;const cv=v.canvas,rect=cv.getBoundingClientRect();if(rect.width<2||rect.height<2||rect.bottom< -150||rect.top>innerHeight+150)return;const k=dpr(),w=canvasPixels(cv,rect),h=w;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}gl.viewport(0,glc.height-h,w,h);gl.scissor(0,glc.height-h,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const hyd=v.kind==='hyd',sphere=!hyd&&state.angular!=='polar',mesh=hyd?v.row.hyd:sphere?v.row.sphere:v.row.polar,E=hyd?extent(v.row):1.25;
 gl.useProgram(surfaceProgram.p);const u=surfaceProgram.u;gl.uniformMatrix3fv(u.uRot,false,rot);gl.uniform1f(u.uExtent,E);gl.uniform1i(u.uCut,hyd&&state.cut?1:0);gl.uniform1i(u.uPhase,(hyd?state.color==='phase':state.angular!=='sphere')?1:0);gl.uniform1i(u.uComplex,v.row.d.kind==='complex'?1:0);gl.uniform1f(u.uM,v.row.d.m);gl.uniform1i(u.uSphere,sphere?1:0);for(const [name,c] of [['uPositive',colors.blue],['uNegative',colors.gold],['uPanel',colors.panel],['uInk',colors.ink]])gl.uniform3fv(u[name],c);
 if(mesh){gl.bindVertexArray(mesh.vao);gl.drawArrays(gl.TRIANGLES,0,mesh.count);}
 gl.useProgram(lineProgram.p);const l=lineProgram.u;gl.uniformMatrix3fv(l.uRot,false,rot);gl.uniform1f(l.uExtent,E);if(sphere){gl.uniform1f(l.uLength,1.003);gl.uniform3fv(l.uColor,colors.panel.map((c,i)=>.65*c+.35*colors.axis[i]));gl.bindVertexArray(sphereGrid.vao);gl.drawArrays(gl.LINES,0,sphereGrid.count);}gl.uniform1f(l.uLength,E*.86);gl.uniform3fv(l.uColor,colors.axis);gl.bindVertexArray(axes.vao);gl.drawArrays(gl.LINES,0,axes.count);

 const ctx=v.ctx;ctx.clearRect(0,0,w,h);ctx.drawImage(glc,0,0,w,h,0,0,w,h);ctx.fillStyle=colors.axisCss;ctx.font=(13*k)+'px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';for(const [name,x,y] of [['x',rot[0],rot[1]],['y',rot[3],rot[4]],['z',rot[6],rot[7]]])ctx.fillText(name,(x*.94/2+.5)*w,(.5-y*.94/2)*h);
}

/* Geometry runs in a local Blob worker, with no downloaded libraries. */
const workerUrl=new URL('worker.js?v=20261212-lobes',assetBase).href;
function rebuild(){
 clearTimeout(timer);if(worker){worker.terminate();worker=null;}job++;workerBusy=true;frameBatch=new Map();shownFrac=state.frac;for(const row of rows){dispose(row.hyd);dispose(row.polar);dispose(row.sphere);}rows=[];$('#rows').replaceChildren();
 const ds=visibleDescriptors();for(const d of ds){
  const row={d,ready:false,rSurf:0,sliceKey:'',views:[]},sec=document.createElement('section');sec.className='row';
  sec.innerHTML='<h2 class="row-title"><span>'+orbitalName(d,true)+'</span><small class="row-metric">Preparing…</small></h2>'+(state.compare?'<details class="orbital-equation"><summary>Wavefunction</summary><div class="equation-body">'+equationBody(d)+'</div></details>':'')+'<div class="cells"><details class="cell panel angular" '+(!mobile()?'open':'')+'><summary><span class="step">2</span>Angular dependence</summary><div class="pane-body"><div class="plot-controls"><label>Display <select class="angular-control" aria-label="Angular display"><option value="sphere">Probability |Y|² on a sphere</option><option value="phase">Sign / phase of Y on a sphere</option><option value="polar">Value of Y as lobes</option></select></label></div><p class="plot-symbol angular-heading"></p><canvas class="view3d" role="img" aria-label="Angular factor for '+esc(d.label)+'"></canvas><div class="angular-legend"></div><div class="view-caption angular-caption"></div><p class="angular-story"></p></div></details><details class="cell panel hyd" open><summary><span class="step">3</span>Hydrogen orbital</summary><div class="pane-body"><div class="plot-controls"><label>Color <select class="color-control" aria-label="Orbital color"><option value="phase">Sign / phase of ψ</option><option value="density">Probability density |ψ|²</option></select></label><label class="cut-label"><input type="checkbox" class="cut-control"> Cutaway</label></div><p class="plot-symbol hyd-quantity">ψ(r, θ, φ) = R(r)Y(θ, φ)</p><canvas class="view3d" role="img" aria-label="Full hydrogen orbital for '+esc(d.label)+'"></canvas><div class="angular-legend hyd-legend"></div><div class="view-caption"><p class="hyd-caption"></p><p class="hyd-explanation"></p></div></div></details></div><details class="diagnostics" open><summary>Probability-density slice |ψ|²</summary><div class="slice-toolbar plot-controls"><label>Plane <select class="slice-plane" aria-label="Density slice plane"><option value="xz">x–z</option><option value="yz">y–z</option><option value="xy">x–y</option></select></label><label><span class="slice-offset-label">Offset</span> <input class="slice-offset" type="number" min="-1000" max="1000" step="0.5" value="0" aria-label="Density slice offset"> a₀</label></div><div class="slice-content"><figure><h3 class="slice-heading">Probability-density slice</h3><div class="cs"><canvas></canvas><svg role="img" aria-label="Probability-density slice for '+esc(d.label)+'"></svg></div><div class="colorbar"></div><div class="colorbar-labels"></div><p class="slice-note"></p><figcaption class="slice-legend"><span class="legend-line"></span>orbital surface level <span class="legend-line legend-dashed"></span>radial nodes</figcaption></figure><div class="slice-explanation"><p>This heat map shows <strong>|ψ|²</strong>, the nonnegative probability density in a plane. It is not the signed wavefunction and not a projection through the atom.</p><p>The contour uses the same density threshold as the full orbital. The scale is logarithmic to reveal faint regions. Choose a plane or move it with the offset control above.</p></div></div></details>';
  $('#rows').append(sec);row.el=sec;
  const angularControl=sec.querySelector('.angular-control'),colorControl=sec.querySelector('.color-control'),cutControl=sec.querySelector('.cut-control');
  if(!rows.length){angularControl.id='angular';colorControl.id='color';cutControl.id='cut';}
  angularControl.value=state.angular;colorControl.value=state.color;cutControl.checked=state.cut;
  const planeControl=sec.querySelector('.slice-plane'),offsetControl=sec.querySelector('.slice-offset');
  if(!rows.length){planeControl.id='slice';offsetControl.id='offset';}
  planeControl.value=state.slice;offsetControl.value=String(state.offset);
  planeControl.addEventListener('change',e=>{state.slice=e.target.value;syncSliceControls();for(const item of rows)drawSlice(item);dirty=true;});
  offsetControl.addEventListener('input',e=>{clearTimeout(offsetTimer);const value=e.target.value;offsetTimer=setTimeout(()=>applyOffset(value),120);});
  offsetControl.addEventListener('change',e=>{clearTimeout(offsetTimer);applyOffset(e.target.value);});
  angularControl.addEventListener('change',e=>{state.angular=e.target.value;syncPlotControls();for(const item of rows)updateCaptions(item);dirty=true;});
  colorControl.addEventListener('change',e=>{state.color=e.target.value;syncPlotControls();syncSelection();if(state.compare&&state.basis==='complex')rebuild();else{for(const item of rows)updateCaptions(item);dirty=true;}});
  cutControl.addEventListener('change',e=>{state.cut=e.target.checked;syncPlotControls();for(const item of rows)updateCaptions(item);dirty=true;});
  row.views=[{kind:'hyd',row,canvas:sec.querySelector('.hyd .view3d')},{kind:'angular',row,canvas:sec.querySelector('.angular .view3d')}];for(const v of row.views){v.canvas.style.width='100%';v.canvas.style.height='auto';v.canvas.style.aspectRatio='1';v.ctx=v.canvas.getContext('2d');attachDrag(v.canvas);}
  row.cs={wrap:sec.querySelector('.cs'),canvas:sec.querySelector('.cs canvas'),svg:sec.querySelector('.cs svg')};row.cs.ctx=row.cs.canvas.getContext('2d');
  for(const panel of sec.querySelectorAll('details'))panel.addEventListener('toggle',()=>{needLayout=true;dirty=true;});
  if(!gl)for(const v of row.views){v.canvas.hidden=true;const note=document.createElement('p');note.className='nogl';note.textContent='3D views require WebGL 2. The density slice and radial plots remain available.';v.canvas.after(note);}rows.push(row);
 }
 $('#status').textContent='Calculating '+rows.length+' orbital'+(rows.length===1?'':'s')+' locally…';layout();dirty=true;
 worker=new Worker(workerUrl);const thisJob=job;
 worker.onmessage=e=>{
  const a=e.data;if(a.job!==job||thisJob!==job)return;
  if(a.error){$('#status').textContent='Calculation could not finish: '+a.error;state.playing=false;syncPlay();worker.terminate();worker=null;workerBusy=false;return;}
  if(!a.done){frameBatch.set(a.key,a);return;}
  for(const row of rows){const data=frameBatch.get(row.d.key);if(!data)continue;dispose(row.hyd);row.hyd=upload(data.hyd);for(const key of ['q','enclosed','peak','targetRadius','rSurf','angularMax'])if(data[key]!==undefined)row[key]=data[key];if(data.polar){dispose(row.polar);dispose(row.sphere);row.polar=upload(data.polar);row.sphere=upload(data.sphere);}row.ready=true;row.el.querySelector('.row-metric').textContent='Level ρ₀ = '+scientific(row.q)+' a₀⁻³ · enclosed ≈'+percent(row.enclosed);}
  frameBatch.clear();shownFrac=a.frac;workerBusy=false;
  if(a.initial&&!state.lock&&state.scale==='shared'){state.extent=Math.max(.5,1.18*Math.max(...rows.map(row=>row.targetRadius)));syncText();}
  if(a.initial)layout();else for(const row of rows){updateCaptions(row);drawSlice(row);}
  $('#status').textContent='Drag a 3D view to rotate both views.'+(state.compare?' Display choices apply to all compared orbitals.':'');dirty=true;
 };
 worker.onerror=e=>{$('#status').textContent='Calculation could not finish. '+(e.message||'This browser may restrict local workers.');state.playing=false;syncPlay();workerBusy=false;worker.terminate();worker=null;};
 worker.postMessage({type:'init',job,n:state.n,l:state.l,P:state.P,frac:state.frac,descriptors:ds});
}
function scientific(x){if(!x)return '0';let e=Math.floor(Math.log10(Math.abs(x))),v=x/10**e;if(Math.abs(+v.toFixed(1))>=10){v/=10;e++;}return v.toFixed(1)+'×10'+toSuper(e);}
function toSuper(n){return String(n).split('').map(c=>({'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'}[c])).join('');}
function phaseLegend(real,symbol){return real?'<span class="swatch" style="background:var(--positive)"></span>positive '+symbol+' <span class="swatch" style="background:var(--negative)"></span>negative '+symbol:'arg '+symbol+': 0<span class="phase-ramp"></span>2π';}
function angularStory(d){
 if(state.l===0)return 'An s orbital has no preferred direction: |Y|² = 1/(4π) everywhere on the sphere.';
 if(state.l===1&&d.kind!=='complex'){const axis=d.m===0?'z':d.kind==='cos'?'x':'y';return 'This p orbital’s angular factor changes sign across '+axis+' = 0. Probability is largest along ±'+axis+' and zero in that nodal plane.';}
 if(state.l===2&&d.kind!=='complex'){
  const description={real0:'The d_z² harmonic has angular nodes on two cones. Its sign along z is opposite to its sign around the equator.',cos1:'The d_xz harmonic vanishes in the x = 0 and z = 0 planes. Its sign alternates between the four angular lobes.',sin1:'The d_yz harmonic vanishes in the y = 0 and z = 0 planes. Its sign alternates between the four angular lobes.',cos2:'The d_x²−y² harmonic vanishes in the x = y and x = −y planes. Its largest angular probability points along x and y.',sin2:'The d_xy harmonic vanishes in the x = 0 and y = 0 planes. Its lobes lie between the x and y axes.'};
  return description[d.key]+' The sign/phase sphere makes the sign changes visible.';
 }
 if(d.kind==='complex'&&d.m!==0)return 'The angular probability is independent of azimuth φ. The phase winds '+(d.m>0?'+':'−')+Math.abs(d.m)+' turn'+(Math.abs(d.m)===1?'':'s')+' around z. Select the sign/phase sphere to see this winding.';
 if(d.kind==='complex'&&d.m===0)return 'This m = 0 harmonic is independent of azimuth φ. Its dependence on the polar angle θ creates bands separated by angular nodes.';
 return 'This real harmonic has positive and negative angular regions separated by nodes. Changing n keeps this angular pattern; changing ℓ or the selected harmonic changes it.';
}
function updateCaptions(row){
 const real=row.d.kind!=='complex',sphere=state.angular!=='polar',probability=state.angular==='sphere';
 row.el.querySelector('.angular-heading').textContent=probability?'|Y(θ, φ)|² on a unit sphere':sphere?'Y(θ, φ) on a unit sphere':'Lobed diagram of Y(θ, φ)';
 row.el.querySelector('.hyd-caption').textContent=(state.scale==='shared'?'Shared scale':'Fit view')+' · ±'+fmt(extent(row))+' a₀'+(state.cut?' · quarter cut away':' · complete surface');
 row.el.querySelector('.hyd-quantity').textContent=state.color==='phase'?'ψ(r, θ, φ) = R(r)Y(θ, φ)':'|ψ|² = |R|²|Y|²';
 row.el.querySelector('.hyd-legend').innerHTML=state.color==='phase'?phaseLegend(real,'ψ'):'|ψ|² = '+(row.ready?scientific(row.q)+' a₀⁻³':'calculating…');
 row.el.querySelector('.hyd-explanation').textContent=state.color==='phase'?'The surface joins points with the same |ψ|²; color shows the sign or phase of ψ. Distances are in Bohr radii.':'Every point on this surface has the density shown above. Shading shows the 3D shape; the slice below shows how |ψ|² varies through the orbital.';
 row.el.querySelector('.angular-legend').innerHTML=probability?'0<span class="magnitude-ramp"></span>'+ (row.angularMax===undefined?'…':fmt(row.angularMax))+' sr⁻¹':phaseLegend(real,'Y');
 row.el.querySelector('.angular-caption').textContent=probability?'Color intensity shows probability per solid angle. The sphere represents directions, not distances.':sphere?'Color shows '+(real?'the sign of Y':'the phase of Y')+'; intensity scales with |Y|. Pale directions are near nodes.':'Radius ∝ |Y|, divided by its maximum. Color shows '+(real?'the sign of Y':'the phase of Y')+'. These are not physical lengths.';
 row.el.querySelector('.angular-story').textContent=angularStory(row.d);
}

/* Radial amplitude, its square, and shell probability. */
const radialPlots=[{id:'plotR',f:r=>orb.R(r),color:'var(--blue)'},{id:'plotR2',f:r=>orb.R(r)**2,color:'var(--gold)'},{id:'plotP',f:r=>r*r*orb.R(r)**2,color:'var(--red)',fill:true}];
function niceStep(x){const p=10**Math.floor(Math.log10(Math.max(x,1e-20))),f=x/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p;}
function radialLayout(){if(!$('#radialDetails').open)return;for(const p of radialPlots){const el=$('#'+p.id),svg=el.querySelector('svg'),w=el.clientWidth,h=el.clientHeight;svg.replaceChildren();if(el.hidden||w<80)continue;svg.setAttribute('viewBox','0 0 '+w+' '+h);const values=Array.from({length:901},(_,i)=>p.f(orb.rPlot*i/900)),lo=Math.min(0,...values),hi=Math.max(...values),span=hi-lo,x0=47,x1=w-9,y0=15,y1=h-23,ymin=lo<0?lo-.07*span:0,ymax=hi+.12*span,sx=r=>x0+(x1-x0)*r/orb.rPlot,sy=y=>y1-(y1-y0)*(y-ymin)/(ymax-ymin);Object.assign(p,{sx,sy,x0});
 S('rect',{x:x0,y:y0,width:x1-x0,height:y1-y0,class:'pbg'},svg);const step=niceStep((ymax-ymin)/3.8),power=hi<.01?Math.floor(Math.log10(hi)):0,factor=10**power;for(let v=Math.ceil(ymin/step)*step;v<=ymax;v+=step){S('line',{x1:x0,x2:x0+4,y1:sy(v),y2:sy(v),class:'tick'},svg);S('text',{x:x0-5,y:sy(v)+4,'text-anchor':'end'},svg,(v/factor).toFixed(Math.max(0,-Math.floor(Math.log10(step/factor)+1e-8))));}if(power)S('text',{x:x0,y:y0-4},svg,'×10'+toSuper(power));const dx=niceStep(orb.rPlot/4);for(let r=0;r<=orb.rPlot;r+=dx){S('line',{x1:sx(r),x2:sx(r),y1:y1,y2:y1-4,class:'tick'},svg);S('text',{x:sx(r),y:y1+17,'text-anchor':'middle'},svg,String(+r.toFixed(3)));}
 if(lo<0)S('line',{x1:x0,x2:x1,y1:sy(0),y2:sy(0),class:'zero'},svg);let path='';for(let i=0;i<values.length;i++)path+=(i?'L':'M')+sx(i*orb.rPlot/900).toFixed(2)+' '+sy(values[i]).toFixed(2);if(p.fill){S('path',{d:path+'L'+x1+' '+y1+'L'+x0+' '+y1+'Z',fill:p.color,opacity:.16},svg);}S('path',{d:path,class:'curve',stroke:p.color},svg);if(state.nodes)for(const node of orb.nodes)S('line',{x1:sx(node),x2:sx(node),y1:y0,y2:y1,class:'node-line'},svg);
 }}
function slicePoint(a,b){return state.slice==='xz'?[a,state.offset,b]:state.slice==='yz'?[state.offset,a,b]:[a,b,state.offset];}
function contour(values,N,level,transform){let path='';const pairs=[[0,1],[1,2],[2,3],[3,0]];for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const ids=[j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i],xy=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],hits=[];for(const [a,b] of pairs){const va=values[ids[a]]-level,vb=values[ids[b]]-level;if((va>0)!==(vb>0)){const t=va/(va-vb);hits.push(transform(xy[a][0]+t*(xy[b][0]-xy[a][0]),xy[a][1]+t*(xy[b][1]-xy[a][1])));}}for(let k=0;k+1<hits.length;k+=2)path+='M'+hits[k][0].toFixed(2)+' '+hits[k][1].toFixed(2)+'L'+hits[k+1][0].toFixed(2)+' '+hits[k+1][1].toFixed(2);}return path;}
function drawSlice(row){
 if(!row.ready)return;const cs=row.cs,box=cs.wrap.getBoundingClientRect();if(box.width<40||box.height<40)return;const E=extent(row),N=181,key=[state.n,state.l,row.d.key,state.slice,state.offset,E].join(':'),max=orb.maxR**2*(2*state.l+1)/(4*PI),min=max*1e-6;
 if(row.sliceKey!==key){row.sliceKey=key;cs.values=new Float32Array(N*N);let highest=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=(i/(N-1)*2-1)*E,b=(1-j/(N-1)*2)*E,v=M.densityAt(orb,row.d,...slicePoint(a,b));cs.values[j*N+i]=v;highest=Math.max(highest,v);}cs.nodal=highest<max*1e-22;const image=new ImageData(N,N);for(let i=0;i<cs.values.length;i++){const v=cs.values[i],t=v>min?M.clamp(Math.log10(v/min)/6,0,1):0;for(let c=0;c<3;c++)image.data[i*4+c]=Math.round(255*(colors.panel[c]+(colors.ink[c]-colors.panel[c])*(t?.12+.75*t:0)));image.data[i*4+3]=255;}cs.image=document.createElement('canvas');cs.image.width=N;cs.image.height=N;cs.image.getContext('2d').putImageData(image,0,0);}
 const W=box.width,H=box.height,pad={l:39,r:12,t:8,b:34},side=Math.max(20,Math.min(W-pad.l-pad.r,H-pad.t-pad.b)),x0=pad.l+(W-pad.l-pad.r-side)/2,y0=pad.t,k=dpr();cs.canvas.width=Math.round(W*k);cs.canvas.height=Math.round(H*k);cs.ctx.setTransform(k,0,0,k,0,0);cs.ctx.clearRect(0,0,W,H);cs.ctx.drawImage(cs.image,x0,y0,side,side);const svg=cs.svg;svg.replaceChildren();svg.setAttribute('viewBox','0 0 '+W+' '+H);const clip=S('clipPath',{id:'sliceClip-'+row.d.key},svg);S('rect',{x:x0,y:y0,width:side,height:side},clip);S('rect',{x:x0,y:y0,width:side,height:side,class:'frame'},svg);const ticks=niceStep(E/3);for(let v=-Math.floor(E/ticks)*ticks;v<=E;v+=ticks){const x=x0+(v/E+1)*side/2,y=y0+(1-v/E)*side/2;S('line',{x1:x,x2:x,y1:y0+side,y2:y0+side-4,class:'tick'},svg);S('text',{x,y:y0+side+16,'text-anchor':'middle'},svg,String(+v.toFixed(2)));S('text',{x:x0-5,y:y+4,'text-anchor':'end'},svg,String(+v.toFixed(2)));}
 const names=state.slice==='xz'?['x','z','y']:state.slice==='yz'?['y','z','x']:['x','y','z'];S('text',{x:x0+side/2,y:y0+side+31,'text-anchor':'middle'},svg,names[0]+' (a₀)');S('text',{x:x0+side+4,y:y0+12},svg,names[1]);
 const overlay=S('g',{'clip-path':'url(#sliceClip-'+row.d.key+')'},svg);if(state.nodes)for(const node of orb.nodes)if(node>Math.abs(state.offset))S('circle',{cx:x0+side/2,cy:y0+side/2,r:Math.sqrt(node*node-state.offset*state.offset)/E*side/2,class:'node-line'},overlay);S('path',{d:contour(cs.values,N,row.q,(x,y)=>[x0+x/(N-1)*side,y0+y/(N-1)*side]),class:'iso-line'},overlay);cs.side=side;cs.E=E;
 row.el.querySelector('.slice-heading').textContent=names[0]+'–'+names[1]+' probability density |ψ|²';row.el.querySelector('.slice-note').textContent=cs.nodal?'This slice is a nodal plane. Try another plane or an offset slice.':names[2]+' = '+fmt(state.offset)+' a₀ · logarithmic |ψ|² scale';row.el.querySelector('.colorbar-labels').textContent=scientific(min)+'   →   '+scientific(max)+' a₀⁻³';
}
function layout(){syncSliceControls();radialLayout();for(const row of rows){updateCaptions(row);drawSlice(row);}dirty=true;}
function attachDrag(canvas){canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');});canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;state.az+=(e.clientX-drag.x)*.01;state.el=M.clamp(state.el+(e.clientY-drag.y)*.01,-1.5,1.5);drag.x=e.clientX;drag.y=e.clientY;dirty=true;});for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,()=>{drag=null;canvas.classList.remove('dragging');});}
function syncPlay(){$('#play').innerHTML=state.playing?'Ⅱ <span>Pause</span>':'▶ <span>Play</span>';$('#play').setAttribute('aria-label',state.playing?'Pause the isosurface reveal':'Play the isosurface reveal');}
function levelRange(values,asPercent=false){if(!values.length)return '—';const min=Math.min(...values),max=Math.max(...values),f=x=>asPercent?percent(x):(100*x).toFixed(x<.1?1:0)+'%',lo=f(min),hi=f(max);return lo===hi?lo:lo+'–'+hi;}
function requestLevelFrame(now){if(workerBusy||!worker||rows.some(row=>!row.ready))return;workerBusy=true;lastFrameSent=now;frameBatch.clear();worker.postMessage({type:'frame',job,frac:state.frac});}
function render(){
 const ready=rows.filter(row=>row.ready);$('#levelVal').textContent=levelRange(ready.map(row=>row.q/row.peak));$('#probVal').textContent=levelRange(ready.map(row=>row.enclosed),true);
 $('#level').setAttribute('aria-valuetext','Density threshold '+$('#levelVal').textContent+' of peak; enclosed probability '+$('#probVal').textContent);
 if(document.activeElement!==$('#level'))$('#level').value=String(Math.round(state.frac*1000));
 sizeDrawingBuffer();const rot=rotMatrix();for(const row of rows)for(const v of row.views)drawView(v,rot);
}

function syncPlotControls(){for(const input of appRoot.querySelectorAll('.angular-control'))input.value=state.angular;for(const input of appRoot.querySelectorAll('.color-control'))input.value=state.color;for(const input of appRoot.querySelectorAll('.cut-control'))input.checked=state.cut;}

/* Controls and shareable, validated view parameters. */
$('#basis').addEventListener('change',e=>{const m=selectedDescriptor().m;state.basis=e.target.value;state.selection=state.basis==='real'?(m===0?'real0':'cos'+Math.abs(m)):'m'+m;buildSelect();syncText();rebuild();});
for(const id of ['orbital','quantumM'])$('#'+id).addEventListener('change',e=>{state.selection=e.target.value;state.compare=false;syncPickers();syncText();rebuild();});
$('#compare').addEventListener('click',()=>{state.compare=!state.compare;syncText();rebuild();});
$('#iso').addEventListener('input',e=>{state.P=+e.target.value/100;state.frac=1;state.playing=false;syncPlay();$('#isoOut').textContent=e.target.value+'%';$('#status').textContent='Updating the final probability regions…';clearTimeout(timer);timer=setTimeout(rebuild,140);});
$('#level').addEventListener('input',e=>{state.frac=+e.target.value/1000;state.playing=false;syncPlay();requestLevelFrame(performance.now());dirty=true;});
$('#play').addEventListener('click',()=>{if(!state.playing&&state.frac>=1)state.frac=0;state.playing=!state.playing;syncPlay();dirty=true;});
for(const key of ['spin','nodes'])$('#'+key).addEventListener('click',()=>{state[key]=!state[key];syncText();if(key==='nodes')layout();dirty=true;});
$('#radialMode').addEventListener('change',e=>{state.radialMode=e.target.value;radialText();radialLayout();});
let offsetTimer=0;
function syncSliceControls(){
 for(const input of appRoot.querySelectorAll('.slice-plane'))input.value=state.slice;
 for(const input of appRoot.querySelectorAll('.slice-offset'))if(document.activeElement!==input)input.value=String(state.offset);
 for(const label of appRoot.querySelectorAll('.slice-offset-label'))label.textContent=({xz:'y =',yz:'x =',xy:'z ='})[state.slice];
}
function applyOffset(value){if(value==='')return;const v=+value;if(Number.isFinite(v)&&Math.abs(v)<=1000){state.offset=v;syncSliceControls();for(const row of rows)drawSlice(row);dirty=true;}}
$('#scale').addEventListener('change',e=>{state.scale=e.target.value;syncText();layout();});
function applyExtent(){const input=$('#extent');if(input.value==='')return;const v=+input.value;if(Number.isFinite(v)&&v>=.5&&v<=1000){state.extent=v;state.lock=true;$('#lock').checked=true;layout();}}
let extentTimer=0;$('#extent').addEventListener('input',()=>{clearTimeout(extentTimer);extentTimer=setTimeout(applyExtent,120);});$('#extent').addEventListener('change',applyExtent);
$('#lock').addEventListener('change',e=>{state.lock=e.target.checked;});
$('#reset').addEventListener('click',()=>{state.az=-.9;state.el=.4;state.spin=false;if(state.scale==='shared'){state.extent=Math.max(.5,1.18*Math.max(...rows.map(row=>row.targetRadius||row.rSurf||orb.rPlot)));$('#extent').value=fmt(state.extent);}syncText();layout();});
$('#radialDetails').addEventListener('toggle',()=>{needLayout=true;});
$('#copy').addEventListener('click',async()=>{const u=new URL(location.href);u.search='';for(const [k,v] of Object.entries(state))if(!['playing','spin'].includes(k))u.searchParams.set(k,String(v));try{await navigator.clipboard.writeText(u.href);$('#copy').textContent='Copied';setTimeout(()=>$('#copy').textContent='Copy view link',1600);}catch{prompt('Copy this view link:',u.href);}});
function restore(){const p=new URLSearchParams(location.search);for(const k of ['n','l'])if(p.has(k))state[k]=Number(p.get(k));if(!Number.isInteger(state.n)||state.n<1||state.n>8)state.n=2;if(!Number.isInteger(state.l)||state.l<0||state.l>=state.n)state.l=Math.min(1,state.n-1);for(const [k,values] of Object.entries({basis:['real','complex'],picker:['name','numbers'],color:['phase','density'],scale:['shared','fit'],slice:['xz','yz','xy'],angular:['polar','sphere','phase'],radialMode:['probability','amplitude','squared']}))if(values.includes(p.get(k)))state[k]=p.get(k);for(const k of ['cut','nodes','compare','lock'])if(p.has(k))state[k]=p.get(k)==='true';for(const [k,a,b] of [['P',.3,.95],['extent',.5,1000],['frac',0,1],['offset',-1000,1000],['az',-1000,1000],['el',-1.5,1.5]])if(p.has(k)&&Number.isFinite(+p.get(k)))state[k]=M.clamp(+p.get(k),a,b);const ds=M.descriptors(state.l,state.basis);if(ds.some(d=>d.key===p.get('selection')))state.selection=p.get('selection');else state.selection=state.basis==='real'?'real0':'m0';orb=M.buildOrbital(state.n,state.l);if(!p.has('extent'))state.extent=orb.rPlot;}
restore();for(const k of ['basis','scale','radialMode','extent'])$('#'+k).value=state[k];$('#iso').value=Math.round(state.P*100);$('#lock').checked=state.lock;$('#radialDetails').open=!mobile();$('#modelSetup').open=true;
try{initGL();}catch(e){console.error(e);gl=null;}
theme();buildPickers();buildSelect();syncPickers();syncText();rebuild();
// Stylesheets may finish after the first model frame. Never leave cached fallback colors on screen.
for(const link of document.querySelectorAll('link[rel~="stylesheet"]'))link.addEventListener('load',()=>requestAnimationFrame(theme),{once:true});
window.addEventListener('load',theme,{once:true});
window.addEventListener('resize',()=>{needLayout=true;});window.addEventListener('scroll',()=>{dirty=true;},{passive:true});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);new ResizeObserver(()=>{needLayout=true;}).observe($('#rows'));
function tick(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(state.playing){state.frac+=dt/16;if(state.frac>=1){state.frac=1;state.playing=false;syncPlay();}}if(Math.abs(state.frac-shownFrac)>.00001&&!workerBusy&&worker&&now-lastFrameSent>=110)requestLevelFrame(now);if(state.spin&&!drag){state.az+=dt*.2;dirty=true;}if(needLayout){needLayout=false;layout();}if(dirty){dirty=false;render();}requestAnimationFrame(tick);}requestAnimationFrame(tick);
window.addEventListener('pagehide',()=>{state.playing=false;syncPlay();if(worker){worker.terminate();worker=null;}workerBusy=false;});
window.addEventListener('pageshow',e=>{if(e.persisted)rebuild();});
})();
