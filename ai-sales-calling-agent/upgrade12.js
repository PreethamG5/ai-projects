// Version 12: "stop" belongs to the phone number and email address, not to one row in the table.
function upgrade12(W){
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d,c]=W;
const swap=(w,name,a,b)=>{const x=w.nodes.find(n=>n.name===name);if(!x)throw new Error('missing step '+name);if(!x.parameters.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.parameters.jsCode=x.parameters.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v11 ',' v12 ');
// Sending: look at every record that has the same address
swap(s,'Send gate',"const hour=hourNow(S),out=[],busy=new Set();","const hour=hourNow(S),out=[],busy=new Set();\nconst low=x=>String(x||'').trim().toLowerCase(),said=new Set(),dead=new Set(),mailed=new Set();\nfor(const x of Object.values(contacts)){const a=low(x.email);if(!a)continue;if(optedOut(x))said.add(a);if(x.emailStatus==='bounced')dead.add(a);if(x.lastEmailDay===today)mailed.add(a);}");
swap(s,'Send gate',"else if(optedOut(c)){","else if(optedOut(c)||said.has(low(d.to))){");
swap(s,'Send gate',"else if(c.emailStatus==='bounced'){","else if(c.emailStatus==='bounced'||dead.has(low(d.to))){");
swap(s,'Send gate',"else if(busy.has(d.key)||(!isAnswer&&c.lastEmailDay===today)){","else if(busy.has(d.key)||busy.has(low(d.to))||(!isAnswer&&(c.lastEmailDay===today||mailed.has(low(d.to))))){");
swap(s,'Send gate',"busy.add(d.key);}","busy.add(d.key);busy.add(low(d.to));}");
// New and due leads: a record that said stop is found first
swap(o,'Safety rules',"for(const r of mem){if(r.phone)byPhone[r.phone]=r;if(r.email)byEmail[r.email]=r;}","for(const r of mem){if(r.phone&&!optedOut(byPhone[r.phone]))byPhone[r.phone]=r;if(r.email&&!optedOut(byEmail[r.email]))byEmail[r.email]=r;}");
// Two records of one person: keep one, close the other
swap(o,'Due follow-ups',"followUp:true,","followUp:true,own:c,");
swap(o,'Safety rules',"for(const r of mem){if(r.phone&&","for(const r of mem.filter(x=>x.queue!=='Duplicate')){if(r.phone&&");
swap(o,'Safety rules',"const dup=(phone&&","const twin=l.followUp===true&&!!l.own&&!!m.key&&l.own.key!==m.key;\n const dup=(phone&&");
swap(o,'Safety rules',"if(!badKey){","if(!badKey&&!twin){");
swap(o,'Safety rules',"else if(dup)skip='Duplicate lead';","else if(twin)skip='Same person as another record';\n else if(dup)skip='Duplicate lead';");
swap(o,'Skipped',"return $input.all().map(i=>{const l=i.json,m=l.memory||{};","return $input.all().map(i=>{const l=i.json,m=l.memory||{};\n if(l.skip==='Same person as another record'){const stop=optedOut(m);return {json:{name:l.own.name,phone:l.own.phone,email:l.own.email,key:l.own.key,company:l.own.company||'',source:l.own.source,memory:l.own,queue:stop?'Do not contact':'Duplicate',value:Number(l.own.value)||0,tries:Number(l.own.tries)||0,day:'',reason:stop?'The same person asked us to stop':'Same person as '+(m.name||m.key),nextStep:'',nextContactDay:'',save:true}};}");
{const x=o.nodes.find(n=>n.name==='Skipped').parameters;if(!x.jsCode.includes('const optedOut='))x.jsCode="const optedOut=c=>!!c&&(c.queue==='Do not contact'||c.emailStatus==='unsubscribed');\n"+x.jsCode;}
// Real calls: same check, and never two calls to one number on the same day
swap(c,'Choose calls',"filter(c=>c.key),out=[];","filter(c=>c.key),out=[];\nconst said=new Set(all.filter(optedOut).flatMap(c=>[normPhone(c.phone),String(c.email||'').toLowerCase()]).filter(Boolean)),rung=new Set(all.filter(c=>c.callStatus==='calling').map(c=>normPhone(c.phone)));");
swap(c,'Choose calls',"if(optedOut(c)||c.consent!=='yes'||","if(optedOut(c)||said.has(normPhone(c.phone))||(c.email&&said.has(String(c.email).toLowerCase()))||c.consent!=='yes'||");
swap(c,'Choose calls',"if(!open||!ready||room<=0||","if(!open||!ready||room<=0||rung.has(normPhone(c.phone))||");
swap(c,'Choose calls'," room--;\n"," room--;rung.add(normPhone(c.phone));\n");
// Desk: an email cannot be approved for an address that said stop
swap(d,'Desk action',"if(!c||optedOut(c))return done('This person","if(!c||optedOut(c)||contacts.some(x=>optedOut(x)&&x.email&&String(x.email).toLowerCase()===String(d.to).toLowerCase()))return done('This person");
return W;
}
if(typeof module!=='undefined')module.exports=upgrade12;
