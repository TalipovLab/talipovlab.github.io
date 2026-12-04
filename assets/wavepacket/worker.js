importScripts('core.js?v=20261204-1');
let sim=null;
self.onmessage=({data})=>{try{
 if(data.type==='init')sim=new Wavepacket.Simulation(data.config);
 else if(data.type==='advance'){if(!sim)throw Error('Set up a model first.');sim.advance(data.count);}
 else throw Error('Unknown calculation request.');
 self.postMessage({type:'snapshot',data:sim.snapshot()});
}catch(e){self.postMessage({type:'error',message:e.message||String(e)});}};
