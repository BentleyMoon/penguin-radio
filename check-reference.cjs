const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let html=fs.readFileSync('Penguin-Radio-Sandbox.html','utf8'),code=html.split('<script>')[1].split('</script>')[0];html=html.split('<script>')[0];
let outBlob;
class Elem{
 constructor(id){this.id=id;this.style={setProperty(k,v){this[k]=v}};this.children=[];this.dataset={};this.open=false;this.innerHTML='';this.textContent=''}
 setAttribute(k,v){this[k]=v}
 appendChild(k){this.children.push(k)}
 replaceChildren(...children){this.children=children}
 showModal(){this.open=true}
 close(){this.open=false}
 click(){if(this.onclick)this.onclick()}
 scrollIntoView(){} focus(){}
}
const all={};for(let [,id] of html.matchAll(/ id="([^"]+)"/g)){assert(!all[id]);all[id]=new Elem(id)}
const doc={getElementById:id=>all[id]||(id==='repeat'?(all.repeat=new Elem(id)):undefined),createElement:()=>new Elem()};
const ctx=vm.createContext({document:doc,setTimeout:()=>0,clearTimeout:()=>0,Blob,URL:{createObjectURL(b){outBlob=b}}, console})
const run=s=>vm.runInContext(s,ctx);
run(code);
const key=id=>all[id].click(),tap=(id,n)=>all[id].children[n].click(),htmlContains=(x,id='body')=>assert(all[id].innerHTML.includes(x),all[id].innerHTML);
const range=(k,v)=>{all[k].value=v;all[k].oninput()};
htmlContains('3.00','avg');assert.equal(run('current.lost'),20);
htmlContains('Mobile Health Clinics','domains');htmlContains('PLAN 80 20 10 fastest','wirefeed');htmlContains('AUDIT 80 20 10 0','wirefeed');
run('patch({m:96,h:24,n:12,policy:"fastest"})');htmlContains('PLAN 96 24 12 fastest','wirefeed');htmlContains('AUDIT 96 24 12 0','wirefeed');
key('reset');htmlContains('PLAN 80 20 10 fastest','wirefeed');
tap('storybuttons',0);htmlContains('Mara','dialogue');tap('storybuttons',0);htmlContains('5.43','avg');assert.equal(run('current.x'),7);
key('authorize');tap('buttons',0);htmlContains('Every');tap('buttons',0);htmlContains('Recurring request blocked');tap('buttons',0);htmlContains('punched');tap('buttons',0);assert(all.repeat.textContent.includes('already used'));tap('buttons',1);assert(outBlob.size>0);tap('buttons',2);
key('equal');htmlContains('6.00','avg');key('compare');htmlContains('10 / 0');tap('buttons',1);assert.equal(run('current.x'),10);
key('access');key('authorize');tap('buttons',0);key('close');range('market',90);assert.equal(run('ticket'),null);assert.equal(run("use(2,current,'once')"),'Stale ticket');range('buses',11);range('allocation',2);key('pin');range('hill',115);key('compare');htmlContains('changed');tap('buttons',1);assert.equal(run('current.h'),20);
key('authorize');tap('buttons',0);tap('buttons',1);tap('buttons',1);assert.equal(run('ticket'),null);key('reset');key('pip');key('dot');key('miso');key('history');tap('buttons',1);
let sample=JSON.parse(fs.readFileSync('fixtures.json','utf8'));
for(let r of sample){const [_,m,h,n,policy]=r.command.split(' ');const v=run('plan('+JSON.stringify({m:+m,h:+h,n:+n,policy})+')');assert.equal(v.x,r.market);assert.equal(v.y,r.hill);assert.equal(v.served,r.served);assert.equal(v.lost,r.excluded);assert(Math.abs(v.avg-r.mean_minutes)<1e-6)}
console.log('Passed complete operator flow, 8 scenarios, scoped approval, repeat, invalidation, revocation, pin, JSON export.');
run(`let coverageChecks=0;
for(let m=1;m<=150;m+=7)for(let h=1;h<=150;h+=9)for(let n=2;n<=24;n++)for(let policy of policies){
 let a=plan({m,h,n,policy}),b=recount(a);
 if(a.x+a.y!==n||a.served!==b.coverage||a.lost!==b.missing||!Number.isFinite(a.avg)||a.lost+a.served!==m+h||policy==='access'&&a.lost>0||policy==='equal'&&Math.abs(a.x-a.y)>1)throw Error("invariant");
 coverageChecks++;
}
console.log('Allocation and coverage tests',coverageChecks);`)
// Six distinct species, evidence grading, guide and proposed / executed / reported records.
assert.equal(run('new Set(crew.map(x=>x.species)).size'),6);
key('field');htmlContains('Gentoo');tap('buttons',1);htmlContains('King');key('close');
for(const name of ['pip','dot','miso','echo','doze','biscuit'])run('guide("'+name+'")');
key('close');
key('cases');htmlContains('Three calls');tap('buttons',2);htmlContains('Justified pause');
assert.equal(run('lastOutcome.roots.length'),1);
run("chooseAnswer('echo-origin','support')");assert.equal(run('answers.length'),1);
tap('buttons',0);htmlContains('Dot finds');tap('buttons',1);htmlContains('Correct escalation');tap('buttons',0);
for (const pick of [0,2,1,0]){tap('buttons',pick);tap('buttons',0)}
htmlContains('6 of 6');assert.equal(run("tally(answers).pausedCorrectly"),2);
assert.equal(run('ticket'),null);tap('buttons',0);
for(let [k,u,t] of [['flag','hold','miss'],['support','flag','alarm'],['hold','support','overclaim'],['support','hold','delay']])assert.equal(run("grade('"+k+"','"+u+"').flag"),t);
key('access');key('authorize');tap('buttons',0);tap('buttons',0);tap('buttons',0);tap('buttons',3);
htmlContains('Matched');tap('buttons',1);htmlContains('Receipt differs');tap('buttons',2);htmlContains('Unresolved');tap('buttons',0);htmlContains('Matched');
assert.equal(run("log.filter(x=>x.id===ticket.id&&x.event==='Applied in simulation').length"),1);
assert.equal(run("last.x"),7);assert.equal(run("ticket.state"),'used');tap('buttons',3);tap('buttons',1);
outBlob.text().then(t=>{
 let d=JSON.parse(t);
 assert.equal(d.crew.length,6);assert.equal(d.review.tally.correct,6);assert.equal(d.applied.x,7);
 const intact=run('verifyReceiptObject('+JSON.stringify(d)+')');
 assert.equal(intact.ok,true,JSON.stringify(intact));
 const tampered=JSON.parse(JSON.stringify(d));
 tampered.independentCount.missing=99;tampered.applied.x=9;
 const caught=run('verifyReceiptObject('+JSON.stringify(tampered)+')');
 assert.equal(caught.ok,false);assert(caught.issues.length>=2,JSON.stringify(caught));
 const spoken=run("extractSpokenLines(showText('PLAN 80 20 10 fastest'))");
 assert(spoken.length>=10 && spoken.every(x=>!x.text.startsWith('{')));
 console.log('Six roles, six case keys, receipt copies, immutable schedule, JSON receipt verifier and spoken audio parser passed.');
});
