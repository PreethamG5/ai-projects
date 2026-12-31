// Version 9: understands real Gmail messages, and a "Go live" page. Takes 9 workflows and returns 9.
function upgrade9(W){
const F={
mail(){
// Accepts Gmail (simple or full), IMAP and test messages, and turns them into one shape.
const mail=j=>{const h=j.headers||{},who=x=>x&&typeof x==='object'?(x.value&&x.value[0]&&x.value[0].address)||x.address||x.text||'':String(x||'');
 const plain=t=>String(t||'').replace(/<(blockquote|div[^>]*gmail_quote)[\s\S]*$/i,'').replace(/<(style|script|head)[\s\S]*?<\/\1>/gi,'').replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#39;|&rsquo;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&');
 return {id:String(j.id||j.messageId||h['message-id']||''),from:who(j.from||j.From||h.from),subject:String(j.subject||j.Subject||h.subject||'').replace(/^subject:\s*/i,''),text:String(j.text||j.textPlain||'')||plain(j.html||j.textHtml||j.textAsHtml)||plain(j.snippet)};};
},
examNote(){
const r=$input.first().json;return [{json:{name:'lastExam',value:JSON.stringify({day:new Date(Date.now()+330*60000).toISOString().slice(0,10),score:r.score,verdict:r.verdict,mistakes:r.mistakes.map(m=>m.test+': wanted '+m.want+', got '+m.got)}),help:'Written by the AI exam'}}];
},
goLive(){
if(tab==='live'){const st=$('Read settings').all().map(i=>i.json),ex=parseJson((st.find(x=>x.name==='lastExam')||{}).value),fake=contacts.filter(c=>/made up/i.test(c.name)||/@example\.com$/i.test(c.email)).length;
 const C=[['Your company and product are filled in',!/made up/i.test(S.company+S.product),'Change them in Settings.'],['The facts are about your product',!S.facts.some(f=>/SimpleCRM/i.test(f)),'Replace the sample facts, prices and offers in Settings.'],['The AI passed the exam',!!ex&&/^Good enough/.test(ex.verdict),ex?'Last result, '+ex.day+': '+ex.score+'. '+ex.verdict:'Run workflow 7 once, and again whenever you change the AI model or the facts.'],['No made-up leads are left',fake===0,fake+' made-up lead(s) are in the contacts table. Delete them in n8n under Data tables.'],['The real time is used',S.demoClockHour===null||S.demoClockHour===undefined,'Clear the value of demoClockHour in the settings table. Now it always pretends to be '+S.demoClockHour+':00.'],['The unsubscribe link works for everyone',/^https:\/\//.test(S.unsubscribeBaseUrl)&&!/localhost|127\.0/.test(S.unsubscribeBaseUrl),'n8n must run at a public https address. Put that address in unsubscribeBaseUrl. Live emails are blocked until then.'],['A test inbox is set',!!S.testInbox,'Fill in testInbox in the settings table.']];
 const phone=[['Phone assistant and number are filled in',!!S.vapiAssistantId&&!!S.vapiPhoneNumberId,'Needed only for real calls: vapiAssistantId and vapiPhoneNumberId in the settings table.'],['A test phone is set',!!S.testPhone,'In test mode every call rings this phone: testPhone in the settings table.'],['Real calls are switched on',S.callMode==='real','callMode is "'+S.callMode+'" in the settings table. Real calls cost money.']];
 const show=a=>a.map(([t,ok,help])=>'<tr><td><b>'+(ok?'Done':'To do')+'</b></td><td>'+h(t)+(ok&&t!=='The AI passed the exam'?'':'<br><span class="m">'+h(help)+'</span>')+'</td></tr>').join(''),left=C.filter(c=>!c[1]).length;
 return page('<h1>Go live</h1>'+mode+'<p>'+(left?'<b>'+left+' thing'+(left===1?'':'s')+' to do</b> before you email real customers.':'<b>The email checks are done.</b> Set testMode to false in the settings table when you are ready.')+'</p><h2>Emails</h2><table>'+show(C)+'</table><h2>Phone calls</h2><table>'+show(phone)+'</table><h2>Only you can check these</h2><ul><li>Every person on your list agreed to hear from you, and you can show how.</li><li>SPF, DKIM and DMARC are set up for your email domain.</li><li>You follow the TRAI rules for promotional calls, including the right number series.</li><li>Someone opens this desk every working day.</li></ul>',nav);}
}
};
// ---------- Tools ----------
W=JSON.parse(JSON.stringify(W));
const r=W[2],d=W[4],e=W[6];
const body=f=>{const t=f.toString();return t.slice(t.indexOf('{')+1,t.lastIndexOf('}')).replace(/^\n/,'').trimEnd();};
const code=f=>body(f).split('\n').filter(l=>!l.startsWith('//')).join('\n');
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing step '+n);return x;};
const swap=(w,name,a,b)=>{const x=get(w,name).parameters;if(!x.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.jsCode=x.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v8 ',' v9 ');
swap(r,'Match replies',"const seen=new Set();",code(F.mail)+"\nconst seen=new Set();");swap(r,'Match replies',"const r=i.json,raw=","const r=mail(i.json),raw=");
swap(d,'Desk page',"['settings','Settings']]","['settings','Settings'],['live','Go live']]");swap(d,'Desk page',"if(tab==='settings'){",code(F.goLive)+"\nif(tab==='settings'){");
e.nodes.push({id:'90000000-0000-4000-8000-000000000001',name:'Exam note',type:'n8n-nodes-base.code',typeVersion:2,position:[2800,200],parameters:{jsCode:body(F.examNote)}},{...JSON.parse(JSON.stringify(get(W[7],'Save note'))),id:'90000000-0000-4000-8000-000000000002',position:[3000,200]});
e.connections['Exam result']={main:[[{node:'Exam note',type:'main',index:0}]]};e.connections['Exam note']={main:[[{node:'Save note',type:'main',index:0}]]};
return W;
}
if(typeof module!=='undefined')module.exports=upgrade9;
