// Version 11: calls back at the time the customer asked for, and respects holidays.
function upgrade11(W){
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d,c,e]=W;
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing step '+n);return x;};
const swap=(w,name,a,b)=>{const x=get(w,name).parameters,k=x.jsCode?'jsCode':'text';if(!x[k].includes(a))throw new Error('text not found in '+name+': '+a);x[k]=x[k].replace(a,()=>b);};
for(const w of W){w.name=w.name.replace(' v10 ',' v11 ');for(const n of w.nodes){const x=n.parameters;
 if(x.jsCode)x.jsCode=x.jsCode.replace("'callId','callStartedAt']","'callId','callStartedAt','nextContactHour']");
 const k=x.columns;if(k&&k.value&&k.value.handoffDay&&!k.value.nextContactHour){k.value.nextContactHour='={{ $json.nextContactHour }}';k.schema.push({...k.schema[0],id:'nextContactHour',displayName:'nextContactHour'});}
 if(/^Settings/.test(n.name)&&x.jsCode)x.jsCode=x.jsCode.replace("callsAtOnce:2,","callsAtOnce:2,holidays:'',");
 if(x.jsCode)x.jsCode=x.jsCode.replace("['maxCallsPerDay','Most calls a day'","['holidays','Days without calls, like 2027-01-26, 2027-03-22','days'],['maxCallsPerDay','Most calls a day'");}}
// The judge works out the day and hour from the customer's words
for(const w of [o,c,e])swap(w,'AI judges the call','"interest":0,','"callbackDay":"","callbackHour":"","interest":0,');
for(const w of [o,c,e])swap(w,'AI judges the call',"\n\n{{ $json.transcript }}","\nIt is now {{ $now.setZone('Asia/Kolkata').toFormat('cccc yyyy-LL-dd HH:mm') }}. If the customer asked to be called at a certain time, callbackDay is that day as YYYY-MM-DD and callbackHour the hour from 0 to 23 (after 5 in the evening is 17). Leave both empty if they gave no time.\n\n{{ $json.transcript }}");
for(const w of [o,c,e]){swap(w,'Score and sort',"save:true,transcript:l.transcript}}","save:true,transcript:l.transcript,...back(j,S)}}");
 swap(w,'Score and sort',"const leads=$('Keep transcript').all();","// Only a sensible day (today up to 60 days ahead) and an hour inside calling hours are used.\nconst back=(j,S)=>{const day=String((j&&j.callbackDay)||''),raw=String((j&&j.callbackHour)??'').trim(),hour=raw===''?NaN:Number(raw);\n if(!/^\\d{4}-\\d\\d-\\d\\d$/.test(day)||day<today||!(Date.parse(day)<Date.now()+60*86400000))return {};\n return {backDay:day,backHour:Number.isFinite(hour)?String(Math.min(S.callEndHour-1,Math.max(S.callStartHour,Math.floor(hour)))):''};};\nconst leads=$('Keep transcript').all();");}
for(const w of [o,c]){swap(w,'Plan next step',"nextContactDay:WAIT[r.queue]?addDays(WAIT[r.queue]):'',","...(r.queue==='Callback'&&r.backDay?{nextContactDay:r.backDay,nextContactHour:r.backHour}:{nextContactDay:WAIT[r.queue]?addDays(WAIT[r.queue]):'',nextContactHour:''}),");
 swap(w,'Contacts to save',"nextContactDay:r.nextContactDay===undefined?m.nextContactDay:r.nextContactDay,","nextContactDay:r.nextContactDay===undefined?m.nextContactDay:r.nextContactDay,nextContactHour:r.nextContactDay===undefined?m.nextContactHour:r.nextContactHour||'',");
 swap(w,'Contacts to save',"'nextContactDay','handoffDay'])","'nextContactDay','nextContactHour','handoffDay'])");}
// Follow-ups run every hour of the working day, so a promised hour can be kept
swap(o,'Due follow-ups',"c.nextContactDay<=today&&","c.nextContactDay<=today&&!(c.nextContactDay===today&&Number(c.nextContactHour||0)>ist.getUTCHours())&&");
const t=get(o,'Every morning');t.name='Every hour, 9 to 19';t.parameters={rule:{interval:[{field:'cronExpression',expression:'20 9-19 * * *'}]}};o.connections[t.name]=o.connections['Every morning'];delete o.connections['Every morning'];
// A second call on the same day only when the customer asked for it
swap(o,'Safety rules',"if(m.lastCalledDay===today)skip=","if(m.lastCalledDay===today&&!(again&&m.queue==='Callback'&&m.nextContactDay===today&&String(m.nextContactHour||'')!==''))skip=");
swap(o,'Safety rules',"else if(live&&!S.callDays.includes(ist.getUTCDay()))","else if(live&&(!S.callDays.includes(ist.getUTCDay())||String(S.holidays).includes(today)))");
swap(c,'Choose calls',"c.lastCalledDay===today)continue;","(c.lastCalledDay===today&&!(c.queue==='Callback'&&c.nextContactDay===today&&String(c.nextContactHour||'')!=='')))continue;");
swap(c,'Choose calls',"S.callDays.includes(ist.getUTCDay()))","(S.callDays.includes(ist.getUTCDay())&&!String(S.holidays).includes(today)))");
// Desk
swap(d,'Desk page',"h(c.nextContactDay)+'</td><td>'","h(c.nextContactDay)+(c.nextContactDay&&c.nextContactHour?' '+h(c.nextContactHour)+':00':'')+'</td><td>'");
swap(d,'Desk action',"if(raw===''){bad.push(label);continue;}","if(kind==='days'){if(raw&&!/^\\d{4}-\\d\\d-\\d\\d([ ,]+\\d{4}-\\d\\d-\\d\\d)*$/.test(raw))bad.push(label);else put(old[0],n,raw);continue;}\n  if(raw===''){bad.push(label);continue;}");
return W;
}
if(typeof module!=='undefined')module.exports=upgrade11;
