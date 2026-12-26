/* Physical units for the event solver. Internal scales never alter the physics. */
(function(host){
  'use strict';
  const kB=1.380649e-23;
  const scale={length:2.5e-9,temperature:300,mass:6.6335e-26};
  scale.energy=kB*scale.temperature;
  scale.time=scale.length*Math.sqrt(scale.mass/scale.energy);
  scale.speed=scale.length/scale.time;
  scale.pressure=scale.energy/scale.length**3;
  scale.volume=scale.length**3;
  const conditions={normal:{name:'Normal · 0 °C, 1 atm',temperature:273.15,pressure:101325},
    iupac:{name:'IUPAC STP · 0 °C, 1 bar',temperature:273.15,pressure:100000}};
  function toSI(c){return {...c,dimension:3,temperature:c.temperature*scale.temperature,mass:c.mass*scale.mass,
    width:c.width*scale.length,height:c.height*scale.length,depth:c.depth*scale.length,bath:c.bath*scale.temperature};}
  function fromSI(c){return {...c,dimension:3,temperature:c.temperature/scale.temperature,mass:c.mass/scale.mass,
    width:c.width/scale.length,height:c.height/scale.length,depth:c.depth/scale.length,bath:c.bath/scale.temperature};}
  function suggested(c,key='normal'){
    const standard=conditions[key];if(!standard)throw Error('Unknown reference condition.');
    const volume=c.width*(c.partition ? .5 : 1)*c.height*c.depth*scale.volume;
    const expected=standard.pressure*volume/(kB*standard.temperature),n=Math.round(expected);
    return {volume,expected,n,temperature:standard.temperature,pressure:standard.pressure,
      roundedPressure:n*kB*standard.temperature/volume,maximum:c.model==='disks'?240:600};
  }
  const api={kB,scale,conditions,toSI,fromSI,suggested};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else host.TalipovGasUnits=api;
})(typeof globalThis!=='undefined'?globalThis:this);
