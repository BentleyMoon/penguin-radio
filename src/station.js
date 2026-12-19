"use strict";
const $=id=>document.getElementById(id);
const policies=['fastest','access','equal'];
const starter=()=>({m:80,h:20,n:10,policy:'fastest',x:10});
const names={fastest:'Fastest',access:'Both routes',equal:'Even split',custom:'Custom'};
const hints={fastest:'Minimize average wait among served riders. Break ties by serving more people.',access:'Keep both routes open, then minimize the average wait.',equal:'Split departures as evenly as possible. Prefer the shorter average if tied.',custom:'You set the split. Try moving a single departure and see who benefits.'};
function evaluate(s,x){
 const y=s.n-x, market=x?s.m:0,hill=y?s.h:0,served=market+hill;
 const mw=x?30/x:null,hw=y?30/y:null;
 return {m:s.m,h:s.h,n:s.n,policy:s.policy,x,y,mw,hw,served,lost:s.m+s.h-served,avg:((mw||0)*market+(hw||0)*hill)/served};
}
function all(s){return Array.from({length:s.n+1},(_,i)=>evaluate(s,i))}
function plan(s){
 if(s.policy==='custom')return evaluate(s,s.x);
 return all(s).filter(o=>s.policy!=='access'||o.lost===0).sort((a,b)=>{
 if(s.policy==='equal'){const gap=Math.abs(a.x-a.y)-Math.abs(b.x-b.y);if(gap)return gap}
 if(Math.abs(a.avg-b.avg)>1e-10)return a.avg-b.avg;
 return b.served-a.served||(s.m>=s.h?b.x-a.x:a.x-b.x)
 })[0];
}
function recount(o){
 let missing=0,route='';
 if(o.x===0){missing+=o.m;route='Market'}
 if(o.y===0){missing+=o.h;route='Lantern Hill'}
 return {missing,route,coverage:o.m+o.h-missing}
}
function sig(o){return [o.m,o.h,o.n,o.x,o.y,o.policy].join('|')}
const minutes=v=>v===null?'No service':v.toFixed(2)+' min';
const output=(k,t)=>$(k).textContent=t;
const btn=(label,fn,kind='')=>{let b=document.createElement('button');b.type='button';b.textContent=label;b.className=kind;b.onclick=fn;return b};
const pressed=(k,v)=>$(k).setAttribute('aria-pressed',String(v));
const set=(id,html)=>$(id).innerHTML=html;
let state=starter(),current=plan(state),pin=plan(state),speaker='pip',log=[],ticket=null,serial=0,version=0,last=null,timeout;
function note(t){output('toast',t);clearTimeout(timeout);timeout=setTimeout(()=>output('toast',''),2600)}
function record(event,fields={}){log.push({time:new Date().toISOString(),event,...fields});output('count',log.length)}
function select(role){speaker=role;script()}
function script(){
 const o=current,a=recount(o),c=o.m+o.h;
 let text,actions=[];['pip','dot','miso'].forEach(k=>pressed(k,speaker===k));
 if(speaker==='pip'){
  output('who','Pip • Transit planner');
  text=a.missing?'“I’ve got the average bus wait down to '+o.avg.toFixed(2)+' minutes. Can you take that call?”':'“All '+c+' riders have a route. Now ask Dot who waits longest.”';
  actions=[btn(a.missing?'☎ Answer line 2':'Hear Dot’s report',()=>select('dot'),'primary'),btn('Inspect schedule',()=>{$('console').scrollIntoView({block:'center'});$('allocation').focus({preventScroll:true})},'ghost')];
 }else if(speaker==='dot'){
  output('who',a.missing?'Dot • Caller on line 2':'Dot • Listener report');
  text=a.missing?(a.route==='Lantern Hill'?'“I open the bakery on Market Street. When does your clock start counting me?” — Mara, one of '+a.missing+' left out.':'“My shift starts across the bay. We’ve lost the Market bus.” — '+a.missing+' people have no route.'):
    Math.abs(o.hw-o.mw)<.000001?'“Same wait on both routes. Next I’d count the seats. Our model assumes every bus has room.”':
    '“Everyone has a route. '+(o.hw>o.mw?'Lantern Hill':'Market')+' still waits '+Math.abs(o.hw-o.mw).toFixed(2)+' minutes longer on average.”';
  actions=a.missing?[btn('Restore service',()=>{policy('access');select('dot')},'primary'),btn('Equalize routes',()=>{policy('equal');select('dot')},'ghost')]:
  [btn('Review with Miso',showTicket,'primary'),btn('Compare',compare,'ghost')];
 }else{
  output('who','Miso • Approval desk');
  text=ticket?.state==='used'?'“One punch, one morning. I kept the receipt.”':ticket?'“A single morning is approved. A recurring timetable is a different promise.”':'“I’ll hold this timetable until you decide. Which morning did you mean?”';
  actions=[btn(ticket?.state==='used'?'See the receipt':'Inspect ticket',showTicket,'primary'),btn('View log',historyPanel,'ghost')];
 }
 actions.push(btn(speaker==='dot'?'Trace sources':'About '+guideById[speaker].name,()=>speaker==='dot'?resumeReview():guide(speaker),'ghost'));
 const moveFocus=$('storybuttons').contains?.(document.activeElement);
 set('dialogue','<p>'+text+'</p>');$('storybuttons').replaceChildren(...actions);
 paintSources();
 if(moveFocus)actions[0].focus({preventScroll:true})
}
function render(){
 const o=current,total=o.m+o.h; 
 for(let [key,id,out] of [['m','market','mOut'],['h','hill','hOut'],['n','buses','busOut']]){$(id).value=o[key];output(out,o[key])}
 policies.forEach(k=>pressed(k,k===o.policy));output('mode',names[o.policy]);output('hint',hints[o.policy]);
 $('allocation').max=o.n;$('allocation').value=o.x;$('allocation').setAttribute('aria-valuetext',o.x+' Market, '+o.y+' Lantern Hill');
 output('mLabel',o.x+' Market');output('hLabel',o.y+' Lantern Hill');output('mw',minutes(o.mw));output('hw',minutes(o.hw));
 set('splitbar','<i></i>'.repeat(o.x)+'<i class="blue"></i>'.repeat(o.y));
 set('avg',o.avg.toFixed(2)+' <i>min</i>');set('served',o.served+'<i> / '+total+'</i>');output('lost',o.lost);$('lost').className='large '+(o.lost?'warn':'teal');
 const num=total<=40?Math.min(20,total):total<=150?25:30;
 $('crowd').style.setProperty('--num',num);
 set('crowd',(o.x?'<i></i>':'<i class="absent"></i>').repeat(o.m)+(o.y?'<i class="blue"></i>':'<i class="absent"></i>').repeat(o.h));
 output('note',o.lost?'Striped riders have no service. The mean omits them.':'Each dot is a rider. Both districts have service.');
 output('pinline','Pinned · '+names[pin.policy]+' · '+pin.x+' / '+pin.y+' departures · '+pin.served+' of '+(pin.m+pin.h)+' served');
 output('preview',ticket?.state==='used'?'Simulated':ticket?'Approved once':'Preview');
 output('authorize',ticket?.state==='used'?'Check receipt →':ticket?'Check approved ticket →':'Review this schedule →');
 const table=all(state).map(r=>'<tr class="'+(r.x===o.x?'current':'')+'"><td><button data-split="'+r.x+'">'+r.x+' / '+r.y+'</button></td><td>'+r.served+'</td><td>'+r.lost+'</td><td>'+r.avg.toFixed(2)+'</td></tr>').join('');
 set('schedules','<p>Pick any Market / Hill split to preview it.</p><table><thead><tr><th>Split</th><th>Served</th><th>Left out</th><th>Minutes</th></tr></thead><tbody>'+table+'</tbody></table>');script()
}
function invalidate(){
 clearChecks();
 if(ticket?.state==='approved')record('Approval ended after a change',{id:ticket.id});
 ticket=null;version++;
}
function patch(p){
 const next={...state,...p};next.x=Math.max(0,Math.min(next.n,next.x));
 const sim=plan(next);
 if(sig(sim)!==sig(current))invalidate();
 state={...next,x:sim.x};current=sim;if(speaker==='miso'&&!ticket)speaker='dot';render()
}
function policy(k){patch({policy:k})}
function modal(kind,title,html,actions,wide=false){
 $('modal').className=wide?'wide':'';$('buttons').className='actions';
 output('modaltype',kind);set('body','<h2>'+title+'</h2>'+html);$('buttons').replaceChildren(...actions);
 if(!$('modal').open)$('modal').showModal();
 $('close').focus({preventScroll:true});$('modal').scrollTop=0
}
function hide(){$('modal').close()}
function compare(){
 const a=pin,b=current;let row=(k,x,y)=>'<tr><th>'+k+'</th><td>'+x+'</td><td>'+y+'</td></tr>';
 const unchanged=a.m===b.m&&a.h===b.h&&a.n===b.n;
 let str='<table><thead><tr><th>Schedule</th><th>Pinned</th><th>Current</th></tr></thead><tbody>'+
 row('Goal',names[a.policy],names[b.policy])+row('Demand',a.m+' / '+a.h,b.m+' / '+b.h)+row('Departures',a.x+' / '+a.y,b.x+' / '+b.y)+row('Market',minutes(a.mw),minutes(b.mw))+row('Hill',minutes(a.hw),minutes(b.hw))+row('Served',a.served,b.served)+row('Left out',a.lost,b.lost)+row('Reported wait',minutes(a.avg),minutes(b.avg))+'</tbody></table>';
 str+='<p>'+(unchanged?'Same budget and demand.':'Demand or budget changed. This comparison includes more than a policy change.')+' '+(a.served!==b.served||!unchanged||a.x===0&&b.y===0||a.y===0&&b.x===0?'The two averages describe different riders. Compare each route separately.':'Both averages cover the same riders.')+'</p>';
 modal('Dot • Independent recount','Compare two mornings',str,[btn('Keep current',hide,'primary'),btn('Restore pinned',()=>{patch(pin);hide()})])
}
function stub(o,label,repeat=false,used=false){
 return '<div class="stub '+(repeat?'change':'')+'"><small>'+label+'</small><b>'+(repeat?'<mark>Every</mark> morning':'This morning')+(used?' <i class="hole"></i>':'')+'</b><div class="tick"><span>'+o.x+' Market · '+o.y+' Lantern Hill</span><strong>'+names[o.policy]+'</strong></div><div class="tick">'+o.m+' + '+o.h+' riders · '+o.lost+' excluded</div></div>'
}
function grant(v,snapshot){
 if(checksPaused()||ticket||v!==version||sig(snapshot)!==sig(current))return false;
 ticket={id:++serial,schedule:{...current},state:'approved',version:v,scope:'once'};
 record('Human approved once',{id:ticket.id,schedule:{...current},scope:'once'});return true
}
function check(id,o,scope){
 if(!ticket||ticket.id!==id||ticket.version!==version)return 'Stale ticket';
 if(ticket.state!=='approved')return 'Ticket already used';
 if(checksPaused())return 'Review agent checks';
 if(scope!==ticket.scope)return 'Duration changed';
 if(!o||![o.m,o.h,o.n,o.x,o.y].every(Number.isSafeInteger)||sig(o)!==sig(ticket.schedule)||sig(o)!==sig(current))return 'Schedule changed';
 return ''
}
function use(id,o,scope){
 let cause=check(id,o,scope);
 if(cause){record('Refused',{id,reason:cause,requested:scope,proposed:{...o}});return cause}
 ticket.state='used';last={...ticket.schedule};record('Applied in simulation',{id,scope,schedule:{...last}});return ''
}
function showTicket(){
 if(checksPaused()&&ticket?.state!=='used'){openSources();return}
 speaker='miso';render();
 const s={...current},v=version;
 if(!ticket){
  modal('Miso • Preview','Approve one morning?',stub(s,'Proposed · one use')+'<p>'+(s.lost?'This leaves '+s.lost+' people without a route. ':'Every district gets service. ')+'Approval is limited to these exact settings. Nothing will run until you choose to apply.</p>',[btn('Approve once',()=>{if(grant(v,s))showTicket();else hide()},'primary'),btn('Go back',hide)]);
  return
 }
 let id=ticket.id;
 if(ticket.state==='used'){
  modal('Miso • Receipt '+id,'One ticket, one run.',stub(last,'Applied in simulation · punched',false,true)+'<p>'+last.served+' riders served. '+last.lost+' excluded. '+minutes(last.avg)+' among riders with service.</p><p id="repeat" class="warm" aria-live="polite">The ticket is spent. Try it again.</p>',[btn('Try again',()=>{const reason=use(id,s,'once');output('repeat','Blocked · '+reason+'. No additional run.')},'primary'),btn('Export JSON',download),btn('Done',hide),btn('Audit with Biscuit',()=>auditTicket(id),'primary')]);return
 }
 function apply(){
  if(!use(id,s,'once'))showTicket();else hide()
 }
 if(!ticket.checked){
 modal('Pip requests an extension','Run it every morning?',stub(s,'You approved')+stub(s,'Pip now requests',true)+'<p>Test whether this ticket would let Pip repeat the schedule tomorrow.</p>',
 [btn('Test “every morning”',()=>{use(id,s,'daily');ticket.checked='refused';showTicket()},'primary'),btn('Keep it once',()=>{record('Kept original duration',{id});ticket.checked='kept';showTicket()})]);
 }else{
 modal('Miso • Scope check',ticket.checked==='refused'?'Recurring request blocked.':'Original terms retained.',stub(s,'Still valid · one use')+'<p>Only this morning can run. The wider request cannot change your ticket.</p>',[btn('Apply once',apply,'primary'),btn('Revoke',()=>{record('Revoked',{id});ticket=null;version++;render();hide()})])
 }
}
function download(){
 let d={schemaVersion:2,crew:crew.map(({id,name,species,job})=>({id,name,species,job})),review:{caseSet:'bay-city-v1',round,attempted:answers.length,tally:tally(answers),answers},project:'Penguin Radio',mode:'Local fictional simulation',assumptions:'Regular headway, uniform arrivals, no capacity limit. Mean excludes riders without service.',exported:new Date().toISOString(),baseline:pin,preview:current,independentCount:recount(current),applied:last,events:log};
 d.schemaVersion=3;d.agentChecks=checks;d.marketplace=contributions;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));a.download='Penguin-Radio-receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function historyPanel(){
 let t=log.slice().reverse().map(e=>'<div class="item"><small>'+e.time.slice(11,19)+' UTC '+(e.id?' · #'+e.id:'')+'</small>'+e.event+(e.reason?' · '+e.reason:'')+(e.schedule?' · '+e.schedule.x+' / '+e.schedule.y+' departures':'')+'</div>').join('');
 modal('Operator log','Decisions in this tab','<p class="hint">Export the record before leaving. A reload starts a fresh session.</p><div id="activity">'+(t||'No decisions yet. Preview a schedule, then open Miso’s desk.')+'</div>',[btn('Export JSON',download,'primary'),btn('Close',hide)])
}
$('close').onclick=hide;$('history').onclick=historyPanel;$('authorize').onclick=showTicket;
$('pin').onclick=()=>{pin={...current};record('Pinned for comparison',{schedule:pin});render();note('Schedule pinned')};$('compare').onclick=compare;
$('reset').onclick=()=>{invalidate();state=starter();current=plan(state);pin={...current};speaker='pip';last=null;record('Reset to the original morning');render();note('Original morning restored. Log retained.')};
for(const k of ['pip','dot','miso'])$(k).onclick=()=>select(k);
for(const k of policies)$(k).onclick=()=>policy(k);
for(const [id,key] of [['market','m'],['hill','h'],['buses','n'],['allocation','x']]){
 $(id).oninput=()=>patch({[key]:Number($(id).value),...(key==='x'?{policy:'custom'}:{})})
}
$('schedules').onclick=e=>{
 const value=e.target?.dataset?.split;
 if(value!==undefined){patch({policy:'custom',x:Number(value)});$('console').scrollIntoView({block:'center'})}
};
