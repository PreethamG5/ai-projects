// Version 4: a complete sales desk. Takes the 5 version 3 workflows and returns the improved 5.
function upgrade4(W){
const F={
dueLeads(){
// Everyone whose first call, promised callback or planned follow-up day has come.
return $input.all().map(i=>i.json).filter(c=>c.key&&c.consent==='yes'&&!optedOut(c)&&c.nextContactDay&&c.nextContactDay<=today&&['New lead','Callback','Retry later','Nurture','Email lead','Gave up'].includes(c.queue)).sort((a,b)=>(b.queue==='Callback')-(a.queue==='Callback')||b.value-a.value).map(c=>({json:{name:c.name,phone:c.phone,email:c.email,company:c.company,source:c.source,consent:true,doNotContact:false,answered:true,wrongNumber:false,followUp:true,persona:c.queue==='New lead'?'new customer, first contact':'was contacted before. Last time: '+c.reason}}));
},
emailLead(){
return $input.all().map(i=>{const l=i.json,m=l.memory||{},again=l.followUp===true&&m.queue!=='New lead';
 return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:m,canEmail:l.canEmail,emailsSent:l.emailsSent,transcript:again?m.transcript:'',queue:again?m.queue:'Email lead',followUpEmail:again,value:l.value,tries:l.tries,day:'',reason:again?m.reason:'Only an email address, no phone',nextStep:'Wait for a reply',save:true}};});
},
numbers(){
const numbers=(contacts,drafts)=>{
 const n=f=>contacts.filter(f).length,called=c=>Number(c.tries)>0,mailed=c=>Number(c.emailsSent)>0;
 const funnel={contacts:contacts.length,called:n(called),spokeOnPhone:n(c=>called(c)&&!['Retry later','Gave up','Wrong number'].includes(c.queue)),emailed:n(mailed),replied:n(c=>!!c.replyType),interested:n(c=>['Converted','Human now','Human follow-up','Callback','Nurture','Won'].includes(c.queue)),demosBooked:n(c=>c.queue==='Converted'||c.replyType==='meeting'),won:n(c=>c.queue==='Won')};
 const waiting=contacts.filter(c=>HOT.includes(c.queue)&&c.handoffDay&&c.handoffDay<today).map(c=>({name:c.name,phone:c.phone,since:c.handoffDay}));
 const ab={};
 for(const v of ['A','B']){const sent=contacts.filter(c=>c.variant===v&&mailed(c)),rep=sent.filter(c=>!!c.replyType),good=rep.filter(c=>['interested','meeting','question','later'].includes(c.replyType));
  ab[v]={sent:sent.length,replies:rep.length,goodReplies:good.length,replyRate:sent.length?Math.round(100*rep.length/sent.length)+'%':'-'};}
 const minEach=100,A=ab.A,B=ab.B;let verdict='Too few emails to pick a winner yet. Send about '+minEach+' of each style first.';
 if(A.sent>=minEach&&B.sent>=minEach){const p=(A.goodReplies+B.goodReplies)/(A.sent+B.sent),se=Math.sqrt(p*(1-p)*(1/A.sent+1/B.sent)),z=se?(A.goodReplies/A.sent-B.goodReplies/B.sent)/se:0;
  verdict=Math.abs(z)<1.96?'No clear winner. The difference could be luck.':z>0?'Style A is better':'Style B is better';}
 const health={unsubscribed:n(c=>c.emailStatus==='unsubscribed'),bounced:n(c=>c.emailStatus==='bounced'),doNotContact:n(c=>c.queue==='Do not contact')};
 const mails=n(mailed),warnings=[];
 if(mails>=20&&health.bounced/mails>0.05)warnings.push('More than 5% of emails bounced. Clean the list before sending more.');
 if(mails>=20&&health.unsubscribed/mails>0.05)warnings.push('More than 5% unsubscribed. Check who you email and what you say.');
 const stuck=drafts.filter(d=>d.status==='sending').length;if(stuck)warnings.push(stuck+' email(s) stopped while sending. Check your Sent folder before trying again.');
 const old=drafts.filter(d=>['waiting approval','check by hand'].includes(d.status)&&d.createdDay&&d.createdDay<addDays(-1)).length;if(old)warnings.push(old+' email(s) have waited more than a day for approval. Open the sales desk.');
 if(waiting.length)warnings.push(waiting.length+' hot lead(s) have waited more than a day for a call.');
 const bySource={};for(const c of contacts){const s=c.source||'unknown',x=bySource[s]=bySource[s]||{leads:0,interested:0,won:0};x.leads++;if(['Converted','Human now','Human follow-up','Callback','Nurture','Won'].includes(c.queue))x.interested++;if(c.queue==='Won')x.won++;}
 const top=k=>{const m={};for(const c of contacts)for(const q of String(c[k]||'').split(' | ').map(x=>x.trim()).filter(Boolean)){const id=q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();if(!id)continue;m[id]=m[id]||{text:q,people:0};m[id].people++;}return Object.values(m).sort((a,b)=>b.people-a.people).slice(0,15);};
 const draftsBy={};for(const d of drafts)draftsBy[d.status]=(draftsBy[d.status]||0)+1;
 return {funnel,followUpsDueToday:n(c=>c.nextContactDay&&c.nextContactDay<=today&&c.consent==='yes'),hotLeadsWaitingMoreThanADay:waiting,emailStyleTest:{...ab,verdict},bySource,worries:top('objection'),notInFacts:top('gap'),listHealth:health,warnings,drafts:draftsBy};
};
},
salesReport(){
return [{json:numbers($('Read contacts').all().map(i=>i.json).filter(c=>c.key),$input.all().map(i=>i.json).filter(d=>d.draftId))}];
},
fields(){
// Settings that can be changed on the desk page: name, label, kind, lowest, highest
const FIELDS=[['company','Your company','text'],['product','What you sell','text'],['signature','Name at the end of emails','text'],['fact','Facts, one per line. The AI may only say these.','lines'],['price','Real prices, one per line, numbers only','lines'],['allowedOffer','Real offers, one per line: name | words that must appear','lines'],['callStartHour','Call from (hour, 0 to 23)','number',0,23],['callEndHour','Call until (hour)','number',1,24],['callDays','Calling days (0 = Sunday, 6 = Saturday)','text'],['maxCallsPerDay','Most calls a day','number',0,1000],['maxCallTries','Most calls to one person','number',1,5],['sendStartHour','Email from (hour)','number',0,23],['sendEndHour','Email until (hour)','number',1,24],['emailDailyCap','Most emails a day','number',0,500],['maxEmails','Most emails to one person','number',1,5],['followUpDays','Days between follow-ups','number',1,60],['bigBudget','A big budget is at least','number',0,1000000000],['hotScore','Score that goes to a person (0 to 100)','number',0,100],['styleA','Email style A','text'],['styleB','Email style B','text']];
},
deskPage(){
const S=$('Settings').first().json,q=$('Open desk').first().json.query||{},k=String(q.k||'');
const tabs=[['today','Today'],['leads','All leads'],['add','Add leads'],['numbers','Numbers'],['settings','Settings']],tab=tabs.some(t=>t[0]===q.p)?q.p:'today';
const css='body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#f4f6f8;color:#1b2530}main{max-width:56em;margin:auto;padding:1em}nav{background:#17324d;display:flex;flex-wrap:wrap;gap:.2em;padding:.4em max(1em,calc(50vw - 27em))}nav a{color:#d7e3ee;text-decoration:none;padding:.5em .8em;border-radius:6px}nav a.on{background:#fff;color:#17324d;font-weight:600}h1{font-size:1.4em}h2{font-size:1.1em;margin-top:1.8em}.c{background:#fff;border:1px solid #d5dce4;border-radius:8px;padding:1em;margin:.8em 0}input,textarea,select{font:inherit;width:100%;box-sizing:border-box;padding:.5em;border:1px solid #aeb8c4;border-radius:6px;margin:.25em 0 .8em;background:#fff}input[type=checkbox]{width:auto;margin-right:.5em}textarea{min-height:9em}button{font:inherit;padding:.5em 1em;border-radius:6px;border:1px solid #7f8b99;background:#fff;margin:.3em .4em 0 0;cursor:pointer}.go{background:#0f5c8c;color:#fff;border-color:#0f5c8c}.w{color:#8a3b00}.m{color:#55616e}table{border-collapse:collapse;width:100%;background:#fff}td,th{text-align:left;padding:.45em .6em;border-bottom:1px solid #e1e6ec;vertical-align:top}.x{overflow-x:auto}.n{display:grid;grid-template-columns:repeat(auto-fit,minmax(8em,1fr));gap:.6em}.n div{background:#fff;border:1px solid #d5dce4;border-radius:8px;padding:.7em}.n b{display:block;font-size:1.5em}:focus-visible{outline:3px solid #e3a008;outline-offset:1px}';
const page=(b,nav='')=>[{json:{html:'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sales desk</title><style>'+css+'</style>'+nav+'<main>'+b+'</main></html>'}}];
if(!S.deskKey||k!==S.deskKey)return page('<h1>This link is not valid</h1>');
const h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),url=p=>'?k='+encodeURIComponent(k)+'&amp;p='+p;
const nav='<nav>'+tabs.map(t=>'<a href="'+url(t[0])+'"'+(t[0]===tab?' class="on" aria-current="page"':'')+'>'+t[1]+'</a>').join('')+'</nav>';
const contacts=$('Read contacts').all().map(i=>i.json).filter(c=>c.key),drafts=$input.all().map(i=>i.json).filter(d=>d.draftId);
const hid=(n,v)=>'<input type="hidden" name="'+n+'" value="'+h(v)+'">',btn=(v,t,g)=>'<button name="action" value="'+v+'"'+(g?' class="go"':'')+'>'+t+'</button>';
const form=b=>'<form class="c" method="post" action="'+url(tab)+'">'+b+'</form>';
const mode=S.testMode?'<p class="m">Test mode is on: no email reaches a customer.</p>':'<p class="w"><b>Live mode: approved emails go to customers.</b></p>';
if(tab==='add')return page('<h1>Add leads</h1><p>Copy rows from Excel or Google Sheets and paste them here. Put the column names in the first row: <b>name, phone, email, company, budget, days, decision maker</b>. Only a phone or an email is needed.</p>'+form('<label>Rows<textarea name="rows" required style="min-height:14em" placeholder="name,phone,email,company\nAsha,9000000001,asha@example.com,Asha Interiors"></textarea></label><label>Where did these leads come from?<input name="source" maxlength="40" required placeholder="trade fair, website form"></label><label><input type="checkbox" name="consent" value="yes" required>All these people agreed to be contacted by us</label><br>'+btn('import','Add leads',true))+'<p class="m">New leads are contacted when the Outreach workflow runs next. People who said stop are never added again.</p>',nav);
if(tab==='leads'){const rows=[...contacts].sort((a,b)=>b.value-a.value).slice(0,1000);return page('<h1>All leads ('+contacts.length+')</h1><label>Search<input id="s" placeholder="name, phone, status"></label><div class="x"><table><thead><tr><th>Name</th><th>Contact</th><th>Status</th><th>Calls / emails</th><th>Next</th><th>Last note</th></tr></thead><tbody id="t">'+rows.map(c=>'<tr><td>'+h(c.name)+'<br><span class="m">'+h(c.company)+'</span></td><td>'+h(c.phone)+'<br>'+h(c.email)+'</td><td>'+h(c.queue)+'</td><td>'+(Number(c.tries)||0)+' / '+(Number(c.emailsSent)||0)+'</td><td>'+h(c.nextContactDay)+'</td><td>'+h(String(c.reason||'').slice(0,140))+'</td></tr>').join('')+'</tbody></table></div><script>document.getElementById("s").oninput=function(e){var v=e.target.value.toLowerCase();document.querySelectorAll("#t tr").forEach(function(r){r.hidden=r.textContent.toLowerCase().indexOf(v)<0})}</script>',nav);}
if(tab==='numbers'){const r=numbers(contacts,drafts),L={contacts:'Leads',called:'Called',spokeOnPhone:'Spoke on phone',emailed:'Emailed',replied:'Replied',interested:'Interested',demosBooked:'Demos booked',won:'Won'};
 const list=(t,a,e)=>'<h2>'+t+'</h2>'+(a.length?'<table>'+a.map(x=>'<tr><td>'+h(x.text)+'</td><td>'+x.people+(x.people===1?' person':' people')+'</td></tr>').join('')+'</table>':'<p class="m">'+e+'</p>');
 return page('<h1>Numbers</h1>'+r.warnings.map(w=>'<p class="w">'+h(w)+'</p>').join('')+'<div class="n">'+Object.keys(L).map(x=>'<div><b>'+r.funnel[x]+'</b>'+L[x]+'</div>').join('')+'</div>'+list('Questions the AI could not answer',r.notInFacts,'None yet.')+(r.notInFacts.length?'<p>Know the answer? <a href="'+url('settings')+'">Add it to the facts</a> and the AI will use it.</p>':'')+list('What worries customers',r.worries,'None yet.')+'<h2>Where good leads come from</h2><table><tr><th>Source</th><th>Leads</th><th>Interested</th><th>Won</th></tr>'+Object.entries(r.bySource).sort((a,b)=>b[1].leads-a[1].leads).map(([s,x])=>'<tr><td>'+h(s)+'</td><td>'+x.leads+'</td><td>'+x.interested+'</td><td>'+x.won+'</td></tr>').join('')+'</table><h2>Which email style works better</h2><p>'+h(r.emailStyleTest.verdict)+'</p><table><tr><th>Style</th><th>Sent</th><th>Replies</th><th>Good replies</th></tr>'+['A','B'].map(v=>'<tr><td>'+v+'</td><td>'+r.emailStyleTest[v].sent+'</td><td>'+r.emailStyleTest[v].replies+'</td><td>'+r.emailStyleTest[v].goodReplies+'</td></tr>').join('')+'</table>',nav);}
