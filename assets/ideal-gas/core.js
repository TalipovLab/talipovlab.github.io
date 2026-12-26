/* Talipov Lab gas model. Reduced-unit event mechanics; SI conversion in units.js.
   Exact ballistic flight between hard-wall/hard-disk events, up to rounding.
   No finite-time force integration or overlap repair. */
(function (host) {
  'use strict';
  const EPS = 1e-10;
  function validate(input = {}) {
    const c = Object.assign({ n: 160, mass: 1, temperature: 1, width: 12, height: 8, depth: 4, dimension: 2,
      model: 'ideal', distribution: 'maxwell', partition: false, thermal: false,
      bath: 2, seed: 271828 }, input);
    for (const [key, min, max] of [['n', 2, 600], ['mass', .02, 20],
      ['temperature', .1, 5], ['width', 8, 16], ['height', 4, 12], ['depth', 2, 16], ['bath', .1, 8]]) {
      c[key] = Number(c[key]);
      if (!Number.isFinite(c[key]) || c[key] < min || c[key] > max)
        throw Error(`${key} must be between ${min} and ${max}.`);
    }
    if (!Number.isInteger(c.n)) throw Error('Particle count must be a whole number.');
    if (![2,3].includes(c.dimension)) throw Error('Dimension must be 2 or 3.');
    if (!['ideal', 'disks'].includes(c.model)) throw Error('Choose ideal particles or elastic disks.');
    if (!['maxwell', 'mono'].includes(c.distribution)) throw Error('Choose thermal or equal initial speeds.');
    if (c.model === 'disks' && c.n > 240) throw Error('Use at most 240 particles with disk collisions.');
    c.partition = !!c.partition; c.thermal = !!c.thermal;
    c.seed = Number(c.seed);
    if (!Number.isInteger(c.seed) || c.seed < 1 || c.seed > 2147483647)
      throw Error('Seed must be a whole number between 1 and 2147483647.');
    return c;
  }
  class Gas {
    constructor(input) {
      this.config = validate(input);
      const c = this.config;
      this.r = c.model === 'disks' ? .075 : 0;
      this.width = c.partition ? c.width / 2 : c.width;
      this.partition = c.partition; this.height = c.height;
      this.depth = c.depth; this.dimension = c.dimension;
      this.piston = 0; this.target = this.width;
      this.time = 0; this.work = 0; this.heat = 0; this.pairCollisions = 0; this.wallCollisions = 0;
      this.state = c.seed >>> 0;
      this.x = new Float64Array(c.n); this.y = new Float64Array(c.n);
      this.vx = new Float64Array(c.n); this.vy = new Float64Array(c.n);
      this.z = new Float64Array(c.n); this.vz = new Float64Array(c.n);
      this.history = []; this.bin = this.emptyBin(); this.measurementStart = 0;
      this.sampleDt = .25; this.nextSample = this.sampleDt;
      for (let i = 0; i < c.n; i++) {
        let placed = false;
        for (let tries = 0; tries < 30000; tries++) {
          const x = this.r + (this.width - 2 * this.r) * this.random();
          const y = this.r + (this.height - 2 * this.r) * this.random();
          const z = this.dimension === 3 ? this.r + (this.depth - 2*this.r) * this.random() : 0;
          let good = true;
          if (this.r) for (let j = 0; j < i; j++)
            if ((x-this.x[j])**2 + (y-this.y[j])**2 + (z-this.z[j])**2 < (2.02*this.r)**2) { good = false; break; }
          if (good) { this.x[i] = x; this.y[i] = y; this.z[i] = z; placed = true; break; }
        }
        if (!placed) throw Error('Could not place nonoverlapping disks; use fewer particles.');
        if (c.distribution === 'mono') {
          const a = 2 * Math.PI * this.random();
          const z = this.dimension === 3 ? 2*this.random()-1 : 0;
          const radial = Math.sqrt(1-z*z);
          this.vx[i] = radial*Math.cos(a); this.vy[i] = radial*Math.sin(a); this.vz[i] = z;
        } else { this.vx[i] = this.normal(); this.vy[i] = this.normal(); if (this.dimension===3) this.vz[i] = this.normal(); }
      }
      // Fix the requested initial K/N without changing the shape of the sample.
      const scale = Math.sqrt(this.dimension/2 * c.n * c.temperature / this.energy());
      for (let i = 0; i < c.n; i++) { this.vx[i] *= scale; this.vy[i] *= scale; this.vz[i] *= scale; }
      this.initialEnergy = this.energy();
      this.initialSpeeds = Array.from(this.vx, (v, i) => Math.hypot(v, this.vy[i], this.vz[i]));
    }
    random() {
      this.state = (this.state + 0x6D2B79F5) >>> 0;
      let t = this.state;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    openRandom() { return Math.max(Number.MIN_VALUE, this.random()); }
    normal() { return Math.sqrt(-2*Math.log(this.openRandom())) * Math.cos(2*Math.PI*this.random()); }
    energy() {
      let sum = 0;
      for (let i = 0; i < this.config.n; i++) sum += this.vx[i]**2 + this.vy[i]**2 + this.vz[i]**2;
      return .5 * this.config.mass * sum;
    }
    emptyBin() { return { duration: 0, perimeterTime: 0, impulse: 0 }; }
    removePartition() {
      if (!this.partition) return false;
      this.partition = false; this.width = this.config.width; this.target = this.width;
      this.resetMeasurement(); return true;
    }
    movePiston(target, speed = .15) {
      if (this.partition) throw Error('Remove the partition before moving the outer wall.');
      if (!Number.isFinite(target) || target < this.config.width/2 || target > this.config.width)
        throw Error('Piston target must be inside the displayed box.');
      if (!(speed > 0 && speed <= .6)) throw Error('Piston speed must be positive and at most 0.6.');
      this.target = target;
      this.piston = Math.abs(target-this.width) < EPS ? 0 : Math.sign(target-this.width)*speed;
      this.resetMeasurement();
    }
    stopPiston() { this.piston = 0; this.target = this.width; }
    resetMeasurement() {
      // Geometry changes discard a partial pressure bin; work/heat are cumulative.
      this.measurementStart = this.time;
      this.bin = this.emptyBin(); this.nextSample = this.time + this.sampleDt;
    }
    fly(dt) {
      if (!(dt > 0)) return;
      for (let i = 0; i < this.config.n; i++) {
        this.x[i] += this.vx[i]*dt; this.y[i] += this.vy[i]*dt;
        this.z[i] += this.vz[i]*dt;
      }
      const nextWidth = this.width + this.piston*dt;
      this.bin.perimeterTime += this.dimension === 3 ?
        ((this.width+nextWidth)*(this.height+this.depth)+2*this.height*this.depth)*dt :
        (this.width+nextWidth+2*this.height)*dt;
      this.bin.duration += dt;
      this.width = nextWidth; this.time += dt;
    }
    earliest(horizon) {
      let best = horizon, event = null;
      const choose = (t, kind, i, j = -1) => {
        if (t >= -EPS && t <= best) { best = Math.max(0,t); event = {kind,i,j}; }
      };
      const n = this.config.n, r = this.r;
      for (let i = 0; i < n; i++) {
        const vx = this.vx[i], vy = this.vy[i];
        if (vx < -EPS) choose((r-this.x[i])/vx, 'left', i);
        if (vx-this.piston > EPS) choose((this.width-r-this.x[i])/(vx-this.piston), 'right', i);
        if (vy < -EPS) choose((r-this.y[i])/vy, 'bottom', i);
        if (vy > EPS) choose((this.height-r-this.y[i])/vy, 'top', i);
        if (this.dimension===3) {
          if (this.vz[i] < -EPS) choose((r-this.z[i])/this.vz[i], 'front', i);
          if (this.vz[i] > EPS) choose((this.depth-r-this.z[i])/this.vz[i], 'back', i);
        }
      }
      if (r) for (let i = 0; i < n; i++) for (let j = i+1; j < n; j++) {
        const dx = this.x[j]-this.x[i], dy = this.y[j]-this.y[i], dz = this.z[j]-this.z[i];
        const dvx = this.vx[j]-this.vx[i], dvy = this.vy[j]-this.vy[i], dvz = this.vz[j]-this.vz[i];
        const b = dx*dvx + dy*dvy + dz*dvz;
        if (b >= -EPS) continue;
        const a = dvx*dvx+dvy*dvy+dvz*dvz, c = dx*dx+dy*dy+dz*dz-4*r*r;
        // Reject pairs that cannot touch within the remaining interval.
        if (c > 0 && -b*horizon < c/2 && c+2*b*horizon+a*horizon*horizon > 0) continue;
        const d = b*b-a*c;
        if (d <= 0) continue;
        const t = c <= 0 ? 0 : c/(-b+Math.sqrt(d));
        choose(t, 'pair', i, j);
      }
      return {dt:best,event};
    }
    collide(e) {
      const i = e.i, m = this.config.mass;
      if (e.kind === 'pair') {
        const j = e.j, dx = this.x[j]-this.x[i], dy = this.y[j]-this.y[i], dz = this.z[j]-this.z[i];
        const distance = Math.hypot(dx,dy,dz), nx = dx/distance, ny = dy/distance, nz = dz/distance;
        const q = (this.vx[i]-this.vx[j])*nx + (this.vy[i]-this.vy[j])*ny + (this.vz[i]-this.vz[j])*nz;
        this.vx[i] -= q*nx; this.vy[i] -= q*ny;
        this.vx[j] += q*nx; this.vy[j] += q*ny;
        this.vz[i] -= q*nz; this.vz[j] += q*nz;
        this.pairCollisions++; return;
      }
      const particleEnergy = () => .5*m*(this.vx[i]**2+this.vy[i]**2+this.vz[i]**2);
      const before = particleEnergy();
      let impulse;
      if (e.kind === 'left') {
        this.x[i] = this.r;
        const incoming = this.vx[i];
        if (this.config.thermal) {
          // Flux-weighted outgoing normal speed, Gaussian tangential speed.
          // A half Gaussian normal speed would produce the wrong equilibrium.
          const sigma = Math.sqrt(this.config.bath/m);
          this.vx[i] = sigma*Math.sqrt(-2*Math.log(this.openRandom()));
          this.vy[i] = sigma*this.normal();
          if (this.dimension===3) this.vz[i] = sigma*this.normal();
          this.heat += particleEnergy()-before;
        } else this.vx[i] = -incoming;
        impulse = m*(this.vx[i]-incoming);
      } else if (e.kind === 'right') {
        this.x[i] = this.width-this.r;
        const incoming = this.vx[i];
        this.vx[i] = 2*this.piston-incoming;
        impulse = m*(incoming-this.vx[i]);
        this.work += particleEnergy()-before;
      } else if (e.kind === 'front' || e.kind === 'back') {
        this.z[i] = e.kind === 'front' ? this.r : this.depth-this.r;
        impulse = 2*m*Math.abs(this.vz[i]); this.vz[i] *= -1;
      } else {
        this.y[i] = e.kind === 'bottom' ? this.r : this.height-this.r;
        impulse = 2*m*Math.abs(this.vy[i]); this.vy[i] *= -1;
      }
      this.bin.impulse += impulse; this.wallCollisions++;
    }
    sample() {
      const b = this.bin, k = this.energy();
      this.history.push({time:this.time, width:this.width, area:this.width*this.height, volume:this.width*this.height*this.depth,
        temperature:2*k/(this.dimension*this.config.n), energy:k, idealPressure:2*k/(this.dimension*this.width*this.height*(this.dimension===3?this.depth:1)),
        work:this.work, heat:this.heat, impulse:b.impulse,
        perimeterTime:b.perimeterTime, duration:b.duration,
        pressure:b.perimeterTime ? b.impulse/b.perimeterTime : 0});
      if (this.history.length > 1600) this.history.shift();
      this.bin = this.emptyBin(); this.nextSample = this.time+this.sampleDt;
    }
    advance(duration) {
      if (!(duration >= 0 && Number.isFinite(duration) && duration <= 10)) throw Error('Invalid advance interval.');
      const end = this.time+duration; let events = 0;
      while (this.time < end-EPS) {
        const stop = this.piston ? (this.target-this.width)/this.piston : Infinity;
        const horizon = Math.max(0,Math.min(end-this.time, this.nextSample-this.time, stop));
        const next = this.earliest(horizon);
        this.fly(next.dt);
        if (next.event) this.collide(next.event);
        if (this.piston && Math.abs(this.width-this.target) < EPS) {
          this.width = this.target; this.piston = 0;
        }
        if (this.time >= this.nextSample-EPS) this.sample();
        if (++events > 50000) throw Error('Too many collision events. Pause and reduce the particle count or playback speed.');
      }
      return this.stats();
    }
    stats(window = 12) {
      const k = this.energy(); let impulse = this.bin.impulse, weight = this.bin.perimeterTime, sampled = this.bin.duration;
      for (let j = this.history.length-1; j >= 0; j--) {
        const b = this.history[j]; if (this.time-b.time >= window || b.time <= this.measurementStart+EPS) break;
        impulse += b.impulse; weight += b.perimeterTime; sampled += b.duration;
      }
      let kx = 0, ky = 0, kz = 0, left = 0;
      for (let i = 0; i < this.config.n; i++) {
        kx += this.vx[i]**2; ky += this.vy[i]**2;
        kz += this.vz[i]**2;
        if (this.x[i] < this.config.width/2) left++;
      }
      return {time:this.time, area:this.width*this.height, volume:this.width*this.height*this.depth, temperature:2*k/(this.dimension*this.config.n),
        energy:k, pressure:weight ? impulse/weight : null, sampled,
        idealPressure:2*k/(this.dimension*this.width*this.height*(this.dimension===3?this.depth:1)), left:left/this.config.n,
        tx:this.config.mass*kx/this.config.n, ty:this.config.mass*ky/this.config.n,
        tz:this.config.mass*kz/this.config.n,
        work:this.work, heat:this.heat, balance:k-this.initialEnergy-this.work-this.heat,
        packing:this.dimension===3 ? this.config.n*4*Math.PI*this.r**3/(3*this.width*this.height*this.depth) : this.config.n*Math.PI*this.r*this.r/(this.width*this.height),
        wallCollisions:this.wallCollisions, pairCollisions:this.pairCollisions};
    }
    static speedDensity(v, temperature, mass = 1) {
      return v < 0 ? 0 : mass*v/temperature*Math.exp(-mass*v*v/(2*temperature));
    }
    static speedDensity3D(v, temperature, mass = 1) {
      return v < 0 ? 0 : 4*Math.PI*(mass/(2*Math.PI*temperature))**1.5*v*v*Math.exp(-mass*v*v/(2*temperature));
    }
  }
  const api = {Gas,validate};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else host.TalipovGas = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
