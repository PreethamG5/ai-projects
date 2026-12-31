// Version 8: safe when several things happen at the same time. Takes 9 workflows and returns 9.
function upgrade8(W){
const F={
contactRows(){
// Contacts were read again after sending, so an unsubscribe or reply that arrived meanwhile is kept.
const fresh={};for(const i of $input.all())if(i.json.key)fresh[i.json.key]=i.json;
const byKey={};
for(const i of $('Mark results').all()){const x=i.json;if(!x._sent||!x._contact||!x._contact.key)continue;
 const c=byKey[x.key]||{...(fresh[x.key]||x._contact)},same=(c.emailStatus||'')===(x._contact.emailStatus||'')&&(c.queue||'')===(x._contact.queue||'');
 c.emailsSent=(Number(c.emailsSent)||0)+1;c.lastEmailDay=today;
 if(same||byKey[x.key]){c.emailStatus='sent';if(['Email lead','Gave up'].includes(c.queue))c.nextContactDay=addDays(x._wait);}
 byKey[x.key]=c;}
return Object.values(byKey).map(c=>({json:pick(c,CONTACT_COLS)}));
},
callStarted(){
// Contacts were read again after ringing, so a "stop" that arrived meanwhile is kept.
const fresh={};for(const i of $input.all())if(i.json.key)fresh[i.json.key]=i.json;
const ready=$('Ready to call').all().map(i=>i.json);
return $('Start call').all().map((i,n)=>{const was=ready[n].row,r=fresh[was.key]||was,id=i.json&&i.json.id;
 if(r.callStatus!=='calling')return null;
 if(id&&!i.json.error)return {json:pick({...r,callId:String(id)},CONTACT_COLS)};
 return {json:pick({...r,callStatus:optedOut(r)?'':'to call',tries:Math.max(0,r.tries-1),lastCalledDay:'',reason:optedOut(r)?r.reason:'The call could not be started: '+String((i.json&&i.json.error&&(i.json.error.message||i.json.error))||'no answer from the phone service').slice(0,150)},CONTACT_COLS)};}).filter(Boolean);
}
};
// ---------- Tools ----------
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d,c]=W;
const body=f=>{const t=f.toString();return t.slice(t.indexOf('{')+1,t.lastIndexOf('}')).replace(/^\n/,'').trimEnd();};
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing step '+n);return x;};
const ORDER=['ist','today','addDays','CONTACT_COLS','pick','optedOut'],help={};
for(const n of o.nodes){const k=n.parameters.jsCode;if(!k)continue;let cur=null;for(const l of k.split('\n')){const m=l.match(/^const (\w+)=/);if(m&&ORDER.includes(m[1])&&!help[m[1]]){cur=m[1];help[cur]=l;}else if(cur&&/^( |\};)/.test(l))help[cur]+='\n'+l;else cur=null;}}
const withHelp=b=>{const need=new Set();let pool=b,more=true;while(more){more=false;for(const x of ORDER)if(!need.has(x)&&new RegExp('\\b'+x+'\\b').test(pool)){need.add(x);pool+='\n'+help[x];more=true;}}const t=ORDER.filter(x=>need.has(x)).map(x=>help[x]).join('\n');return (t?t+'\n':'')+b;};
let id=0;const uid=()=>'80000000-0000-4000-8000-'+String(++id).padStart(12,'0');
const swap=(w,name,a,b)=>{const x=get(w,name).parameters;if(!x.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.jsCode=x.jsCode.replace(a,()=>b);};
const reread=(w,before,after,position)=>{w.nodes.push({...JSON.parse(JSON.stringify(get(o,'Read contacts'))),id:uid(),name:'Read contacts again',position});w.connections[before].main=w.connections[before].main.map(l=>(l||[]).map(x=>x.node===after?{...x,node:'Read contacts again'}:x));w.connections['Read contacts again']={main:[[{node:after,type:'main',index:0}]]};};
for(const w of W)w.name=w.name.replace(' v7 ',' v8 ');
// A person's decision made while the AI was working always wins
for(const w of [o,c]){swap(w,'Contacts to save',"if(optedOut(m)||replied)","if(optedOut(m)||replied||(m.queue||'')!==(old.queue||''))");}
// Replies: keep counters and closed deals that changed meanwhile
swap(r,'Contact updates',"byKey[r.key]={...(optedOut(prev)&&!optedOut(r)?prev:r),lastReplyIds:ids};}","const now=fresh[r.key]||{},keep={};for(const k of ['emailsSent','lastEmailDay','tries','lastCalledDay','callStatus','callId','callStartedAt','transcript'])if(now[k]!==undefined)keep[k]=now[k];\n const closed=['Won','Lost'].includes(now.queue)&&!optedOut(r)?{queue:now.queue,nextContactDay:''}:{};\n byKey[r.key]={...(optedOut(prev)&&!optedOut(r)?prev:r),...keep,...closed,lastReplyIds:ids};}");
// Sending: read again before saving, never sell to closed deals, spread emails out
get(s,'Contact rows').parameters.jsCode=withHelp(body(F.contactRows));reread(s,'Mark results','Contact rows',[1940,320]);
swap(s,'Send gate',"else if(!isAnswer&&(Number(c.emailsSent)","else if(!isAnswer&&['Won','Lost'].includes(c.queue)){decision='cancel';note='this lead is already closed';}\n else if(!isAnswer&&(Number(c.emailsSent)");
swap(s,'Send gate',"const hour=hourNow(S),out=[]","room=Math.min(room,S.emailsPerRun);\nconst hour=hourNow(S),out=[]");swap(s,'Send gate',"note='daily email limit reached'","note='limit for this run or this day reached'");
// Real calls: read again after ringing
get(c,'Call started').parameters.jsCode=withHelp(body(F.callStarted));
c.nodes.push({...JSON.parse(JSON.stringify(get(o,'Read contacts'))),id:uid(),name:'Read contacts after ringing',position:[1900,140]});c.connections['Start call'].main[0]=[{node:'Read contacts after ringing',type:'main',index:0}];c.connections['Read contacts after ringing']={main:[[{node:'Call started',type:'main',index:0}]]};
// Desk: closing a lead stops its waiting emails
swap(d,'Desk action',"{draftRows:b.action==='erase'?","{draftRows:['won','lost','stop'].includes(b.action)?drafts.filter(x=>x.key===c.key&&['waiting approval','check by hand','approved','approved by person'].includes(x.status)).map(x=>pick({...x,status:'cancelled',checkNotes:'The lead was closed on the desk'},DRAFT_COLS)):b.action==='erase'?");
// New setting
for(const w of W)for(const n of w.nodes){const x=n.parameters;if(/^Settings/.test(n.name)&&x.jsCode)x.jsCode=x.jsCode.replace("emailDailyCap:30,","emailDailyCap:30,emailsPerRun:5,");if(x.jsCode)x.jsCode=x.jsCode.replace("['maxEmails','Most emails to one person'","['emailsPerRun','Most emails each 15 minutes','number',1,50],['maxEmails','Most emails to one person'");}
return W;
}
if(typeof module!=='undefined')module.exports=upgrade8;
