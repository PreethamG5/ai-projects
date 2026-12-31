// Puts the whole system into your n8n: tables, settings, secret keys and the 10 workflows. Safe to run again: it updates and never deletes.
// 1. In n8n open Settings > n8n API and create an API key.
// 2. Run:  N8N_API_KEY=your_key OPENROUTER_KEY=your_key node install.js
// Another address:  N8N_URL=https://my-n8n.example.com        Your AI key is already in n8n:  OPENROUTER_CREDENTIAL_ID=its_id
const fs=require('fs'),crypto=require('crypto');
const URL0=(process.env.N8N_URL||'http://localhost:5678').replace(/\/+$/,''),KEY=process.env.N8N_API_KEY;
const FILES=fs.readdirSync(__dirname).filter(f=>/^\d+-.*\.json$/.test(f)).sort((a,b)=>parseInt(a)-parseInt(b));
const stop=m=>{console.error('\nStopped: '+m);process.exit(1);};
const api=async(method,path,body)=>{let r;try{r=await fetch(URL0+'/api/v1'+path,{method,headers:{'X-N8N-API-KEY':KEY,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});}catch(e){stop('cannot reach n8n at '+URL0+'. Is it running?');}
 const t=await r.text();let j={};try{j=t?JSON.parse(t):{};}catch(e){}
 if(r.status===401)stop('n8n did not accept the API key.');if(!r.ok)stop(method+' '+path.split('?')[0]+' gave '+r.status+': '+(j.message||t).slice(0,300));return j;};
const all=async path=>{const out=[];let c='';do{const j=await api('GET',path+'?limit=100'+(c?'&cursor='+encodeURIComponent(c):''));out.push(...j.data);c=j.nextCursor;}while(c);return out;};
const num=['value','tries','emailsSent'];
const TABLES={sales_contacts_v3:'key,name,phone,email,company,source,queue,value,tries,lastCalledDay,emailStatus,emailsSent,lastEmailDay,variant,replyType,reason,nextStep,brief,handoffDay,consent,nextContactDay,lastReplyIds,transcript,objection,gap,callStatus,callId,callStartedAt,nextContactHour',sales_email_drafts_v3:'draftId,key,to,name,emailType,variant,subject,body,status,checkNotes,createdDay,sentDay,sentTo',sales_settings_v3:'name,value,help'};
const secret=()=>crypto.randomBytes(24).toString('hex');
const SETTINGS=[['deskKey',secret(),'Secret key in the sales desk link'],['unsubscribeSecret',secret(),'Secret that protects the unsubscribe links. Do not change it after sending emails'],['leadSecret',secret(),'Lead forms must send this in the header x-lead-key'],['callSecret',secret(),'The phone service must send this with each result'],['testMode','true','true: nothing reaches a customer'],['callMode','simulated','simulated or real. Real calls cost money'],['demoClockHour','11','Pretends it is 11 am, so the demo works at night. Clear the value before going live'],['testInbox','','Your own email for tests'],['testPhone','','Your own phone for test calls'],['alertTo','','Who gets alerts about hot leads'],['unsubscribeBaseUrl',URL0+'/webhook/unsubscribe-v3','Must be a public https address before you email real people'],['vapiAssistantId','','Only for real calls'],['vapiPhoneNumberId','','Only for real calls'],['holidays','','Days without calls, like 2027-01-26']];
(async()=>{
 if(!KEY)stop('set N8N_API_KEY first. Create one in n8n under Settings > n8n API.');
 const id={};
 const have=await all('/data-tables');
 for(const [name,cols] of Object.entries(TABLES)){const want=cols.split(',').map(c=>({name:c,type:name==='sales_contacts_v3'&&num.includes(c)?'number':'string'}));let t=have.find(x=>x.name===name);
  if(!t){t=await api('POST','/data-tables',{name,columns:want});console.log('Made table '+name);}
  else{const now=(await api('GET','/data-tables/'+t.id)).columns.map(c=>c.name);for(const c of want)if(!now.includes(c.name)){await api('POST','/data-tables/'+t.id+'/columns',c);console.log('Added column '+c.name+' to '+name);}}
  id[name]=t.id;}
 const rows=await all('/data-tables/'+id.sales_settings_v3+'/rows'),known=new Set(rows.map(r=>r.name)),add=SETTINGS.filter(s=>!known.has(s[0]));
 if(add.length)await api('POST','/data-tables/'+id.sales_settings_v3+'/rows',{data:add.map(([name,value,help])=>({name,value,help}))});
 const deskKey=(rows.find(r=>r.name==='deskKey')||{}).value||(add.find(s=>s[0]==='deskKey')||[])[1];
 const flows=(await all('/workflows')).filter(w=>/^AI sales agent v\d+ - \d+\./.test(w.name)&&!w.isArchived),nr=n=>Number((n.match(/ - (\d+)\./)||[])[1]);
 let cred=process.env.OPENROUTER_CREDENTIAL_ID?{openRouterApi:{id:process.env.OPENROUTER_CREDENTIAL_ID,name:'OpenRouter'}}:null;
 if(!cred)for(const w of flows){const n=(await api('GET','/workflows/'+w.id)).nodes.find(n=>n.credentials&&n.credentials.openRouterApi);if(n){cred={openRouterApi:n.credentials.openRouterApi};break;}}
 if(!cred&&process.env.OPENROUTER_KEY){const c=await api('POST','/credentials',{name:'OpenRouter (AI sales agent)',type:'openRouterApi',data:{apiKey:process.env.OPENROUTER_KEY}});cred={openRouterApi:{id:c.id,name:c.name}};console.log('Saved the AI key in n8n');}
 const files=FILES.map(f=>JSON.parse(fs.readFileSync(__dirname+'/'+f,'utf8')));files.sort((a,b)=>(nr(b.name)===9)-(nr(a.name)===9));
 let errors='';const ids={};
 for(const w of files){const n=nr(w.name),old=flows.find(x=>nr(x.name)===n);
  const x=JSON.parse(JSON.stringify(w).replaceAll('__CONTACTS__',id.sales_contacts_v3).replaceAll('__DRAFTS__',id.sales_email_drafts_v3).replaceAll('__SETTINGS__',id.sales_settings_v3).replaceAll('__ERRORS__',errors));
  for(const k of x.nodes)if(k.credentials==='__OPENROUTER__'){if(cred)k.credentials=cred;else delete k.credentials;}
  if(!errors)delete x.settings.errorWorkflow;
  const s=old?await api('PUT','/workflows/'+old.id,{name:x.name,nodes:x.nodes,connections:x.connections,settings:x.settings}):await api('POST','/workflows',{name:x.name,nodes:x.nodes,connections:x.connections,settings:x.settings});
  ids[n]=s.id;if(n===9)errors=s.id;console.log((old?'Updated ':'Added ')+x.name);}
 // Published workflows: error catcher, sales desk, and the unsubscribe page (n8n refuses to publish it without an AI key)
 for(const n of cred?[9,5,3]:[9,5])await api('POST','/workflows/'+ids[n]+'/activate',{});
 console.log('\nReady. Test mode is on, so nothing reaches a customer.\nSales desk: '+URL0+'/webhook/sales-desk?k='+deskKey+'\n'+(cred?'':'No AI key yet, so calls and emails cannot be written. Run this again with OPENROUTER_KEY=your_key.\n')+'Next: open workflow 1 in n8n and run it with "Run demo", then open the sales desk.');
})();
