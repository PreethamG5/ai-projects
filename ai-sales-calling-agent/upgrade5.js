// Version 5: ready for real phone calls. Takes the 5 version 4 workflows and returns 6.
function upgrade5(W){
const F={
queueCall(){
// Real calls are only planned here. Workflow 6 makes them, a few at a time.
return $input.all().map(i=>{const l=i.json,m=l.memory||{};return {json:pick({...m,key:l.key,name:l.name||m.name,phone:l.phone,email:l.email||m.email,company:l.company||m.company,source:l.source||m.source,queue:m.queue||'New lead',value:l.value,consent:'yes',callStatus:'to call',reason:m.reason||'Waiting for a call'},CONTACT_COLS)};});
},
chooseCalls(){
const S=$('Settings').first().json,hour=hourNow(S),live=!Number.isFinite(S.demoClockHour);
const all=$input.all().map(i=>i.json).filter(c=>c.key),out=[];
// A call that never reported back must not block the lead for ever.
const late=c=>!(Date.now()-Date.parse(c.callStartedAt)<45*60000),busy=all.filter(c=>c.callStatus==='calling');
for(const c of busy.filter(late))out.push({start:false,row:{...c,callStatus:'',callId:'',queue:optedOut(c)?c.queue:Number(c.tries)>=S.maxCallTries?'Gave up':'Retry later',nextContactDay:optedOut(c)||Number(c.tries)>=S.maxCallTries?'':addDays(1),reason:optedOut(c)?c.reason:'No result came back from the call'}});
// If the phone service refuses a call, stop for an hour instead of failing for everyone.
const paused=all.some(c=>c.callStatus==='to call'&&/^The call could not be started/.test(c.reason)&&Date.now()-Date.parse(c.callStartedAt)<3600000);
let room=paused?0:Math.min(S.callsAtOnce-busy.filter(c=>!late(c)).length,S.maxCallsPerDay-all.filter(c=>c.lastCalledDay===today).length);
const open=S.callMode==='real'&&hour>=S.callStartHour&&hour<S.callEndHour&&(!live||S.callDays.includes(ist.getUTCDay())),ready=!!S.vapiAssistantId&&!!S.vapiPhoneNumberId&&(!S.testMode||!!normPhone(S.testPhone));
for(const c of all.filter(c=>c.callStatus==='to call').sort((a,b)=>b.value-a.value)){
 if(optedOut(c)||c.consent!=='yes'||!normPhone(c.phone)||Number(c.tries)>=S.maxCallTries||['Won','Lost','Human now','Converted'].includes(c.queue)){out.push({start:false,row:{...c,callStatus:''}});continue;}
 if(!open||!ready||room<=0||c.lastCalledDay===today)continue;
 room--;
 const number='+91'+(S.testMode?normPhone(S.testPhone):normPhone(c.phone));
 out.push({start:true,row:{...c,callStatus:'calling',callId:'',callStartedAt:new Date().toISOString(),tries:(Number(c.tries)||0)+1,lastCalledDay:today},request:{assistantId:S.vapiAssistantId,phoneNumberId:S.vapiPhoneNumberId,customer:{number},assistantOverrides:{variableValues:{customerName:c.name,company:S.company,product:S.product,facts:S.factsText,lastNote:c.queue==='New lead'?'':String(c.reason||'')}}}});
}
return out.map(x=>({json:{start:x.start,request:x.request,row:pick(x.row,CONTACT_COLS)}}));
},
claimCalls(){
// Saved as "calling" first, so a second run can never ring the same person again.
return $input.all().map(i=>({json:i.json.row}));
},
readyToCall(){
return $('Start now?').all().map(i=>({json:i.json}));
},
callStarted(){
const ready=$('Ready to call').all().map(i=>i.json);
return $input.all().map((i,n)=>{const r=ready[n].row,id=i.json&&i.json.id;
 if(id&&!i.json.error)return {json:pick({...r,callId:String(id)},CONTACT_COLS)};
 return {json:pick({...r,callStatus:'to call',tries:r.tries-1,lastCalledDay:'',reason:'The call could not be started: '+String((i.json&&i.json.error&&(i.json.error.message||i.json.error))||'no answer from the phone service').slice(0,150)},CONTACT_COLS)};});
},
readResult(){
// Turns the phone service's report into the same shape as a simulated call.
const S=$('Settings (result)').first().json,q=$('Call result').first().json,h=q.headers||{},msg=(q.body||{}).message||{};
const secret=String(h['x-vapi-secret']||h['x-call-key']||'');
if(!S.callSecret||secret!==S.callSecret)return [];
const why=String(msg.endedReason||(msg.call||{}).endedReason||''),full=msg.type==='end-of-call-report',over=msg.type==='status-update'&&msg.status==='ended';
const noAnswer=/did-not-answer|busy|voicemail|no-answer/.test(why);
if(!full&&!(over&&noAnswer))return [];
const id=String((msg.call||{}).id||''),m=$input.all().map(i=>i.json).find(c=>c.key&&id&&c.callId===id&&c.callStatus==='calling');
// Unknown or already handled call: the phone service may send a report twice.
if(!m)return [];
const a=msg.artifact||{},one=t=>String(t||'').replace(/\s+/g,' ').trim();
let lines=(Array.isArray(a.messages)?a.messages:[]).map(x=>{const t=one(x.message||x.content);return !t?'':/^(bot|assistant)$/.test(x.role)?'Agent: '+t:x.role==='user'?'Customer: '+t:'';}).filter(Boolean);
if(!lines.length)lines=String(a.transcript||msg.transcript||'').split('\n').map(x=>x.replace(/^\s*(ai|assistant|bot|agent)\s*:/i,'Agent:').replace(/^\s*(user|customer|human)\s*:/i,'Customer:').trim()).filter(Boolean);
const said=lines.filter(x=>x.startsWith('Customer:')).join(' '),machine=/voice ?mail|after the (tone|beep)|leave (a|your) message|not (reachable|available)|switched off|out of (coverage|network)/i.test(said)&&said.length<400;
const talked=!!said&&!machine&&why!=='voicemail',tech=!talked&&!noAnswer&&!machine&&/error|fault|failed|sip|transport/.test(why),bad=/unallocated|invalid.*number|number.*invalid/.test(why);
const canEmail=!!normEmail(m.email)&&!['bounced','unsubscribed','waiting approval'].includes(m.emailStatus)&&!(m.emailStatus==='replied'&&m.replyType!=='later')&&(Number(m.emailsSent)||0)<S.maxEmails&&m.lastEmailDay!==today;
return [{json:{name:m.name,phone:m.phone,email:m.email,key:m.key,company:m.company,source:m.source,memory:m,value:Number(m.value)||0,tries:(Number(m.tries)||0)-(tech&&!bad?1:0),emailsSent:Number(m.emailsSent)||0,canEmail:canEmail&&!(tech&&!bad),talked,wrongNumber:bad,answered:talked,transcript:talked?lines.join('\n'):'',endedReason:why}}];
}
};
// ---------- Tools ----------
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d]=W;
const body=f=>{const t=f.toString();return t.slice(t.indexOf('{')+1,t.lastIndexOf('}')).replace(/^\n/,'').trimEnd();};
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing step '+n);return x;};
const ORDER=['ist','today','addDays','hourNow','normPhone','normEmail','CONTACT_COLS','pick','optedOut'],help={};
for(const n of o.nodes){const c=n.parameters.jsCode;if(!c)continue;let cur=null;for(const l of c.split('\n')){const m=l.match(/^const (\w+)=/);if(m&&ORDER.includes(m[1])&&!help[m[1]]){cur=m[1];help[cur]=l;}else if(cur&&/^( |\};)/.test(l))help[cur]+='\n'+l;else cur=null;}}
for(const x of ORDER)if(!help[x])throw new Error('missing helper '+x);
const NEWCOLS=['callStatus','callId','callStartedAt'],wide=t=>t.replace("'objection','gap']","'objection','gap','callStatus','callId','callStartedAt']");
help.CONTACT_COLS=wide(help.CONTACT_COLS);
const withHelp=b=>{const need=new Set();let pool=b,more=true;while(more){more=false;for(const x of ORDER)if(!need.has(x)&&new RegExp('\\b'+x+'\\b').test(pool)){need.add(x);pool+='\n'+help[x];more=true;}}const t=ORDER.filter(x=>need.has(x)).map(x=>help[x]).join('\n');return (t?t+'\n':'')+b;};
let id=0;const uid=()=>'50000000-0000-4000-8000-'+String(++id).padStart(12,'0');
const add=(w,name,type,typeVersion,position,parameters,extra={})=>w.nodes.push({id:uid(),name,type,typeVersion,position,parameters,...extra});
const code=(w,name,pos,f)=>add(w,name,'n8n-nodes-base.code',2,pos,{jsCode:withHelp(body(f))});
const copy=(w,from,old,name,position)=>w.nodes.push({...JSON.parse(JSON.stringify(get(from,old))),id:uid(),name,position});
const swap=(w,name,a,b)=>{const x=get(w,name).parameters;if(!x.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.jsCode=x.jsCode.replace(a,b);};
const link=(w,a,b,out=0,index=0,type='main')=>{const c=w.connections;c[a]=c[a]||{};c[a][type]=c[a][type]||[];while(c[a][type].length<=out)c[a][type].push([]);c[a][type][out].push({node:b,type,index});};
const chain=(w,...a)=>a.slice(1).forEach((x,i)=>link(w,a[i],x));
const iff=(w,name,position,test)=>{copy(w,o,'Allowed?',name,position);get(w,name).parameters.conditions.conditions[0].leftValue=test;};
for(const w of W){w.name=w.name.replace(' v4 ',' v5 ');for(const n of w.nodes){const x=n.parameters;if(x.jsCode)x.jsCode=wide(x.jsCode);const c=x.columns;if(c&&c.value&&c.value.handoffDay)for(const y of NEWCOLS){c.value[y]='={{ $json.'+y+' }}';c.schema.push({...c.schema[0],id:y,displayName:y});}
 if(/^Settings/.test(n.name)&&x.jsCode)x.jsCode=x.jsCode.replace("deskKey:'',","deskKey:'',callMode:'simulated',callSecret:'',vapiAssistantId:'',vapiPhoneNumberId:'',testPhone:'',callsAtOnce:2,");}}
// Warn on the desk and in the report when calls are paused
for(const [w,n] of [[p,'Report'],[d,'Desk page']])swap(w,n,"if(waiting.length)warnings.push(","const cant=contacts.find(c=>c.callStatus==='to call'&&/^The call could not be started/.test(c.reason));if(cant)warnings.push('Calls are paused. '+cant.reason+'. They are tried again after an hour.');\n if(waiting.length)warnings.push(");
// 1. Outreach: choose between simulated and real calls
swap(o,'Safety rules',"else if(canCall){","else if(['to call','calling'].includes(m.callStatus))skip='Call already planned';\n else if(canCall){");
iff(o,'Real calls?',[1720,-300],"={{ $('Settings').first().json.callMode === 'real' }}");code(o,'Plan real call',[1920,-420],F.queueCall);copy(o,o,'Save contacts','Save call list',[2120,-420]);
o.connections['Phone call?'].main[0]=[{node:'Real calls?',type:'main',index:0}];link(o,'Real calls?','Plan real call',0);link(o,'Real calls?','Picked up?',1);link(o,'Plan real call','Save call list');
// 6. Real phone calls
const c={name:'AI sales agent v5 - 6. Real phone calls (needs a phone service)',nodes:[],connections:{},settings:{...o.settings}};
add(c,'Run now','n8n-nodes-base.manualTrigger',1,[0,0],{});add(c,'Every 5 minutes','n8n-nodes-base.scheduleTrigger',1.2,[0,180],{rule:{interval:[{field:'minutes',minutesInterval:5}]}});
copy(c,o,'Read settings','Read settings',[200,80]);copy(c,o,'Settings','Settings',[400,80]);copy(c,o,'Read contacts','Read contacts',[600,80]);code(c,'Choose calls',[800,80],F.chooseCalls);iff(c,'Start now?',[1000,80],'={{ $json.start === true }}');
code(c,'Claim calls',[1200,0],F.claimCalls);copy(c,o,'Save contacts','Save claim',[1400,0]);code(c,'Ready to call',[1600,0],F.readyToCall);get(c,'Ready to call').executeOnce=true;
add(c,'Start call','n8n-nodes-base.httpRequest',4.2,[1800,0],{method:'POST',url:'https://api.vapi.ai/call',authentication:'genericCredentialType',genericAuthType:'httpHeaderAuth',sendBody:true,specifyBody:'json',jsonBody:'={{ JSON.stringify($json.request) }}',options:{batching:{batch:{batchSize:1,batchInterval:1000}}}},{onError:'continueRegularOutput'});
code(c,'Call started',[2000,0],F.callStarted);copy(c,o,'Save contacts','Save call id',[2200,0]);code(c,'Tidy up',[1200,220],F.claimCalls);copy(c,o,'Save contacts','Save tidy up',[1400,220]);
chain(c,'Run now','Read settings','Settings','Read contacts','Choose calls','Start now?','Claim calls','Save claim','Ready to call','Start call','Call started','Save call id');link(c,'Every 5 minutes','Read settings');link(c,'Start now?','Tidy up',1);link(c,'Tidy up','Save tidy up');
add(c,'Call result','n8n-nodes-base.webhook',2,[0,520],{httpMethod:'POST',path:'call-result',options:{}},{webhookId:'b1c2d3e4-0000-4000-8000-000000000051'});
copy(c,o,'Read settings','Read settings (result)',[200,520]);copy(c,o,'Settings','Settings (result)',[400,520]);copy(c,o,'Read contacts','Read contacts (result)',[600,520]);
// The steps below are the same as in Outreach, so real and simulated calls follow the same rules.
code(c,'Keep transcript',[800,520],F.readResult);iff(c,'Did they talk?',[1000,520],'={{ $json.talked === true }}');
const same=[['AI judges the call',[1200,420]],['Score and sort',[1450,420]],['No conversation',[1200,640]],['Plan next step',[1700,520]],['Needs AI?',[1900,520]],['AI writes email and brief',[2100,420]],['Keep draft',[2350,420]],['Has draft?',[2550,420]],['AI fact checker',[2750,320]],['Check email',[3000,320]],['All results',[3250,520]],['Read contacts again',[3450,420]],['Contacts to save',[3650,420]],['Save contacts',[3850,420]],['Drafts to save',[3450,640]],['Save email drafts',[3650,640]],['Writer model',[2100,760]],['Checker model',[2400,760]]];
for(const [n,pos] of same)copy(c,o,n,n,pos);
for(const n of c.nodes)if(n.parameters.jsCode&&['Score and sort','No conversation','Plan next step','Check email'].includes(n.name))n.parameters.jsCode=n.parameters.jsCode.replace(/\$\('Settings'\)/g,"$('Settings (result)')");
for(const n of c.nodes)if(n.parameters.text)n.parameters.text=n.parameters.text.replace(/\$\('Settings'\)/g,"$('Settings (result)')");
swap(c,'Contacts to save','const row={...m,',"const row={...m,callStatus:'',");
get(c,'All results').parameters.numberInputs=3;
chain(c,'Call result','Read settings (result)','Settings (result)','Read contacts (result)','Keep transcript','Did they talk?','AI judges the call','Score and sort','Plan next step','Needs AI?','AI writes email and brief','Keep draft','Has draft?','AI fact checker','Check email');
link(c,'Did they talk?','No conversation',1);link(c,'No conversation','Plan next step');link(c,'Needs AI?','All results',1,0);link(c,'Has draft?','All results',1,1);link(c,'Check email','All results',0,2);
chain(c,'All results','Read contacts again','Contacts to save','Save contacts');chain(c,'All results','Drafts to save','Save email drafts');
link(c,'Checker model','AI judges the call',0,0,'ai_languageModel');link(c,'Writer model','AI writes email and brief',0,0,'ai_languageModel');link(c,'Checker model','AI fact checker',0,0,'ai_languageModel');
return [...W,c];
}
if(typeof module!=='undefined')module.exports=upgrade5;
