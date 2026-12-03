(() => {
 'use strict';
 const root=document.querySelector('#oligomer-model, .tg-oligomer-model'); if(!root)return; root.classList.add('tg-oligomer-model');
 const asset=new URL('.',document.currentScript.src);
 const presets={
  balanced:{label:'Uncapped chain',n:8,couplings:[-1],ends:[0,0],text:'Equivalent monomer units compete between electronic coupling and structural relaxation. The lowest-energy charge distribution lies near the middle of the chain.'},
  weak:{label:'Weak coupling',n:8,couplings:[-.15],ends:[0,0],text:'Weak nearest-neighbor coupling favors charge localization near an individual unit. Several local wells appear; symmetry-related minima can have the same energy.'},
  strong:{label:'Strong coupling',n:8,couplings:[-9],ends:[0,0],text:'Stronger coupling spreads the charge over more units and lowers the ground-state energy. Compare the effective number of occupied units with the uncapped-chain example.'},
  oneend:{label:'One stabilizing end',n:8,couplings:[-1],ends:[-2,0],text:'Lowering the left terminal site energy draws charge toward that end. A negative end shift stabilizes a charge-localized state; left and right are kept in their physical order.'},
  twoends:{label:'Two stabilizing ends',n:8,couplings:[-1],ends:[-2,-2],text:'Equivalent stabilizing ends can create two equally deep wells. The displayed charge distribution belongs to one minimum, not an average of the two; move the coordinate to inspect the other.'},
  longrange:{label:'Beyond nearest neighbors',n:8,couplings:[-1,-.3],ends:[0,0],text:'The second coupling links units two positions apart. Compare with the uncapped chain to see how longer-range electronic interaction changes the distribution and energy curves.'}
 };
 const fmt=(v,n=4)=>Number(v).toFixed(n).replace(/^-0\.0+$/,Number(0).toFixed(n));
 root.innerHTML=`<div class="om-intro"><span class="om-tag">Browser calculation · no upload</span><p>Build your own chain, or start with an example. All energies and couplings are expressed relative to the reorganization-energy scale λ.</p></div>
 <details class="om-panel om-setup" open><summary>Model and examples</summary><div class="om-panel-body">
 <div class="om-examples" role="group" aria-label="Model examples">${Object.entries(presets).map(([k,p])=>`<button type="button" data-preset="${k}" aria-pressed="${k==='balanced'}">${p.label}</button>`).join('')}</div>
 <p id="om-description" class="om-description">${presets.balanced.text}</p>
 <form id="om-form"><div class="om-fields">
 <label>Calculation<select id="om-mode"><option value="single">One oligomer</option><option value="series">Chain-length series</option></select></label>
 <label id="om-n-label">Monomer units, N<input id="om-n" type="number" min="2" max="40" step="1" value="8" required></label>
 <label id="om-low-label" hidden>First N<input id="om-low" type="number" min="2" max="40" step="1" value="2"></label>
 <label id="om-high-label" hidden>Last N (included)<input id="om-high" type="number" min="2" max="40" step="1" value="12"></label>
 <label class="om-wide">Couplings, V / λ<input id="om-couplings" type="text" value="-1" required aria-describedby="om-coupling-help"><small id="om-coupling-help">By separation: −1 means nearest neighbors only; −1, −0.3 adds next-nearest neighbors. Missing distances have zero coupling.</small></label>
 <label>Left end shift, δ / λ<input id="om-left" type="number" min="-100" max="100" step="any" value="0" required></label>
 <label>Right end shift, δ / λ<input id="om-right" type="number" min="-100" max="100" step="any" value="0" required></label>
 </div><p class="om-hint">Negative end shifts stabilize the terminal units. This model uses an open chain, with 2–40 units. A series includes both endpoints and at most 21 lengths.</p>
 <div class="om-actions"><button class="om-primary" type="submit" id="om-run">Calculate</button><button type="button" id="om-stop" hidden>Stop calculation</button><button type="button" id="om-reset">Reset</button></div></form></div></details>
 <p id="om-status" role="status" aria-live="polite">Ready.</p><p id="om-error" role="alert" hidden></p>
 <section id="om-results" aria-label="Calculation results" hidden><div class="om-result-heading"><h2 id="om-result-title">Results</h2><button type="button" id="om-export">Download CSV</button></div><p id="om-result-params" class="om-hint"></p>
 <div id="om-single"><div class="om-metrics" id="om-metrics"></div>
 <details class="om-panel" open><summary>Charge distribution</summary><div class="om-panel-body"><p id="om-charge-caption"></p><div id="om-charge-plot" class="om-chart"></div>
 <div class="om-coordinate"><label for="om-x">Charge-transfer coordinate, x</label><output id="om-x-value" for="om-x"></output><input type="range" id="om-x" min="0" max="1" step="0.005" value="0"><button type="button" id="om-minimum">Return to energy minimum</button></div><p id="om-degeneracy" class="om-hint"></p></div></details>
 <details class="om-panel" open><summary>Energy curves</summary><div class="om-panel-body"><p class="om-hint">Ground and first excited adiabatic states along the charge-transfer coordinate. The dashed line marks the displayed charge distribution.</p><div id="om-energy-plot" class="om-chart"></div><p class="om-legend"><span class="om-ground">● Ground state</span><span class="om-excited">● First excited state</span></p><p id="om-minima-note" class="om-hint"></p></div></details>
 <details class="om-panel"><summary>Numerical charge populations</summary><div class="om-panel-body om-table-wrap"><table><caption id="om-table-caption">Population by monomer unit</caption><thead><tr><th>Unit</th><th>Charge fraction</th></tr></thead><tbody id="om-charge-table"></tbody></table></div></details></div>
 <div id="om-series" hidden><details class="om-panel" open><summary>Stabilization with chain length</summary><div class="om-panel-body"><p class="om-hint">Lowest ground-state energy found for each chain, plotted against 1/N.</p><div id="om-series-energy" class="om-chart"></div></div></details>
 <details class="om-panel" open><summary>Charge distributions across the series</summary><div class="om-panel-body"><p class="om-hint">Each row uses the lowest-energy geometry for that chain. Bar heights show fractions of one excess charge; all rows use the same scale.</p><div id="om-series-charges"></div></div></details>
 <details class="om-panel"><summary>Compare energy curves</summary><div class="om-panel-body"><div id="om-series-curves" class="om-chart"></div><div id="om-series-legend" class="om-legend"></div><p class="om-hint">Coordinates are centered on each chain; all curves are ground states.</p></div></details>
 <details class="om-panel" open><summary>Series results</summary><div class="om-panel-body om-table-wrap"><table><caption>Minimum energies and charge delocalization</caption><thead><tr><th>N</th><th>E₀ / λ</th><th>Gap / λ</th><th>Effective units</th><th>Inspect</th></tr></thead><tbody id="om-series-table"></tbody></table></div></details></div></section>
 <details class="om-panel om-method"><summary>Equations, conventions, and limits</summary><div class="om-panel-body">
 <p>One diabatic state represents the excess charge on each monomer. The quadratic model uses</p><div class="om-equation" data-math="H_{ii}/\\lambda=(i-x)^2+\\delta_i/\\lambda,\\qquad H_{ij}/\\lambda=V_{|i-j|}/\\lambda\\;(i\\ne j)"></div>
 <p>Here i = 0, …, N − 1, while the plots label monomers 1 through N. Only the first and last δ values may be nonzero. The coupling list gives V₁/λ, V₂/λ, … by distance along the chain. The horizontal axis uses the centered coordinate x − (N − 1)/2.</p>
 <div class="om-equation" data-math="H(x)\\mathbf c_k=E_k(x)\\mathbf c_k,\\qquad q_i=|c_{i0}|^2,\\quad\\sum_i q_i=1,\\qquad N_{\\mathrm{eff}}=\\frac{1}{\\sum_i q_i^2}"></div>
 <p>Charge fractions are nonnegative populations, not signed atomic charges. They represent the magnitude of one excess electron or hole. The excited-state energy and gap are evaluated at the same coordinate as the displayed ground-state population; they are not separately relaxed excited-state energies.</p>
 <p>The solver scans x from −0.5 to N − 0.5 in steps of 0.05, then refines each detected ground-state well. “Minimum” means the lowest of these sampled-and-refined wells, not a mathematical guarantee of global optimization. If minima are equal within 10⁻⁸ λ, the leftmost is displayed. An exactly degenerate eigenvalue does not define a unique population vector.</p>
 <p>This is the quadratic version implemented by the original web tool, with a single charge and fixed distance-dependent couplings. It does not model cyclic chains, thermal averaging, electron–electron interactions, or the alternative reorganization potentials from later extensions. The examples illustrate parameter effects; they are not fits to specific compounds.</p>
 <p><a href="https://doi.org/10.1021/jp5082752">Original MPM study (2014)</a> · <a href="https://doi.org/10.1021/acs.jpcc.4c02528">Oligomer applications (2024)</a> · <a href="https://github.com/TalipovLab/charge-distribution-oligomers">Original model and notebooks</a></p></div></details>`;
 const $=id=>root.querySelector('#om-'+id);
 let worker=null,current=null,series=null,shown=null,params=null,dirty=false;
 function math(){root.querySelectorAll('[data-math]').forEach(el=>{if(window.katex)katex.render(el.dataset.math,el,{displayMode:true,throwOnError:false});else el.textContent=el.dataset.math;});}math();
 function setBusy(b){$('run').disabled=b;$('stop').hidden=!b;root.setAttribute('aria-busy',String(b));}
 function cancel(){if(worker)worker.terminate();worker=null;setBusy(false);}
 function stale(){dirty=true;root.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));$('description').textContent='Custom model. Adjust any parameter, then calculate to update the results.';$('status').textContent='Inputs changed. Calculate to update the results below.';$('export').disabled=true;}
 function read(){
  const raw=$('couplings').value.trim().replaceAll('−','-').split(',');
  if(raw.some(s=>!s.trim()||!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(s.trim())))throw Error('Use comma-separated numbers for couplings, for example −1, −0.3.');
  const p={n:Number($('n').value),couplings:raw.map(Number),ends:[Number($('left').value),Number($('right').value)]};
  return OligomerModel.validate(p);
 }
 function modeChange(){const s=$('mode').value==='series';$('n-label').hidden=s;$('n').disabled=s;for(const id of ['low','high']){$(id+'-label').hidden=!s;$(id).disabled=!s;}stale();}
 function run(e){if(e)e.preventDefault();cancel();$('error').hidden=true;
  try {params=read();const mode=$('mode').value,low=Number($('low').value),high=Number($('high').value);
   if(mode==='series'&&(!Number.isInteger(low)||!Number.isInteger(high)||low<2||high>40||low>high||high-low>20))throw Error('Use an increasing range within 2–40 and at most 21 chain lengths.');
   worker=new Worker(new URL('worker.js',asset));setBusy(true);$('export').disabled=true;$('status').textContent='Calculating in your browser…';
   worker.onerror=()=>{cancel();$('error').textContent='The calculation worker could not start. Reload this page and try again.';$('error').hidden=false;$('status').textContent='Calculation failed; any displayed results are from the previous run.';};
   worker.onmessage=({data})=>{
    if(data.type==='progress'){$('status').textContent=`Calculated ${data.done} of ${data.total} chain lengths…`;return;}
    cancel();if(data.type==='error'){$('error').textContent=data.message;$('error').hidden=false;$('status').textContent='Calculation failed; any displayed results are from the previous run.';return;}
    dirty=false;$('results').hidden=false;$('export').disabled=false;
    if(data.mode==='single'){current=data.result;series=null;shown=current.minimum;renderSingle();}
    else {series=data.result;current=null;renderSeries();}
    $('status').textContent=data.mode==='single'?'Calculation complete. Move the coordinate slider to explore the charge distribution.':`Calculation complete: ${series.length} chain lengths, including both endpoints.`;
   };worker.postMessage({mode,params,low,high});
  }catch(error){$('error').textContent=error.message;$('error').hidden=false;$('status').textContent='Please correct the inputs; any displayed results are from the previous run.';}
 }
 function header(title,p){$('result-title').textContent=title;$('result-params').textContent=`V / λ = ${p.couplings.join(', ')} · end shifts = ${p.ends.join(', ')}${p.couplings.length>=p.n?' · couplings beyond this chain length have no effect.':''}`;}
 const colors=['#3e6534','#a43c68','#356b8a','#ad6824','#72609b','#2a7f79'];
 function svgPlot(id,lines,options={}) {
  const el=$(id), w=Math.max(220,Math.floor(el.clientWidth||700)),h=300,m={l:62,r:20,t:20,b:52};
  const points=lines.flatMap(l=>l.points),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=options.zero?0:Math.min(...ys),yhi=Math.max(...ys),ypad=Math.max((yhi-ymin)*.07,.02),ymax=yhi+ypad,ylow=options.zero?0:ymin-ypad;
  const X=x=>m.l+(x-xmin)/(xmax-xmin||1)*(w-m.l-m.r),Y=y=>h-m.b-(y-ylow)/(ymax-ylow||1)*(h-m.t-m.b);
  let s=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${options.label||'Model plot'}"><title>${options.label||'Model plot'}</title>`;
  for(let i=0;i<=4;i++){const v=ylow+(ymax-ylow)*i/4,y=Y(v);s+=`<path d="M${m.l},${y}H${w-m.r}" class="om-grid"/><text x="${m.l-9}" y="${y+5}" text-anchor="end">${fmt(v,2)}</text>`;}
  for(let i=0;i<=4;i++){const v=xmin+(xmax-xmin)*i/4,x=X(v);s+=`<text x="${x}" y="${h-m.b+24}" text-anchor="middle">${fmt(v,2)}</text>`;}
  s+=`<text x="${(m.l+w-m.r)/2}" y="${h-5}" text-anchor="middle">${options.xlabel||'Centered coordinate'}</text><text transform="translate(17,${(h-m.b+m.t)/2}) rotate(-90)" text-anchor="middle">${options.ylabel||'Energy / λ'}</text>`;
  lines.forEach((l,i)=>{const color=l.color||colors[i%colors.length];s+=`<path d="${l.points.map((p,k)=>(k?'L':'M')+X(p[0])+','+Y(p[1])).join(' ')}" fill="none" stroke="${color}" stroke-width="2.4"><title>${l.label}</title></path>`;if(options.dots)l.points.forEach(p=>s+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="${color}"><title>${l.label}: ${fmt(p[0])}, ${fmt(p[1])}</title></circle>`);});
  if(options.marker!==undefined)s+=`<path d="M${X(options.marker)},${m.t}V${h-m.b}" stroke="#6b7470" stroke-dasharray="5 4"/>`;
  el.innerHTML=s+'</svg>';
 }
 function chargePlot(){const el=$('charge-plot'),q=shown.charges,n=q.length,w=Math.max(220,Math.floor(el.clientWidth||700)),h=240,l=52,r=15,b=40,t=15,bar=(w-l-r)/n,top=Math.min(1,Math.max(...q)*1.15+.01);let s=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Charge fractions on ${n} monomers"><title>Charge fractions at the selected coordinate; values in the table below</title>`;
  for(let k=0;k<=4;k++){const v=top*k/4,y=h-b-v/top*(h-b-t);s+=`<path d="M${l},${y}H${w-r}" class="om-grid"/><text x="${l-7}" y="${y+4}" text-anchor="end">${fmt(v,2)}</text>`;}
  q.forEach((v,i)=>{const bh=v/top*(h-b-t);s+=`<rect x="${l+i*bar+bar*.12}" y="${h-b-bh}" width="${bar*.76}" height="${bh}" fill="#4d7542"><title>Unit ${i+1}: ${fmt(v,6)}</title></rect>`;if(n<=16||i===0||i===n-1||(i+1)%5===0)s+=`<text x="${l+(i+.5)*bar}" y="${h-b+21}" text-anchor="middle">${i+1}</text>`;});s+=`<text x="${w/2}" y="${h-2}" text-anchor="middle">Monomer unit</text><text transform="translate(14,100) rotate(-90)" text-anchor="middle">Charge fraction</text></svg>`;el.innerHTML=s;
 }
 function renderSingle(){const p=current.params,n=p.n;header(`One oligomer · ${n} units`,p);$('single').hidden=false;$('series').hidden=true;$('x').min=String(-n/2);$('x').max=String(n/2);$('x').value=String(shown.x-(n-1)/2);renderAt();}
 function renderAt(){const n=current.params.n,x=shown.x-(n-1)/2,gap=shown.energies[1]-shown.energies[0];$('x-value').textContent=fmt(x,3);$('charge-caption').textContent=`Charge fractions at centered x = ${fmt(x,3)}. Total = ${fmt(shown.charges.reduce((s,v)=>s+v,0),6)}.`;
  $('metrics').innerHTML=[['Ground energy / λ',fmt(shown.energies[0])],['First excited / λ',fmt(shown.energies[1])],['Vertical gap / λ',fmt(gap)],['Effective units',fmt(shown.participation,2)]].map(([a,b])=>`<div><span>${a}</span><strong>${b}</strong></div>`).join('');
  chargePlot();svgPlot('energy-plot',[{label:'Ground state',points:current.curve.map(c=>[c.x-(n-1)/2,c.e0])},{label:'First excited state',points:current.curve.map(c=>[c.x-(n-1)/2,c.e1])}],{marker:x,label:'Ground and first excited energy curves'});
  $('minima-note').textContent=`Lowest energy found: ${fmt(current.minimum.energies[0],6)} λ at centered x = ${fmt(current.minimum.x-(n-1)/2,5)}. ${current.minima.length} local well(s) located; ${current.equivalentMinima} lowest-energy minimum/minima within numerical tolerance.`;
  $('degeneracy').textContent=shown.degenerate?'Degenerate ground state: this population is one possible eigenvector, not a unique charge distribution.': 'Move the slider to explore structural relaxation. The energy minimum button restores the optimized coordinate.';
  $('table-caption').textContent=`Charge fractions at centered x = ${fmt(x,3)}`;$('charge-table').innerHTML=shown.charges.map((v,i)=>`<tr><th>${i+1}</th><td>${fmt(v,8)}</td></tr>`).join('');
 }
 function renderSeries(){const p=series[0].params;header(`Chain-length series · N = ${p.n}–${series.at(-1).params.n}`,{...p,n:40});$('single').hidden=true;$('series').hidden=false;
  svgPlot('series-energy',[{label:'Minimum ground energy',points:series.map(s=>[1/s.params.n,s.minimum.energies[0]]).reverse()}],{dots:true,xlabel:'Inverse chain length, 1/N',label:'Minimum ground energy versus inverse chain length'});
  $('series-charges').innerHTML=series.map(s=>`<div class="om-charge-row"><strong>N = ${s.params.n}</strong><div class="om-mini-bars" style="grid-template-columns:repeat(${series.at(-1).params.n},minmax(0,32px))" role="img" aria-label="Charge distribution for N = ${s.params.n}; values available in CSV">${s.minimum.charges.map((v,i)=>`<span style="height:${v*100}%" title="Unit ${i+1}: ${fmt(v,6)}"></span>`).join('')}</div></div>`).join('');
  const seriesColor=i=>`hsl(${Math.round(i*300/Math.max(1,series.length-1))+95},40%,32%)`;
  svgPlot('series-curves',series.map((s,i)=>({label:'N = '+s.params.n,color:seriesColor(i),points:s.curve.map(c=>[c.x-(s.params.n-1)/2,c.e0])})),{label:'Ground-state curves for the chain-length series'});
  $('series-legend').innerHTML=series.map((s,i)=>`<span style="color:${seriesColor(i)}">● N = ${s.params.n}</span>`).join('');
  $('series-table').innerHTML=series.map((s,i)=>`<tr><th>${s.params.n}</th><td>${fmt(s.minimum.energies[0])}</td><td>${fmt(s.minimum.energies[1]-s.minimum.energies[0])}</td><td>${fmt(s.minimum.participation,2)}</td><td><button type="button" data-inspect="${i}">N = ${s.params.n}</button></td></tr>`).join('');
 }
 function download(){if(dirty)return;const csv=[],add=row=>csv.push(row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','));add(['Quadratic multistate model','energy units: lambda','charge: fractions of one excess charge']);
  const list=series||[current];for(const s of list){const p=s.params;add(['N',p.n,'couplings',p.couplings.join(';'),'left shift',p.ends[0],'right shift',p.ends[1]]);add(['centered_x_min','E0/lambda','E1_at_min/lambda','gap/lambda','effective_units']);const m=s.minimum;add([m.x-(p.n-1)/2,m.energies[0],m.energies[1],m.energies[1]-m.energies[0],m.participation]);add(['unit','charge_fraction_at_minimum']);m.charges.forEach((q,i)=>add([i+1,q]));add(['centered_x','E0/lambda','E1/lambda']);s.curve.forEach(c=>add([c.x-(p.n-1)/2,c.e0,c.e1]));}
  if(current&&shown){add(['displayed_centered_x',shown.x-(current.params.n-1)/2]);add(['unit','charge_fraction_at_displayed_x']);shown.charges.forEach((q,i)=>add([i+1,q]));}
  const url=URL.createObjectURL(new Blob([csv.join('\r\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='oligomer-'+(series?'series':'N'+current.params.n)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function load(key){cancel();const p=presets[key];$('n').value=p.n;$('couplings').value=p.couplings.join(', ');$('left').value=p.ends[0];$('right').value=p.ends[1];$('description').textContent=p.text;root.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===key)));run();}
 $('form').addEventListener('submit',run);$('form').addEventListener('input',()=>{cancel();stale();});$('mode').addEventListener('change',modeChange);
 $('stop').onclick=()=>{cancel();$('status').textContent='Calculation stopped. Any displayed results are from the previous run.';};
 $('reset').onclick=()=>{$('mode').value='single';$('low').value=2;$('high').value=12;modeChange();load('balanced');};
 root.addEventListener('click',e=>{const preset=e.target.closest('[data-preset]');if(preset)load(preset.dataset.preset);const b=e.target.closest('[data-inspect]');if(b){const s=series[Number(b.dataset.inspect)];$('mode').value='single';$('n').value=s.params.n;$('couplings').value=s.params.couplings.join(', ');$('left').value=s.params.ends[0];$('right').value=s.params.ends[1];modeChange();current=s;series=null;shown=s.minimum;dirty=false;$('export').disabled=false;renderSingle();$('status').textContent='Showing the selected chain from the completed series.';$('results').scrollIntoView({behavior:'smooth',block:'start'});}});
 $('x').oninput=()=>{if(!current)return;shown=OligomerModel.at(current.params,Number($('x').value)+(current.params.n-1)/2);renderAt();};
 $('minimum').onclick=()=>{shown=current.minimum;renderSingle();};$('export').onclick=download;
 let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{if(current)renderAt();else if(series)renderSeries();},150);});
 root.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open){if(current)renderAt();else if(series)renderSeries();}}));
 modeChange();load('balanced');
})();
