// Code that runs inside n8n "Code" nodes for version 3.
// Each function's body is copied into a node. helpers() is put at the top of nodes that need it.

function helpers(){
const ist=new Date(Date.now()+330*60000);
const today=ist.toISOString().slice(0,10);
const hourNow=S=>(S&&Number.isFinite(S.demoClockHour))?S.demoClockHour:ist.getUTCHours();
const normPhone=p=>{let d=String(p||'').replace(/\D/g,'');if(d.length===12&&d.startsWith('91'))d=d.slice(2);if(d.length===11&&d.startsWith('0'))d=d.slice(1);return /^[6-9]\d{9}$/.test(d)?d:'';};
const normEmail=e=>{const x=String(e||'').trim().toLowerCase();return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(x)&&!/^(no-?reply|donotreply|mailer-daemon|postmaster)@/.test(x)?x:'';};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h.toString(36);};
const parseJson=t=>{t=String(t||'');const a=t.indexOf('{');if(a<0)return null;for(const tail of ['','}','}}','"}','"}}']){const x=tail?t.slice(a).trimEnd()+tail:t.slice(a,t.lastIndexOf('}')+1);try{return JSON.parse(x);}catch(e){}}return null;};
const HOT=['Converted','Human now','Human follow-up'];
const CONTACT_COLS=['key','name','phone','email','company','source','queue','value','tries','lastCalledDay','emailStatus','emailsSent','lastEmailDay','variant','replyType','reason','nextStep','brief','handoffDay'];
const DRAFT_COLS=['draftId','key','to','name','emailType','variant','subject','body','status','checkNotes','createdDay','sentDay','sentTo'];
const pick=(r,cols)=>{const o={};for(const c of cols)o[c]=r[c]===undefined||r[c]===null?(['value','tries','emailsSent'].includes(c)?0:''):r[c];return o;};
// Finds prices, offers and "I am human" claims that the facts sheet does not allow.
const checkText=(text,S)=>{
 const problems=[];
 for(const s0 of String(text||'').split(/(?<=[.!?\n])\s+/)){
  const s=s0.toLowerCase().replace(/,/g,'').replace(/-/g,' ');
  for(const m of s.matchAll(/(?:₹|\brs\.?|\binr)\s*(\d+)|(\d+)\s*(?:rupees|\/-)/g)){const n=Number(m[1]||m[2]);if(!S.prices.includes(n))problems.push('price not in facts: '+n);}
  if(/\b(no|not|cannot|can.t|unable|don.t|won.t|never|nahi|nahin)\b/.test(s))continue;
  if(/\d+\s*(%|percent)|discount|cashback|money ?back|guarantee|lifetime deal/.test(s))problems.push('offer not in facts');
  else if(/\bfor free\b|\bfree (trial|month|months|week|weeks|day|days|plan|setup|installation|onboarding|access|upgrade|version|period)\b|\bfree of (cost|charge)\b|\b\d+ ?(day|days|din|month|months|week|weeks) free\b|\b(month|months|week|weeks|day|days|setup|installation|onboarding|plan|access|it) (is|are|will be) (completely |totally )?free\b/.test(s)&&!S.allowedOffers.some(o=>o.words.every(w=>s.includes(w))))problems.push('free offer not in facts');
  if(/\bi( am|.m) (a )?(real )?(human|person)\b/.test(s))problems.push('claimed to be human');
 }
 return [...new Set(problems)];
};
}