if(tab==='settings'){const rows=$('Read settings').all().map(i=>i.json),val=n=>rows.filter(r=>r.name===n&&String(r.value??'').trim()!=='').map(r=>r.value);
 return page('<h1>Settings</h1>'+mode+form(FIELDS.map(([n,label,kind,lo,hi])=>'<label>'+h(label)+(kind==='lines'?'<textarea name="'+n+'">\n'+h((val(n).length?val(n):n==='fact'?S.facts:n==='price'?S.prices:S.allowedOffers.map(o=>o.name+'|'+o.words.join(','))).join('\n'))+'</textarea>':'<input name="'+n+'"'+(kind==='number'?' type="number" min="'+lo+'" max="'+hi+'"':'')+' value="'+h(n==='callDays'?S.callDays.join(','):S[n])+'">')+'</label>').join('')+btn('settings','Save settings',true))+'<p class="m">Test mode and the secret keys can only be changed in the n8n table, so nobody goes live by accident.</p>',nav);}
const mail=d=>form(hid('draftId',d.draftId)+'<b>'+h(d.name)+'</b> &lt;'+h(d.to)+'&gt;<br><span class="m">'+h(d.emailType)+'</span>'+(d.checkNotes?'<p class="w">Check this: '+h(d.checkNotes)+'</p>':'')+'<label>Subject<input name="subject" value="'+h(d.subject)+'"></label><label>Message<textarea name="body">\n'+h(d.body)+'</textarea></label>'+btn('approve',d.status==='check by hand'?'I checked it, approve':'Approve',true)+btn('reject','Reject'));
const lead=c=>{const b=parseJson(c.brief)||{};return form(hid('key',c.key)+'<b>'+h(c.name)+'</b> '+(c.phone?'<a href="tel:+91'+h(c.phone)+'">'+h(c.phone)+'</a>':h(c.email))+' · '+h(c.queue)+' · score '+(Number(c.value)||0)+'<br>'+h(c.reason)+(b.wants?'<br>Wants: '+h(b.wants):'')+(b.objection||c.objection?'<br>Worry: '+h(b.objection||c.objection):'')+(c.gap?'<br>Asked, not in our facts: '+h(c.gap):'')+(b.nextLine?'<br>Say first: “'+h(b.nextLine)+'”':'')+(c.nextStep?'<br>Next: '+h(c.nextStep):'')+(c.transcript?'<details><summary>Read the call</summary><p style="white-space:pre-wrap">'+h(c.transcript)+'</p></details>':'')+'<br>'+(c.queue==='Check by hand'?btn('hot','Add to people to call',true):'')+btn('won','Won')+btn('lost','Lost')+btn('later','Try again in a week')+btn('stop','Do not contact')+'<button name="action" value="erase" onclick="return confirm(\'Erase this person\\\'s details? This cannot be undone.\')">Erase their details</button>');};
const wait=drafts.filter(d=>d.status==='waiting approval'),chk=drafts.filter(d=>d.status==='check by hand');
const hot=contacts.filter(c=>HOT.includes(c.queue)).sort((a,b)=>b.value-a.value),odd=contacts.filter(c=>c.queue==='Check by hand');
const sec=(t,a,f)=>'<h2>'+t+' ('+a.length+')</h2>'+(a.slice(0,50).map(f).join('')||'<p class="m">Nothing here.</p>')+(a.length>50?'<p class="m">Showing the first 50.</p>':'');
return page('<h1>Today</h1>'+mode+numbers(contacts,drafts).warnings.map(w=>'<p class="w">'+h(w)+'</p>').join('')+sec('People to call',hot,lead)+sec('Emails to approve',wait,mail)+sec('Emails that need a careful look',chk,mail)+sec('Leads to check',odd,lead),nav);
},
deskAction(){
const S=$('Settings (save)').first().json,q=$('Desk button').first().json,b=q.body||{},query=q.query||{},k=String(query.k||''),p=/^[a-z]+$/.test(String(query.p||''))?query.p:'today';
const done=(msg,x={})=>[{json:{...x,html:'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sales desk</title><body style="font:18px/1.5 system-ui;max-width:32em;margin:4em auto;padding:0 1em"><p role="status">'+msg+'</p>'+(S.deskKey&&k===S.deskKey?'<a href="?k='+encodeURIComponent(k)+'&amp;p='+p+'">Back to the desk</a>':'')+'</body></html>'}}];
if(!S.deskKey||k!==S.deskKey)return done('This link is not valid.');
const contacts=$('Read contacts (save)').all().map(i=>i.json).filter(c=>c.key),drafts=$input.all().map(i=>i.json);
if(b.action==='import'){
 if(b.consent!=='yes')return done('Tick the box first: these people must have agreed to be contacted.');
 const text=String(b.rows||'').replace(/\r/g,'').trim(),first=text.split('\n')[0],sep=first.includes('\t')?'\t':first.includes(';')&&!first.includes(',')?';':',';
 const cells=l=>{const out=[];let c='',inQ=false;for(let i=0;i<l.length;i++){const ch=l[i];if(ch==='"'){if(inQ&&l[i+1]==='"'){c+='"';i++;}else inQ=!inQ;}else if(ch===sep&&!inQ){out.push(c.trim());c='';}else c+=ch;}out.push(c.trim());return out;};
 const NAMES={name:/^(full |first |customer |contact )?name$|^naam$/,phone:/phone|mobile|^number$|contact no|whatsapp/,email:/e-?mail/,company:/company|business|organi[sz]ation|firm/,budget:/budget/,days:/days|timeline/,boss:/decision/};
 const lines=text.split('\n').filter(l=>l.trim());let map=['name','phone','email','company','budget','days','boss'];
 const head=cells(lines[0]||'').map(x=>x.toLowerCase()),found=head.map(x=>Object.keys(NAMES).find(n=>NAMES[n].test(x))||'');
 if(found.filter(Boolean).length>=2||(found[0]&&head.length===1)){map=found;lines.shift();}
 const tel=new Set(),mail=new Set(),off={},rows=[];for(const c of contacts){if(c.phone)tel.add(c.phone);if(c.email)mail.add(c.email);}
 const skip=w=>{off[w]=(off[w]||0)+1;};
 for(const l of lines.slice(0,2000)){const v={};cells(l).forEach((x,i)=>{if(map[i])v[map[i]]=x;});const phone=normPhone(v.phone),email=normEmail(v.email);
  if(!phone&&!email){skip('no valid phone or email');continue;}
  if((phone&&tel.has(phone))||(email&&mail.has(email))){skip('already in your list');continue;}
  if(phone)tel.add(phone);if(email)mail.add(email);
  const num=x=>{const t=String(x||'').toLowerCase().replace(/,/g,''),m=t.match(/\d+(\.\d+)?/);return m?Number(m[0])*(/lakh|lac|\dl\b/.test(t)?100000:/crore|cr\b/.test(t)?10000000:/\dk\b/.test(t)?1000:1):0;};
  rows.push(pick({key:phone||email,name:(v.name||'unknown').slice(0,80),phone,email,company:String(v.company||'').slice(0,80),source:String(b.source||'import').trim().slice(0,40),queue:'New lead',value:(num(v.budget)>=S.bigBudget?40:0)+(num(v.days)>0&&num(v.days)<=30?30:0)+(/^(y|yes|true|1|haan)$/i.test(v.boss||'')?30:0),consent:'yes',nextContactDay:today,reason:'Added on the desk'},CONTACT_COLS));}
 if(lines.length>2000)skip('over 2,000 rows, paste the rest separately');
 return done('Added '+rows.length+' lead'+(rows.length===1?'':'s')+'.'+Object.entries(off).map(([w,n])=>'<br>Skipped '+n+': '+w+'.').join(''),{contactRows:rows});
}
if(b.action==='settings'){
 const rows=$('Read settings (save)').all().map(i=>i.json).filter(r=>r.name),out=[],bad=[];const put=(r,name,value)=>{if(r?String(r.value??'')!==value:value!=='')out.push({id:r?r.id:-1-out.length,name,value,help:r?r.help||'':''});};
 for(const [n,label,kind,lo,hi] of FIELDS){if(b[n]===undefined)continue;const raw=String(b[n]).replace(/\r/g,'').trim(),old=rows.filter(r=>r.name===n);
  if(kind==='lines'){let v=raw.split('\n').map(x=>x.trim().slice(0,500)).filter(Boolean);if(n==='price'&&v.some(x=>!/^[\d,. ]+$/.test(x))){bad.push(label);continue;}if(n==='fact'&&!v.length){bad.push('Facts cannot be empty');continue;}for(let i=0;i<Math.max(v.length,old.length);i++)put(old[i],n,v[i]||'');continue;}
  if(kind==='number'&&(raw===''||!Number.isFinite(Number(raw))||Number(raw)<lo||Number(raw)>hi)){bad.push(label);continue;}
  if(n==='callDays'&&!/^[0-6](,[0-6])*$/.test(raw.replace(/ /g,''))){bad.push(label);continue;}
  if(raw===''){bad.push(label);continue;}
  put(old[0],n,n==='callDays'?raw.replace(/ /g,''):raw.slice(0,500));}
 for(const [x,y,t] of [['callStartHour','callEndHour','Calling'],['sendStartHour','sendEndHour','Email']])if(Number(b[x])>=Number(b[y]))bad.push(t+' hours: the end must be later than the start');
 if(bad.length)return done('Nothing was saved. Please check: '+bad.join('; ').replace(/[&<>]/g,'')+'.');
 return done(out.length?'Saved. The AI uses the new settings from the next run.':'Nothing was changed.',{settingRows:out});
}
if(b.draftId){
 const d=drafts.find(x=>x.draftId===b.draftId);
 if(!d||!['waiting approval','check by hand'].includes(d.status))return done('This email was already handled.');
 const c=contacts.find(x=>x.key===d.key);
 if(b.action==='reject')return done('Rejected.',{draftRow:pick({...d,status:'rejected'},DRAFT_COLS),contactRow:c&&c.emailStatus==='waiting approval'?pick({...c,emailStatus:Number(c.emailsSent)>0?'sent':'',nextContactDay:c.nextContactDay||(c.queue==='Email lead'?addDays(S.followUpDays):'')},CONTACT_COLS):null});
 if(b.action!=='approve')return done('Unknown button.');
 if(!c||optedOut(c))return done('This person asked not to be contacted, so it was not approved.');
 const subject=String(b.subject||'').replace(/\s+/g,' ').trim().slice(0,200),text=String(b.body||'').replace(/\r\n/g,'\n').trim();
 if(!subject||!text)return done('The subject or message is empty.');
 const bad=checkText(subject+'\n'+text,S),same=subject===String(d.subject).trim()&&text===String(d.body).trim();
 // New problems added while editing get one more look; ones the person already saw can pass.
 if(bad.length&&!(d.status==='check by hand'&&same))return done('Please check again: '+bad.join('; ').replace(/[&<>]/g,'')+'. It is now under “careful look”.',{draftRow:pick({...d,subject,body:text,status:'check by hand',checkNotes:bad.join('; ')},DRAFT_COLS)});
 return done('Approved. It goes out in the next sending run.',{draftRow:pick({...d,subject,body:text,status:'approved by person'},DRAFT_COLS)});
}
const c=contacts.find(x=>x.key===b.key);
if(!c)return done('Lead not found.');
const SET={won:{queue:'Won',nextContactDay:''},lost:{queue:'Lost',nextContactDay:''},later:{queue:'Nurture',nextContactDay:addDays(7)},stop:{queue:'Do not contact',consent:'no',nextContactDay:''},hot:{queue:'Human now',handoffDay:today,nextContactDay:''},erase:{queue:'Do not contact',consent:'no',nextContactDay:'',name:'(erased)',company:'',source:'',value:0,variant:'',replyType:'',nextStep:'',brief:'',transcript:'',objection:'',gap:'',reason:'Details erased. Phone and email are kept only so we never contact them again.'}}[b.action];
if(!SET)return done('Unknown button.');
if(optedOut(c)&&!['stop','erase'].includes(b.action))return done('This person asked not to be contacted.');
return done(b.action==='erase'?'Details erased.':'Saved: '+SET.queue+'.',{draftRows:b.action==='erase'?drafts.filter(x=>x.key===c.key).map(x=>pick({...x,name:'(erased)',subject:'(erased)',body:'(erased)',checkNotes:'',status:/^sen/.test(x.status)?x.status:'cancelled'},DRAFT_COLS)):[],contactRow:pick({...c,...SET},CONTACT_COLS)});
},
deskContact(){
return $input.all().flatMap(i=>[i.json.contactRow,...(i.json.contactRows||[])]).filter(Boolean).map(json=>({json}));
},
deskSetting(){
return $input.all().flatMap(i=>i.json.settingRows||[]).map(json=>({json}));
}
};
// ---------- Tools ----------
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p,d]=W;
const body=f=>{const t=f.toString();return t.slice(t.indexOf('{')+1,t.lastIndexOf('}')).replace(/^\n/,'').trimEnd();};
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing step '+n);return x;};
// Collect the shared helpers from the existing steps.
const ORDER=['ist','today','addDays','hourNow','normPhone','normEmail','hash','sha256','unsubToken','parseJson','HOT','CONTACT_COLS','DRAFT_COLS','pick','optedOut','isOptOut','checkText'],help={};
for(const w of W)for(const n of w.nodes){const c=n.parameters.jsCode;if(!c)continue;let cur=null;for(const l of c.split('\n')){const m=l.match(/^const (\w+)=/);if(m&&ORDER.includes(m[1])&&!help[m[1]]){cur=m[1];help[cur]=l;}else if(cur&&/^( |\};)/.test(l))help[cur]+='\n'+l;else cur=null;}}
help.numbers=body(F.numbers);help.FIELDS=body(F.fields).split('\n').filter(l=>!l.startsWith('//')).join('\n');ORDER.push('numbers','FIELDS');
for(const x of ORDER)if(!help[x])throw new Error('missing helper '+x);
help.CONTACT_COLS=help.CONTACT_COLS.replace("'transcript']","'transcript','objection','gap']");
const withHelp=b=>{const need=new Set();let pool=b,more=true;while(more){more=false;for(const x of ORDER)if(!need.has(x)&&new RegExp('\\b'+x+'\\b').test(pool)){need.add(x);pool+='\n'+help[x];more=true;}}const t=ORDER.filter(x=>need.has(x)).map(x=>help[x]).join('\n');return (t?t+'\n':'')+b;};
let id=0;const uid=()=>'40000000-0000-4000-8000-'+String(++id).padStart(12,'0');
const code=(w,name,position,f)=>w.nodes.push({id:uid(),name,type:'n8n-nodes-base.code',typeVersion:2,position,parameters:{jsCode:withHelp(body(f))}});
const set=(w,name,f)=>{get(w,name).parameters.jsCode=withHelp(body(f));};
const swap=(w,name,a,b)=>{const x=get(w,name).parameters,k=x.jsCode?'jsCode':'text';if(!x[k].includes(a))throw new Error('text not found in '+name+': '+a);x[k]=x[k].replace(a,b);};
const link=(w,a,b,out=0)=>{const c=w.connections;c[a]=c[a]||{main:[]};while(c[a].main.length<=out)c[a].main.push([]);c[a].main[out].push({node:b,type:'main',index:0});};
// Two new columns everywhere contacts are saved
for(const w of W)for(const n of w.nodes){const x=n.parameters;if(x.jsCode)x.jsCode=x.jsCode.replace("'lastReplyIds','transcript']","'lastReplyIds','transcript','objection','gap']");const c=x.columns;if(c&&c.value&&c.value.handoffDay)for(const y of ['objection','gap'])if(!c.value[y]){c.value[y]='={{ $json.'+y+' }}';c.schema.push({...c.schema[0],id:y,displayName:y});}
 if(/^Settings/.test(n.name)&&x.jsCode)x.jsCode=x.jsCode.replace("if(!n)continue;","if(!n||(v===''&&['fact','price','allowedOffer'].includes(n)))continue;").replace("S[n]=typeof D[n]==='number'?Number(v):v;","S[n]=typeof D[n]==='number'?(v===''||!Number.isFinite(Number(v))?D[n]:Number(v)):v;");
 w.name=w.name.replace(' v3 ',' v4 ');}
