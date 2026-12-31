// Version 18: every lead can be changed on the desk, and an unknown address can be blocked with one button.
function upgrade18(W){
W=JSON.parse(JSON.stringify(W));
const d=W[4];
const swap=(name,a,b)=>{const x=d.nodes.find(n=>n.name===name);if(!x)throw new Error('missing step '+name);if(!x.parameters.jsCode.includes(a))throw new Error('text not found in '+name+': '+a);x.parameters.jsCode=x.parameters.jsCode.replace(a,()=>b);};
for(const w of W)w.name=w.name.replace(' v17 ',' v18 ');
swap('Desk page',"<th>Last note</th></tr>","<th>Last note</th><th>Change</th></tr>");
swap('Desk page',"+'</td><td>'+h(String(c.reason||'').slice(0,140))+'</td></tr>'","+'</td><td>'+h(String(c.reason||'').slice(0,140))+'</td><td>'+(c.queue==='Do not contact'?'':'<form method=\"post\" action=\"'+url('leads')+'\">'+hid('key',c.key)+'<select name=\"action\" aria-label=\"New status for '+h(c.name)+'\" required><option value=\"\">Choose</option><option value=\"hot\">A person calls</option><option value=\"later\">Try again in a week</option><option value=\"won\">Won</option><option value=\"lost\">Lost</option><option value=\"stop\">Do not contact</option></select><button>Save</button></form>')+'</td></tr>'");
swap('Desk page',"Find the person under All leads. If they ask to stop, press “Do not contact” there or add them to your do-not-contact list. Shown for 7 days.","If you know who it is, change that person under All leads. If they ask to stop, press the button. Shown for 7 days.");
swap('Desk page',"'<div class=\"c\"><b>'+h(m.from)+'</b> <span class=\"m\">'+h(m.day)+'</span><br>'+h(m.text)+'</div>'","form('<b>'+h(m.from)+'</b> <span class=\"m\">'+h(m.day)+'</span><br>'+h(m.text)+'<br>'+hid('email',m.from)+btn('block','Never contact this address'))");
swap('Desk page',".filter(m=>m&&m.day>=addDays(-7))",".filter(m=>m&&m.day>=addDays(-7)&&!contacts.some(c=>c.queue==='Do not contact'&&c.email&&c.email===String(m.from).toLowerCase()))");
swap('Desk action',"if(b.draftId){","if(b.action==='block'){\n const email=normEmail(b.email);if(!email)return done('This is not a valid email address.');\n const own=contacts.filter(c=>c.email===email),stop={queue:'Do not contact',consent:'no',nextContactDay:'',nextContactHour:'',reason:'Asked us to stop'};\n return done('Saved. We never contact '+email.replace(/[&<>]/g,'')+' again.',{contactRows:(own.length?own:[{key:email,email,name:'(asked us to stop)',source:'email'}]).map(c=>pick({...c,...stop},CONTACT_COLS))});\n}\nif(b.draftId){");
return W;
}
if(typeof module!=='undefined')module.exports=upgrade18;
