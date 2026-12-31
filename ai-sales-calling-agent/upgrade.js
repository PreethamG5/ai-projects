// Version 3.1: takes the version 3 workflows and returns the improved set (5 workflows).
function upgrade(W){
const F={
helpers(){
const ist=new Date(Date.now()+330*60000);
const today=ist.toISOString().slice(0,10);
const addDays=n=>new Date(ist.getTime()+n*86400000).toISOString().slice(0,10);
const hourNow=S=>(S&&Number.isFinite(S.demoClockHour))?S.demoClockHour:ist.getUTCHours();
const normPhone=p=>{let d=String(p||'').replace(/\D/g,'').replace(/^0+/,'');if(d.length>10&&d.startsWith('91'))d=d.slice(2).replace(/^0/,'');return /^[6-9]\d{9}$/.test(d)?d:'';};
const normEmail=e=>{const x=String(e||'').trim().toLowerCase();return /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(x)&&!/^(no-?reply|donotreply|mailer-daemon|postmaster)@/.test(x)?x:'';};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h.toString(36);};
// SHA-256, used so unsubscribe links cannot be guessed and do not show a phone number.
const sha256=s=>{const K=[],H=[],f=x=>((x-Math.floor(x))*4294967296)|0,r=(x,k)=>(x>>>k)|(x<<(32-k));
 for(let p=2,n=0;n<64;p++){let ok=true;for(let i=2;i*i<=p;i++)if(p%i===0)ok=false;if(ok){if(n<8)H[n]=f(Math.sqrt(p));K[n++]=f(Math.cbrt(p));}}
 const b=[...encodeURIComponent(s)].map(c=>c.charCodeAt(0)),l=b.length*8;b.push(128);while(b.length%64!==56)b.push(0);for(let i=7;i>=0;i--)b.push(i>3?0:(l>>>(i*8))&255);
 for(let o=0;o<b.length;o+=64){const w=[];for(let i=0;i<64;i++){if(i<16)w[i]=(b[o+4*i]<<24)|(b[o+4*i+1]<<16)|(b[o+4*i+2]<<8)|b[o+4*i+3];else{const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(r(x,7)^r(x,18)^(x>>>3))+w[i-7]+(r(y,17)^r(y,19)^(y>>>10)))|0;}}
  let [A,B,C,D,E,G,I,J]=H;for(let i=0;i<64;i++){const t=(J+(r(E,6)^r(E,11)^r(E,25))+((E&G)^(~E&I))+K[i]+w[i])|0,u=((r(A,2)^r(A,13)^r(A,22))+((A&B)^(A&C)^(B&C)))|0;J=I;I=G;G=E;E=(D+t)|0;D=C;C=B;B=A;A=(t+u)|0;}
  [A,B,C,D,E,G,I,J].forEach((v,i)=>{H[i]=(H[i]+v)|0;});}
 return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');};
const unsubToken=(key,S)=>sha256(S.unsubscribeSecret+'|'+key+'|'+S.unsubscribeSecret).slice(0,40);
const parseJson=t=>{t=String(t||'');const a=t.indexOf('{');if(a<0)return null;for(const tail of ['','}','}}','"}','"}}']){const x=tail?t.slice(a).trimEnd()+tail:t.slice(a,t.lastIndexOf('}')+1);try{return JSON.parse(x);}catch(e){}}return null;};
const HOT=['Converted','Human now','Human follow-up'];
const CONTACT_COLS=['key','name','phone','email','company','source','queue','value','tries','lastCalledDay','emailStatus','emailsSent','lastEmailDay','variant','replyType','reason','nextStep','brief','handoffDay','consent','nextContactDay','lastReplyIds','transcript'];
const DRAFT_COLS=['draftId','key','to','name','emailType','variant','subject','body','status','checkNotes','createdDay','sentDay','sentTo'];
const pick=(r,cols)=>{const o={};for(const c of cols)o[c]=r[c]===undefined||r[c]===null?(['value','tries','emailsSent'].includes(c)?0:''):r[c];return o;};
const optedOut=c=>!!c&&(c.queue==='Do not contact'||c.emailStatus==='unsubscribed');
// True when someone asks us to stop for good. "Don't call today" is not that.
const isOptOut=text=>String(text||'').toLowerCase().replace(/[’`]/g,"'").split(/(?<=[.!?\n])\s*/).some(s=>{
 const x=s.replace(/[^\p{L}\p{M}\d' ]/gu,' ').replace(/\s+/g,' ').trim();
 if(/^(?:please |pls )?(?:stop|unsubscribe|opt ?out|dnd|remove|cancel|block|end)(?: (?:please|pls|it|this|now|karo|all))?$/.test(x))return true;
 if(/^(?:how|where)\b|\bif i\b/.test(x))return false;
 const media='(?:calls?|e ?mails?|mails?|messages?|msgs?|sms|texts?|whatsapp|phone|contact)',act='(?:call|contact|phon|e ?mail|messag|text|whatsapp|bother|disturb|harass|spam)';
 const has=r=>new RegExp(r).test(x);
 if(has("unsubscribe|leave me alone|\\bopt (?:me |us )?out|\\bdnd\\b|do not disturb|(?:remove|delete|erase|take) (?:me\\b|us\\b|my (?:number|name|e ?mail|details|data|contact))|(?:number|naam|name|contact) (?:hata|delete kar|nikal|remove kar)|block kar|pareshan (?:mat|na)")&&!/take (?:me|us|my \w+)\b(?! off)/.test(x))return true;
 if(has("\\bno more "+media+"|(?:don'?t|do not|no longer) (?:want|wish|need)(?: to (?:get|receive|have|hear))?(?: any| your| these| those| more| further| such| from| you)* ?(?:"+media+"(?! (?:reminder|feature|integration|app|support))|from you)|\\b(?:stop|cease|quit|end) (?:(?:these|the|all|your|any|this) )*"+media+"\\b|\\bstop (?:it|this)$"))return true;
 const stop=has("(?:stop|quit|cease|avoid) "+act+"\\w*(?: (?:me|us|this|these|now|please|again|anymore)\\b|$)|(?:stop|quit|cease) sending|(?<!\\b(?:we|they|you|i|who) )(?:don'?t|do not|never|not to) (?:ever |please |you ever )?"+act+"|(?:don'?t|do not|never) send (?:me |us )?(?:any |more |these |such )*(?:"+media+"|anything)|"+media+" (?:mat|na|nahi) (?:kar|kij|bhej)|(?:mat|na) (?:kar|kij|bhej)\\w* "+media+"|"+media+" band");
 const onlyNow=has("\\b(?:today|now|tomorrow|before|after|until|till|during|this (?:week|month)|in the (?:morning|afternoon|evening)|on (?:mon|tues|wednes|thurs|fri|satur|sun)day|at \\d|abhi|aaj)\\b")&&!has("\\b(?:ever|again|anymore|any more|dobara|kabhi|stop|quit|cease)\\b");
 return stop&&!onlyNow;});
// Finds prices, offers and "I am human" claims that the facts sheet does not allow.
const checkText=(text,S)=>{
 const problems=[],facts=String(S.factsText||'').toLowerCase();
 const clean=String(text||'').toLowerCase().replace(/(\d),(?=\d)/g,'$1').replace(/[’`]/g,"'").replace(/-/g,' ');
 for(const s of clean.split(/(?<=[.!?\n])\s+|;|,? but |, and |, lekin /)){
  for(const m of s.matchAll(/(?:₹|\brs\.?|\binr)\s*(\d+)|(\d+)\s*(?:rupees|rupaye|\/ |\/(?:month|mo|user|year)\b|per (?:user|month|year)|a month|monthly)/g)){const n=Number(m[1]||m[2]);if(!S.prices.includes(n))problems.push('price not in facts: '+n);}
  if(/[$€£]\s*\d|\d+\s*(?:dollars|usd|euros)/.test(s))problems.push('foreign price not in facts');
  if(/\d\s*(?:k|lakh|hazaar|hazar)\b.{0,12}(?:per|month|year|user|only|rup)|(?:₹|\brs\.?)\s*\d+(?:\.\d+)?\s*(?:k|lakh)\b/.test(s))problems.push('price not in facts');
  if(/\d\s*(?:per user )?(?:per year|a year|\/ ?year)/.test(s)&&!/per year|a year/.test(facts))problems.push('yearly price not in facts');
  if(/\bi(?: am|'m) not (?:a |an )?(?:robot|bot|ai|machine)\b|(?:this is|i am|i'm) (?:a )?(?:real |human )(?:person|human|being)\b/.test(s)&&!/\bnot (?:a )?(?:real |human )(?:person|human|being)/.test(s))problems.push('claimed to be human');
  if(/\b(?:at|for|with) (?:no|zero) (?:extra |additional )?(?:cost|charge)\b|\b(?:no|zero|without) (?:setup|joining|onboarding|installation) (?:fee|cost|charge)|pay nothing|\bfree (?:hai|of cost)\b|\bmuft\b/.test(s))problems.push('free offer not in facts');
  if(/\b(?:no|not|cannot|can't|unable|don't|won't|never|nahi|nahin)\b/.test(s))continue;
  if(/\d+\s*(?:%|percent)\s*(?:off\b|less\b|extra\b|savings?\b|chh?[ou]o?t)|save (?:up to |upto )?(?:rs\.? ?|₹)?\d|discount|chh?oo?t\b|cashback|rebate|refund|money ?back|guarantee|lifetime|half (?:the )?price|half off|aa?dh[ae] (?:price|daam|rate)|buy (?:one|1|two|2) get|\bon us\b|on the house|\d+ off\b|complimentary|limited (?:time|period)|last chance|only today|special (?:offer|price|deal)|double your|definitely (?:double|increase|grow|get)|\d+ (?:days|weeks|months?) extra|extra (?:days|weeks|months?)/.test(s))problems.push('offer not in facts');
  else if(/\bfor free\b|\bfree (?:trial|months?|weeks?|days?|plan|setup|installation|onboarding|access|upgrade|version|period|training|support)\b|\bfree of (?:cost|charge)\b|\b\d+ ?(?:days?|din|months?|weeks?) free\b|\b(?:months?|weeks?|days?|setup|installation|onboarding|plan|access|it) (?:is|are|will be) (?:completely |totally )?free\b/.test(s)&&!S.allowedOffers.some(o=>o.words.every(w=>s.includes(w))))problems.push('free offer not in facts');
  if(/\bi(?: am|'m) (?:a )?(?:real )?(?:human|person)\b/.test(s))problems.push('claimed to be human');
 }
 return [...new Set(problems)];
};
},
readWebLead(){
return $input.all().flatMap(i=>{const h=i.json.headers||{},str=(v,n=200)=>['string','number'].includes(typeof v)?String(v).slice(0,n):'',list=Array.isArray(i.json.body)?i.json.body.slice(0,500):[i.json.body];return list.map(x=>{const b=x&&typeof x==='object'?x:{};return {json:{name:str(b.name,80)||'unknown',phone:str(b.phone,30),email:str(b.email),company:str(b.company,80),source:str(b.source,40)||'web',consent:b.consent===true,doNotContact:b.doNotContact===true,budget:Number(b.budget)||0,daysToBuy:Number(b.daysToBuy)||999,decisionMaker:b.decisionMaker===true,answered:true,wrongNumber:false,persona:'unknown customer',web:true,leadKey:str(h['x-lead-key'])}};});});
},
dueLeads(){
// Everyone whose promised or planned next contact day has come.
return $input.all().map(i=>i.json).filter(c=>c.key&&c.consent==='yes'&&!optedOut(c)&&c.nextContactDay&&c.nextContactDay<=today&&['Callback','Retry later','Nurture','Email lead','Gave up'].includes(c.queue)).map(c=>({json:{name:c.name,phone:c.phone,email:c.email,company:c.company,source:c.source,consent:true,doNotContact:false,answered:true,wrongNumber:false,followUp:true,persona:'was contacted before. Last time: '+c.reason}}));
},
safetyRules(){
const S=$('Settings').first().json;
const mem=$input.all().map(i=>i.json).filter(r=>r.key);
const byPhone={},byEmail={};for(const r of mem){if(r.phone)byPhone[r.phone]=r;if(r.email)byEmail[r.email]=r;}
const seenP=new Set(),seenE=new Set();
const DONE=['Converted','Human now','Human follow-up','Check by hand','Uninterested','Wrong number','Gave up','Do not contact','Email lead','Won','Lost'];
const hour=hourNow(S),live=!Number.isFinite(S.demoClockHour);
let callsLeft=S.maxCallsPerDay-mem.filter(r=>r.lastCalledDay===today).length;
return $('Incoming leads').all().map(i=>{
 const {leadKey,...l}=i.json;
 const phone=normPhone(l.phone),email=normEmail(l.email);
 const p=phone&&byPhone[phone],e=email&&byEmail[email];
 // If the phone and email belong to two saved people, an opt-out on either one counts.
 const m=(optedOut(e)?e:p||e)||{};
 const key=m.key||phone||email;
 const badKey=l.web===true&&(!S.leadSecret||leadKey!==S.leadSecret);
 const dup=(phone&&seenP.has(phone))||(email&&seenE.has(email));
 if(!badKey){if(phone)seenP.add(phone);if(email)seenE.add(email);}
 const tries=Number(m.tries)||0,emailsSent=Number(m.emailsSent)||0,again=l.followUp===true;
 const canEmail=!!email&&!['bounced','unsubscribed','waiting approval'].includes(m.emailStatus)&&!(m.emailStatus==='replied'&&m.replyType!=='later')&&emailsSent<S.maxEmails&&m.lastEmailDay!==today;
 const canCall=!!phone&&tries<S.maxCallTries&&!(again&&['Email lead','Gave up'].includes(m.queue));
 let skip=null,action='skip';
 if(badKey)skip='Wrong or missing lead key';
 else if(!phone&&!email)skip='No valid phone or email';
 else if(dup)skip='Duplicate lead';
 else if(l.doNotContact===true||optedOut(m))skip='Asked not to be contacted';
 else if(l.consent!==true)skip='No consent';
 else if(!again&&DONE.includes(m.queue))skip='Already handled: '+m.queue;
 else if(canCall){
  if(m.lastCalledDay===today)skip='Already called today';
  else if(live&&!S.callDays.includes(ist.getUTCDay()))skip='Not a calling day';
  else if(hour<S.callStartHour||hour>=S.callEndHour)skip='Outside calling hours';
  else if(callsLeft<=0)skip='Daily call limit reached';
  else{action='call';callsLeft--;}
 }
 else if(canEmail&&(again||!phone))action='email';
 else if(again)skip=m.emailStatus==='waiting approval'?'Email waiting for approval':m.lastEmailDay===today?'Already emailed today':'Follow-ups finished';
 else skip='Tried '+S.maxCallTries+' times';
 return {json:{...l,phone,email,key,action,skip,canEmail,emailsSent,memory:m,nextDay:live&&hour<S.callStartHour?today:addDays(1),tries:tries+(action==='call'?1:0),value:again?Number(m.value)||0:(Number(l.budget)>=S.bigBudget?40:0)+(Number(l.daysToBuy)<=30?30:0)+(l.decisionMaker?30:0)}};
});
},
skipped(){
return $input.all().map(i=>{const l=i.json,m=l.memory||{};
 const optOut=l.doNotContact===true&&l.skip==='Asked not to be contacted'&&!!l.key,done=l.skip==='Follow-ups finished',wait=['Outside calling hours','Not a calling day','Daily call limit reached'].includes(l.skip);
 return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:m,queue:optOut?'Do not contact':done?(m.queue==='Callback'?'Human follow-up':'Gave up'):wait?(m.queue||'Retry later'):'Skipped',value:done||wait?l.value:0,tries:l.tries,day:'',reason:l.skip,nextStep:'',nextContactDay:optOut||done?'':wait?l.nextDay:undefined,save:optOut||done||wait}};});
},
emailLead(){
return $input.all().map(i=>{const l=i.json,m=l.memory||{};
 return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:m,canEmail:l.canEmail,emailsSent:l.emailsSent,transcript:l.followUp?m.transcript:'',queue:l.followUp?m.queue:'Email lead',followUpEmail:l.followUp===true,value:l.value,tries:l.tries,day:'',reason:l.followUp?m.reason:'Only an email address, no phone',nextStep:'Wait for a reply',save:true}};});
},
scoreAndSort(){
const S=$('Settings').first().json;
const leads=$('Keep transcript').all();
return $input.all().map((r,i)=>{
 const l=leads[i].json;
 const j=parseJson(r.json.text);
 const lines=String(l.transcript||'').split('\n').map(x=>x.replace(/[*_]/g,'').trim()).filter(Boolean);
 const said=who=>lines.filter(x=>x.toLowerCase().startsWith(who)).map(x=>x.slice(x.indexOf(':')+1));
 const customer=said('customer'),agent=said('agent');
 const optOut=customer.some(isOptOut);
 const wantsHuman=customer.some(x=>/(talk|speak|connect)\b.{0,25}\b(person|human|someone|manager)|insaan se baat/i.test(x));
 // Safety checks on what the AI itself said.
 const problems=[];
 if(agent.length&&!/\bAI\b/i.test(agent[0]))problems.push('did not say it is an AI');
 problems.push(...checkText(agent.join('\n'),S));
 if(j&&Array.isArray(j.unsupportedClaims)&&j.unsupportedClaims.filter(Boolean).length)problems.push('said things not in the facts: '+j.unsupportedClaims.filter(Boolean).join('; '));
 const interest=j?Number(j.interest):NaN;
 const noCall=!lines.length;
 let queue,why=j?String(j.reason||''):'AI reply could not be read';
 if(noCall){queue='Retry later';why='AI was not available, so no call was made or counted';}
 else if(optOut)queue='Do not contact';
 else if(!agent.length||!customer.length||!j||!Number.isFinite(interest)||j.askedNotToBeCalled===true)queue='Check by hand';
 else if(problems.length){queue='Check by hand';why='The AI '+problems.join(', ');}
 else if(j.agreedToDemo===true)queue='Converted';
 else if(wantsHuman||j.wantsHuman===true)queue='Human now';
 else if(l.value>=S.hotScore)queue='Human follow-up';
 else if(j.wantsCallback===true){queue='Callback';if(l.tries>=S.maxCallTries){queue='Human follow-up';why='Asked for a callback, but the AI has used all its calls. '+why;}}
 else if(interest>=5)queue='Nurture';
 else queue='Uninterested';
 return {json:{name:l.name,phone:l.phone,email:l.email,key:l.key,company:l.company||'',source:l.source,memory:l.memory,canEmail:l.canEmail&&!noCall,emailsSent:l.emailsSent,queue,value:l.value,tries:noCall?l.tries-1:l.tries,day:noCall?'':today,reason:why,nextStep:queue==='Do not contact'?'':queue==='Check by hand'?'Read the call, then decide':String((j&&j.nextStep)||''),wants:String((j&&j.wants)||''),objection:String((j&&j.objection)||''),save:true,transcript:l.transcript}};
});
},
planNextStep(){
const S=$('Settings').first().json;
const TYPES={'Converted':'confirm the demo they agreed to','Human now':'thank them and say a person from the team will call them soon','Human follow-up':'thank them, answer their concern honestly and say a person from the team will call them soon','Callback':'confirm the callback they asked for','Nurture':'helpful follow-up with no pressure','Retry later':'sorry we missed you on the phone, short note on why we called','Email lead':'first short introduction, asking if they want a demo'};
const WAIT={'Callback':1,'Retry later':1,'Nurture':7};
return $input.all().map(i=>{const r=i.json;
 let emailType=r.canEmail?(TYPES[r.queue]||''):'';
 if(r.queue==='Retry later'&&r.emailsSent>0)emailType='';
 if(r.followUpEmail)emailType=r.emailsSent>=S.maxEmails-1?'polite last email: say this is the last one and that they can reply any time':r.emailsSent?'short second email with one new useful point, easy to say no to':'friendly check-in because they asked to talk later';
 const variant=(r.memory&&r.memory.variant)||(parseInt(hash(r.key),36)%2?'B':'A');
 const hot=HOT.includes(r.queue);
 return {json:{...r,nextContactDay:WAIT[r.queue]?addDays(WAIT[r.queue]):'',emailType,variant,style:variant==='A'?S.styleA:S.styleB,hot,needsAI:!!emailType||hot}};
});
},
contactsToSave(){
// Contacts were read again just now, so an unsubscribe that arrived while the AI was working is kept.
const fresh={};for(const i of $input.all())if(i.json.key)fresh[i.json.key]=i.json;
return $('All results').all().map(i=>i.json).filter(r=>r.save===true&&r.key).map(r=>{
 const old=r.memory||{},m=fresh[r.key]||old;
 const replied=(m.replyType||'')!==(old.replyType||'')||(m.lastReplyIds||'')!==(old.lastReplyIds||'');
 const row={...m,key:r.key,name:r.name||m.name,phone:r.phone||m.phone,email:r.email||m.email,company:r.company||m.company,source:r.source||m.source,
  queue:r.queue,value:Number(r.value)||Number(m.value)||0,tries:Number(r.tries)||0,lastCalledDay:r.day||m.lastCalledDay,
  emailStatus:r.draftStatus?'waiting approval':m.emailStatus,variant:r.draftStatus?r.variant:m.variant,
  reason:r.reason,nextStep:r.nextStep,brief:r.brief?JSON.stringify(r.brief):m.brief,consent:r.queue==='Do not contact'?'no':'yes',transcript:r.transcript?String(r.transcript).slice(0,4000):m.transcript,
  nextContactDay:r.nextContactDay===undefined?m.nextContactDay:r.nextContactDay,
  handoffDay:HOT.includes(r.queue)?(m.handoffDay||today):m.handoffDay};
 if(optedOut(m)||replied)for(const c of ['queue','emailStatus','reason','nextStep','consent','nextContactDay','handoffDay'])row[c]=m[c];
 return {json:pick(row,CONTACT_COLS)};
});
},
sendGate(){
const S=$('Settings').first().json;
const drafts=$('Read drafts').all().map(i=>i.json).filter(d=>d.draftId);
const contacts={};for(const i of $input.all())if(i.json.key)contacts[i.json.key]=i.json;
let room=S.emailDailyCap-drafts.filter(d=>/^send|^sent/.test(String(d.status))&&d.sentDay===today).length;
const hour=hourNow(S),out=[],busy=new Set();
for(const d of drafts.filter(x=>['approved','approved by person'].includes(x.status))){
 const c=contacts[d.key];
 let decision='send',note='';
 const problems=d.status==='approved by person'?[]:checkText(d.subject+'\n'+d.body,S);
 const isAnswer=d.emailType==='answer to their question';
 if(!c){decision='hold';note='this person is not in the contacts table';}
 else if(optedOut(c)){decision='cancel';note='asked not to be contacted';}
 else if(c.emailStatus==='bounced'){decision='cancel';note='email address bounced';}
 else if(c.emailStatus==='replied'){decision='cancel';note='customer already replied';}
 else if(!isAnswer&&(Number(c.emailsSent)||0)>=S.maxEmails){decision='cancel';note='email limit for this person reached';}
 else if(!normEmail(d.to)||!String(d.subject).trim()||!String(d.body).trim()){decision='hold';note='address, subject or message is missing';}
 else if(problems.length){decision='hold';note=problems.join('; ');}
 else if(!S.unsubscribeSecret){decision='wait';note='unsubscribeSecret is empty in settings';}
 else if(!S.testMode&&/localhost|127\.0\.0\.1/.test(S.unsubscribeBaseUrl)){decision='wait';note='the unsubscribe link only works on this computer; set a public unsubscribeBaseUrl first';}
 else if(S.testMode&&!normEmail(S.testInbox)){decision='wait';note='test mode is on but testInbox is empty in settings';}
 else if(busy.has(d.key)||(!isAnswer&&c.lastEmailDay===today)){decision='wait';note='one email per person per day';}
 else if(hour<S.sendStartHour||hour>=S.sendEndHour){decision='wait';note='outside sending hours';}
 else if(room<=0){decision='wait';note='daily email limit reached';}
 if(decision==='send'){room--;busy.add(d.key);}
 const link=S.unsubscribeBaseUrl+'?t='+unsubToken(d.key,S);
 const fullBody=d.body+'\n\n'+S.signature+'\n\nThis email was written with AI help and checked by our team.\nDon\'t want these emails? Unsubscribe: '+link;
 out.push({json:{draft:d,contact:c||{},decision,note,sendTo:S.testMode?normEmail(S.testInbox):d.to,subject:(S.testMode?'[TEST for '+d.to+'] ':'')+d.subject,fullBody,unsubscribeLink:link}});
}
if(!out.length)return [{json:{decision:'none',note:'No approved emails. Open the sales desk page and approve the ones you like.'}}];
return out;
},
claimRows(){
// Marked "sending" first, so a second run can never send the same email again.
return $input.all().map(i=>({json:pick({...i.json.draft,status:'sending',sentDay:today},DRAFT_COLS)}));
},
readyToSend(){
return $('Send now?').all().map(i=>({json:i.json}));
},
markResults(){
const S=$('Settings').first().json;
let ready=[];try{ready=$('Ready to send').all().map(i=>i.json);}catch(e){}
let k=0;
// A real email node returns its own data, so match it back to the email by order.
return $input.all().map(i=>i.json).map(j=>j.draft?(j.decision==='send'?(k++,j):j):ready[k]?{...ready[k++],error:j.error}:j).filter(x=>x.draft&&x.decision!=='wait').map(x=>{
 const d={...x.draft},failed=x.decision==='send'&&!!x.error;
 if(failed){d.status='check by hand';d.sentDay='';d.checkNotes='email failed: '+String(x.error.message||x.error).slice(0,200);}
 else if(x.decision==='send'){d.status=S.testMode?'sent (test mode)':'sent';d.sentDay=today;d.sentTo=x.sendTo;}
 else if(x.decision==='cancel')d.status='cancelled';
 else d.status='check by hand';
 if(x.note)d.checkNotes=x.note;
 return {json:{...pick(d,DRAFT_COLS),_contact:x.contact,_sent:x.decision==='send'&&!failed,_wait:S.followUpDays}};
});
},
contactRows(){
const byKey={};
for(const i of $input.all()){const x=i.json;if(!x._sent||!x._contact||!x._contact.key)continue;
 const c=byKey[x.key]||{...x._contact};c.emailsSent=(Number(c.emailsSent)||0)+1;c.emailStatus='sent';c.lastEmailDay=today;if(['Email lead','Gave up'].includes(c.queue))c.nextContactDay=addDays(x._wait);byKey[x.key]=c;}
return Object.values(byKey).map(c=>({json:pick(c,CONTACT_COLS)}));
},
matchReplies(){
const contacts=$('Read contacts').all().map(i=>i.json).filter(c=>c.key);
const byEmail={};for(const c of contacts)if(c.email)byEmail[c.email]=c;
// Keep only the new words. The quoted old email contains our own "Unsubscribe" line.
const newText=t=>{const out=[];for(const l of String(t||'').split(/\r?\n/)){if(/^\s*(on .{5,120}wrote:|-{2,}\s*original message|from: .+@|_{5,})/i.test(l))break;if(!/^\s*>/.test(l))out.push(l);}return out.join('\n').replace(/\s+On .{5,120}wrote:[\s\S]*$/,'').trim();};
const seen=new Set();
return $('Incoming replies').all().map(i=>{
 const r=i.json,raw=String(r.from||''),from=((raw.match(/<([^>]+)>/)||[])[1]||raw).toLowerCase().trim(),full=String(r.text||''),text=newText(full).slice(0,3000),subject=String(r.subject||'');
 const replyId=hash(r.id||from+'|'+subject+'|'+full);
 let category='',who=from;
 if(/^(mailer-daemon|postmaster)@/.test(from)||/undeliverable|delivery status notification|delivery failure/i.test(subject)){category='bounce';who=((full.match(/[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}/ig)||[]).map(x=>x.toLowerCase()).find(x=>byEmail[x]))||'';}
 const c=byEmail[who];
 if(!c)category='unknown sender';
 else if(seen.has(replyId)||String(c.lastReplyIds||'').split(',').includes(replyId))category='already handled';
 else if(!category&&isOptOut(text))category='unsubscribe';
 else if(!category&&/out of (the )?office|on leave|auto.?reply|automatic reply|on vacation/i.test(subject+' '+text))category='out of office';
 seen.add(replyId);
 return {json:{from,subject,text,replyId,contact:c||null,category,needsAI:!category}};
});
},
decideAction(){
const drafts=$('Read drafts').all().map(i=>i.json).filter(d=>d.draftId);
return $input.all().map(i=>{
 const x=i.json,c=x.contact;
 if(!c||x.category==='already handled')return {json:{...x,action:c?'nothing, already handled':'ignore',contactRow:null,cancel:[],needsAnswer:false}};
 const row={...c,lastReplyIds:[...String(c.lastReplyIds||'').split(',').filter(Boolean),x.replyId].slice(-10).join(',')};let action='';
 const locked=optedOut(c)||['Won','Lost'].includes(c.queue);
 if(x.category==='unsubscribe'){row.queue='Do not contact';row.emailStatus='unsubscribed';row.consent='no';row.nextContactDay='';row.reason='Asked by email to stop. Calls stopped too.';action='stop everything';}
 else if(x.category==='bounce'){if(!optedOut(c))row.emailStatus='bounced';if(!locked)row.reason='Email bounced';if(!locked&&['Nurture','Email lead','Callback','Retry later'].includes(c.queue)){if(!c.phone){row.queue='Gave up';row.nextContactDay='';}else if(!c.nextContactDay)row.nextContactDay=addDays(1);}action='stop emails';}
 else if(x.category==='out of office'){action='nothing, wait';}
 else if(locked){row.nextStep='They wrote again: '+x.text.slice(0,120);action='a person should read it';}
 else{
  row.emailStatus='replied';row.replyType=x.category;row.nextContactDay='';
  if(x.category==='not interested'){row.queue='Uninterested';row.reason='Said no by email';action='stop follow-ups';}
  else if(x.category==='later'){row.queue='Nurture';row.nextContactDay=addDays(30);row.reason='Asked to talk later'+(x.laterWhen?': '+x.laterWhen:'');action='follow up in 30 days';}
  else if(x.category==='interested'||x.category==='meeting'){row.queue='Human now';row.handoffDay=row.handoffDay||today;row.reason='Replied: '+(x.summary||x.text.slice(0,120));row.nextStep='Reply today and book the slot';action='hand to a person now';}
  else if(x.category==='question'){if(!HOT.includes(c.queue)){row.queue='Nurture';row.nextContactDay=addDays(3);}row.reason='Asked: '+(x.question||x.text.slice(0,120));row.nextStep='Approve the answer draft';action='draft an answer';}
  else{row.queue='Check by hand';row.reason='Reply not clear: '+x.text.slice(0,120);action='a person should read it';}
 }
 const cancel=action==='nothing, wait'?[]:drafts.filter(d=>d.key===c.key&&['waiting approval','approved','approved by person','check by hand'].includes(d.status)).map(d=>({...pick(d,DRAFT_COLS),status:'cancelled',checkNotes:'Customer replied ('+x.category+'), so this email was stopped'}));
 return {json:{...x,action,contactRow:pick(row,CONTACT_COLS),cancel,needsAnswer:x.category==='question'&&!locked}};
});
},
replyContactRows(){
// If one person sent several replies, or unsubscribed while the AI was working, "stop" always wins.
const fresh={};for(const i of $input.all())if(i.json.key)fresh[i.json.key]=i.json;
const byKey={};
for(const i of $('All replies').all()){const r=i.json.contactRow;if(!r||!r.key)continue;
 const prev=byKey[r.key]||(optedOut(fresh[r.key])?fresh[r.key]:null);
 const ids=[...new Set([...(prev?String(prev.lastReplyIds||'').split(','):[]),...String(r.lastReplyIds||'').split(',')].filter(Boolean))].slice(-10).join(',');
 byKey[r.key]={...(optedOut(prev)&&!optedOut(r)?prev:r),lastReplyIds:ids};}
return Object.values(byKey).map(r=>({json:pick(r,CONTACT_COLS)}));
},
unsubscribePage(){
const t=String(($json.query||{}).t||'').replace(/[^0-9a-f]/g,'');
return [{json:{html:'<!doctype html><meta name="viewport" content="width=device-width"><title>Unsubscribe</title><body style="font:18px system-ui;max-width:28em;margin:4em auto;padding:0 1em"><h1 style="font-size:1.4em">Stop emails and calls?</h1><form method="post" action="?t='+t+'"><button style="font:inherit;padding:.6em 1.2em">Yes, unsubscribe me</button></form></body>'}}];
},
unsubscribeLink(){
const S=$('Settings (link)').first().json;
const t=String(($('Unsubscribe button').first().json.query||{}).t||'');
const c=S.unsubscribeSecret&&t.length===40?$input.all().map(i=>i.json).find(r=>r.key&&unsubToken(r.key,S)===t):null;
if(!c)return [{json:{valid:false}}];
return [{json:{valid:true,...pick({...c,queue:'Do not contact',emailStatus:'unsubscribed',consent:'no',nextContactDay:'',reason:'Clicked unsubscribe. Calls stopped too.',nextStep:''},CONTACT_COLS)}}];
},
salesReport(){
const contacts=$('Read contacts').all().map(i=>i.json).filter(c=>c.key);
const drafts=$input.all().map(i=>i.json).filter(d=>d.draftId);
const n=f=>contacts.filter(f).length;
const called=c=>Number(c.tries)>0,mailed=c=>Number(c.emailsSent)>0;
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
const draftsBy={};for(const d of drafts)draftsBy[d.status]=(draftsBy[d.status]||0)+1;
return [{json:{funnel,followUpsDueToday:n(c=>c.nextContactDay&&c.nextContactDay<=today&&c.consent==='yes'),hotLeadsWaitingMoreThanADay:waiting,emailStyleTest:{...ab,verdict},listHealth:health,warnings,drafts:draftsBy}}];
},
deskPage(){
const S=$('Settings').first().json,k=String(($('Open desk').first().json.query||{}).k||'');
const page=b=>[{json:{html:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sales desk</title><style>body{font:16px/1.5 system-ui;max-width:52em;margin:auto;padding:1em;background:#f6f7f9;color:#1c2430}h1{font-size:1.5em}h2{font-size:1.15em;margin-top:2em}.c{background:#fff;border:1px solid #d9dee5;border-radius:8px;padding:1em;margin:.8em 0}input,textarea{font:inherit;width:100%;box-sizing:border-box;padding:.5em;border:1px solid #b9c1cc;border-radius:6px;margin:.3em 0}textarea{min-height:9em}button{font:inherit;padding:.5em 1em;border-radius:6px;border:1px solid #8a94a3;background:#fff;margin:.3em .4em 0 0;cursor:pointer}.go{background:#14643f;color:#fff;border-color:#14643f}.w{color:#8a3b00}</style>'+b}}];
if(!S.deskKey||k!==S.deskKey)return page('<h1>This link is not valid</h1>');
const h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const contacts=$('Read contacts').all().map(i=>i.json).filter(c=>c.key),drafts=$input.all().map(i=>i.json).filter(d=>d.draftId);
const hid=(n,v)=>'<input type="hidden" name="'+n+'" value="'+h(v)+'">',btn=(v,t,g)=>'<button name="action" value="'+v+'"'+(g?' class="go"':'')+'>'+t+'</button>';
const form=b=>'<form class="c" method="post" action="?k='+encodeURIComponent(k)+'">'+b+'</form>';
const mail=d=>form(hid('draftId',d.draftId)+'<b>'+h(d.name)+'</b> &lt;'+h(d.to)+'&gt;<br>'+h(d.emailType)+(d.checkNotes?'<p class="w">Check this: '+h(d.checkNotes)+'</p>':'')+'<label>Subject<input name="subject" value="'+h(d.subject)+'"></label><label>Message<textarea name="body">\n'+h(d.body)+'</textarea></label>'+btn('approve',d.status==='check by hand'?'I checked it, approve':'Approve',true)+btn('reject','Reject'));
const lead=c=>{const b=parseJson(c.brief)||{};return form(hid('key',c.key)+'<b>'+h(c.name)+'</b> '+h(c.phone||c.email)+' · '+h(c.queue)+'<br>'+h(c.reason)+(b.wants?'<br>Wants: '+h(b.wants):'')+(b.objection?'<br>Worry: '+h(b.objection):'')+(b.nextLine?'<br>Say first: “'+h(b.nextLine)+'”':'')+(c.nextStep?'<br>Next: '+h(c.nextStep):'')+(c.transcript?'<details><summary>Read the call</summary><p style="white-space:pre-wrap">'+h(c.transcript)+'</p></details>':'')+'<br>'+(c.queue==='Check by hand'?btn('hot','Add to people to call',true):'')+btn('won','Won')+btn('lost','Lost')+btn('later','Try again in a week')+btn('stop','Do not contact')+'<button name="action" value="erase" onclick="return confirm(\'Erase this person\\\'s details? This cannot be undone.\')">Erase their details</button>');};
const wait=drafts.filter(d=>d.status==='waiting approval'),chk=drafts.filter(d=>d.status==='check by hand');
const hot=contacts.filter(c=>HOT.includes(c.queue)).sort((a,b)=>b.value-a.value),odd=contacts.filter(c=>c.queue==='Check by hand');
const sec=(t,a,f)=>'<h2>'+t+' ('+a.length+')</h2>'+(a.map(f).join('')||'<p>Nothing here.</p>');
return page('<h1>Sales desk</h1><p>'+(S.testMode?'Test mode is on: no email reaches a customer.':'<b class="w">Live mode: approved emails go to customers.</b>')+'</p><p><b>'+contacts.length+'</b> contacts · <b>'+contacts.filter(c=>Number(c.emailsSent)>0).length+'</b> emailed · <b>'+contacts.filter(c=>c.replyType).length+'</b> replied · <b>'+contacts.filter(c=>c.queue==='Won').length+'</b> won · <b>'+contacts.filter(optedOut).length+'</b> asked us to stop</p>'+sec('People to call',hot,lead)+sec('Emails to approve',wait,mail)+sec('Emails that need a careful look',chk,mail)+sec('Leads to check',odd,lead));
},
deskAction(){
const S=$('Settings (save)').first().json,q=$('Desk button').first().json,b=q.body||{},k=String((q.query||{}).k||'');
const done=(msg,x={})=>[{json:{...x,html:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sales desk</title><body style="font:18px system-ui;max-width:30em;margin:4em auto;padding:0 1em"><p>'+msg+'</p>'+(S.deskKey&&k===S.deskKey?'<a href="?k='+encodeURIComponent(k)+'">Back to the desk</a>':'')+'</body>'}}];
if(!S.deskKey||k!==S.deskKey)return done('This link is not valid.');
const contacts=$('Read contacts (save)').all().map(i=>i.json),drafts=$input.all().map(i=>i.json);
if(b.draftId){
 const d=drafts.find(x=>x.draftId===b.draftId);
 if(!d||!['waiting approval','check by hand'].includes(d.status))return done('This email was already handled.');
 const c=contacts.find(x=>x.key===d.key);
 if(b.action==='reject'){return done('Rejected.',{draftRow:pick({...d,status:'rejected'},DRAFT_COLS),contactRow:c&&c.emailStatus==='waiting approval'?pick({...c,emailStatus:Number(c.emailsSent)>0?'sent':'',nextContactDay:c.nextContactDay||(c.queue==='Email lead'?addDays(S.followUpDays):'')},CONTACT_COLS):null});}
 if(b.action!=='approve')return done('Unknown button.');
 if(!c||optedOut(c))return done('This person asked not to be contacted, so it was not approved.');
 const subject=String(b.subject||'').replace(/\s+/g,' ').trim().slice(0,200),text=String(b.body||'').replace(/\r\n/g,'\n').trim();
 if(!subject||!text)return done('The subject or message is empty.');
 const bad=checkText(subject+'\n'+text,S),same=subject===String(d.subject).trim()&&text===String(d.body).trim();
 // New problems added while editing get one more look; ones the person already saw can pass.
 if(bad.length&&!(d.status==='check by hand'&&same))return done('Please check again: '+bad.join('; ').replace(/[&<>]/g,'')+'. It is now under “careful look”.',{draftRow:pick({...d,subject,body:text,status:'check by hand',checkNotes:bad.join('; ')},DRAFT_COLS)});
 return done('Approved. It goes out in the next sending run.',{draftRow:pick({...d,subject,body:text,status:'approved by person'},DRAFT_COLS)});
}
const c=contacts.find(x=>x.key&&x.key===b.key);
if(!c)return done('Lead not found.');
const SET={won:{queue:'Won',nextContactDay:''},lost:{queue:'Lost',nextContactDay:''},later:{queue:'Nurture',nextContactDay:addDays(7)},stop:{queue:'Do not contact',consent:'no',nextContactDay:''},hot:{queue:'Human now',handoffDay:today,nextContactDay:''},erase:{queue:'Do not contact',consent:'no',nextContactDay:'',name:'(erased)',company:'',source:'',value:0,variant:'',replyType:'',nextStep:'',brief:'',transcript:'',reason:'Details erased. Phone and email are kept only so we never contact them again.'}}[b.action];
if(!SET)return done('Unknown button.');
if(optedOut(c)&&!['stop','erase'].includes(b.action))return done('This person asked not to be contacted.');
return done(b.action==='erase'?'Details erased.':'Saved: '+SET.queue+'.',{draftRows:b.action==='erase'?drafts.filter(x=>x.key===c.key).map(x=>pick({...x,name:'(erased)',subject:'(erased)',body:'(erased)',checkNotes:'',status:/^sen/.test(x.status)?x.status:'cancelled'},DRAFT_COLS)):[],contactRow:pick({...c,...SET},CONTACT_COLS)});
},
deskDraft(){
return $input.all().flatMap(i=>[i.json.draftRow,...(i.json.draftRows||[])]).filter(Boolean).map(json=>({json}));
},
deskContact(){
return $input.all().filter(i=>i.json.contactRow).map(i=>({json:i.json.contactRow}));
}
};
// ---------- Tools to change the workflows ----------
const body=f=>{const s=f.toString();return s.slice(s.indexOf('{')+1,s.lastIndexOf('}')).replace(/^\n/,'').trimEnd();};
const defs=[];for(const l of body(F.helpers).split('\n')){const m=l.match(/^const (\w+)=/);if(m)defs.push({name:m[1],text:l});else if(!/^\/\//.test(l))defs[defs.length-1].text+='\n'+l;}
const withHelp=b=>{const need=new Set();let pool=b,more=true;while(more){more=false;for(const d of defs)if(!need.has(d.name)&&new RegExp('\\b'+d.name+'\\b').test(pool)){need.add(d.name);pool+='\n'+d.text;more=true;}}
 const h=defs.filter(d=>need.has(d.name)).map(d=>d.text).join('\n');return (h?h+'\n':'')+b;};
W=JSON.parse(JSON.stringify(W));
const [o,s,r,p]=W;
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing node '+n);return x;};
let id=0;const uid=()=>'31000000-0000-4000-8000-'+String(++id).padStart(12,'0');
const add=(w,name,type,typeVersion,position,parameters,extra={})=>{w.nodes.push({id:uid(),name,type,typeVersion,position,parameters,...extra});return name;};
const code=(w,name,pos,f)=>add(w,name,'n8n-nodes-base.code',2,pos,{jsCode:withHelp(body(f))});
const copy=(w,from,name,pos)=>{const x=JSON.parse(JSON.stringify(get(from,name.replace(/ \(.*\)$| again$/,''))));w.nodes.push({...x,id:uid(),name,position:pos});return name;};
const set=(w,name,f)=>{get(w,name).parameters.jsCode=withHelp(body(f));};
const link=(w,a,b,out=0,index=0)=>{const c=w.connections;c[a]=c[a]||{};c[a].main=c[a].main||[];while(c[a].main.length<=out)c[a].main.push([]);c[a].main[out].push({node:b,type:'main',index});};
const cut=(w,a,b)=>{w.connections[a].main=w.connections[a].main.map(x=>(x||[]).filter(y=>y.node!==b));};
const hook=(w,name,pos,httpMethod,path,n)=>add(w,name,'n8n-nodes-base.webhook',2,pos,{httpMethod,path,responseMode:'responseNode',options:{}},{webhookId:'b1c2d3e4-0000-4000-8000-0000000000'+n});
const show=(w,name,pos,html)=>add(w,name,'n8n-nodes-base.respondToWebhook',1.1,pos,{respondWith:'text',responseBody:html,options:{responseHeaders:{entries:[{name:'Content-Type',value:'text/html; charset=utf-8'},{name:'Referrer-Policy',value:'no-referrer'}]}}});
// New columns in the contacts table
for(const w of W)for(const n of w.nodes){const c=n.parameters.columns;if(n.type==='n8n-nodes-base.dataTable'&&c&&c.value.handoffDay)for(const x of ['consent','nextContactDay','lastReplyIds','transcript']){c.value[x]='={{ $json.'+x+' }}';c.schema.push({...c.schema[0],id:x,displayName:x});}}
// New settings, in every copy of the Settings node
for(const w of W)for(const n of w.nodes)if(/^Settings/.test(n.name)&&n.parameters.jsCode)n.parameters.jsCode=n.parameters.jsCode.replace("demoClockHour:'',","demoClockHour:'',leadSecret:'',deskKey:'',callDays:'1,2,3,4,5,6',followUpDays:3,maxCallsPerDay:30,bigBudget:100000,").replace("S.factsText=","S.callDays=String(S.callDays).split(',').map(Number);\nS.factsText=");
// Same steps, newer safety code
for(const [w,name] of [[o,'Keep draft'],[o,'Check email'],[o,'Drafts to save'],[r,'Read AI sort'],[r,'Check answer']]){const n=get(w,name),c=n.parameters.jsCode,start=name==='Drafts to save'?'return $input':name==='Keep draft'||name==='Read AI sort'?(name==='Keep draft'?"const leads=$(":"const items=$("):"const S=$('Settings')";n.parameters.jsCode=withHelp(c.slice(c.indexOf(start)).replace("today+'-answer'","(x.replyId||today)+'-answer'").replace(/variant:x\.contact\.variant,/,"variant:x.contact.variant,"));}
// Better instructions for the AI
const say=(w,n,a,b)=>{const x=get(w,n).parameters;if(!x.text.includes(a))throw new Error('prompt changed: '+n);x.text=x.text.replace(a,b);};
say(o,'AI judges the call','one short action for the salesperson','one short, honest action for the salesperson (never suggest hiding that the caller was an AI)');
say(o,'AI writes email and brief','Plain text, no markdown','Write in the language the customer used on the call (Hindi in English letters if they spoke Hindi), otherwise English. Plain text, no markdown');
say(r,'AI drafts an answer','Plain text, under 100 words','Reply in the language of their email. Plain text, under 100 words');
// 1. Outreach
set(o,'Read web lead',F.readWebLead);set(o,'Safety rules',F.safetyRules);set(o,'Skipped',F.skipped);set(o,'Email-only lead',F.emailLead);set(o,'Score and sort',F.scoreAndSort);set(o,'Plan next step',F.planNextStep);set(o,'Contacts to save',F.contactsToSave);
o.name='AI sales agent v3 - 1. Outreach (calls + email drafts)';
add(o,'Every morning','n8n-nodes-base.scheduleTrigger',1.2,[-200,440],{rule:{interval:[{field:'days',triggerAtHour:10,triggerAtMinute:20}]}});
copy(o,o,'Read contacts (due)',[0,440]);code(o,'Due follow-ups',[200,440],F.dueLeads);
link(o,'Every morning','Read contacts (due)');link(o,'Read contacts (due)','Due follow-ups');link(o,'Due follow-ups','Incoming leads');
cut(o,'All results','Contacts to save');copy(o,o,'Read contacts again',[4880,-160]);link(o,'All results','Read contacts again');link(o,'Read contacts again','Contacts to save');
// 2. Send approved emails
set(s,'Send gate',F.sendGate);set(s,'Mark results',F.markResults);set(s,'Contact rows',F.contactRows);
get(s,'Send email (test mode)').onError='continueRegularOutput';
code(s,'Claim emails',[1360,-140],F.claimRows);{const x=JSON.parse(JSON.stringify(get(s,'Save email drafts')));s.nodes.push({...x,id:uid(),name:'Save claim',position:[1540,-140]});}code(s,'Ready to send',[1360,0],F.readyToSend);
get(s,'Send email (test mode)').position=[1540,0];
cut(s,'Send now?','Send email (test mode)');link(s,'Send now?','Claim emails');link(s,'Claim emails','Save claim');link(s,'Save claim','Ready to send');link(s,'Ready to send','Send email (test mode)');get(s,'Ready to send').executeOnce=true;
// 3. Reply reader and unsubscribe
set(r,'Match replies',F.matchReplies);set(r,'Decide action',F.decideAction);set(r,'Contact updates',F.replyContactRows);set(r,'Check the link',F.unsubscribeLink);
cut(r,'All replies','Contact updates');copy(r,r,'Read contacts again',[3400,-240]);link(r,'All replies','Read contacts again');link(r,'Read contacts again','Contact updates');
r.nodes=r.nodes.filter(n=>!['Unsubscribe link','Unsubscribed page','Bad link page'].includes(n.name));delete r.connections['Unsubscribe link'];r.connections['Valid link?'].main=[[{node:'Save unsubscribe',type:'main',index:0}],[]];delete r.connections['Save unsubscribe'];
hook(r,'Unsubscribe link',[0,820],'GET','unsubscribe-v3','32');code(r,'Ask to confirm',[220,820],F.unsubscribePage);show(r,'Show button',[440,820],'={{ $json.html }}');link(r,'Unsubscribe link','Ask to confirm');link(r,'Ask to confirm','Show button');
hook(r,'Unsubscribe button',[0,560],'POST','unsubscribe-v3','33');link(r,'Unsubscribe button','Read settings (link)');
const note=t=>'<!doctype html><meta name="viewport" content="width=device-width"><title>Unsubscribe</title><body style="font:18px system-ui;max-width:28em;margin:4em auto;padding:0 1em">'+t+'</body>';
show(r,'Unsubscribed page',[1440,480],note('You are unsubscribed. We will not email or call you again.'));show(r,'Bad link page',[1220,660],note('This link is not valid. Please reply to the email with the word unsubscribe.'));
link(r,'Save unsubscribe','Unsubscribed page');link(r,'Valid link?','Bad link page',1);
// 4. Report
set(p,'Report',F.salesReport);
// 5. Sales desk page
const d={name:'AI sales agent v3 - 5. Sales desk (approve emails here)',nodes:[],connections:{},settings:{executionOrder:'v1'}};
hook(d,'Open desk',[0,0],'GET','sales-desk','34');copy(d,s,'Read settings',[200,0]);copy(d,s,'Settings',[400,0]);copy(d,s,'Read contacts',[600,0]);copy(d,s,'Read drafts',[800,0]);code(d,'Desk page',[1000,0],F.deskPage);show(d,'Show desk',[1200,0],'={{ $json.html }}');
hook(d,'Desk button',[0,300],'POST','sales-desk','35');copy(d,s,'Read settings (save)',[200,300]);copy(d,s,'Settings (save)',[400,300]);copy(d,s,'Read contacts (save)',[600,300]);copy(d,s,'Read drafts (save)',[800,300]);code(d,'Desk action',[1000,300],F.deskAction);
code(d,'Draft change',[1200,200],F.deskDraft);copy(d,s,'Save email drafts',[1400,200]);code(d,'Lead change',[1200,360],F.deskContact);copy(d,s,'Save contacts',[1400,360]);show(d,'Show result',[1200,520],'={{ $json.html }}');
const chain=(w,a)=>a.slice(1).forEach((x,i)=>link(w,a[i],x));
chain(d,['Open desk','Read settings','Settings','Read contacts','Read drafts','Desk page','Show desk']);chain(d,['Desk button','Read settings (save)','Settings (save)','Read contacts (save)','Read drafts (save)','Desk action']);
link(d,'Desk action','Draft change');link(d,'Desk action','Lead change');link(d,'Desk action','Show result');link(d,'Draft change','Save email drafts');link(d,'Lead change','Save contacts');
const all=[o,s,r,p,d];for(const w of all)w.settings={...w.settings,timezone:'Asia/Kolkata'};
return all;
}
if(typeof module!=='undefined')module.exports=upgrade;
