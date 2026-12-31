// Version 14: a promised time is kept even when the same list is added again, and an hour that has passed means tomorrow.
function upgrade14(W){
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d,c,e]=W;
const swap=(w,name,a,b)=>{const x=w.nodes.find(n=>n.name===name);if(!x)throw new Error('missing step '+name);if(!x.parameters.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.parameters.jsCode=x.parameters.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v13 ',' v14 ');
swap(o,'Safety rules'," else if(['to call','calling'].includes(m.callStatus))"," else if(!again&&(m.queue==='Callback'||(m.queue==='Nurture'&&l.web!==true))&&(m.nextContactDay>today||(m.nextContactDay===today&&Number(m.nextContactHour||0)>hour)))skip='Next contact is already planned for '+m.nextContactDay;\n else if(['to call','calling'].includes(m.callStatus))");
for(const w of [o,c,e])swap(w,'Score and sort'," return {backDay:day,backHour:Number.isFinite(hour)?String(Math.min(S.callEndHour-1,Math.max(S.callStartHour,Math.floor(hour)))):''};"," const h=Number.isFinite(hour)?Math.min(S.callEndHour-1,Math.max(S.callStartHour,Math.floor(hour))):null,now=new Date(Date.now()+330*60000);\n return {backDay:day===today&&h!==null&&h<=now.getUTCHours()?new Date(now.getTime()+86400000).toISOString().slice(0,10):day,backHour:h===null?'':String(h)};");
// Waiting for the next working day keeps the promised hour and the notes of the last talk
swap(o,'Skipped',"reason:l.skip,","reason:wait&&m.reason?m.reason:l.skip,nextContactHour:wait?m.nextContactHour||'':'',");
// A question by email does not cancel a promised call. Any other new date replaces the old hour.
swap(r,'Decide action',"if(!HOT.includes(c.queue)){row.queue='Nurture';row.nextContactDay=addDays(3);}","if(c.queue==='Callback'&&c.nextContactDay)row.nextContactDay=c.nextContactDay;else if(!HOT.includes(c.queue)){row.queue='Nurture';row.nextContactDay=addDays(3);}");
swap(r,'Decide action'," const cancel=action===","\n if(row.nextContactDay!==c.nextContactDay)row.nextContactHour='';\n const cancel=action===");
swap(d,'Desk action',"contactRow:pick({...c,...SET},CONTACT_COLS)","contactRow:pick({...c,...SET,nextContactHour:''},CONTACT_COLS)");
// If the AI or the phone service fails during a promised call, it is tried again the next hour
const again="const nextTry=S=>{const t=new Date(Date.now()+330*60000),h=t.getUTCHours()+1;return h<S.callEndHour?{backDay:t.toISOString().slice(0,10),backHour:String(Math.max(h,S.callStartHour))}:{backDay:new Date(t.getTime()+86400000).toISOString().slice(0,10),backHour:String(S.callStartHour)};};\n";
for(const w of [o,c,e]){swap(w,'Score and sort',"const leads=$('Keep transcript').all();",again+"const leads=$('Keep transcript').all();");
 swap(w,'Score and sort',"so no call was made or counted';}","so no call was made or counted';if((l.memory||{}).queue==='Callback'){queue='Callback';why=l.memory.reason;}}");
 swap(w,'Score and sort',"...back(j,S)}}","...(noCall&&queue==='Callback'?nextTry(S):back(j,S))}}");}
swap(c,'Keep transcript',"endedReason:why}","endedReason:why,fault:tech&&!bad}");
swap(c,'No conversation',"return $input.all().map(i=>{const l=i.json;",again+"// Only one quick retry: the phone may have rung before the line failed.\nconst TAG='Line failed, second try. ',retry=(why,S)=>String(why||'').startsWith(TAG)?{reason:why.slice(TAG.length),backDay:new Date(Date.now()+330*60000+86400000).toISOString().slice(0,10),backHour:String(S.callStartHour)}:{reason:TAG+String(why||''),...nextTry(S)};\nreturn $input.all().map(i=>{const l=i.json;\n if(l.fault&&(l.memory||{}).queue==='Callback')return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:l.memory,canEmail:false,emailsSent:l.emailsSent,queue:'Callback',value:l.value,tries:l.tries,day:'',nextStep:'',save:true,...retry(l.memory.reason,$('Settings (result)').first().json)}};");
// "No answer" does not wipe what the customer said last time
for(const w of [o,c])swap(w,'No conversation',"reason:l.wrongNumber?'Wrong person answered':'No answer'","reason:l.wrongNumber?'Wrong person answered':((l.memory||{}).transcript&&l.memory.reason&&l.memory.reason!=='Waiting for a call'?'No answer. Before that: '+String(l.memory.reason).replace(/^(No answer\\. Before that: |Line failed, second try\\. )+/,''):l.fault?'Phone service problem, not counted':'No answer')");
// The daily limit keeps places free for calls promised for later today, and promised calls go first
swap(o,'Safety rules',"return $('Incoming leads').all().map(i=>{","const kept=mem.filter(r=>r.queue==='Callback'&&!optedOut(r)&&r.nextContactDay===today&&Number(r.nextContactHour||0)>hour&&Number(r.tries)<S.maxCallTries).length;\nreturn $('Incoming leads').all().map(i=>{");
swap(o,'Safety rules',"else if(callsLeft<=0)","else if(callsLeft<=(again&&m.queue==='Callback'?0:kept))");
swap(c,'Choose calls',"sort((a,b)=>b.value-a.value)){","sort((a,b)=>(b.queue==='Callback')-(a.queue==='Callback')||b.value-a.value)){");
swap(c,'Choose calls',"for(const c of all.filter(c=>c.callStatus==='to call')","const dayLeft=S.maxCallsPerDay-all.filter(c=>c.lastCalledDay===today).length,kept=all.filter(c=>c.queue==='Callback'&&!c.callStatus&&!optedOut(c)&&c.nextContactDay===today&&Number(c.nextContactHour||0)>hour&&Number(c.tries)<S.maxCallTries).length;let planned=0;\nfor(const c of all.filter(c=>c.callStatus==='to call')");
swap(c,'Choose calls',"if(!open||!ready||room<=0||","if(!open||!ready||room<=0||(c.queue!=='Callback'&&dayLeft-planned<=kept)||");
swap(c,'Choose calls'," room--;rung.add("," room--;planned++;rung.add(");
return W;
}
if(typeof module!=='undefined')module.exports=upgrade14;
