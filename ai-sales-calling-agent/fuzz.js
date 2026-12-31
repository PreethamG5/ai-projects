// Feeds broken data into the steps that meet the outside world and reports any crash.
const W={o:'1-outreach',s:'2-send-approved',r:'3-reply-reader',p:'4-sales-report',d:'5-sales-desk',c:'6-real-calls',k:'8-coach',x:'9-errors',h:'10-alerts'};for(const k in W)W[k]=require('./'+W[k]+'.json');
let seed=Number(process.argv[2])||1;const R=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(R()*a.length)];
const J=a=>a.map(json=>({json}));
const run=(wf,name,input,refs={})=>new Function('$input','$','$json',W[wf].nodes.find(x=>x.name===name).parameters.jsCode)({all:()=>input,first:()=>input[0]||{json:{}}},k=>({all:()=>refs[k]||[],first:()=>(refs[k]||[])[0]||{json:{}}}),(input[0]||{json:{}}).json);
const junk=()=>pick([null,undefined,'',0,-1,NaN,'null','{}','[]','{"a":','<b>x</b>',"'; --",'😀 नमस्ते','a'.repeat(3000),'\u0000','9000000001','a@b.co',{},[],{a:1},[1,2],true,'2026-12-31','__proto__','constructor','Do not contact','to call','calling','approved','waiting approval','Human now']);
const S=run('o','Settings',J([{name:'deskKey',value:'k'},{name:'callSecret',value:'cs'},{name:'leadSecret',value:'l'},{name:'unsubscribeSecret',value:'u'},{name:'testInbox',value:'a@b.co'},{name:'callMode',value:'real'},{name:'vapiAssistantId',value:'a'},{name:'vapiPhoneNumberId',value:'p'},{name:'testPhone',value:'9999999999'},{name:'demoClockHour',value:'11'}]));
const cols=['key','name','phone','email','company','source','queue','value','tries','lastCalledDay','emailStatus','emailsSent','lastEmailDay','variant','replyType','reason','nextStep','brief','handoffDay','consent','nextContactDay','lastReplyIds','transcript','objection','gap','callStatus','callId','callStartedAt'],dc=['draftId','key','to','name','emailType','variant','subject','body','status','checkNotes','createdDay','sentDay','sentTo'];
const row=c=>Object.fromEntries(c.map(x=>[x,junk()])),some=(c,n)=>J(Array.from({length:n},()=>row(c)));
const bad={};const t=(name,fn)=>{try{fn();}catch(e){const k=name+': '+e.message.slice(0,90);bad[k]=(bad[k]||0)+1;}};
for(let i=0;i<1500;i++){
 const cs=some(cols,3),ds=some(dc,3),ss=J([{name:junk(),value:junk(),id:1},{name:'coachNote',value:junk()},{name:'lastError',value:junk()},{name:'lastExam',value:junk()},{name:'fact',value:junk()}]);
 t('Settings',()=>run('o','Settings',ss));
 for(const p of ['today','leads','add','numbers','settings','live',junk()])t('Desk page',()=>run('d','Desk page',ds,{Settings:S,'Read settings':ss,'Open desk':J([{query:{k:'k',p}}]),'Read contacts':cs}));
 const b={action:pick(['import','settings','approve','reject','won','stop','erase','hot','later',junk()]),consent:'yes',rows:junk(),source:junk(),fact:junk(),price:junk(),callDays:junk(),maxEmails:junk(),subject:junk(),body:junk()};if(R()<.4)b.draftId=ds[0].json.draftId;if(R()<.6)b.key=cs[0].json.key;
 t('Desk action',()=>run('d','Desk action',ds,{'Settings (save)':S,'Read settings (save)':ss,'Desk button':J([{query:{k:'k',p:junk()},body:pick([b,b,b,junk()])}]),'Read contacts (save)':cs}));
 let web;t('Read web lead',()=>{web=run('o','Read web lead',J([{headers:pick([{'x-lead-key':'l'},junk()]),body:pick([row(['name','phone','email','consent','budget']),[junk(),junk()],junk()])}]));});
 t('Due follow-ups',()=>run('o','Due follow-ups',cs));
 t('Safety rules',()=>run('o','Safety rules',cs,{Settings:S,'Incoming leads':[...(web||[]),...some(['name','phone','email','consent','followUp'],1)]}));
 t('Send gate',()=>run('s','Send gate',cs,{Settings:S,'Read drafts':ds}));
 t('Match replies',()=>run('r','Match replies',[],{'Read contacts':cs,'Incoming replies':J([{from:junk(),subject:junk(),text:junk(),html:junk(),headers:junk(),id:junk()}])}));
 t('Decide action',()=>run('r','Decide action',J([{contact:cs[0].json,category:pick(['later','question','bounce','unsubscribe','other',junk()]),text:'x',replyId:'1'}]),{'Read drafts':ds}));
 t('Score and sort',()=>run('o','Score and sort',J([{text:junk()}]),{Settings:S,'Keep transcript':J([{...row(cols),transcript:junk()}])}));
 t('Keep draft',()=>run('o','Keep draft',J([{text:pick([junk(),'{"subject":1,"body":["a"],"brief":[]}','null','[1]','{"brief":null}'])}]),{'Needs AI?':J([{...row(cols),emailType:'x'}])}));
 t('Choose calls',()=>run('c','Choose calls',cs,{Settings:S}));
 t('Call result',()=>run('c','Keep transcript',cs,{'Settings (result)':S,'Call result':J([{headers:{'x-vapi-secret':'cs'},body:pick([junk(),{message:junk()},{message:{type:'end-of-call-report',endedReason:junk(),call:pick([junk(),{id:cs[0].json.callId}]),artifact:pick([junk(),{messages:pick([junk(),[junk(),{role:'user',message:junk()}]]),transcript:junk()}])}}])}])}));
 t('Report',()=>run('p','Report',ds,{'Read contacts':cs}));t('Collect calls',()=>run('k','Collect calls',cs));t('Error to save',()=>run('x','Error to save',J([pick([junk()||{},{workflow:junk(),execution:junk()},{execution:{error:junk()}}])])));
}
const list=Object.entries(bad).sort((a,b)=>b[1]-a[1]);console.log(list.length?list.map(x=>x[1]+' x '+x[0]).join('\n'):'No crashes');process.exitCode=list.length?1:0;
