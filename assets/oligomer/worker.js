'use strict';
importScripts('core.js');
self.onmessage = ({data}) => {
  try {
    const {mode,params,low,high}=data;
    if(mode==='single') self.postMessage({type:'done',mode,result:OligomerModel.solve(params)});
    else {
      if(!Number.isInteger(low)||!Number.isInteger(high)||low<2||high>40||low>high||high-low>20)throw Error('Choose an increasing range within 2–40, with no more than 21 chain lengths.');
      const results=[];
      for(let n=low;n<=high;n++) {
        results.push(OligomerModel.solve({...params,n}));
        self.postMessage({type:'progress',done:n-low+1,total:high-low+1});
      }
      self.postMessage({type:'done',mode,result:results});
    }
  } catch(e){self.postMessage({type:'error',message:e.message});}
};
