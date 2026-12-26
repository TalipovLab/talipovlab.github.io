(function () {
  'use strict';
  const root = document.getElementById('ideal-gas-model');
  if (!root || !window.TalipovGas || !window.TalipovGasUnits) return;
  const assetBase = document.currentScript?.src ? new URL('.',document.currentScript.src) : null;
  const {Gas} = window.TalipovGas;
  const U=window.TalipovGasUnits,S=U.scale;
  const presets = {
    equilibrium: {name:'Gas at equilibrium', config:{},
      lesson:'Particles move freely in a three-dimensional box. Watch the pressure fluctuate, then settle toward its time average. Change temperature or particle count and compare with the ideal-gas prediction. The picture projects the motion onto the page.',
      scenarios:[['cool','Cooler gas',{temperature:.5}],['reference','Reference gas',{}],['hot','Hotter gas',{temperature:2}]]},
    expansion: {name:'Free expansion', config:{partition:true},
      lesson:'The gas starts in the left half of the box. Remove the partition: particles spread into the empty half without doing work. Their individual speeds and total kinetic energy stay unchanged.',
      scenarios:[['few','40 particles',{n:40}],['reference','160 particles',{}],['many','480 particles',{n:480}]]},
    piston: {name:'Insulated piston', config:{n:120,model:'disks'},
      lesson:'Move the right wall inward to do work on the gas. Temperature rises without a heat source. A slow piston gives collisions more time to redistribute energy than a fast piston does. Expand it again to let the gas do work.',
      scenarios:[['slow','Slow piston',{},.06],['reference','Moderate piston',{},.15],['fast','Fast piston',{},.5]]},
    thermal: {name:'A wall at a fixed temperature', config:{thermal:true,bath:2},
      lesson:'The left wall is a heat reservoir. Each encounter gives a particle a new velocity sampled from the correct thermal wall distribution. The gas approaches the wall temperature over many encounters; particles are not rescaled together.',
      scenarios:[['cool','Cool wall',{bath:.5}],['reference','Warm wall',{}],['hot','Hot wall',{bath:4}]]},
    relaxation: {name:'Can collisions create a speed distribution?', config:{model:'disks',distribution:'mono'},
      lesson:'Every particle starts with the same speed but a different direction in 3D. Elastic sphere collisions conserve total energy while redistributing it among particles. Compare with freely passing particles: wall reflections alone cannot broaden their speed distribution.',
      scenarios:[['off','No particle collisions',{model:'ideal'}],['reference','Elastic sphere collisions',{}],['thermalstart','Thermal starting speeds',{distribution:'maxwell'}]]}
  };
  root.innerHTML = `<div id="gas-app">
    <div class="gas-stage">
      <section class="gas-particle-view" aria-label="Particle simulation">
        <canvas id="gas-box" role="img" aria-label="Projection of particles moving in a three-dimensional box; front and back wall collisions are included in the pressure measurement."></canvas>
      </section>
      <div class="gas-stage-controls">
        <p class="gas-kicker">Starting state</p>
        <div class="gas-inline-settings" role="group" aria-label="Editable starting state">
          <span class="gas-inline-phrase"><input id="gas-inline-n" form="gas-form" type="number" inputmode="numeric" min="2" max="600" step="1" required aria-label="Starting particle count" aria-describedby="gas-inline-help"> particles</span>
          <span class="gas-inline-phrase">at <input id="gas-inline-temperature" form="gas-form" type="number" inputmode="decimal" min="30" max="1500" step="any" required aria-label="Starting temperature in kelvins" aria-describedby="gas-inline-help"> <span>K</span></span>
        </div>
        <p id="gas-inline-help" class="gas-note">Edit the underlined values, then apply to start a new run.</p>
        <div id="gas-dirty" class="gas-edit-pending" hidden><span>Starting settings changed.</span> <button id="gas-apply-inline" class="gas-text-button" type="button">Apply &amp; reset</button></div>
        <p id="gas-error" role="alert" hidden></p>
        <div class="gas-transport"><button id="gas-play" class="gas-primary" type="button">Play</button><button id="gas-step" class="gas-text-button" type="button">Step</button><button id="gas-reset" class="gas-text-button" type="button">Reset</button><span id="gas-clock">t = 0</span></div>
        <div class="gas-experiment-actions"><button id="gas-remove" type="button" hidden>Remove partition</button><button id="gas-compress" type="button" hidden>Compress</button><button id="gas-expand" type="button" hidden>Expand</button><button id="gas-stop" type="button" hidden>Stop piston</button></div>
        <dl class="gas-pressures" aria-label="Gas pressure"><div><dt>Measured wall pressure</dt><dd id="gas-p">—</dd></div><div><dt>Ideal reference</dt><dd id="gas-pideal">—</dd></div></dl>
        <p class="gas-current-state">Kinetic temperature <strong id="gas-t">—</strong><br>Volume <strong id="gas-a">—</strong></p>
        <p id="gas-state-note" class="gas-note"></p>
        <p id="gas-status" role="status" aria-live="polite">Ready. Press Play to begin measuring pressure.</p>
      </div>
      <div class="gas-view-caption"><div class="gas-legend"><span>Slow <span class="gas-swatch"></span> fast</span><span>3D motion · projected view</span></div><p id="gas-box-note" class="gas-note"></p></div>
    </div>
    <details id="gas-setup" class="gas-setup"><summary>Model setup <span id="gas-setup-summary" class="gas-note"></span></summary>
      <div class="gas-setup-content">
        <form id="gas-form" class="gas-prose" novalidate>
          <h2>Starting state</h2>
          <p class="gas-setup-sentence">Start with <span class="gas-value"><input id="gas-n" type="number" min="2" max="600" step="1" inputmode="numeric" aria-label="Number of particles" required> particles</span> at <span class="gas-value"><input id="gas-temperature" type="number" min="30" max="1500" step="any" inputmode="decimal" aria-label="Starting temperature (K)" required> K</span>.</p>
          <p class="gas-setup-sentence">The box is <span class="gas-value"><input id="gas-width" type="number" min="20" max="40" step="any" inputmode="decimal" aria-label="Box width (nm)" required> nm wide</span>, <span class="gas-value"><input id="gas-height" type="number" min="10" max="30" step="any" inputmode="decimal" aria-label="Box height (nm)" required> nm high</span>, and <span class="gas-value"><input id="gas-depth" type="number" min="5" max="40" step="any" inputmode="decimal" aria-label="Box depth (nm)" required> nm deep</span>.</p>
          <p class="gas-setup-sentence">Each particle has a mass of <span class="gas-value"><input id="gas-mass" type="number" min="1.3267e-27" max="1.3267e-24" step="any" aria-label="Particle mass (kg)" required> kg</span> <span class="gas-value">(<input id="gas-mass-amu" type="number" step="any" inputmode="decimal" aria-label="Particle mass (amu)" title="Unified atomic mass units, also written u or Da" required> amu)</span>.</p>
          <p class="gas-setup-sentence">Particles <span class="gas-choice"><select id="gas-model" aria-label="Particle interactions"><option value="ideal">pass through one another</option><option value="disks">collide as elastic spheres</option></select>.</span> Their starting speeds use <span class="gas-choice"><select id="gas-distribution" aria-label="Initial speeds"><option value="maxwell">a thermal distribution</option><option value="mono">one shared speed</option></select>.</span></p>
          <p class="gas-setup-sentence gas-thermal-sentence"><label class="gas-toggle"><input type="checkbox" id="gas-thermal"> Let the left wall exchange heat</label><span id="gas-bath-label"> at a fixed <span class="gas-value"><input id="gas-bath" type="number" min="30" max="2400" step="any" inputmode="decimal" aria-label="Thermal wall temperature (K)" required> K</span></span>.</p>
          <details class="gas-repeatability"><summary>Repeatability &amp; limits</summary><p class="gas-setup-sentence">Reproduce the starting state with random seed <input id="gas-seed" type="number" min="1" max="2147483647" step="1" inputmode="numeric" aria-label="Random seed" required>.</p><p class="gas-note">The same seed and setup reproduce the initial state and thermal-wall sequence. The default mass is approximately argon. Optional spheres have radius 0.188 nm and allow at most 240 particles; their radius is a teaching parameter, not a fitted argon potential.</p></details>
          <p class="gas-note">Apply these values to start a new run. The starting temperature sets the initial motion; the thermal wall can exchange heat during the run.</p>
          <div class="gas-setup-apply"><button type="submit" class="gas-text-button">Apply &amp; reset</button><span id="gas-setup-pending" class="gas-note" hidden>Edits are not yet applied.</span></div>
        </form>
        <div class="gas-prose gas-example-description"><h2>Experiments</h2><p class="gas-setup-sentence">Load <select id="gas-example" aria-label="Gas experiment"></select> as a starting example.</p><p id="gas-lesson" class="gas-lesson"></p><div id="gas-scenarios" class="gas-scenarios" role="group" aria-label="Experiment scenarios"></div></div>
        <div class="gas-prose gas-reference-description"><h2>Reference conditions</h2><p class="gas-setup-sentence">Match the initial density to <span class="gas-choice"><select id="gas-condition" aria-label="Initial reference conditions"><option value="normal">0 °C, 1 atm · normal conditions</option><option value="iupac">0 °C, 1 bar · IUPAC STP</option></select>.</span></p><p id="gas-count-suggestion" class="gas-note"></p><button id="gas-use-condition" class="gas-text-button" type="button">Use suggested particle count</button></div>
        <div class="gas-prose gas-playback-description"><h2>Playback &amp; measurement</h2><p class="gas-setup-sentence">Advance the simulation at <span class="gas-choice"><select id="gas-speed" aria-label="Playback speed"><option value="1">10 ps/s</option><option value="2">20 ps/s</option><option value="4" selected>40 ps/s</option><option value="8">80 ps/s</option></select>.</span> <label class="gas-toggle"><input id="gas-trace" type="checkbox" checked> Trace one particle</label>.</p><button id="gas-average" class="gas-text-button" type="button">Restart pressure average</button></div>
        <h2>Save &amp; share</h2><div class="gas-actions gas-quiet-actions"><a id="gas-direct-link" href="#ideal-gas-model">Open this setup directly</a><button id="gas-link" class="gas-text-button" type="button">Copy setup link</button><button id="gas-save" class="gas-text-button" type="button">Save setup</button><label class="gas-file">Open setup<input id="gas-open" type="file" accept=".json,application/json" aria-label="Open gas setup"></label><button id="gas-csv" class="gas-text-button" type="button">Download measurements CSV</button><a href="assets/ideal-gas/offline.html" id="gas-offline" download>Download offline version</a></div>
      </div>
    </details>
    <p id="gas-model-note" class="gas-warning" hidden></p>
    <div class="gas-plots">
      <section><h2>Speed distribution</h2><canvas id="gas-speeds" role="img" aria-label="Histogram of full three-dimensional particle speeds in meters per second, compared with the Maxwell–Boltzmann distribution."></canvas><div class="gas-legend"><span class="gas-line gas-green">Current particles</span><span class="gas-line gas-magenta">3D equilibrium reference</span></div><p id="gas-speed-note" class="gas-note"></p></section>
      <section><h2>Pressure from wall impacts</h2><canvas id="gas-pressure" role="img" aria-label="Pressure in pascals from all six walls, versus time in seconds."></canvas><div class="gas-legend"><span class="gas-line gas-green">Wall impacts</span><span class="gas-line gas-magenta">N k<sub>B</sub> T / V</span></div><p id="gas-pressure-note" class="gas-note"></p></section>
    </div>
    <details class="gas-panel"><summary>Energy balance &amp; measurements</summary><div id="gas-diagnostics" class="gas-diagnostics"></div><p class="gas-note">Energy balance: K − K₀ − Q − W, in joules. Q is heat received from the thermal wall; W is work done on the gas by the piston. Positive values mean energy enters the gas. The three directional temperatures can differ during rapid compression. The pressure reference assumes an equilibrated, dilute gas.</p></details>
  </div>`;
  const $ = id => document.getElementById('gas-'+id);
  if (assetBase) $('offline').href = new URL('offline.html',assetBase).href;
  for (const [id,p] of Object.entries(presets)) $('example').add(new Option(p.name,id));
  const fields = ['n','temperature','mass','width','height','depth','model','distribution','bath','seed'];
  const fmt = (v,d=3) => v == null || !Number.isFinite(v) ? '—' : String(Number(v.toPrecision(d)));
  // NIST 2022 CODATA unified atomic mass unit (kg); conversion is local.
  const AMU_KG=1.66053906892e-27;
  const massLimits={min:Number($('mass').min),max:Number($('mass').max)};
  for (const edge of ['min','max']) $('mass-amu')[edge]=fmt(massLimits[edge]/AMU_KG,10);
  function massText(value,input) {
    const text=fmt(value,5), rounded=Number(text);
    // Retain enough digits at a limit to keep the displayed input valid.
    return (input.min!==''&&rounded<Number(input.min))||(input.max!==''&&rounded>Number(input.max))?fmt(value,10):text;
  }
  function syncMass(source) {
    const input=source==='amu'?$('mass-amu'):$('mass');
    const value=input.value===''?NaN:Number(input.value);
    massKg=source==='amu'?value*AMU_KG:value;
    if(source==='amu')for(const edge of ['min','max']) {
      if(value===Number($('mass-amu')[edge]))massKg=massLimits[edge];
    }
    const other=source==='amu'?$('mass'):$('mass-amu');
    other.value=Number.isFinite(massKg)?massText(source==='amu'?massKg:massKg/AMU_KG,other):'';
  }
  $('mass').addEventListener('input',()=>syncMass('kg'));
  $('mass-amu').addEventListener('input',()=>syncMass('amu'));
  function errorText(e){
    const limits={mass:'Particle mass must be between 1.3267e-27 and 1.3267e-24 kg.',temperature:'Initial temperature must be between 30 and 1500 K.',bath:'Wall temperature must be between 30 and 2400 K.',width:'Width must be between 20 and 40 nm.',height:'Height must be between 10 and 30 nm.',depth:'Depth must be between 5 and 40 nm.'};
    const key=/^(mass|temperature|bath|width|height|depth) must be between/.exec(e.message)?.[1];
    return key?limits[key]:e.message.replace('disk collisions','sphere collisions');
  }
  function quantity(v,unit,d=3){
    if(v==null||!Number.isFinite(v))return '—';
    if(unit==='s')return fmt(v*1e12,d)+' ps';
    if(unit==='m')return fmt(v*1e9,d)+' nm';
    if(unit==='Pa')return Math.abs(v)>=1000?fmt(v/1000,d)+' kPa':fmt(v,d)+' Pa';
    return fmt(v,d)+' '+unit;
  }
  for(const option of $('speed').options)option.textContent=fmt(Number(option.value)*S.time*1e12,3)+' ps/s';
  let massKg;
  let gas, applied, example = 'equilibrium', scenario = 'reference', pistonSpeed = .15;
  let playing = false, dirty = false, lastFrame = 0, lastReadout = 0, lastChart = 0;
  let trail = [], lastTrail = 0;
  function status(text) { $('status').textContent = text; }
  function pause() { playing = false; $('play').textContent = 'Play'; }
  function controls() {
    $('play').disabled = dirty; $('step').disabled = dirty;
    $('remove').hidden = !gas.partition;
    const pistonAvailable = !gas.partition && (example === 'piston' || gas.width < gas.config.width-1e-9);
    $('compress').hidden = !pistonAvailable; $('expand').hidden = !pistonAvailable;
    $('compress').disabled = dirty || gas.piston !== 0 || gas.width <= gas.config.width/2+1e-9;
    $('expand').disabled = dirty || gas.piston !== 0 || gas.width >= gas.config.width-1e-9;
    $('stop').hidden = !gas.piston;
    $('bath-label').hidden = !$('thermal').checked;
    $('n').max = $('model').value === 'disks' ? 240 : 600;
    $('inline-n').max = $('n').max;
    $('setup-pending').hidden = !dirty;
    if (applied) $('direct-link').href = setupURL();
    updateSuggestion();
  }
  function readConfig() {
    const c = {...applied};
    for (const f of fields) c[f] = ['model','distribution'].includes(f) ? $(f).value : Number($(f).value);
    c.temperature/=S.temperature;c.mass=massKg/S.mass;c.bath/=S.temperature;
    for(const f of ['width','height','depth'])c[f]*=1e-9/S.length;
    c.dimension=3;
    c.thermal = $('thermal').checked;
    return c;
  }
  function fill(c) {
    const si=U.toSI(c); massKg=si.mass;
    for (const f of fields) $(f).value = ['model','distribution'].includes(f)?si[f]:fmt(['width','height','depth'].includes(f)?si[f]*1e9:si[f],f==='mass'?5:8);
    $('mass-amu').value=massText(massKg/AMU_KG,$('mass-amu'));
    $('thermal').checked = c.thermal; syncInline();
  }
  function syncInline() {
    for (const f of ['n','temperature']) $('inline-'+f).value = $(f).value;
    for (const f of [...fields,'mass-amu']) {
      if (['model','distribution'].includes(f)) continue;
      const minimum = f==='temperature'||f==='bath'?6.5:3.6;
      $(f).style.width = Math.max(minimum,Math.min(16,$(f).value.length+1))+'ch';
    }
  }
  function updateSuggestion(){
    if(!applied)return;
    const r=U.suggested(readConfig(),$('condition').value),valid=Number.isFinite(r.expected)&&r.n>=2&&r.n<=r.maximum;
    $('use-condition').disabled=!valid;
    $('use-condition').textContent=valid?'Use '+r.n+' particles at '+r.temperature+' K':'Count outside simulation limit';
    $('count-suggestion').textContent=Number.isFinite(r.expected)&&r.volume>0?
      `For the initial accessible volume ${quantity(r.volume,'m³')}, the ideal-gas law predicts ${fmt(r.expected,5)} particles. Nearest whole count: ${r.n}. Its ideal pressure is ${quantity(r.roundedPressure,'Pa',4)}.${valid?'':' Reduce the box size or depth; this mode allows 2–'+r.maximum+' particles.'}`:
      'Enter valid box dimensions to calculate the suggested particle count.';
  }
  $('condition').addEventListener('change',updateSuggestion);
  $('use-condition').addEventListener('click',()=>{
    const c=readConfig(),r=U.suggested(c,$('condition').value);
    if(r.n<2||r.n>r.maximum)return;
    c.n=r.n;c.temperature=r.temperature/S.temperature;
    if(init(c,`Initial conditions applied: ${r.n} particles, ${r.temperature} K. The nearest whole count gives ${quantity(r.roundedPressure,'Pa',4)} by the ideal-gas law.`)){scenario='custom';scenarioButtons();controls();}
  });
  function scenarioButtons() {
    $('scenarios').replaceChildren();
    if (!presets[example]) return;
    for (const [id,name] of presets[example].scenarios) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = name;
      b.setAttribute('aria-pressed',String(id===scenario));
      b.addEventListener('click',() => loadPreset(example,id)); $('scenarios').append(b);
    }
  }
  function init(config, message) {
    try {
      const fresh = new Gas({...config,dimension:3}); pause(); gas = fresh; applied = {...gas.config};
      dirty = false; trail = []; lastTrail = 0; $('dirty').hidden = true; $('error').hidden = true;
      fill(applied); controls(); readouts(); drawAll();
      $('state-note').textContent = (applied.model==='ideal'?'Ideal particles · pass through':'Elastic spheres · collide') + (applied.thermal?' · thermal left wall':'');
      $('setup-summary').textContent = ` · ${applied.n} particles · ${applied.model==='ideal'?'ideal':'elastic spheres'}`;
      status(message || 'Ready. Press Play to begin measuring pressure.');
      return true;
    } catch (e) { $('error').hidden = false; $('error').textContent = errorText(e); return false; }
  }
  function loadPreset(id, which='reference') {
    const p = presets[id]; if (!p) return;
    const s = p.scenarios.find(s=>s[0]===which) || p.scenarios.find(s=>s[0]==='reference');
    example = id; scenario = s[0]; pistonSpeed = s[3] || .15;
    $('example').value = id; $('lesson').textContent = p.lesson; scenarioButtons();
    init({...p.config,...s[2]});
  }
  function markDirty() { syncInline(); pause(); dirty = true; $('dirty').hidden = false; controls(); }
  $('example').addEventListener('change',()=>loadPreset($('example').value));
  $('form').addEventListener('input',markDirty);
  function applySettings() {
    for (const f of ['n','temperature']) {
      if (!$('inline-'+f).reportValidity()) return;
    }
    if (!$('form').checkValidity()) {
      $('setup').open = true;
      for (const d of $('form').querySelectorAll('details')) d.open = true;
      $('form').reportValidity(); return;
    }
    const c = readConfig();
    if (init(c,'Your settings are applied. Press Play to begin.')) {
      scenario = 'custom'; scenarioButtons(); controls();
    }
  }
  $('form').addEventListener('submit',e=>{ e.preventDefault(); applySettings(); });
  $('apply-inline').addEventListener('click',applySettings);
  for (const f of ['n','temperature']) {
    $('inline-'+f).addEventListener('input',()=>{ $(f).value = $('inline-'+f).value; markDirty(); });
    $('inline-'+f).addEventListener('keydown',e=>{ if (e.key==='Enter') {e.preventDefault(); applySettings();} });
  }
  $('play').addEventListener('click',()=>{
    playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; lastFrame = 0;
    status(playing ? 'Running. Pressure is measured from wall impacts.' : 'Paused.');
  });
  function step(dt) {
    try { gas.advance(dt); controls(); }
    catch(e) { pause(); $('error').hidden = false; $('error').textContent = e.message; }
  }
  $('step').addEventListener('click',()=>{pause();step(.25);readouts();drawAll();status('Advanced by '+quantity(.25*S.time,'s')+'.');});
  $('reset').addEventListener('click',()=>init(applied,'Reset to the applied initial setup.'));
  $('remove').addEventListener('click',()=>{
    if (gas.removePartition()) {trail=[];readouts();drawAll();controls();status('Partition removed. No work or heat was added. Press Play to watch the expansion.');}
  });
  function piston(target) {
    gas.movePiston(target,pistonSpeed); controls(); readouts();
    status(`Piston set to ${target < gas.width?'compress':'expand'} at ${quantity(pistonSpeed*S.speed,'m/s')}. Press Play if paused.`);
  }
  $('compress').addEventListener('click',()=>piston(gas.config.width/2));
  $('expand').addEventListener('click',()=>piston(gas.config.width));
  $('stop').addEventListener('click',()=>{gas.stopPiston();controls();status('Piston stopped.');});
  $('average').addEventListener('click',()=>{gas.resetMeasurement();readouts();drawCharts();status('Pressure sampling restarted; particle motion, heat and work were preserved.');});
  $('trace').addEventListener('change',()=>{trail=[];drawBox();});
  function readouts() {
    const s = gas.stats();
    $('clock').textContent = 't = '+quantity(s.time*S.time,'s',4);
    $('t').textContent = quantity(s.temperature*S.temperature,'K'); $('a').textContent = quantity(s.volume*S.volume,'m³');
    $('p').textContent = s.sampled < .25 ? 'Sampling…' : quantity(s.pressure*S.pressure,'Pa');
    $('pideal').textContent = quantity(s.idealPressure*S.pressure,'Pa');
    $('pressure-note').textContent = `Pressure averages impulses from all six walls over ${quantity(s.sampled*S.time,'s')} (up to about ${quantity(12*S.time,'s')}). The plot uses a ${quantity(4*S.time,'s')} rolling average. Nonequilibrium motion and finite spheres can differ from the ideal-gas reference.`;
    $('box-note').textContent = gas.partition ? 'The right half is empty. Remove the partition to let the gas expand.' :
      `Left half: ${fmt(100*s.left)}%. This is a projection: particles at different depths can overlap in the picture.`;
    $('speed-note').textContent = gas.config.distribution === 'mono' && !gas.r && !gas.config.thermal && !gas.piston && Math.abs(gas.work)<1e-9 ?
      'Equal speeds persist without particle collisions or a thermal wall. The reference curve is an equilibrium comparison, not a prediction of relaxation.' :
      'Speeds include all three velocity components. The curve is the 3D equilibrium distribution at the current kinetic temperature.';
    $('model-note').hidden = !gas.r;
    $('model-note').textContent = `Elastic spheres occupy ${fmt(s.packing*100,2)}% of the box volume. Their collision radius is ${quantity(gas.r*S.length,'m')}. This dilute hard-sphere model has no attractions; excluded volume produces departures from the ideal limit.`;
    const entries = [['Kinetic energy K',s.energy*S.energy,'J'],['Work on gas W',s.work*S.energy,'J'],['Heat into gas Q',s.heat*S.energy,'J'],
      ['Energy balance residual',s.balance*S.energy,'J'],['Directional Tₓ',s.tx*S.temperature,'K'],['Directional Tᵧ',s.ty*S.temperature,'K'],['Directional T (depth)',s.tz*S.temperature,'K'],
      ['Wall impacts',s.wallCollisions,''],['Sphere collisions',s.pairCollisions,''],['Sphere volume fraction',s.packing,'']];
    $('diagnostics').replaceChildren();
    for (const [label,value,unit] of entries) {const el=document.createElement('div');el.textContent=label+': '+quantity(value,unit,label.includes('residual')?2:3);$('diagnostics').append(el);}
  }
  const palette = ['#347b96','#39765f','#315d25','#746044','#a43865'];
  function canvas(id) {
    const el = $(id), rect = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio||1,2);
    const w = Math.max(160,rect.width), h = Math.max(100,rect.height);
    if (el.width !== Math.round(w*dpr) || el.height !== Math.round(h*dpr)) {el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);}
    const ctx=el.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    ctx.font='11px system-ui, sans-serif';ctx.lineWidth=1;return {ctx,w,h};
  }
  function drawBox() {
    if (!gas) return;
    const {ctx:c,w,h}=canvas('box'), pad=18, scale=Math.min((w-2*pad)/gas.config.width,(h-2*pad-15)/gas.height);
    const ox=(w-gas.config.width*scale)/2,oy=20,xx=x=>ox+x*scale,yy=y=>oy+(gas.height-y)*scale;
    c.fillStyle='#f5f8f1';c.fillRect(ox,oy,gas.config.width*scale,gas.height*scale);
    if (gas.width < gas.config.width-1e-8) {c.fillStyle='#e6eae3';c.fillRect(xx(gas.width),oy,(gas.config.width-gas.width)*scale,gas.height*scale);}
    c.strokeStyle='#819279';c.strokeRect(ox,oy,gas.config.width*scale,gas.height*scale);
    c.strokeStyle='#dce3d7';c.setLineDash([3,5]);c.beginPath();c.moveTo(xx(gas.config.width/2),oy);c.lineTo(xx(gas.config.width/2),yy(0));c.stroke();c.setLineDash([]);
    if (gas.partition || gas.width < gas.config.width-1e-8 || gas.piston) {
      c.strokeStyle='#314b2b';c.lineWidth=3;c.beginPath();c.moveTo(xx(gas.width),oy);c.lineTo(xx(gas.width),yy(0));c.stroke();c.lineWidth=1;
      c.fillStyle='#314b2b';c.fillText(gas.partition?'partition':'piston',Math.max(ox,xx(gas.width)-48),oy-7);
    }
    if (gas.config.thermal) {c.strokeStyle='#a43865';c.lineWidth=4;c.beginPath();c.moveTo(ox,oy);c.lineTo(ox,yy(0));c.stroke();c.lineWidth=1;c.fillStyle='#a43865';c.fillText('thermal wall',ox+6,oy-7);}
    if ($('trace').checked) {
      if (gas.time-lastTrail >= .03) {trail.push([gas.x[0],gas.y[0]]);lastTrail=gas.time;if(trail.length>150)trail.shift();}
      c.strokeStyle='#a4386588';c.lineWidth=1.2;c.beginPath();trail.forEach(([x,y],i)=>i?c.lineTo(xx(x),yy(y)):c.moveTo(xx(x),yy(y)));c.stroke();
    }
    const ref=Math.sqrt(3*gas.config.temperature/gas.config.mass);
    for(let i=0;i<gas.config.n;i++) {
      const speed=Math.hypot(gas.vx[i],gas.vy[i],gas.vz[i]), rad=gas.r ? gas.r*scale : Math.max(1.65,Math.min(2.8,scale*.055));
      c.fillStyle=palette[Math.min(4,Math.floor(speed/ref*2))];c.beginPath();c.arc(xx(gas.x[i]),yy(gas.y[i]),rad,0,2*Math.PI);c.fill();
      if(i===0&&$('trace').checked){c.strokeStyle='#202d20';c.lineWidth=1.4;c.beginPath();c.arc(xx(gas.x[i]),yy(gas.y[i]),rad+2.3,0,2*Math.PI);c.stroke();c.lineWidth=1;}
    }
    c.fillStyle='#526052';c.textAlign='center';c.fillText(quantity(gas.width*S.length,'m')+' × '+quantity(gas.height*S.length,'m')+' · depth '+quantity(gas.depth*S.length,'m'),w/2,Math.min(h-3,yy(0)+18));c.textAlign='left';
  }
  function axes(c,w,h,maxX,maxY,xLabel,formatX=v=>fmt(v,2),formatY=v=>fmt(v,2)) {
    const p={l:43,r:12,t:10,b:29},iw=w-p.l-p.r,ih=h-p.t-p.b;
    const x=v=>p.l+v/maxX*iw,y=v=>p.t+ih-v/maxY*ih;
    c.strokeStyle='#dfe5dc';c.fillStyle='#526052';c.textAlign='right';
    for(let j=0;j<=3;j++){const v=maxY*j/3;c.beginPath();c.moveTo(p.l,y(v));c.lineTo(w-p.r,y(v));c.stroke();c.fillText(formatY(v),p.l-5,y(v)+4);}
    c.textAlign='center';for(let j=0;j<=4;j++){const v=maxX*j/4;c.fillText(formatX(v),x(v),h-15);}
    c.fillText(xLabel,p.l+iw/2,h-2);c.textAlign='left';return {x,y,p,iw,ih};
  }
  function drawSpeeds() {
    const {ctx:c,w,h}=canvas('speeds'),s=gas.stats(),speeds=Array.from(gas.vx,(v,i)=>Math.hypot(v,gas.vy[i],gas.vz[i]));
    const maxX=Math.max(Math.sqrt(2*s.temperature/gas.config.mass)*2.5,...speeds)*1.03;
    const bins=18,counts=Array(bins).fill(0),dv=maxX/bins;
    for(const v of speeds)counts[Math.min(bins-1,Math.floor(v/dv))]++;
    const density=counts.map(n=>n/(gas.config.n*dv));
    const peak=Gas.speedDensity3D(Math.sqrt(2*s.temperature/gas.config.mass),s.temperature,gas.config.mass);
    const a=axes(c,w,h,maxX,Math.max(peak,...density)*1.15,'speed (m/s)',v=>fmt(v*S.speed,3),v=>fmt(v/S.speed,2));
    c.fillStyle='#315d257d';density.forEach((d,i)=>c.fillRect(a.x(i*dv)+.7,a.y(d),a.iw/bins-1.4,a.y(0)-a.y(d)));
    c.strokeStyle='#a43865';c.lineWidth=2;c.beginPath();for(let j=0;j<=160;j++){const v=maxX*j/160,y=Gas.speedDensity3D(v,s.temperature,gas.config.mass);j?c.lineTo(a.x(v),a.y(y)):c.moveTo(a.x(v),a.y(y));}c.stroke();
    c.fillStyle='#526052';c.fillText('probability density (s/m)',a.p.l+5,13);
  }
  function drawPressure() {
    const {ctx:c,w,h}=canvas('pressure'),s=gas.stats(),points=gas.history;
    let rolling=[];
    for(let i=0;i<points.length;i++){
      let impulse=0,weight=0;
      for(let j=i;j>=0&&points[i].time-points[j].time<4;j--){impulse+=points[j].impulse;weight+=points[j].perimeterTime;}
      rolling.push({...points[i],smooth:weight?impulse/weight:0});
    }
    const start=Math.max(0,gas.time-80);rolling=rolling.filter(p=>p.time>=start);
    const maxX=Math.max(12,gas.time-start),maxY=Math.max(s.idealPressure*1.5,...rolling.map(p=>Math.max(p.smooth,p.idealPressure)))*1.1;
    const a=axes(c,w,h,maxX,maxY,'time (ps)',v=>fmt((v+start)*S.time*1e12,3),v=>fmt(v*S.pressure/1000,2));
    c.fillStyle='#526052';c.fillText('pressure (kPa)',a.p.l+5,13);
    for(const [key,color]of [['smooth','#315d25'],['idealPressure','#a43865']]){
      c.strokeStyle=color;c.lineWidth=1.8;c.beginPath();rolling.forEach((p,i)=>i?c.lineTo(a.x(p.time-start),a.y(p[key])):c.moveTo(a.x(p.time-start),a.y(p[key])));c.stroke();
    }
    if(!points.length){c.fillStyle='#526052';c.fillText('Collecting wall impacts…',a.p.l+8,25);}
  }
  function drawCharts(){drawSpeeds();drawPressure();}
  function drawAll(){drawBox();drawCharts();}
  function setupData(){return {format:'talipov-gas-2',units:'SI',example,scenario,pistonSpeed_m_s:pistonSpeed*S.speed,condition:$('condition').value,config:U.toSI(applied)};}
  function decodeSetup(data){
    if(data.format==='talipov-gas-2'&&data.units==='SI')return U.fromSI(data.config);
    if(data.format==='talipov-gas-1')return {...data.config,depth:data.config.depth||4,dimension:3};
    throw Error('This is not a supported gas setup.');
  }
  function restoreLabels(data){
    example=presets[data.example]?data.example:'equilibrium';scenario=data.scenario||'custom';
    const speed=data.format==='talipov-gas-2'?data.pistonSpeed_m_s/S.speed:data.pistonSpeed;
    pistonSpeed=Number.isFinite(speed)&&speed>0&&speed<=.6?speed:.15;
    if(U.conditions[data.condition])$('condition').value=data.condition;
    $('example').value=example;$('lesson').textContent=presets[example].lesson;scenarioButtons();controls();
  }
  function setupURL(){const url=new URL(location.href);url.hash='ideal-gas-model';url.search='';url.searchParams.set('setup',JSON.stringify(setupData()));return url.href;}
  function download(name,text,type){const blob=new Blob([text],{type});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $('save').addEventListener('click',()=>download('gas-setup.json',JSON.stringify(setupData(),null,2),'application/json'));
  $('open').addEventListener('change',async()=>{
    try {const f=$('open').files[0];if(!f)return;if(f.size>50000)throw Error('Use a gas setup file smaller than 50 kB.');const data=JSON.parse(await f.text());
      if(!init(decodeSetup(data),'Saved initial setup loaded in SI units.'))return;
      restoreLabels(data);
    }catch(e){$('error').hidden=false;$('error').textContent=e.message;}finally{$('open').value='';}
  });
  $('link').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(setupURL());status('Setup link copied. It opens the initial setup, not the current particle positions.');}
    catch{status('Copy is unavailable here. Save the setup file to share these settings.');}
  });
  $('csv').addEventListener('click',()=>{
    const keys=['time_s','width_m','height_m','depth_m','volume_m3','temperature_K','energy_J','ideal_pressure_Pa','wall_pressure_Pa','bin_duration_s','impulse_kg_m_s','surface_area_time_m2_s','work_on_gas_J','heat_into_gas_J'];
    const rows=gas.history.map(p=>[p.time*S.time,p.width*S.length,gas.height*S.length,gas.depth*S.length,p.volume*S.volume,p.temperature*S.temperature,p.energy*S.energy,p.idealPressure*S.pressure,p.pressure*S.pressure,p.duration*S.time,p.impulse*S.mass*S.speed,p.perimeterTime*S.length**2*S.time,p.work*S.energy,p.heat*S.energy]);
    download('gas-measurements.csv',keys.join(',')+'\n'+rows.map(row=>row.join(',')).join('\n'),'text/csv');
    status('Measurement bins exported in SI units. wall_pressure_Pa is the raw bin average.');
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();status('Paused while the page is hidden. Press Play to resume.');}});
  window.addEventListener('resize',drawAll);
  const q=new URLSearchParams(location.search);
  loadPreset(presets[q.get('example')]?q.get('example'):'equilibrium',q.get('scenario')||'reference');
  if(q.has('setup')){
    try{const data=JSON.parse(q.get('setup'));
      if(init(decodeSetup(data),'Shared initial setup loaded in SI units.'))restoreLabels(data);
    }catch(e){$('error').hidden=false;$('error').textContent=e.message;}
  }
  function frame(now){
    if(playing&&gas){
      const real=lastFrame?Math.min(.05,(now-lastFrame)/1000):0;
      step(real*Number($('speed').value));
      if(now-lastReadout>200){readouts();lastReadout=now;}
      if(now-lastChart>120){drawCharts();lastChart=now;}
      drawBox();
    }
    lastFrame=now;requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