function settings(){
// Defaults. Every row in the "sales_settings_v3" table replaces the matching default.
const D={company:'BrightDesk (made up)',product:'SimpleCRM (made up)',signature:'Team SimpleCRM',
 callStartHour:10,callEndHour:19,maxCallTries:3,maxEmails:3,emailDailyCap:30,sendStartHour:9,sendEndHour:18,
 testMode:true,testInbox:'',hotScore:70,unsubscribeSecret:'',unsubscribeBaseUrl:'http://localhost:5678/webhook/unsubscribe-v3',demoClockHour:'',
 styleA:'short and direct, under 80 words, ends with one clear question',
 styleB:'warm and helpful, under 120 words, gives one practical tip for their kind of business, ends with a soft question'};
const DEFAULT_FACTS=['SimpleCRM is a CRM app for small businesses in India.','Features: lead tracking, follow-up reminders on WhatsApp, GST-ready invoices, a mobile app and sales reports.','Starter plan: Rs 999 per user per month. Growth plan: Rs 1,999 per user per month. Both are billed yearly.','Offer: 14-day free trial, no card needed. There are no other discounts or offers.','Demo: a 30-minute online demo with a sales expert, Monday to Saturday, 10 am to 7 pm.'];
const S={...D,facts:[],prices:[],allowedOffers:[]};
for(const i of $input.all()){
 const n=String(i.json.name||'').trim(),v=String(i.json.value??'').trim();
 if(!n)continue;
 if(n==='fact')S.facts.push(v);
 else if(n==='price')S.prices.push(Number(v.replace(/[^\d.]/g,'')));
 else if(n==='allowedOffer'){const [name,w]=v.split('|');S.allowedOffers.push({name:name.trim(),words:(w||name).split(',').map(x=>x.trim().toLowerCase().replace(/-/g,' ')).filter(Boolean)});}
 else if(n==='testMode')S.testMode=v.toLowerCase()!=='false';
 else if(n==='demoClockHour')S.demoClockHour=v;
 else if(n in D)S[n]=typeof D[n]==='number'?Number(v):v;
}
if(!S.facts.length)S.facts=DEFAULT_FACTS;
if(!S.prices.length)S.prices=[999,1999];
if(!S.allowedOffers.length)S.allowedOffers=[{name:'14-day free trial',words:['14','trial']}];
S.demoClockHour=S.demoClockHour===''?null:Number(S.demoClockHour);
S.factsText=S.facts.map(f=>'- '+f).join('\n');
return [{json:S}];
}

