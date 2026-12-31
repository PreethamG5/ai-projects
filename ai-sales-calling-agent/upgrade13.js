// Version 13: tells the salesperson about hot leads, and counts waiting time from the right day.
function upgrade13(W){
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d,c,e,k]=W;
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing step '+n);return x;};
const swap=(w,name,a,b)=>{const x=get(w,name).parameters;if(!x.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.jsCode=x.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v12 ',' v13 ');
// A lead that cooled down and became hot again starts waiting from today, not from the first time
for(const w of [o,c])swap(w,'Contacts to save',"handoffDay:HOT.includes(r.queue)?(m.handoffDay||today):m.handoffDay","handoffDay:HOT.includes(r.queue)?(HOT.includes(m.queue)&&m.handoffDay||today):m.handoffDay");
swap(r,'Decide action',"row.queue='Human now';row.handoffDay=row.handoffDay||today;","row.handoffDay=['Converted','Human now','Human follow-up'].includes(row.queue)&&row.handoffDay||today;row.queue='Human now';");
// 10. Hot lead alert
const a={name:'AI sales agent v13 - 10. Hot lead alert',nodes:[],connections:{},settings:{...k.settings}};
let id=0;const add=(name,type,typeVersion,position,parameters)=>a.nodes.push({id:'13000000-0000-4000-8000-'+String(++id).padStart(12,'0'),name,type,typeVersion,position,parameters});
const copy=(from,old,name,position)=>{const x=JSON.parse(JSON.stringify(get(from,old)));a.nodes.push({...x,id:'13000000-0000-4000-8000-'+String(++id).padStart(12,'0'),name,position});};
const link=(x,y)=>{a.connections[x]={main:[[{node:y,type:'main',index:0}]]};};
add('Check now','n8n-nodes-base.manualTrigger',1,[0,0],{});
add('Every 10 minutes','n8n-nodes-base.scheduleTrigger',1.2,[0,180],{rule:{interval:[{field:'minutes',minutesInterval:10}]}});
copy(k,'Read settings','Read settings',[200,80]);copy(k,'Settings','Settings',[400,80]);copy(k,'Read contacts','Read contacts',[600,80]);
add('Who is new','n8n-nodes-base.code',2,[800,80],{jsCode:`// New hot leads are announced once. Leads still waiting are repeated once each working morning.
const S=$('Settings').first().json,ist=new Date(Date.now()+330*60000),today=ist.toISOString().slice(0,10);
const hour=S.demoClockHour===null||S.demoClockHour===undefined?ist.getUTCHours():S.demoClockHour;
if(hour<S.callStartHour||hour>=S.callEndHour||!S.callDays.includes(ist.getUTCDay())||String(S.holidays).includes(today))return [];
let told={};try{told=JSON.parse(($('Read settings').all().map(i=>i.json).find(x=>x.name==='alertsSent')||{}).value||'{}')||{};}catch(e){}
if(typeof told!=='object'||Array.isArray(told))told={};
const HOT=['Converted','Human now','Human follow-up'],line=(x,n)=>String(x??'').replace(/\\s+/g,' ').trim().slice(0,n);
const hot=$input.all().map(i=>i.json).filter(c=>c.key&&HOT.includes(c.queue)&&c.consent!=='no'&&c.emailStatus!=='unsubscribed').sort((x,y)=>(Number(y.value)||0)-(Number(x.value)||0));
const idOf=c=>c.key+'|'+(c.handoffDay||'')+'|'+c.queue;
const fresh=hot.filter(c=>!told[idOf(c)]),late=hot.filter(c=>told[idOf(c)]&&told[idOf(c)]<today&&c.handoffDay&&c.handoffDay<today);
if(!fresh.length&&!late.length)return [];
const show=c=>{let b={};try{b=JSON.parse(c.brief||'{}')||{};}catch(e){}return '- '+line(c.name,60)+(c.phone?', '+line(c.phone,15):', '+line(c.email,80))+' ('+c.queue+', score '+(Number(c.value)||0)+(c.handoffDay&&c.handoffDay<today?', waiting since '+c.handoffDay:'')+')'+(c.reason?'\\n  Why: '+line(c.reason,160):'')+(b.nextLine?'\\n  Say first: '+line(b.nextLine,200):'');};
const part=(t,a)=>a.length?t+' ('+a.length+')\\n'+a.slice(0,10).map(show).join('\\n')+(a.length>10?'\\n- and '+(a.length-10)+' more on the sales desk':'')+'\\n\\n':'';
const state={};for(const c of hot)state[idOf(c)]=today;
return [{json:{sendTo:S.testMode?S.testInbox:S.alertTo||S.testInbox,subject:(fresh.length?fresh.length+' new lead'+(fresh.length===1?'':'s')+' to call':late.length+' lead'+(late.length===1?'':'s')+' still waiting for your call'),message:(part('NEW, call now',fresh)+part('STILL WAITING',late)+'Open the sales desk to see the whole talk and mark the result.').trim(),newLeads:fresh.length,waiting:late.length,state}}];`});
add('Send alert (test mode)','n8n-nodes-base.code',2,[1000,80],{jsCode:`// Shows the alert only. Replace this step with Gmail, SMTP, Telegram or Slack, and set its On Error to "Continue".
return [{json:{...$input.first().json,note:'Test mode: nobody was told'}}];`});
add('Alerts to save','n8n-nodes-base.code',2,[1200,80],{jsCode:`// If the message could not be sent nothing is saved, so it is tried again in 10 minutes.
if($input.first().json.error)return [];
return [{json:{name:'alertsSent',value:JSON.stringify($('Who is new').first().json.state),help:'Written by the hot lead alert'}}];`});
copy(k,'Save note','Save note',[1400,80]);
['Check now','Read settings','Settings','Read contacts','Who is new','Send alert (test mode)','Alerts to save','Save note'].forEach((x,i,l)=>{if(l[i+1])link(x,l[i+1]);});link('Every 10 minutes','Read settings');
swap(d,'Desk action',"if(raw===''){bad.push(label);continue;}","if(kind==='note'){put(old[0],n,raw.slice(0,200));continue;}\n  if(raw===''){bad.push(label);continue;}");
W.push(a);
for(const w of W)for(const n of w.nodes)if(/^Settings/.test(n.name)&&n.parameters.jsCode)n.parameters.jsCode=n.parameters.jsCode.replace("holidays:'',","holidays:'',alertTo:'',");
for(const n of d.nodes)if(n.parameters.jsCode)n.parameters.jsCode=n.parameters.jsCode.replace("['maxCallsPerDay','Most calls a day'","['alertTo','Who gets alerts about hot leads (email or chat id)','note'],['maxCallsPerDay','Most calls a day'");
return W;
}
if(typeof module!=='undefined')module.exports=upgrade13;
