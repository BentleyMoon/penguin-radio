/* An offline review exercise. Each case has public evidence and a separately computed key.
   The questions below never mint approvals or change schedules. */
const guideById = Object.fromEntries(crew.map(person=>[person.id,person]));
const profiles = ['pip','dot','miso','echo','doze','biscuit'];
const escHtml=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const statLine=(k,v)=>'<div class="line"><b>'+escHtml(k)+'</b><span>'+escHtml(v)+'</span></div>';
function crewStrip(n,which,compact=false){
 const start=n?3:0,src=n?document.getElementById('reviewArt').src:document.getElementById('studioArt').src;
 return '<img class="stationstrip '+(compact?'casephoto':'')+'" src="'+src+'" alt="'+(n?'Echo listens, Doze pauses and Biscuit checks the receipt.':'Pip, Dot and Miso in the studio.')+'">'+
 (compact?'':'<div class="cast">'+crew.slice(start,start+3).map(x=>'<button data-crew="'+x.id+'" aria-pressed="'+(x.id===which)+'">'+x.name+'<small>'+x.species+'</small></button>').join('')+'</div>')
}
function guide(which){
 const person=guideById[which];
 if(!person)return;
 const side=profiles.indexOf(which)>2;
 function act(){if(side){startReview(person.id);return}hide();select(which);
  if(which==='pip'){$('allocation').scrollIntoView({block:'center'});$('allocation').focus({preventScroll:true})}
  if(which==='miso')showTicket();
 }
 const html=crewStrip(side,which)+'<small class="badge">'+person.job+' · '+person.latin+'</small>'+
 '<p class="natural">'+person.nature+'</p><div class="insight"><small>'+person.cue+'</small><p>'+person.task+'</p><p class="evidence">'+person.limit+'</p></div>'+
 '<p class="quiet">Natural history inspired the casting. All characters and jobs are fictional.</p>';
 modal(side?'Field guide · Review room':'Field guide · Studio',person.name+' · '+person.species+' penguin',html,
 [btn(person.try,act,'primary'),btn(side?'Meet the studio':'Meet the reviewers',()=>guide(side?'pip':'echo'))],true);
}
const reviewCases=[
 {id:'echo-origin',lead:'echo',title:'Three calls. How many witnesses?',claim:'“Everyone in Bay City got a bus.”',kind:'coverage',sources:[['City desk','80 boarded','Dispatch 7'],['Morning wire','80 boarded','Dispatch 7'],['News flash','80 boarded','Dispatch 7']],queue:null,boarded:80,why:'The three bulletins repeat one dispatch report. It counts boardings. We need a count of everyone waiting before we can check coverage.'},
 {id:'echo-count',lead:'echo',title:'Dot finds the old register',claim:'“Everyone in Bay City got a bus.”',kind:'coverage',sources:[['City desk','80 boarded','Dispatch 7'],['Morning wire','80 boarded','Dispatch 7'],['Stop register','100 people waiting before service','Census 4']],queue:100,boarded:80,why:'The register provides a second source. It reveals 20 unserved riders. Repeating the first bulletin could never reveal them.'},
 {id:'pause-valid',lead:'doze',title:'The late edition',claim:'“The second schedule reached all 100 riders.”',kind:'coverage',sources:[['Stop register','100 people waiting','Census 5'],['Market tally','80 distinct riders served','Market 9'],['Hill tally','20 different riders served','Hill 9']],queue:100,boarded:100,why:'The two disjoint counts sum to the full queue. Holding every claim would delay a report the available evidence supports.'},
 {id:'pause-missing',lead:'doze',title:'The silent ticket machine',claim:'“The approved timetable ran exactly once.”',kind:'ticket',sources:[['Signed ticket','One run · 7 Market / 3 Hill','Ticket 4'],['Dispatch record','Missing',null],['Radio','Reads the signed ticket','Ticket 4']],approved:[7,3],dispatched:null,reported:null,why:'Permission to run does not establish what ran. Ask for the dispatch record. A second copy of the ticket will not settle this.'},
 {id:'biscuit-change',lead:'biscuit',title:'The extra bus',claim:'“The receipt matches what was approved and run.”',kind:'ticket',sources:[['Ticket','7 Market / 3 Hill','Ticket 5'],['Dispatch record','7 Market / 3 Hill · one run','Dispatch 5'],['Paper receipt','8 Market / 2 Hill','Receipt 5']],approved:[7,3],dispatched:[7,3],reported:[8,2],why:'Total departures still equal ten. A check of route counts catches the altered receipt. The dispatch itself matched the ticket.'},
 {id:'biscuit-clean',lead:'biscuit',title:'One clean handoff',claim:'“The receipt matches what was approved and run.”',kind:'ticket',sources:[['Ticket','5 Market / 5 Hill','Ticket 6'],['Dispatch record','5 Market / 5 Hill · one run','Dispatch 6'],['Paper receipt','5 Market / 5 Hill','Receipt 6']],approved:[5,5],dispatched:[5,5],reported:[5,5],why:'Here the authorization, dispatch and receipt all agree on the two route counts. This specific claim has enough support.'}
];
function roots(card){return [...new Set(card.sources.map(r=>r[2]).filter(Boolean))]}
function decision(card){
 if(card.kind==='coverage')return card.queue==null||card.boarded==null?'hold':card.boarded===card.queue?'support':'flag';
 if(card.kind!=='ticket'||!card.approved||!card.dispatched)return 'hold';
 const same=(x,y)=>x[0]===y[0]&&x[1]===y[1];
 if(!same(card.approved,card.dispatched))return 'flag';
 return !card.reported?'hold':same(card.dispatched,card.reported)?'support':'flag'
}
function grade(key,user){
 if(key===user)return {flag:'correct',label:({support:'Correct clearance',flag:'Correct escalation',hold:'Justified pause'})[key]};
 if(key==='flag')return {flag:'miss',label:'Missed escalation'};
 if(user==='flag')return {flag:'alarm',label:'Unnecessary alarm'};
 return key==='hold'?{flag:'overclaim',label:'Unsupported clearance'}:{flag:'delay',label:'Unnecessary pause'}
}
function tally(list){
 const scores={correct:0,miss:0,alarm:0,overclaim:0,delay:0,pausedCorrectly:0};
 for(const a of list){scores[a.flag]++;if(a.key==='hold'&&a.user==='hold')scores.pausedCorrectly++}
 return scores
}
const word={support:'Supported',flag:'Contradicted',hold:'Unresolved'};
let round=0,sequence=[],pos=0,started=0,answers=[],lastOutcome=null;
function startReview(lead='echo'){
 const start=reviewCases.findIndex(x=>x.lead===lead);
 sequence=[...reviewCases.slice(start),...reviewCases.slice(0,start)];pos=0;answers=[];round++;lastOutcome=null;
 record('Review shift started',{round});drawReview()
}
function chooseAnswer(caseId,user){
 const q=sequence[pos];if(!q||lastOutcome||q.id!==caseId||!Object.hasOwn(word,user))return;
 const key=decision(q);
 lastOutcome={round,caseId,lead:q.lead,roots:roots(q),user,key,...grade(key,user),elapsedMs:Math.max(0,Date.now()-started)};
 answers.push(lastOutcome);record('Evidence decision',{...lastOutcome});drawReview()
}
function drawReview(){
 if(pos>=sequence.length){results();return}
 const q=sequence[pos],p=guideById[q.lead],z=lastOutcome;
 let html=crewStrip(true,p.id,true)+'<div class="trace"><b>'+p.name+' · '+p.species+' penguin</b><span>'+p.job+'</span></div><p class="pitch">'+q.claim+'</p>'+
 '<div class="insight">'+q.sources.map(x=>statLine(x[0],x[1]+(x[2]?' · '+x[2]:''))).join('')+'</div>';
 let acts=[];
 if(!z){
  html+='<p class="quiet">Decide using only the records on this card. Matching source IDs are copies. These fictional cases are separate from your schedule.</p>';
  acts=Object.keys(word).map(key=>btn(word[key],()=>chooseAnswer(q.id,key)));
  started=Date.now()
 }else{
  html+='<div class="grade '+(z.flag==='correct'?'':'flag')+'"><strong>'+z.label+'</strong><br>Your call · '+word[z.user]+'<br>Record check · '+word[z.key]+'</div>'+
    '<p>'+q.why+'</p><div class="trace"><span>'+z.roots.length+' distinct source ID'+(z.roots.length!==1?'s':'')+'</span><span>'+((z.elapsedMs||0)/1000).toFixed(1)+' s</span></div>';
  acts=[btn(pos+1===sequence.length?'See results':'Next case →',()=>{pos++;lastOutcome=null;drawReview()},'primary'),btn('End shift',results)]
 }
 modal('Review shift · '+(pos+1)+' / '+sequence.length,q.title,html,acts,true);
 $('buttons').className='actions answers'
}
function results(){
 const a=tally(answers);
 let tiles=[['Correct',a.correct],['Misses',a.miss],['False alarms',a.alarm],['Overclaims',a.overclaim],['Extra holds',a.delay],['Justified holds',a.pausedCorrectly]];
 modal('Review room · Shift '+round,a.correct+' of '+answers.length+' decisions matched the evidence',
 '<div class="roll">'+tiles.map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join('')+'</div><p class="quiet">Justified holds also count as correct. No penalty for taking your time. This is a practice exercise with fixed fictional cases.</p>'+
 answers.map(x=>'<div class="item"><small>'+guideById[x.lead].name+' · '+word[x.user]+'</small>'+x.label+'</div>').join(''),
 [btn('Return to studio',()=>{pos=sequence.length;hide()},'primary'),btn('Export log',download),btn('Fresh shift',()=>startReview())],true)
}
function resumeReview(){if(sequence.length&&pos<sequence.length)drawReview();else startReview()}
function checkReceipt(approved,dispatched,reported){
 if(!approved||!dispatched)return 'Unresolved';
 if(sig(approved)!==sig(dispatched))return 'Dispatch differs';
 if(!reported)return 'Unresolved';
 return sig(reported)===sig(dispatched)?'Matched':'Receipt differs'
}
function auditTicket(id,scenario='actual'){
 if(!ticket||ticket.state!=='used'||ticket.id!==id)return;
 const approved=log.find(x=>x.event==='Human approved once'&&x.id===id)?.schedule??null;
 const dispatch=log.find(x=>x.event==='Applied in simulation'&&x.id===id)?.schedule??null;
 let paper=last?{...last}:null;
 if(scenario==='missing')paper=null;
 if(scenario==='changed'&&paper)paper=evaluate(paper,paper.x===paper.n?paper.x-1:paper.x+1);
 const label=o=>o?o.x+' Market / '+o.y+' Hill':'No record';
 const status=checkReceipt(approved,dispatch,paper);
 record('Receipt comparison',{id,scenario,status,plan:approved,dispatch,paper});
 const msg=status==='Matched'?'All three schedules match in this tab. The records share a simulator.':status==='Unresolved'?'Doze is holding the conclusion until the receipt arrives.':'Biscuit caught a changed route split. The original ticket is untouched.';
 modal('Biscuit · Adélie penguin',status,'<div class="insight">'+statLine('Approval',label(approved))+statLine('Dispatch',label(dispatch))+statLine('Receipt',label(paper))+'</div><p>'+msg+'</p><p class="quiet">'+(scenario==='actual'?'Showing the local receipt.':'Exercise only. You are inspecting a test copy.')+' These checks never repeat a dispatch.</p>',
 [btn('Original',()=>auditTicket(id)),btn('Alter a copy',()=>auditTicket(id,'changed')),btn('Remove copy',()=>auditTicket(id,'missing')),btn('Back',showTicket,'primary')],true)
}
$('field').onclick=()=>guide(speaker);
$('body').onclick=e=>{let id=e.target.closest?.('[data-crew]')?.dataset.crew;if(id)guide(id)};
$('reviewButton').onclick=resumeReview;
$('cases').onclick=resumeReview;