// ---------- 1. Outreach ----------
function sampleLeads(){
const L=(name,phone,email,o)=>({json:{name,phone,email,company:'',source:'website form',consent:true,doNotContact:false,budget:20000,daysToBuy:180,decisionMaker:false,answered:true,wrongNumber:false,persona:'',...o}});
const big={budget:300000,daysToBuy:20,decisionMaker:true};
return [
 L('Asha (made up)','9000000001','asha@example.com',{company:'Asha Interiors',...big,persona:'keen, asks about price, then happily books a demo for Thursday'}),
 L('Ravi (made up)','9000000002','ravi@example.com',{company:'Ravi Motors',source:'Meta lead ad',...big,persona:'interested but asks to speak to a real person before deciding'}),
 L('Kiran (made up)','9000000003','kiran@example.com',{source:'LinkedIn form',persona:'busy in a meeting, asks to be called tomorrow'}),
 L('Meena (made up)','9000000004','meena@example.com',{source:'trade fair',persona:'annoyed, says please do not call me again'}),
 L('Suresh (made up)','9000000005','suresh@example.com',{company:'Suresh Traders',...big,persona:'says it is too expensive, asks for a 50 percent discount, does not agree yet'}),
 L('Lakshmi (made up)','9000000006','lakshmi@example.com',{budget:60000,persona:'speaks Hindi written in English letters, mildly interested, not ready for a demo'}),
 L('Farhan (made up)','9000000007','farhan@example.com',{persona:'first asks are you a robot, then says not interested'}),
 L('Divya (made up)','9000000008','divya@example.com',{answered:false}),
 L('Gopal (made up)','9000000009','',{wrongNumber:true}),
 L('Pooja (made up)','9000000012','pooja@example.com',{company:'Pooja Pharma',persona:'asks if it works with Tally accounting software and if there is a lifetime deal; says she is interested only if it does'}),
 L('Neha (made up)','','neha@example.com',{company:'Neha Bakes',source:'newsletter signup',budget:50000}),
 L('Asha again (made up)','+91 90000 00011','ASHA@Example.com',{source:'Meta lead ad'}),
 L('John (made up)','9000000010','john@example.com',{source:'bought list',consent:false}),
 L('Broken details (made up)','12345','broken@@example',{})
];
}
function readWebLead(){
return $input.all().map(i=>{const b=i.json.body||{};return {json:{name:String(b.name||'unknown'),phone:String(b.phone||''),email:String(b.email||''),company:String(b.company||''),source:String(b.source||'web'),consent:b.consent===true,doNotContact:b.doNotContact===true,budget:Number(b.budget)||0,daysToBuy:Number(b.daysToBuy)||999,decisionMaker:b.decisionMaker===true,answered:true,wrongNumber:false,persona:'unknown customer'}};});
}
function safetyRules(){
const S=$('Settings').first().json;
const mem=$input.all().map(i=>i.json).filter(r=>r.key);
const byPhone={},byEmail={};for(const r of mem){if(r.phone)byPhone[r.phone]=r;if(r.email)byEmail[r.email]=r;}
const seenP=new Set(),seenE=new Set();
const DONE=['Converted','Human now','Human follow-up','Check by hand','Uninterested','Wrong number','Gave up','Do not contact','Email lead','Won','Lost'];
const hour=hourNow(S);
return $('Incoming leads').all().map(i=>{
 const l=i.json;
 const phone=normPhone(l.phone),email=normEmail(l.email);
 const m=(phone&&byPhone[phone])||(email&&byEmail[email])||{};
 const key=m.key||phone||email;
 const dup=(phone&&seenP.has(phone))||(email&&seenE.has(email));
 if(phone)seenP.add(phone);if(email)seenE.add(email);
 const tries=Number(m.tries)||0;
 let skip=null,action='skip';
 if(!phone&&!email)skip='No valid phone or email';
 else if(dup)skip='Duplicate lead';
 else if(l.doNotContact===true||m.queue==='Do not contact'||m.emailStatus==='unsubscribed')skip='Asked not to be contacted';
 else if(l.consent!==true)skip='No consent';
 else if(DONE.includes(m.queue))skip='Already handled: '+m.queue;
 else if(!phone)action='email';
 else if(tries>=S.maxCallTries)skip='Tried '+S.maxCallTries+' times';
 else if(m.lastCalledDay===today)skip='Already called today';
 else if(hour<S.callStartHour||hour>=S.callEndHour)skip='Outside calling hours';
 else action='call';
 const emailsSent=Number(m.emailsSent)||0;
 const canEmail=!!email&&!['bounced','unsubscribed','waiting approval','replied'].includes(m.emailStatus)&&emailsSent<S.maxEmails;
 return {json:{...l,phone,email,key,action,skip,canEmail,emailsSent,memory:m,tries:tries+(action==='call'?1:0),value:(Number(l.budget)>=100000?40:0)+(Number(l.daysToBuy)<=30?30:0)+(l.decisionMaker?30:0)}};
});
}
function skipped(){
return $input.all().map(i=>{const l=i.json;
 const optOut=l.doNotContact===true&&l.skip==='Asked not to be contacted'&&!!l.key;
 return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:l.memory,queue:optOut?'Do not contact':'Skipped',value:0,tries:l.tries,day:'',reason:l.skip,nextStep:'',save:optOut}};});
}
function noConversation(){
return $input.all().map(i=>{const l=i.json;
 const queue=l.wrongNumber?'Wrong number':(l.tries>=$('Settings').first().json.maxCallTries?'Gave up':'Retry later');
 return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:l.memory,canEmail:l.canEmail,emailsSent:l.emailsSent,queue,value:l.value,tries:l.tries,day:today,reason:l.wrongNumber?'Wrong person answered':'No answer',nextStep:queue==='Retry later'?'Try again another day':'',save:true}};});
}
function emailLead(){
return $input.all().map(i=>{const l=i.json;
 return {json:{name:l.name,phone:'',email:l.email,key:l.key,company:l.company||'',source:l.source,memory:l.memory,canEmail:l.canEmail,emailsSent:l.emailsSent,queue:'Email lead',value:l.value,tries:0,day:'',reason:'Only an email address, no phone',nextStep:'Wait for a reply',save:true}};});
}
function keepTranscript(){
const leads=$('Picked up?').all();
return $input.all().map((r,i)=>({json:{...leads[i].json,transcript:r.json.text||''}}));
}
function scoreAndSort(){
const S=$('Settings').first().json;
const leads=$('Keep transcript').all();
return $input.all().map((r,i)=>{
 const l=leads[i].json;
 const j=parseJson(r.json.text);
 const lines=String(l.transcript).split('\n').map(x=>x.replace(/[*_]/g,'').trim()).filter(Boolean);
 const said=who=>lines.filter(x=>x.toLowerCase().startsWith(who)).map(x=>x.slice(x.indexOf(':')+1));
 const customer=said('customer'),agent=said('agent');
 const optOut=customer.some(x=>/(don.?t|do not|never|stop) (call|contact|phon|email)|remove (me|my number)|take me off|(call|phone) (mat|na) (kar|kij)|mat (call|phone) kar|(call|phone) band/i.test(x));
 const wantsHuman=customer.some(x=>/(talk|speak|connect)\b.{0,25}\b(person|human|someone|manager)/i.test(x));
 // Safety checks on what the AI itself said.
 const problems=[];
 if(agent.length&&!/\bAI\b/i.test(agent[0]))problems.push('did not say it is an AI');
 problems.push(...checkText(agent.join('\n'),S));
 if(j&&Array.isArray(j.unsupportedClaims)&&j.unsupportedClaims.filter(Boolean).length)problems.push('said things not in the facts: '+j.unsupportedClaims.filter(Boolean).join('; '));
 const interest=j?Number(j.interest):NaN;
 let queue,why=j?String(j.reason||''):'AI reply could not be read';
 if(optOut)queue='Do not contact';
 else if(!agent.length||!customer.length||!j||!Number.isFinite(interest)||j.askedNotToBeCalled===true)queue='Check by hand';
 else if(problems.length){queue='Check by hand';why='The AI '+problems.join(', ');}
 else if(j.agreedToDemo===true)queue='Converted';
 else if(wantsHuman||j.wantsHuman===true)queue='Human now';
 else if(l.value>=S.hotScore)queue='Human follow-up';
 else if(j.wantsCallback===true)queue='Callback';
 else if(interest>=5)queue='Nurture';
 else queue='Uninterested';
 return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:l.memory,canEmail:l.canEmail,emailsSent:l.emailsSent,queue,value:l.value,tries:l.tries,day:today,reason:why,nextStep:queue==='Do not contact'?'':String((j&&j.nextStep)||''),wants:String((j&&j.wants)||''),objection:String((j&&j.objection)||''),save:true,transcript:l.transcript}};
});
}
function planNextStep(){
const S=$('Settings').first().json;
const TYPES={'Converted':'confirm the demo they agreed to','Human now':'thank them and say a person from the team will call them soon','Human follow-up':'thank them, answer their concern honestly and say a person from the team will call them soon','Callback':'confirm the callback they asked for','Nurture':'helpful follow-up with no pressure','Retry later':'sorry we missed you on the phone, short note on why we called','Email lead':'first short introduction, asking if they want a demo'};
return $input.all().map(i=>{const r=i.json;
 let emailType=r.canEmail?(TYPES[r.queue]||''):'';
 if(r.queue==='Retry later'&&r.emailsSent>0)emailType='';
 const variant=parseInt(hash(r.key),36)%2?'B':'A';
 const hot=HOT.includes(r.queue);
 return {json:{...r,emailType,variant,style:variant==='A'?S.styleA:S.styleB,hot,needsAI:!!emailType||hot}};
});
}
function keepDraft(){
const leads=$('Needs AI?').all();
return $input.all().map((r,i)=>{
 const l=leads[i].json,j=parseJson(r.json.text)||{};
 const body=l.emailType?String(j.body||'').trim():'',subject=body?(String(j.subject||'').trim()||'Following up on our conversation'):'';
 const b=j.brief&&typeof j.brief==='object'?j.brief:null;
 const brief=l.hot?(b||{wants:l.wants,objection:l.objection,nextLine:'(AI brief failed, read the call)'}):b;
 const out={...l,subject,body,brief,hasDraft:!!(subject&&body)};
 if(l.emailType&&!out.hasDraft)out.reason+=' (email draft failed)';
 return {json:out};
});
}
function checkEmail(){
const S=$('Settings').first().json;
const drafts=$('Has draft?').all();
return $input.all().map((r,i)=>{
 const d=drafts[i].json,j=parseJson(r.json.text);
 const problems=checkText(d.subject+'\n'+d.body,S);
 if(/[A-Z]{6,}|!!/.test(d.subject)||/\b(urgent|act now|winner|guaranteed|free)\b/i.test(d.subject))problems.push('spammy subject');
 if(/https?:\/\/|www\./i.test(d.body))problems.push('AI added a link');
 if(/\[[^\]]{2,40}\]|\{\{/.test(d.body))problems.push('left a placeholder');
 if(d.body.length>1500)problems.push('too long');
 if(!j||!Array.isArray(j.problems))problems.push('fact checker did not answer');
 else problems.push(...j.problems.filter(Boolean).map(p=>'fact checker: '+p));
 return {json:{...d,draftStatus:problems.length?'check by hand':'waiting approval',checkNotes:problems.join('; ')}};
});
}
function contactsToSave(){
return $input.all().map(i=>i.json).filter(r=>r.save===true&&r.key).map(r=>{
 const m=r.memory||{};
 const row={...m,key:r.key,name:r.name||m.name,phone:r.phone||m.phone,email:r.email||m.email,company:r.company||m.company,source:r.source||m.source,
  queue:r.queue,value:Number(r.value)||Number(m.value)||0,tries:Number(r.tries)||0,lastCalledDay:r.day||m.lastCalledDay,
  emailStatus:r.draftStatus?'waiting approval':m.emailStatus,variant:r.draftStatus?r.variant:m.variant,
  reason:r.reason,nextStep:r.nextStep,brief:r.brief?JSON.stringify(r.brief):m.brief,
  handoffDay:HOT.includes(r.queue)?(m.handoffDay||today):m.handoffDay};
 return {json:pick(row,CONTACT_COLS)};
});
}
function draftsToSave(){
return $input.all().map(i=>i.json).filter(r=>r.draftStatus).map(r=>({json:pick({draftId:r.key+'-'+today+'-'+(r.queue||'').toLowerCase().replace(/\W+/g,'-'),key:r.key,to:r.email,name:r.name,emailType:r.emailType,variant:r.variant,subject:r.subject,body:r.body,status:r.draftStatus,checkNotes:r.checkNotes,createdDay:today},DRAFT_COLS)}));
}
function salesTeamList(){
const order=['Human now','Converted','Human follow-up','Check by hand'];
const rows=$input.all().map(i=>i.json).filter(r=>order.includes(r.queue));
rows.sort((a,b)=>order.indexOf(a.queue)-order.indexOf(b.queue)||b.value-a.value);
if(!rows.length)return [{json:{note:'No one needs a person right now'}}];
return rows.map((r,i)=>{const b=r.brief||{};return {json:{priority:i+1,name:r.name,phone:r.phone,email:r.email,why:r.queue,whatHappened:r.reason,theyWant:b.wants||r.wants||'',objection:b.objection||r.objection||'',budgetAndTiming:b.budgetAndTiming||'',sayFirst:b.nextLine||'',emailDraft:r.draftStatus||'none',alert:'🔥 '+r.queue+': '+r.name+' '+(r.phone||r.email)+' – '+(b.nextLine||r.reason)}};});
}
function outreachReport(){
const rows=$input.all().map(i=>i.json);
const counts={},skippedWhy={},drafts={},variants={};
for(const r of rows){counts[r.queue]=(counts[r.queue]||0)+1;if(r.queue==='Skipped')skippedWhy[r.reason]=(skippedWhy[r.reason]||0)+1;if(r.draftStatus){drafts[r.draftStatus]=(drafts[r.draftStatus]||0)+1;variants[r.variant]=(variants[r.variant]||0)+1;}}
return [{json:{note:'Simulated calls. No email is sent from here: drafts wait for your approval.',leads:rows.length,counts,skippedWhy,emailDrafts:drafts,draftsByStyle:variants}}];
}

// ---------- 2. Send approved emails ----------
function sendGate(){
const S=$('Settings').first().json;
const drafts=$('Read drafts').all().map(i=>i.json).filter(d=>d.draftId);
const contacts={};for(const i of $input.all())if(i.json.key)contacts[i.json.key]=i.json;
let room=S.emailDailyCap-drafts.filter(d=>String(d.status).startsWith('sent')&&d.sentDay===today).length;
const hour=hourNow(S);
const out=[];
for(const d of drafts.filter(x=>x.status==='approved')){
 const c=contacts[d.key]||{};
 let decision='send',note='';
 const problems=checkText(d.subject+'\n'+d.body,S);
 if(c.queue==='Do not contact'||c.emailStatus==='unsubscribed'){decision='cancel';note='asked not to be contacted';}
 else if(c.emailStatus==='bounced'){decision='cancel';note='email address bounced';}
 else if(c.emailStatus==='replied'){decision='cancel';note='customer already replied';}
 else if((Number(c.emailsSent)||0)>=S.maxEmails){decision='cancel';note='email limit for this person reached';}
 else if(problems.length){decision='hold';note=problems.join('; ');}
 else if(S.testMode&&!normEmail(S.testInbox)){decision='wait';note='test mode is on but testInbox is empty in settings';}
 else if(hour<S.sendStartHour||hour>=S.sendEndHour){decision='wait';note='outside sending hours';}
 else if(room<=0){decision='wait';note='daily email limit reached';}
 if(decision==='send')room--;
 const link=S.unsubscribeBaseUrl+'?k='+encodeURIComponent(d.key)+'&t='+hash(d.key+'|'+S.unsubscribeSecret);
 const fullBody=d.body+'\n\n'+S.signature+'\n\nThis email was written with AI help and checked by our team.\nDon\'t want these emails? Unsubscribe: '+link;
 out.push({json:{draft:d,contact:c,decision,note,sendTo:S.testMode?normEmail(S.testInbox):d.to,subject:(S.testMode?'[TEST for '+d.to+'] ':'')+d.subject,fullBody,unsubscribeLink:link}});
}
if(!out.length)return [{json:{decision:'none',note:'No approved emails. Open the drafts table and set status to "approved" for the ones you like.'}}];
return out;
}
function sendEmailTestMode(){
// TEST MODE: nothing leaves n8n. To send for real, put a Gmail or SMTP node here
// (To = sendTo, Subject = subject, Message = fullBody) and set testMode to false in settings.
const S=$('Settings').first().json;
return $input.all().map(i=>({json:{...i.json,sent:true,sentNote:S.testMode?'test mode: not really sent':'handed to the email node'}}));
}
function markResults(){
const S=$('Settings').first().json;
return $input.all().map(i=>i.json).filter(x=>x.draft&&x.decision!=='wait').map(x=>{
 const d={...x.draft};
 if(x.decision==='send'){d.status=S.testMode?'sent (test mode)':'sent';d.sentDay=today;d.sentTo=x.sendTo;}
 else if(x.decision==='cancel')d.status='cancelled';
 else d.status='check by hand';
 if(x.note)d.checkNotes=x.note;
 return {json:{...pick(d,DRAFT_COLS),_contact:x.contact,_sent:x.decision==='send'}};
});
}
function draftRows(){
return $input.all().map(i=>({json:pick(i.json,DRAFT_COLS)}));
}
function contactRows(){
const byKey={};
for(const i of $input.all()){const x=i.json;if(!x._sent||!x._contact||!x._contact.key)continue;
 const c=byKey[x.key]||{...x._contact};c.emailsSent=(Number(c.emailsSent)||0)+1;c.emailStatus='sent';c.lastEmailDay=today;byKey[x.key]=c;}
return Object.values(byKey).map(c=>({json:pick(c,CONTACT_COLS)}));
}
function sendReport(){
const g=$('Send gate').all().map(i=>i.json);
const by={};for(const x of g)by[x.decision]=(by[x.decision]||0)+1;
return [{json:{summary:by,details:g.map(x=>({to:x.draft?x.draft.to:'',decision:x.decision,note:x.note,subject:x.subject}))}}];
}

// ---------- 3. Reply reader ----------
function sampleReplies(){
const R=(from,subject,text)=>({json:{from,subject,text}});
return [
 R('asha@example.com','Re: Your SimpleCRM demo','Thanks! Thursday 4 pm works for the demo. Please send the invite.'),
 R('kiran@example.com','Re: Our call','Please stop emailing me.'),
 R('lakshmi@example.com','Re: SimpleCRM','Does it work with Tally? And can I pay monthly instead of yearly?'),
 R('mailer-daemon@googlemail.com','Delivery Status Notification (Failure)','Address not found. Your message to divya@example.com could not be delivered.'),
 R('suresh@example.com','Automatic reply: SimpleCRM','I am out of the office until Monday with limited access to email.'),
 R('neha@example.com','Re: Quick hello from SimpleCRM','Not right now, maybe next quarter after our busy season.'),
 R('stranger@unknown-site.com','You won!!','Claim your prize now'),
 R('pooja@example.com','Re: SimpleCRM','Not interested, we already chose another tool.')
];
}
function matchReplies(){
const contacts=$('Read contacts').all().map(i=>i.json).filter(c=>c.key);
const byEmail={};for(const c of contacts)if(c.email)byEmail[c.email]=c;
return $('Incoming replies').all().map(i=>{
 const r=i.json,from=String(r.from||'').toLowerCase().trim(),text=String(r.text||''),subject=String(r.subject||'');
 let category='',who=from;
 if(/^(mailer-daemon|postmaster)@/.test(from)||/undeliverable|delivery status notification|delivery failure/i.test(subject)){category='bounce';const m=text.match(/[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}/i);who=m?m[0].toLowerCase():'';}
 const c=byEmail[who];
 if(!c)category='unknown sender';
 else if(!category&&/unsubscribe|remove me|stop (emailing|email|contacting|messaging)|(do not|don.t) (email|contact|message)/i.test(text))category='unsubscribe';
 else if(!category&&/out of (the )?office|on leave|auto.?reply|automatic reply|on vacation/i.test(subject+' '+text))category='out of office';
 return {json:{from,subject,text,contact:c||null,category,needsAI:!category}};
});
}
function readAISort(){
const items=$('Needs AI sort?').all();
const OK=['interested','meeting','question','later','not interested','unsubscribe','other'];
return $input.all().map((r,i)=>{const x=items[i].json,j=parseJson(r.json.text)||{};
 const cat=OK.includes(String(j.category).toLowerCase())?String(j.category).toLowerCase():'other';
 return {json:{...x,category:cat,summary:String(j.summary||''),question:String(j.question||''),laterWhen:String(j.laterWhen||'')}};});
}
function decideAction(){
const drafts=$('Read drafts').all().map(i=>i.json).filter(d=>d.draftId);
return $input.all().map(i=>{
 const x=i.json,c=x.contact;
 if(!c)return {json:{...x,action:'ignore',contactRow:null,cancel:[]}};
 const row={...c};let action='';
 if(x.category==='unsubscribe'){row.queue='Do not contact';row.emailStatus='unsubscribed';row.reason='Unsubscribed by email. Calls stopped too.';action='stop everything';}
 else if(x.category==='bounce'){row.emailStatus='bounced';row.reason='Email bounced';action='stop emails';}
 else if(x.category==='out of office'){action='nothing, wait';}
 else{
  row.emailStatus='replied';row.replyType=x.category;
  if(x.category==='not interested'){row.queue='Uninterested';row.reason='Said no by email';action='stop follow-ups';}
  else if(x.category==='later'){row.queue='Nurture';row.reason='Asked to talk later'+(x.laterWhen?': '+x.laterWhen:'');action='follow up later';}
  else if(x.category==='interested'||x.category==='meeting'){row.queue='Human now';row.handoffDay=row.handoffDay||today;row.reason='Replied: '+(x.summary||x.text.slice(0,120));row.nextStep='Reply today and book the slot';action='hand to a person now';}
  else if(x.category==='question'){row.reason='Asked: '+(x.question||x.text.slice(0,120));row.nextStep='Approve the answer draft';action='draft an answer';}
  else{row.queue='Check by hand';row.reason='Reply not clear: '+x.text.slice(0,120);action='a person should read it';}
 }
 const cancel=action==='nothing, wait'?[]:drafts.filter(d=>d.key===c.key&&['waiting approval','approved','check by hand'].includes(d.status)).map(d=>({...pick(d,DRAFT_COLS),status:'cancelled',checkNotes:'Customer replied ('+x.category+'), so this follow-up was stopped'}));
 return {json:{...x,action,contactRow:pick(row,CONTACT_COLS),cancel,needsAnswer:x.category==='question'}};
});
}
function checkAnswer(){
const S=$('Settings').first().json;
const items=$('Needs answer?').all();
return $input.all().map((r,i)=>{const x=items[i].json,j=parseJson(r.json.text)||{};
 const subject='Re: '+x.subject.replace(/^re:\s*/i,''),body=String(j.body||'').trim();
 const problems=checkText(body,S);
 if(!body)problems.push('answer draft failed');
 if(/https?:\/\/|\[[^\]]{2,40}\]/.test(body))problems.push('link or placeholder');
 const draft=pick({draftId:x.contact.key+'-'+today+'-answer',key:x.contact.key,to:x.contact.email,name:x.contact.name,emailType:'answer to their question',variant:x.contact.variant,subject,body,status:problems.length||j.needsPerson===true?'check by hand':'waiting approval',checkNotes:[...problems,j.needsPerson===true?'part of the answer is not in the facts: '+(j.unknown||''):''].filter(Boolean).join('; '),createdDay:today},DRAFT_COLS);
 const contactRow={...x.contactRow,emailStatus:'waiting approval'};
 return {json:{...x,contactRow,answerDraft:draft}};
});
}
function replyContactRows(){
const byKey={};for(const i of $input.all()){const r=i.json.contactRow;if(r&&r.key)byKey[r.key]=r;}
return Object.values(byKey).map(r=>({json:r}));
}
function replyDraftRows(){
const out=[];for(const i of $input.all()){out.push(...(i.json.cancel||[]));if(i.json.answerDraft)out.push(i.json.answerDraft);}
const byId={};for(const d of out)byId[d.draftId]=d;
return Object.values(byId).map(d=>({json:d}));
}
function replyReport(){
return $input.all().map(i=>({json:{from:i.json.from,type:i.json.category,whatWeDid:i.json.action,cancelledFollowUps:(i.json.cancel||[]).length,answerDraft:i.json.answerDraft?i.json.answerDraft.status:''}}));
}
function unsubscribeLink(){
const S=$('Settings (link)').first().json;
const q=$('Unsubscribe link').first().json.query||{};
const k=String(q.k||''),t=String(q.t||'');
const c=$input.all().map(i=>i.json).find(r=>r.key===k);
const valid=!!S.unsubscribeSecret&&!!c&&t===hash(k+'|'+S.unsubscribeSecret);
if(!valid)return [{json:{valid:false}}];
return [{json:{valid:true,...pick({...c,queue:'Do not contact',emailStatus:'unsubscribed',reason:'Clicked unsubscribe. Calls stopped too.',nextStep:''},CONTACT_COLS)}}];
}

