// Version 19: two runs at the same moment can never ring or email one person twice.
// The claim changes a row only while it is still free, and only rows that were really claimed go on.
function upgrade19(W){
W=JSON.parse(JSON.stringify(W));
const s=W[1],c=W[5];
const get=(w,n)=>{const x=w.nodes.find(y=>y.name===n);if(!x)throw new Error('missing step '+n);return x;};
for(const w of W)w.name=w.name.replace(' v18 ',' v19 ');
const claim=(w,idCol,stateCol,free)=>{const p=get(w,'Save claim').parameters;p.operation='update';p.matchType='allConditions';p.filters={conditions:[{keyName:idCol,condition:'eq',keyValue:'={{ $json.'+idCol+' }}'},{keyName:stateCol,condition:'eq',keyValue:free}]};};
claim(c,'key','callStatus','to call');
get(c,'Claim calls').parameters.jsCode="// Saved as \"calling\" first. Workflow 6 only claims people who are still \"to call\", so a second run cannot ring them again.\nreturn $input.all().map(i=>({json:i.json.row}));";
get(c,'Ready to call').parameters.jsCode="const mine=new Set($input.all().map(i=>i.json.key).filter(Boolean));\nreturn $('Start now?').all().filter(i=>mine.has(i.json.row.key)).map(i=>({json:i.json}));";
claim(s,'draftId','status',"={{ $('Send now?').all()[$itemIndex].json.draft.status }}");
get(s,'Ready to send').parameters.jsCode="const mine=new Set($input.all().map(i=>i.json.draftId).filter(Boolean));\nreturn $('Send now?').all().filter(i=>i.json.draft&&mine.has(i.json.draft.draftId)).map(i=>({json:i.json}));";
// These steps must see every claimed row, not only the first
delete get(c,'Ready to call').executeOnce;delete get(s,'Ready to send').executeOnce;
return W;
}
if(typeof module!=='undefined')module.exports=upgrade19;
