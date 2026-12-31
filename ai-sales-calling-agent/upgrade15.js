// Version 15: replies sent from another address are no longer lost, and one person with two records is treated as one everywhere.
function upgrade15(W){
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d,c,e,k,x,h]=W;
const get=(w,n)=>{const y=w.nodes.find(z=>z.name===n);if(!y)throw new Error('missing step '+n);return y;};
const swap=(w,name,a,b)=>{const y=get(w,name).parameters;if(!y.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);y.jsCode=y.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v14 ',' v15 ');
// People often answer from another address. Our unsubscribe link in the quoted email shows who it was sent to.
const link=get(r,'Check the link').parameters.jsCode.split('\n'),token=link.slice(link.findIndex(l=>l.startsWith('const sha256=')),link.findIndex(l=>l.startsWith('const unsubToken='))+1).join('\n');
swap(r,'Match replies',"const contacts=$('Read contacts')",token+"\nconst byLink=j=>{const t=(JSON.stringify(j||{}).slice(0,400000).match(/[?&](?:amp;)?t=([0-9a-f]{40})(?![0-9a-f])/)||[])[1];if(!t)return null;const S=$('Settings').first().json;return S.unsubscribeSecret?contacts.find(c=>unsubToken(c.key,S)===t)||null:null;};\nconst contacts=$('Read contacts')");
swap(r,'Match replies',"for(const c of contacts)if(c.email)byEmail[c.email]=c;","for(const c of contacts)if(c.email&&(!byEmail[c.email]||c.queue!=='Duplicate'))byEmail[c.email]=c;");
swap(r,'Match replies'," const c=byEmail[who];"," const c=byEmail[who]||(category==='bounce'?null:byLink(i.json));");
// Replies that match nobody are shown on the desk for a week
const y=get(d,'Save settings'),add=(name,type,typeVersion,position,parameters)=>r.nodes.push({id:'15000000-0000-4000-8000-00000000000'+(r.nodes.length%10),name,type,typeVersion,position,parameters});
add('Unknown replies to save','n8n-nodes-base.code',2,[3500,420],{jsCode:`// Replies from addresses we do not know. A person must read them: one of them may say "stop".
const one=(v,n)=>String(v??'').replace(/\\s+/g,' ').trim().slice(0,n);
const day=new Date(Date.now()+330*60000).toISOString().slice(0,10),from=new Date(Date.now()+330*60000-7*86400000).toISOString().slice(0,10);
const lost=$input.all().map(i=>i.json).filter(x=>x.category==='unknown sender'&&(x.text||x.subject));
if(!lost.length)return [];
let old=[];try{old=JSON.parse(($('Read settings').all().map(i=>i.json).find(x=>x.name==='unknownReplies')||{}).value||'[]');}catch(e){}
if(!Array.isArray(old))old=[];
const all=[...lost.map(x=>({id:x.replyId,day,from:one(x.from,80),text:one(x.text||x.subject,200)})),...old.filter(x=>x&&x.day>=from)],seen=new Set();
return [{json:{name:'unknownReplies',value:JSON.stringify(all.filter(x=>!seen.has(x.id)&&seen.add(x.id)).slice(0,20)),help:'Written by the reply reader'}}];`});
r.nodes.push({...JSON.parse(JSON.stringify(get(k,'Save note'))),id:'15000000-0000-4000-8000-000000000099',name:'Save unknown replies',position:[3720,420]});
r.connections['All replies'].main[0].push({node:'Unknown replies to save',type:'main',index:0});
r.connections['Unknown replies to save']={main:[[{node:'Save unknown replies',type:'main',index:0}]]};
swap(d,'Desk page',"const mail=d=>form(","const lostMail=(()=>{const x=$('Read settings').all().map(i=>i.json).find(r=>r.name==='unknownReplies');let a=[];try{a=JSON.parse((x||{}).value||'[]');}catch(e){}return (Array.isArray(a)?a:[]).filter(m=>m&&m.day>=addDays(-7));})();\nconst mail=d=>form(");
swap(d,'Desk page',"+sec('Leads to check',odd,lead),nav);","+sec('Leads to check',odd,lead)+(lostMail.length?'<h2>Replies from addresses we do not know ('+lostMail.length+')</h2><p class=\"m\">Find the person under All leads. If they ask to stop, press “Do not contact” there or add them to your do-not-contact list. Shown for 7 days.</p>'+lostMail.map(m=>'<div class=\"c\"><b>'+h(m.from)+'</b> <span class=\"m\">'+h(m.day)+'</span><br>'+h(m.text)+'</div>').join(''):''),nav);");
// Nobody is asked to call a person whose other record said stop, and closed doubles are not counted as leads
const same="const quiet=(all=>{const s=new Set();for(const c of all)if(c.queue==='Do not contact'||c.emailStatus==='unsubscribed'){if(c.phone)s.add(String(c.phone));if(c.email)s.add(String(c.email).toLowerCase());}return c=>s.has(String(c.phone||'-'))||s.has(String(c.email||'-').toLowerCase());})";
swap(h,'Who is new',"const hot=$input.all().map(i=>i.json).filter(c=>c.key&&",same+"($input.all().map(i=>i.json));\nconst hot=$input.all().map(i=>i.json).filter(c=>c.key&&!quiet(c)&&");
swap(d,'Desk page',"const hot=contacts.filter(c=>HOT.includes(c.queue))",same+"(contacts);\nconst hot=contacts.filter(c=>HOT.includes(c.queue)&&!quiet(c))");
for(const w of [p,d])for(const n of w.nodes)if(n.parameters.jsCode&&n.parameters.jsCode.includes('const numbers=(contacts,drafts)=>{'))n.parameters.jsCode=n.parameters.jsCode.replace('const numbers=(contacts,drafts)=>{','const numbers=(contacts,drafts)=>{contacts=contacts.filter(c=>c.queue!==\'Duplicate\');');
return W;
}
if(typeof module!=='undefined')module.exports=upgrade15;