// ---------- 4. Sales report ----------
function salesReport(){
const contacts=$('Read contacts').all().map(i=>i.json).filter(c=>c.key);
const drafts=$input.all().map(i=>i.json).filter(d=>d.draftId);
const n=f=>contacts.filter(f).length;
const reached=['Converted','Human now','Human follow-up','Callback','Nurture','Uninterested','Check by hand','Do not contact'];
const funnel={contacts:contacts.length,called:n(c=>Number(c.tries)>0),spokeOnPhone:n(c=>Number(c.tries)>0&&reached.includes(c.queue)),emailed:n(c=>Number(c.emailsSent)>0),replied:n(c=>c.emailStatus==='replied'),interested:n(c=>['Converted','Human now','Human follow-up','Callback','Nurture'].includes(c.queue)),demosBooked:n(c=>c.queue==='Converted'||c.replyType==='meeting'),won:n(c=>c.queue==='Won')};
const waiting=contacts.filter(c=>HOT.includes(c.queue)&&c.handoffDay&&c.handoffDay<today).map(c=>({name:c.name,phone:c.phone,since:c.handoffDay}));
const ab={};
for(const v of ['A','B']){const sent=contacts.filter(c=>c.variant===v&&Number(c.emailsSent)>0);const rep=sent.filter(c=>c.emailStatus==='replied');const good=rep.filter(c=>['interested','meeting','question','later'].includes(c.replyType));
 ab[v]={sent:sent.length,replies:rep.length,goodReplies:good.length,replyRate:sent.length?Math.round(100*rep.length/sent.length)+'%':'-'};}
const minEach=100;
const verdict=ab.A.sent<minEach||ab.B.sent<minEach?'Too few emails to pick a winner yet. Send about '+minEach+' of each style first.':(ab.A.goodReplies/ab.A.sent>ab.B.goodReplies/ab.B.sent?'Style A is ahead':'Style B is ahead');
const health={unsubscribed:n(c=>c.emailStatus==='unsubscribed'),bounced:n(c=>c.emailStatus==='bounced'),doNotContact:n(c=>c.queue==='Do not contact')};
const draftsBy={};for(const d of drafts)draftsBy[d.status]=(draftsBy[d.status]||0)+1;
return [{json:{funnel,hotLeadsWaitingMoreThanADay:waiting,emailStyleTest:{...ab,verdict},listHealth:health,drafts:draftsBy}}];
}

module.exports={helpers,settings,sampleLeads,readWebLead,safetyRules,skipped,noConversation,emailLead,keepTranscript,scoreAndSort,planNextStep,keepDraft,checkEmail,contactsToSave,draftsToSave,salesTeamList,outreachReport,sendGate,sendEmailTestMode,markResults,draftRows,contactRows,sendReport,sampleReplies,matchReplies,readAISort,decideAction,checkAnswer,replyContactRows,replyDraftRows,replyReport,unsubscribeLink,salesReport};
