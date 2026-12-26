/* Static HTML contains every listing; filters and expiry use self-hosted data. */
(function(){
 'use strict';
 const day=86400000;
 function localDate(now,zone){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;
 }
 function state(entry,kind,now,policy){
  const today=localDate(now,entry.timezone||'UTC');
  const age=Math.floor((Date.parse(today+'T00:00:00Z')-Date.parse(entry.checked+'T00:00:00Z'))/day);
  const end=kind==='conferences'?entry.end:entry.deadline;
  return {visible:!!end&&today<=end&&age<=policy.maximum_age_days[kind],deadlinePassed:!!entry.deadline&&today>entry.deadline,today,age};
 }
 function plain(text){return String(text||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
 function matches(entry,query,region,kind){
  const haystack=plain([entry.name,entry.place,entry.summary,entry.kind,entry.region].join(' '));
  return (!region||entry.region===region)&&(!kind||entry.kind===kind)&&plain(query).trim().split(/\s+/).every(word=>haystack.includes(word));
 }
 function passedLabel(entry){return entry.deadline_kind==='application'?'Application deadline has passed.':entry.deadline_kind==='poster'?'Poster abstract deadline has passed.':'Abstract deadline has passed.';}
 if(typeof module!=='undefined'&&module.exports){module.exports={localDate,state,matches,passedLabel};return;}
 const script=document.currentScript;if(!script)return;
 function el(tag,text){const node=document.createElement(tag);if(text)node.textContent=text;return node;}
 document.addEventListener('DOMContentLoaded',async()=>{
  try{
   const response=await fetch(new URL('resource-listings.json',script.src),{credentials:'same-origin'});if(!response.ok)return;
   const data=await response.json(),now=new Date();
   let available=0;
   for(const entry of data.opportunities){
    const row=document.getElementById(entry.id);if(!row)continue;
    const s=state(entry,'opportunities',now,data);row.hidden=!s.visible;if(s.visible)available++;
   }
   if(!available){const grid=document.getElementById('opportunity-list');if(grid){const p=el('p','See the official job boards below for current openings.');p.className='rh-empty';grid.after(p);}}
   const grid=document.getElementById('meeting-list'),host=document.getElementById('meeting-controls'),count=document.getElementById('meeting-count');
   if(!grid)return;
   const empty=el('p');empty.className='rh-empty';empty.hidden=true;grid.after(empty);
   let search,region,type;
   function filter(){
    let shown=0,active=0;
    for(const entry of data.conferences){
     const row=document.getElementById(entry.id);if(!row)continue;
     const s=state(entry,'conferences',now,data);if(s.visible)active++;
     const visible=s.visible&&matches(entry,search?.value||'',region?.value||'',type?.value||'');row.hidden=!visible;if(visible)shown++;
     if(s.deadlinePassed){const label=row.querySelector('.wrap_rh-deadline');if(label)label.textContent=passedLabel(entry);}
    }
    if(count)count.textContent=shown+' of '+active+' meetings and schools shown.';
    empty.hidden=shown>0;empty.textContent=active?'No matching meetings. Clear the filters or browse the official calendars below.':'See the official calendars below for upcoming meetings.';
   }
   if(host){
    const form=el('form');form.className='rh-meeting-filters';form.setAttribute('aria-label','Filter meetings');form.addEventListener('submit',event=>event.preventDefault());
    function field(label,id,node,cls){const l=el('label',label);l.htmlFor=id;if(cls)l.className=cls;node.id=id;node.setAttribute('aria-controls','meeting-list');l.append(node);form.append(l);return node;}
    search=el('input');search.type='search';search.placeholder='Name, topic, or location';field('Search meetings','resource-meeting-search',search,'rh-filter-search');
    function select(label,id,values){const node=el('select');const all=el('option','All '+label.toLowerCase());all.value='';node.append(all);for(const value of values){const opt=el('option',value);opt.value=value;node.append(opt);}field(label,id,node);return node;}
    region=select('Regions','resource-meeting-region',[...new Set(data.conferences.map(e=>e.region))].sort());
    type=select('Types','resource-meeting-type',['Conference','Workshop','School']);
    const clear=el('button','Clear filters');clear.type='button';clear.addEventListener('click',()=>{search.value='';region.value='';type.value='';filter();});form.append(clear);
    search.addEventListener('input',filter);region.addEventListener('change',filter);type.addEventListener('change',filter);host.replaceChildren(form);
   }
   if(count){count.setAttribute('role','status');count.setAttribute('aria-live','polite');}
   filter();
  }catch(_){/* Explicit dates and official source links remain in ordinary HTML. */}
 });
})();
