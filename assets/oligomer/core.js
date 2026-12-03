/* Quadratic multistate model, ported from TalipovLab's original Python model.
 * H_ii / lambda = (i-x)^2 + delta_i; H_ij / lambda = v_|i-j|.
 * Real symmetric Jacobi diagonalization; no external numerical dependencies.
 */
(function (root) {
  'use strict';
  function validate(p) {
    if (!Number.isInteger(p.n) || p.n < 2 || p.n > 40) throw Error('Use an integer chain length from 2 to 40.');
    if (!Array.isArray(p.couplings) || !p.couplings.length || p.couplings.length > 39 || p.couplings.some(v => !Number.isFinite(v) || Math.abs(v) > 100)) throw Error('Enter 1–39 finite coupling values between −100 and 100.');
    if (!Array.isArray(p.ends) || p.ends.length !== 2 || p.ends.some(v => !Number.isFinite(v) || Math.abs(v) > 100)) throw Error('Enter two finite end shifts between −100 and 100.');
    return p;
  }
  function matrix(p, x) {
    const n = p.n, a = new Float64Array(n*n);
    for (let i=0;i<n;i++) {
      a[i*n+i] = (i-x)**2 + (i===0?p.ends[0]:i===n-1?p.ends[1]:0);
      for (let j=i+1;j<n;j++) a[i*n+j]=a[j*n+i]=p.couplings[j-i-1] || 0;
    }
    return a;
  }
  function eigen(input, n, vectors=true) {
    const a=Float64Array.from(input), v=vectors?new Float64Array(n*n):null;
    if (v) for(let i=0;i<n;i++)v[i*n+i]=1;
    let converged=false;
    const tolerance=2e-13*Math.max(1,...Array.from(a,Math.abs));
    for(let sweep=0;sweep<80;sweep++) {
      let largest=0;
      for(let p=0;p<n-1;p++) for(let q=p+1;q<n;q++) {
        const apq=a[p*n+q]; largest=Math.max(largest,Math.abs(apq));
        if(Math.abs(apq)<tolerance)continue;
        const tau=(a[q*n+q]-a[p*n+p])/(2*apq);
        const t=(tau>=0?1:-1)/(Math.abs(tau)+Math.hypot(1,tau));
        const c=1/Math.hypot(1,t), s=t*c;
        a[p*n+p]-=t*apq; a[q*n+q]+=t*apq; a[p*n+q]=a[q*n+p]=0;
        for(let k=0;k<n;k++) if(k!==p&&k!==q) {
          const kp=a[k*n+p], kq=a[k*n+q];
          a[k*n+p]=a[p*n+k]=c*kp-s*kq;
          a[k*n+q]=a[q*n+k]=s*kp+c*kq;
        }
        if(v) for(let k=0;k<n;k++) {
          const kp=v[k*n+p],kq=v[k*n+q];v[k*n+p]=c*kp-s*kq;v[k*n+q]=s*kp+c*kq;
        }
      }
      if(largest<tolerance){converged=true;break;}
    }
    if(!converged)throw Error('The eigensolver did not converge. Try smaller parameter magnitudes.');
    const order=Array.from({length:n},(_,i)=>i).sort((i,j)=>a[i*n+i]-a[j*n+j]);
    return {values:order.map(i=>a[i*n+i]), vectors:v?order.map(j=>Array.from({length:n},(_,i)=>v[i*n+j])):null};
  }
  function at(p,x) {
    const e=eigen(matrix(p,x),p.n), q=e.vectors[0].map(v=>v*v);
    return {x, energies:e.values, charges:q, participation:1/q.reduce((s,v)=>s+v*v,0), degenerate:e.values[1]-e.values[0]<1e-9};
  }
  function refine(p,a,b) {
    const ratio=(Math.sqrt(5)-1)/2, f=x=>eigen(matrix(p,x),p.n,false).values[0];
    let c=b-ratio*(b-a),d=a+ratio*(b-a),fc=f(c),fd=f(d);
    for(let i=0;i<60&&b-a>1e-8;i++) {
      if(fc<fd){b=d;d=c;fd=fc;c=b-ratio*(b-a);fc=f(c);}
      else {a=c;c=d;fc=fd;d=a+ratio*(b-a);fd=f(d);}
    }
    return at(p,(a+b)/2);
  }
  function solve(p) {
    validate(p);
    const curve=[],step=.05,count=p.n*20;
    for(let k=0;k<=count;k++) {
      const x=-.5+k*step, e=eigen(matrix(p,x),p.n,false).values;
      curve.push({x,e0:e[0],e1:e[1]});
    }
    let candidates=[];
    for(let k=1;k<curve.length-1;k++) if(curve[k].e0<=curve[k-1].e0&&curve[k].e0<=curve[k+1].e0) candidates.push(refine(p,curve[k-1].x,curve[k+1].x));
    if(!candidates.length)throw Error('No interior minimum was located. Check the model parameters.');
    const best=Math.min(...candidates.map(c=>c.energies[0]));
    const equal=candidates.filter(c=>Math.abs(c.energies[0]-best)<1e-8).sort((a,b)=>a.x-b.x);
    // Keep the physical left/right order. Do not mirror the population vector.
    const minimum=equal[0];
    return {params:{n:p.n,couplings:p.couplings.slice(),ends:p.ends.slice()}, curve, minimum,
      minima:candidates.map(c=>({x:c.x,energy:c.energies[0]})),equivalentMinima:equal.length};
  }
  const api={validate,matrix,eigen,at,solve};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.OligomerModel=api;
})(typeof self!=='undefined'?self:globalThis);
