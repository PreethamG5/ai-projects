// Version 16: faults found by running everything inside a real n8n. Overlapping runs no longer leave two drafts for one person.
function upgrade16(W){
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d,c]=W;
const swap=(w,name,a,b)=>{const x=w.nodes.find(n=>n.name===name);if(!x)throw new Error('missing step '+name);if(!x.parameters.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.parameters.jsCode=x.parameters.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v15 ',' v16 ');
for(const w of [o,c]){
 swap(w,'Drafts to save',"return $input.all().map(i=>i.json).filter(r=>r.draftStatus)","// Contacts were read again just now. No draft if the person said stop meanwhile, or another run already dealt with them.\nconst fresh={};for(const i of $input.all())if(i.json.key)fresh[i.json.key]=i.json;\nconst taken=r=>{const m=fresh[r.key],old=r.memory||{};return !!m&&(m.queue==='Do not contact'||m.emailStatus==='unsubscribed'||(m.emailStatus||'')!==(old.emailStatus||'')||(Number(m.tries)||0)!==(Number(old.tries)||0)||(m.lastReplyIds||'')!==(old.lastReplyIds||''));};\nreturn $('All results').all().map(i=>i.json).filter(r=>r.draftStatus&&!taken(r))");
 const k=w.connections;k['All results'].main[0]=k['All results'].main[0].filter(x=>x.node!=='Drafts to save');k['Read contacts again'].main[0].push({node:'Drafts to save',type:'main',index:0});
 // The contact must not wait for a draft that was not saved
 swap(w,'Contacts to save'," return {json:pick(row,CONTACT_COLS)};"," if((Number(m.tries)||0)!==(Number(old.tries)||0)&&fresh[r.key])for(const c of ['tries','lastCalledDay','emailStatus','variant','transcript','brief','reason','nextStep','queue','nextContactDay','nextContactHour','handoffDay'])row[c]=m[c];\n return {json:pick(row,CONTACT_COLS)};");
}
// Two drafts written for one person on one day: only the first goes out
swap(s,'Send gate'," else if(busy.has(d.key)||busy.has(low(d.to))"," else if(!isAnswer&&d.createdDay&&(twice.has(d.key+d.createdDay)||drafts.some(x=>x.key===d.key&&x.draftId!==d.draftId&&x.createdDay===d.createdDay&&x.emailType!=='answer to their question'&&/^send|^sent/.test(String(x.status))))){decision='cancel';note='a second email written on the same day';}\n else if(busy.has(d.key)||busy.has(low(d.to))");
swap(s,'Send gate',"room--;busy.add(d.key);","room--;busy.add(d.key);if(!isAnswer)twice.add(d.key+d.createdDay);");
swap(s,'Send gate',"out=[],busy=new Set();","out=[],busy=new Set(),twice=new Set();");
swap(d,'Desk page',"<li>SPF, DKIM and DMARC","<li>Workflow 3 is published, and the unsubscribe link in a test email opens a page.</li><li>SPF, DKIM and DMARC");
return W;
}
if(typeof module!=='undefined')module.exports=upgrade16;