// 1. Outreach
set(o,'Due follow-ups',F.dueLeads);set(o,'Email-only lead',F.emailLead);
swap(o,'Contacts to save',"consent:r.queue===","objection:r.objection||m.objection,gap:[...new Set([...String(m.gap||'').split(' | '),r.gap||''].filter(Boolean))].slice(-5).join(' | '),consent:r.queue===");
swap(o,'Score and sort',"objection:String((j&&j.objection)||''),","objection:String((j&&j.objection)||'').slice(0,120),gap:String((j&&j.unanswered)||'').replace(/\\|/g,'/').slice(0,120),");
swap(o,'AI judges the call','"unsupportedClaims":[],','"unanswered":"a question the customer asked that the facts do not answer, max 8 words, or empty","unsupportedClaims":[],');
o.nodes.push({id:uid(),name:'Contact due leads now',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[-200,620],parameters:{}});link(o,'Contact due leads now','Read contacts (due)');
// 3. Reply reader: remember questions the facts could not answer
swap(r,'Check answer',"const contactRow={...x.contactRow,emailStatus:'waiting approval'};","const gap=String(j.needsPerson===true&&j.unknown||'').replace(/\\|/g,'/').slice(0,120);\n const contactRow={...x.contactRow,emailStatus:'waiting approval',gap:[...new Set([...String(x.contactRow.gap||'').split(' | '),gap].filter(Boolean))].slice(-5).join(' | ')};");
// 4 and 5
set(p,'Report',F.salesReport);set(d,'Desk page',F.deskPage);set(d,'Desk action',F.deskAction);set(d,'Lead change',F.deskContact);
code(d,'Settings change',[1200,680],F.deskSetting);
const T=get(d,'Read settings').parameters.dataTableId,cols=['name','value','help'];
d.nodes.push({id:uid(),name:'Save settings',type:'n8n-nodes-base.dataTable',typeVersion:1,position:[1400,680],parameters:{resource:'row',operation:'upsert',dataTableId:T,filters:{conditions:[{keyName:'id',condition:'eq',keyValue:'={{ $json.id }}'}]},columns:{mappingMode:'defineBelow',value:Object.fromEntries(cols.map(x=>[x,'={{ $json.'+x+' }}'])),matchingColumns:[],schema:cols.map(x=>({id:x,displayName:x,required:false,defaultMatch:false,display:true,type:'string',canBeUsedToMatch:true,removed:false}))},options:{}}});
get(d,'Show result').position=[1200,860];
d.connections['Desk action'].main[0]=['Draft change','Lead change','Settings change','Show result'].map(node=>({node,type:'main',index:0}));link(d,'Settings change','Save settings');
return W;
}
if(typeof module!=='undefined')module.exports=upgrade4;
