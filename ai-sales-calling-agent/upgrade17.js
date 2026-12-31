// Version 17: fast with big lists, and no emails to approve for people who said stop. Found with 2,000 leads in a real n8n.
function upgrade17(W){
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d]=W;
const swap=(w,name,a,b)=>{const x=w.nodes.find(n=>n.name===name);if(!x)throw new Error('missing step '+name);if(!x.parameters.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.parameters.jsCode=x.parameters.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v16 ',' v17 ');
// People who only wait for a free place stay due and are not saved again. Promised calls still move to the next working day.
swap(o,'Skipped',"save:optOut||done||wait}","save:optOut||done||(wait&&!(l.followUp===true&&!!m.key&&m.queue!=='Callback'))}");
// Emails for people who said stop leave the approval list
swap(d,'Desk page',"const wait=drafts.filter(d=>d.status==='waiting approval'),chk=drafts.filter(d=>d.status==='check by hand');","const stopped=(all=>{const s=new Set();for(const c of all)if(c.queue==='Do not contact'||c.emailStatus==='unsubscribed'){s.add(c.key);if(c.email)s.add(String(c.email).toLowerCase());}return d=>s.has(d.key)||s.has(String(d.to||'-').toLowerCase());})(contacts);\nconst wait=drafts.filter(d=>d.status==='waiting approval'&&!stopped(d)),chk=drafts.filter(d=>d.status==='check by hand'&&!stopped(d));");
swap(d,'Desk action',"so it was not approved.')","so it was not approved.',{draftRow:pick({...d,status:'cancelled',checkNotes:'This person asked not to be contacted'},DRAFT_COLS)})");
swap(d,'Desk page',"New leads are contacted when the Outreach workflow runs next.","Adding 2,000 leads takes about a minute. New leads are contacted when the Outreach workflow runs next.");
return W;
}
if(typeof module!=='undefined')module.exports=upgrade17;
