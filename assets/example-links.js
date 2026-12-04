/* Share a known worked example; custom inputs are never serialized here. */
window.TalipovExamples = {
  mount(container) {
    const row=document.createElement('p');row.className='example-share';
    const link=document.createElement('a');link.textContent='Open this example directly';
    const copy=document.createElement('button');copy.type='button';copy.textContent='Copy example link';
    const note=document.createElement('span');note.setAttribute('role','status');
    row.append(link,' ',copy,' ',note);container.append(row);
    copy.addEventListener('click',async()=>{
      try { await navigator.clipboard.writeText(link.href); note.textContent='Link copied.'; }
      catch { note.textContent='Use the example link to open or copy its address.'; }
    });
    return (example, scenario=null)=>{
      note.textContent='';
      if(!example){row.hidden=true;return;}
      const url=new URL(location.href);
      url.searchParams.delete('example');url.searchParams.delete('scenario');url.hash='';
      url.searchParams.set('example',example);
      if(scenario!==null)url.searchParams.set('scenario',String(scenario));
      link.href=url.href;row.hidden=false;
    };
  }
};
