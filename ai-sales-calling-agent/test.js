// Runs the workflow's own routing code on made-up AI replies.
const assert=require('assert'),wf=require('./workflow.json');
const js=name=>wf.nodes.find(n=>n.name===name).parameters.jsCode;
const run=(name,input,refs={})=>new Function('$input','$',js(name))({all:()=>input},k=>({all:()=>refs[k]}));
const lead=(o={})=>({json:{name:'x',source:'s',budget:0,daysToBuy:999,decisionMaker:false,transcript:'hi',...o}});
const sort=(l,reply)=>run('Score and sort',[{json:{text:reply}}],{'Keep transcript':[l]})[0].json.queue;
const r=(a,b,i)=>JSON.stringify({agreedToDemo:a,askedNotToBeCalled:b,interest:i,reason:'r'});
const big={budget:200000,daysToBuy:10,decisionMaker:true};
assert.equal(sort(lead(),r(true,false,9)),'Converted');
assert.equal(sort(lead(big),r(false,false,3)),'Human follow-up');
assert.equal(sort(lead({transcript:'Customer: please do not call me again'}),r(true,false,9)),'Do not call');
assert.equal(sort(lead({transcript:'**Customer:** Stop calling me.'}),'not json'),'Do not call');
assert.equal(sort(lead({transcript:'Agent: we will not call often\nCustomer: I am busy'}),r(false,true,2)),'Check by hand');
assert.equal(sort(lead(),r(false,false,6)),'Nurture');
assert.equal(sort(lead(),r(false,false,1)),'Uninterested');
assert.equal(sort(lead(),'not json'),'Check by hand');
assert.equal(run('Sample leads',[]).length,5);
assert.equal(run('Read web lead',[{json:{body:{consent:'yes'}}}])[0].json.consent,false);
console.log('All 10 checks passed');
