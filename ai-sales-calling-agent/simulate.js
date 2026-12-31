// Plays 60 days with 300 made-up customers through the real workflow code. No AI, n8n or real messages.
const W={o:require('./1-outreach.json'),s:require('./2-send-approved.json'),r:require('./3-reply-reader.json'),d:require('./5-sales-desk.json'),c:require('./6-real-calls.json'),h:require('./10-alerts.json')};
const REAL=process.argv[3]==='real';
const run=(wf,name,input,refs={})=>new Function('$input','$','$json',W[wf].nodes.find(x=>x.name===name).parameters.jsCode)({all:()=>input,first:()=>input[0]},k=>{if(!(k in refs))throw new Error(name+' needs '+k);return {all:()=>refs[k],first:()=>refs[k][0]};},(input[0]||{}).json);
const J=a=>a.map(json=>({json}));
let seed=Number(process.argv[2])||1;const R=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(R()*a.length)];
const realNow=Date.now;let now=Date.parse('2026-12-31T05:00:00Z');Date.now=()=>now;
const set=run('o','Settings',J([{name:'testInbox',value:'t@example.com'},{name:'unsubscribeSecret',value:'x'},{name:'deskKey',value:'k'},{name:'maxCallsPerDay',value:'60'},{name:'emailsPerRun',value:'30'},{name:'callEndHour',value:'17'},...(REAL?[{name:'callMode',value:'real'},{name:'callSecret',value:'cs'},{name:'vapiAssistantId',value:'a'},{name:'vapiPhoneNumberId',value:'p'},{name:'testMode',value:'false'},{name:'unsubscribeBaseUrl',value:'https://x.co/u'},{name:'callsAtOnce',value:'5'}]:[])]));
const C=new Map(),D=new Map(),log=[],bad=[],stopped=new Map(),gone=new Map();
const save=(m,rows,k)=>{rows.forEach(i=>m.set(i.json[k],{...i.json}));watch(k);};
const T=process.env.T;const watch=(w)=>{const c=T&&C.get(T);if(!c)return;const x=[c.queue,c.nextContactDay,c.nextContactHour,c.emailStatus,c.replyType,c.reason,c.tries].join(' | ');if(x!==watch.x){console.error(dayOf(),hourOf()+'h',w,x);watch.x=x;}};
const cs=()=>J([...C.values()]),ds=()=>J([...D.values()]);
const say=['Book me for Thursday','Can I speak to a real person?',"Don't call now, call tomorrow",'Please do not call me again','Too expensive','Not interested','Tell me more','Mujhe call mat karo','Please call me today at 4'];
// Promised callbacks, alerts and the salesperson
const dayOf=()=>new Date(now+330*60000).toISOString().slice(0,10),hourOf=()=>new Date(now+330*60000).getUTCHours(),plus=n=>new Date(now+330*60000+n*86400000).toISOString().slice(0,10);
const promise=new Map(),rungOn=new Map(),kept={onTime:0,late:0};
const when=t=>/tomorrow/.test(t)?{callbackDay:plus(1),callbackHour:'14'}:/today at 4/.test(t)?{callbackDay:plus(0),callbackHour:'16'}:{};
const trail={},faults={};const perDay={};const rang=k=>{perDay[dayOf()]=(perDay[dayOf()]||0)+1;(trail[k]=trail[k]||[]).push(dayOf()+' '+hourOf()+'h');const p=promise.get(k),d=dayOf(),last=rungOn.get(k);if(last===d&&!(p&&p.day===d))bad.push('two calls in a day '+k);rungOn.set(k,d);if(!p)return;promise.delete(k);if(d<p.day||hourOf()<p.hour&&d===p.day)bad.push('called before the promised time '+k);if(d===p.day&&hourOf()<=p.hour+1)kept.onTime++;else kept.late++;let gap=0;for(let t=Date.parse(p.day)+86400000;t<=Date.parse(d);t+=86400000)if(new Date(t).getUTCDay()!==0)gap++;if(new Date(p.day).getUTCDay()===0)gap--;if(gap>(p.fault||0)+(REAL?1:0)+(perDay[p.day]>=60&&p.made===p.day?1:0))bad.push('promised call '+gap+' days late '+k);};
const vow=(k,t)=>{const w=when(t);if(w.callbackDay)promise.set(k,{day:w.callbackDay===plus(0)&&hourOf()>=Number(w.callbackHour)?plus(1):w.callbackDay,hour:Number(w.callbackHour),made:plus(0)});};
let told='',alerts=0;const HOT=['Converted','Human now','Human follow-up'],hotSince=new Map();
function alertRound(){const a=run('h','Who is new',cs(),{Settings:set,'Read settings':J([{name:'alertsSent',value:told}])});if(!a.length||R()<.05)return;alerts++;told=run('h','Alerts to save',J([{id:'m'}]),{'Who is new':a})[0].json.value;}
function outreach(leads){
 const refs={Settings:set,'Incoming leads':leads};if(!leads.length)return;
 const g=run('o','Safety rules',cs(),refs),day=new Date(now).toISOString().slice(0,10);
 const res=[];
 res.push(...run('o','Skipped',g.filter(i=>i.json.skip)));
 if(REAL)save(C,run('o','Plan real call',g.filter(i=>i.json.action==='call')),'key');
 const call=REAL?[]:g.filter(i=>i.json.action==='call'),mail=g.filter(i=>i.json.action==='email');
 for(const i of [...call,...mail]){const l=i.json;if(stopped.has(l.key))bad.push('contacted after stop '+l.key);log.push([day,l.action,l.key]);}
 for(const i of call){i.json.pick=R();i.json.wrongNumber=i.json.pick>.97;}
 const talk=call.filter(i=>i.json.pick<.6),no=call.filter(i=>i.json.pick>=.6);no.forEach(i=>rang(i.json.key));
 const mid=[...run('o','No conversation',no,refs),...run('o','Email-only lead',mail)];
 if(talk.length){const tr=talk.map(i=>({json:{text:R()<.05?undefined:'Agent: Hello, I am an AI assistant.\nCustomer: '+pick(say)}}));const kept=run('o','Keep transcript',tr,{'Picked up?':talk});
  mid.push(...run('o','Score and sort',kept.map(i=>{const t=i.json.transcript;return {json:{text:JSON.stringify({agreedToDemo:/Book/.test(t),wantsCallback:/tomorrow|today at/.test(t),...when(t),interest:/more/.test(t)?6:2,unsupportedClaims:[]})}};}),{...refs,'Keep transcript':kept}));
  kept.forEach(i=>{if(!i.json.transcript){const x=log.findLast(e=>e[2]===i.json.key&&e[1]==='call');x[1]='AI down';const p=promise.get(i.json.key);if(p)p.fault=hourOf()>=16?1:p.fault||0;}else rang(i.json.key);vow(i.json.key,i.json.transcript);if(/not call me again|mat karo/.test(i.json.transcript))stopped.set(i.json.key,day);});}
 const plan=run('o','Plan next step',mid,refs),ai=plan.filter(i=>i.json.needsAI);res.push(...plan.filter(i=>!i.json.needsAI));
 const dr=run('o','Keep draft',ai.map(i=>({json:{text:JSON.stringify({subject:'Hello',body:R()<.1?'You get 30% off':'Shall we talk?',brief:{}})}})),{'Needs AI?':ai});
 const has=dr.filter(i=>i.json.hasDraft);res.push(...dr.filter(i=>!i.json.hasDraft),...run('o','Check email',has.map(()=>({json:{text:'{"problems":[]}'}})),{'Has draft?':has,Settings:set}));
 const saveC=run('o','Contacts to save',cs(),{'All results':res}),saveD=run('o','Drafts to save',cs(),{'All results':res});save(C,saveC,'key');save(D,saveD,'draftId');
}
let callNo=0,n=0;const src=Array.from({length:300},(_,i)=>({name:'P'+i,phone:R()<.85?String(9000000000+i):'',email:R()<.85?'p'+i+'@example.com':'',consent:R()<.95,answered:true,budget:pick([0,200000]),daysToBuy:pick([10,200]),decisionMaker:R()<.3,source:'sim'}));
for(let i=0;i<20;i++){const k='9100000'+String(i).padStart(3,'0'),e='twin'+i+'@example.com',day='2026-12-31';C.set(k,{key:k,name:'T',phone:k,email:e,queue:'New lead',consent:'yes',nextContactDay:day,tries:0,emailsSent:0,value:0});C.set(e,{key:e,name:'T',phone:k,email:e,queue:'New lead',consent:'yes',nextContactDay:day,tries:0,emailsSent:0,value:0});}
const addr=k=>{const c=C.get(k)||{};return c.email||c.phone||k;};
for(let day=0;day<60;day++){
 now=Date.parse('2026-12-31T05:00:00Z')+day*86400000;
 const start=now;
 outreach(run('o','Due follow-ups',cs()));
 if(n<300){outreach(J(src.slice(n,n+15)));n+=15;}
 if(day%7===3){now+=11*3600000;outreach(J(src.slice(0,40)));now-=11*3600000;} // the same leads sent again at night
 if(day%7===5)outreach(J(src.slice(0,120))); // and again in the daytime
 // real calls: several rounds a day, with lost, repeated and failed results
 if(REAL)for(let round=0;round<18;round++){now+=20*60000;if(round%3===2)outreach(run('o','Due follow-ups',cs()));if(round%3===0)alertRound();
  for(const c of [...C.values()].filter(c=>c.callStatus==='to call'&&R()<.04)){const a=run('d','Desk action',ds(),{'Settings (save)':set,'Desk button':J([{query:{k:'k'},body:{key:c.key,action:'stop'}}]),'Read contacts (save)':cs()});save(C,run('d','Lead change',a),'key');stopped.set(c.key,day);}
  const ch=run('c','Choose calls',cs(),{Settings:set}),st=ch.filter(i=>i.json.start);save(C,ch.filter(i=>!i.json.start).map(i=>({json:i.json.row})),'key');if(!st.length)continue;
  for(const i of st){const k=i.json.row.key;if(stopped.has(k))bad.push('rang after stop '+k);if(i.json.request.customer.number!=='+91'+i.json.row.phone)bad.push('wrong number');}
  save(C,run('c','Claim calls',st),'key');
  if(run('c','Choose calls',cs(),{Settings:set}).some(i=>i.json.start&&st.some(x=>x.json.row.key===i.json.row.key)))bad.push('same person rung twice at once');
  const refuse=R()<.01,rung=st.map(i=>({json:refuse?{error:'500'}:{id:'c'+(++callNo)}}));save(C,run('c','Call started',cs(),{'Ready to call':st,'Start call':rung}),'key');if(refuse)continue;
  st.forEach((i,n)=>{const id=rung[n].json.id,k=i.json.row.key;log.push([day,'call',k]);const x=R();if(x<=.05||x>.1)rang(k);else{faults[k+dayOf()]=(faults[k+dayOf()]||0)+1;if(promise.has(k))promise.get(k).fault=(promise.get(k).fault||0)+1;}if(faults[k+dayOf()]>2)bad.push('line failed more than twice in a day '+k);if(x<=.05)return; // report lost
   const text=pick(say),talk=x>.45,why=talk?'customer-ended-call':x>.1?'customer-did-not-answer':'call.in-progress.error-providerfault',msg={type:'end-of-call-report',endedReason:why,call:{id},artifact:{messages:talk?[{role:'bot',message:'Hello, I am an AI assistant.'},{role:'user',message:text}]:[]}};if(x<=.1){const l=log[log.length-1];l[1]='fault';}
   for(let rep=0;rep<(R()<.2?2:1);rep++){const rs={'Settings (result)':set},t=run('c','Keep transcript',cs(),{...rs,'Call result':J([{headers:{'x-vapi-secret':'cs'},body:{message:msg}}])});if(rep&&t.length)bad.push('same report counted twice');if(!t.length)continue;
    if(talk&&!rep)vow(k,text);if(talk&&/not call me again|mat karo/.test(text))stopped.set(k,day);
    const mid=t[0].json.talked?run('c','Score and sort',[{json:{text:JSON.stringify({agreedToDemo:/Book/.test(text),wantsCallback:/tomorrow|today at/.test(text),...when(text),interest:/more/.test(text)?6:2,unsupportedClaims:[]})}}],{...rs,'Keep transcript':t}):run('c','No conversation',t,rs);
    const pl=run('c','Plan next step',mid,rs),need=pl.filter(i=>i.json.needsAI);let all=pl.filter(i=>!i.json.needsAI);
    if(need.length){const kd=run('c','Keep draft',[{json:{text:'{"subject":"Hello","body":"Shall we talk?","brief":{}}'}}],{'Needs AI?':need}),has=kd.filter(i=>i.json.hasDraft);all.push(...kd.filter(i=>!i.json.hasDraft),...(has.length?run('c','Check email',[{json:{text:'{"problems":[]}'}}],{'Has draft?':has,...rs}):[]));}
    const a=run('c','Contacts to save',cs(),{'All results':all}),b=run('c','Drafts to save',cs(),{'All results':all});save(C,a,'key');save(D,b,'draftId');}});
 }
 if(!REAL)for(let h=0;h<6;h++){now+=3600000;outreach(run('o','Due follow-ups',cs()));alertRound();}
 now=start+6*3600000;
 // the salesperson handles hot leads after hearing about them
 {const known=new Set(Object.keys(JSON.parse(told||'{}')).map(x=>x.split('|')[0]));for(const c of [...C.values()].filter(c=>HOT.includes(c.queue)&&known.has(c.key)&&R()<.6)){const a=run('d','Desk action',ds(),{'Settings (save)':set,'Desk button':J([{query:{k:'k'},body:{key:c.key,action:pick(['won','lost','later','later'])}}]),'Read contacts (save)':cs()});save(D,run('d','Draft change',a),'draftId');save(C,run('d','Lead change',a),'key');promise.delete(c.key);}
 for(const c of C.values()){if(!HOT.includes(c.queue)){hotSince.delete(c.key);continue;}const id=c.key+'|'+c.handoffDay+'|'+c.queue;if(!hotSince.has(c.key))hotSince.set(c.key,day);if(JSON.parse(told||'{}')[id]===undefined&&day-hotSince.get(c.key)>2)bad.push('nobody was told about hot lead '+c.key);}}
 // a person works at the desk
 for(const d of [...D.values()].filter(d=>['waiting approval','check by hand'].includes(d.status))){if(R()<.15)continue;const a=run('d','Desk action',ds(),{'Settings (save)':set,'Desk button':J([{query:{k:'k'},body:{draftId:d.draftId,action:R()<.85?'approve':'reject',subject:d.subject,body:d.body}}]),'Read contacts (save)':cs()});save(D,run('d','Draft change',a),'draftId');save(C,run('d','Lead change',a),'key');}
 // send
 now=start+7*3600000;const g=run('s','Send gate',cs(),{Settings:set,'Read drafts':ds()});const send=g.filter(i=>i.json.decision==='send');
 for(const i of send){const k=i.json.draft.key;if(stopped.has(k)||gone.has(k))bad.push('emailed after stop/bounce '+k);log.push([day,'mail',k]);}
 if(send.length)save(D,run('s','Claim emails',send),'draftId');
 const m=run('s','Mark results',g.map(i=>i.json.decision==='send'&&R()<.03?{json:{...i.json,error:'SMTP'}}:i),{Settings:set,'Ready to send':send});
 save(D,run('s','Draft rows',m),'draftId');save(C,run('s','Contact rows',cs(),{'Mark results':m}),'key');
 // replies
 const rep=[...C.values()].filter(c=>c.emailStatus==='sent'&&R()<.08).map(c=>({id:day+c.key,from:R()<.1?'mailer-daemon@x.com':c.email,subject:'Re: Hello',text:'',c}));
 for(const r of rep){r.kind=pick(['meeting','question','later','not interested','other']);if(r.from[0]!=='m'&&r.kind!=='question')promise.delete(r.c.key);r.text=r.from[0]==='m'?'could not reach '+r.c.email:R()<.2?'Please stop emailing me':'Reply '+r.kind+'\n> Unsubscribe: http://x';if(/stop/.test(r.text))stopped.set(r.c.key,day);if(r.from[0]==='m')gone.set(r.c.key,day);}
 if(rep.length){const x=run('r','Match replies',[],{'Read contacts':cs(),'Incoming replies':J(rep)});const need=x.filter(i=>i.json.needsAI);const s=[...x.filter(i=>!i.json.needsAI),...run('r','Read AI sort',need.map(i=>({json:{text:JSON.stringify({category:(i.json.text.match(/Reply (.*)/)||[])[1]})}})),{'Needs AI sort?':need})];
  const a=run('r','Decide action',s,{'Read drafts':ds()}),q=a.filter(i=>i.json.needsAnswer);const all=[...a.filter(i=>!i.json.needsAnswer),...run('r','Check answer',q.map(()=>({json:{text:'{"body":"Yes.","needsPerson":false}'}})),{Settings:set,'Needs answer?':q})];
  save(C,run('r','Contact updates',cs(),{'All replies':all}),'key');save(D,run('r','Draft updates',all),'draftId');}
}
Date.now=realNow;
{const off={};for(const [k,d] of stopped)off[addr(k)]=Math.min(off[addr(k)]??1e9,d);for(const [d,a,k] of log)if(a==='mail'||a==='call'){const x=off[addr(k)];if(x!==undefined&&d>x)bad.push('contacted through a second record '+k);}}
const per={};for(const [d,a,k] of log){const p=per[k]=per[k]||{call:0,mail:0,days:{}};if(a==='call')p.call++;if(a==='mail'){p.mail++;if(p.days[d])bad.push('two emails in a day '+k);p.days[d]=1;}}
for(const k in per){if(per[k].call>3)bad.push('too many calls '+k+' '+per[k].call);}
for(const k of stopped.keys()){const c=C.get(k);if(!c||c.queue!=='Do not contact')bad.push('stop was not remembered '+k);}
const end=['Converted','Human now','Human follow-up','Check by hand','Uninterested','Wrong number','Gave up','Do not contact','Won','Lost','Duplicate'];
const pend=new Set([...D.values()].filter(d=>['waiting approval','approved','approved by person','check by hand'].includes(d.status)).map(d=>d.key));
const limbo=[...C.values()].filter(c=>!end.includes(c.queue)&&!c.nextContactDay&&!pend.has(c.key)&&!c.callStatus);
const stopAddr=new Set([...C.values()].filter(c=>c.queue==='Do not contact').map(c=>addr(c.key)));for(let i=limbo.length-1;i>=0;i--)if(stopAddr.has(addr(limbo[i].key)))limbo.splice(i,1);
const stuck=[...C.values()].filter(c=>c.callStatus);
const lostLeads=src.filter(l=>l.consent&&(l.phone||l.email)&&!C.has(l.phone)&&!C.has(l.email));
const late=[...C.values()].filter(c=>c.nextContactDay&&c.nextContactDay<'2027-02-26'&&!pend.has(c.key)&&!stopAddr.has(addr(c.key)));
const count={};for(const c of C.values())count[c.queue]=(count[c.queue]||0)+1;
const mails=Object.values(per).map(p=>p.mail);
for(const [k,p] of promise){const c=C.get(k);if(c&&c.queue==='Callback'&&p.day<'2027-02-24')bad.push('promised call never made '+k);}
console.log(JSON.stringify({customers:C.size,promisedCalls:kept,alerts,calls:log.filter(x=>x[1]==='call').length,emails:mails.reduce((a,b)=>a+b,0),maxEmailsToOne:Math.max(...mails),maxCallsToOne:Math.max(...Object.values(per).map(p=>p.call)),end:count,problems:bad.slice(0,8),trail:bad.slice(0,4).map(b=>{const k=b.split(' ').find(x=>/^9\d{9}$|@/.test(x));return [k,trail[k],C.get(k)&&C.get(k).queue,C.get(k)&&C.get(k).reason];}),problemCount:bad.length,forgotten:limbo.length,forgottenExample:limbo.slice(0,3).map(c=>[c.key,c.queue,c.emailStatus,c.replyType,c.reason]),overdue:late.length,overdueExample:late.slice(0,3).map(c=>[c.key,c.queue,c.tries,c.emailStatus,c.emailsSent,c.nextContactDay]),lostLeads:lostLeads.length,stillInCallList:stuck.length}));
process.exitCode=bad.length||limbo.length||late.length||lostLeads.length?1:0;
