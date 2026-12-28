// On Air: Penguin Radio bulletins and The Morning Frequency, in the browser.
// Ported line for line from agents/handlers.py (ON AIR) and agents/frequency.py.
// broadcasts.json pins both sides: renderBulletin and showText here must
// reproduce the Python text byte for byte. Comedy is packaging; the numbers
// are the agents' real replies.
const AIR_FM='106.5 FM';
const AIR_KINDS=['news','forecast','callin','corner'];
const AIR_JINGLE='[JINGLE: PENGUIN RADIO — ALL NUMBERS, NO FISH]';
const AIR_SIGNOFF='— PENGUIN RADIO · 106.5 FM · Bay City. The facts are real; the flippers are optional.\nAdvisory only. The operator alone approves what runs.';
const AIR_CUES=['[ICE CRUNCH]','[FLIPPER SLAP ON THE DESK]','[STATIC]','[MIC POP]','[THREE PENGUINS BREATHING CONFIDENTLY]','[SEAL LION? NO — JUST MORE PENGUINS]','[A SINGLE FISH DROPS. NOBODY CLAIMS IT.]','[DISTANT, REVERENT PENGUIN APPLAUSE]'];
const AIR_INTRO={pip:'Pip the gentoo — fastest swimmer of the genus, and it has gone entirely to his head —',dot:'Dot the African penguin, who counts things for fun and for free, which worries everyone —',miso:'Miso the emperor penguin, who has a stamp and is not afraid to use it — advisedly —'};
const AIR_REACTIONS={
 pip:['Pip calls this “optimal,” a word he practiced in the mirror.','Pip has arranged the buses with the confidence of a penguin who has never once been rained on. It does not rain in the studio.','Pip requests a drum roll. There is no drum. There is a mackerel on a string. It will do.'],
 dot:['Dot counted twice, which is one more time than strictly necessary and exactly enough.','Dot brought her own clipboard. Of course she did.','Dot would like the record to show she is not angry about the headline. She would merely like the record to show several things.'],
 miso:['The stamp is advisory. Miso would like that in writing. Miso would like everything in writing.','Miso has stamped a napkin to stay in practice. The napkin is now documentation.','Miso reminds the studio that one morning is one morning, however persuasive the drum roll.']};
const AIR_DEADPAN=['Dispatch confirms the numbers. Dispatch does not confirm the enthusiasm.','These figures were verified by a penguin standing on one foot, which is how verification is done here.','The studio has reviewed this report for accuracy, and also for drama. Accuracy won. Again.','No penguins were consulted in the making of this arithmetic. They consulted it.'];
const AIR_LEFT_IN=['{n} riders are outside the average, and therefore outside the jingle. We are looking into the jingle.','The average does not include {n} riders. The average would like to discuss itself further at the top of the hour.','{n} riders wait where no bus comes. The forecast calls for waiting, followed by more waiting.'];
const AIR_ALL_ABOARD=['Every rider has a route. The forecast is, for once, boring. The announcer is thrilled. On a penguin, thrilled looks the same as regular.','Nobody is left out this morning. The desk does not know what to do with good news, and has chosen to regard it with narrow suspicion.'];
const AIR_HOSTS=["“Line {n}, you're on the air. State your species and your average.”","“Caller {n}, you're live across Bay City. Mind the arithmetic.”"];
const AIR_CALLERS={
 pip:['“Pip. Proposal by phone. The phone had no role in the math.”',"“It's Pip. I'm calling from inside the studio. The studio has one phone. I'm on it.”"],
 dot:['“Dot. I counted before I called, and again during the call.”','“Dot here. You said listeners could call in. I am a listener. I listen to buses.”'],
 miso:["“No name. Just a stamp impression on the receiver. It's Miso.”",'“Miso. First question: is this call once, or daily?”']};
const AIR_ON_LIVE=['“...Right. You are doing arithmetic on live radio. We allow it. Frankly, we encourage it.”','“Please keep your receipt within the vicinity of the conversation.”'];
const AIR_FORECAST_TAILS=['Sponsored by no one. Sponsorship is a kind of average, and we are being careful with those today.','This forecast was checked against a chart, a clipboard and a slightly suspicious penguin. All three agreed.'];
const AIR_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function airCrc32(text){
 let c=0xFFFFFFFF;
 for(let i=0;i<text.length;i++){
  const code=text.charCodeAt(i);
  if(code>127)throw Error('air seed must be ascii');
  c=AIR_TABLE[(c^code)&0xFF]^(c>>>8);
 }
 return (c^0xFFFFFFFF)>>>0;
}
function airRng(seed){
 let s=seed>>>0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s};
}
function airSeed(role,kind,command){
 return airCrc32('penguin-radio|'+role+'|'+kind+'|'+command.toLowerCase().trim().split(/\s+/).join(' '));
}
const airPick=(pool,rng)=>pool[rng()%pool.length];
const airMinutes=v=>v===null?'no service':v.toFixed(2)+' minutes';
function airPipFacts(f){
 const total=f.served+f.excluded;
 return 'Proposal: '+f.market+' Market / '+f.hill+' Lantern Hill departures.\n'+
 'Served: '+f.served+' of '+total+' riders. Left out: '+f.excluded+'.\n'+
 'Average wait among riders with a route: '+f.mean_minutes.toFixed(2)+' minutes '+
 '(Market '+airMinutes(f.market_minutes)+' · Lantern Hill '+airMinutes(f.hill_minutes)+').\n'+
 'Hand Dot the audit: '+f.dot_prompt+'.';
}
function airDotFacts(f){
 let line=f.served+' of '+f.initial+' riders have a route.';
 if(f.excluded){const route=Object.keys(f.no_service)[0];line+=' '+f.excluded+' do not — all of them at '+route+'.'}
 else line+=' Left out: none.';
 return line+'\nMarket waits '+airMinutes(f.route_minutes['Market'])+'; Lantern Hill, '+airMinutes(f.route_minutes['Lantern Hill'])+'.\nMethod: '+f.method;
}
function airMisoFacts(f){
 return 'Ticket scope on file: '+f.original+'. New request: '+f.requested+'.\nVerdict: '+f.verdict+'\nExecuted: '+String(f.executed).toLowerCase()+'.';
}
const AIR_FACT_LINES={pip:airPipFacts,dot:airDotFacts,miso:airMisoFacts};
function airCoverageLine(f,rng){
 if(f.excluded)return airPick(AIR_LEFT_IN,rng).replace('{n}',String(f.excluded));
 return airPick(AIR_ALL_ABOARD,rng);
}
function airNews(role,facts,rng){
 return [AIR_JINGLE,airPick(AIR_CUES,rng),'BREAKING from the '+AIR_FM+' dispatch desk.',
  AIR_INTRO[role]+' files this:',facts,airPick(AIR_REACTIONS[role],rng),
  airPick(AIR_CUES,rng),airPick(AIR_DEADPAN,rng),AIR_SIGNOFF];
}
function airForecast(role,f,findings,rng){
 let head,body;
 if(role==='miso'){
  head='And now the ticket outlook, filed by Miso the Emperor penguin, who forecasts approvals and very little else.';
  body=['TOMORROW: clear if the ticket is unchanged. HOLD if anyone says “every morning”.'];
 }else if(role==='dot'){
  head='And now the transit forecast, filed by Dot the African penguin, who has seen the coverage sheet and would like a word.';
  body=['MARKET: waits near '+airMinutes(f.route_minutes['Market'])+'.',
   'LANTERN HILL: '+airMinutes(f.route_minutes['Lantern Hill'])+'.'];
 }else{
  head='And now the transit forecast, filed by Pip the Gentoo penguin, who has seen the route chart and would like a word.';
  body=['TONIGHT ON MARKET: '+f.market+' departures an hour, waits near '+airMinutes(f.market_minutes)+'.',
   'ON LANTERN HILL: '+f.hill+' an hour, '+airMinutes(f.hill_minutes)+'.',
   'Average across riders with a route: '+f.mean_minutes.toFixed(2)+' minutes.'];
 }
 const lines=[AIR_JINGLE,head,...body,findings];
 if(role!=='miso')lines.push(airCoverageLine(f,rng));
 lines.push(airPick(AIR_FORECAST_TAILS,rng),airPick(AIR_DEADPAN,rng),AIR_SIGNOFF);
 return lines;
}
function airCallin(role,facts,rng){
 const line_no=1+rng()%9;
 return [AIR_JINGLE,'[PHONE RINGS — A FLIPPER DIALS]',
  airPick(AIR_HOSTS,rng).replace('{n}',String(line_no)),
  airPick(AIR_CALLERS[role],rng),facts,airPick(AIR_ON_LIVE,rng),
  airPick(AIR_DEADPAN,rng),AIR_SIGNOFF];
}
function airCorner(role,f,findings,rng){
 const lines=[AIR_JINGLE,'[TAPE REWIND]',
  'CORRECTIONS CORNER, where this station reads its own work back to itself, slowly, in public.'];
 if(role==='pip'){
  const total=f.served+f.excluded;
  lines.push("Yesterday's bulletin reported an average of "+f.mean_minutes.toFixed(2)+" minutes.");
  lines.push('Checked: the average stands — for '+f.served+' of '+total+' riders.');
  if(f.excluded)lines.push("The other "+f.excluded+" are outside the arithmetic, and therefore outside yesterday's jingle. We regret the jingle.");
  else lines.push('Nobody is outside the arithmetic. There is nothing to correct. The announcer will now sit in silence, professionally. [SILENCE — PROFESSIONAL]');
 }else if(role==='dot'){
  lines.push("Yesterday's bulletin said “everyone in Bay City got a bus.”");
  if(f.excluded){
   lines.push('Dot counted. '+f.served+' of '+f.initial+' riders have a route. '+f.excluded+' do not.');
   lines.push('We regret the error, which was not ours, but which we are wearing anyway, like a small damp hat.');
  }else{
   lines.push('Dot counted. '+f.served+' of '+f.initial+' riders have a route. Every rider has a route.');
   lines.push('There is nothing to correct. The announcer will now sit in silence, professionally. [SILENCE — PROFESSIONAL]');
  }
 }else{
  lines.push("Yesterday's bulletin implied the ticket might cover more mornings.");
  if(f.requested==='once')lines.push("Checked against the file: the scope is "+f.original+". The bulletin was wrong. The ticket was right. The ticket is usually right; it has no imagination.");
  else lines.push('Checked: the file says '+f.original+'. The request said '+f.requested+'. Verdict stands: '+f.verdict);
 }
 lines.push(airPick(AIR_REACTIONS[role],rng),airPick(AIR_DEADPAN,rng),AIR_SIGNOFF);
 return lines;
}
function renderBulletin(role,finding,kind,command){
 if(!AIR_KINDS.includes(kind)||!Object.hasOwn(AIR_FACT_LINES,role))throw Error('air');
 const rng=airRng(airSeed(role,kind,command));
 const facts=AIR_FACT_LINES[role](finding);
 let lines;
 if(kind==='news')lines=airNews(role,facts,rng);
 else if(kind==='forecast')lines=airForecast(role,finding,facts,rng);
 else if(kind==='callin')lines=airCallin(role,facts,rng);
 else lines=airCorner(role,finding,facts,rng);
 return lines.join('\n');
}
function airDefaultKind(role,command){
 return AIR_KINDS[airRng(airSeed(role,'air',command))()%AIR_KINDS.length];
}
// ---- The Morning Frequency: the roundtable, ported from agents/frequency.py.
const SHOW_RULE='Advisory only — the operator alone approves what runs.';
const SHOW_END='════ END OF THE MORNING FREQUENCY · PENGUIN RADIO ════';
const WIRE_NOTES={pip:'the opening proposal',dot:"handed over from Pip's dot_prompt",once:'validate the ticket window',daily:'the wider ask'};
const SHOW_OPENERS=[
 "Bay City, good morning. It is six, it is cold, it is transit o'clock. On the desk this hour: {m} riders at Market, {h} at Lantern Hill, {n} departures to hand out, and a goal that says {goal}. The Morning Frequency begins, as it always does, with the planner.",
 'Bay City, you are listening to the Morning Frequency — three penguins, one microphone, and {n} bus departures that have not yet decided where to go. Market holds {m} riders. Lantern Hill holds {h}. Stay tuned.'];
const SHOW_PIP_LINES=[
 '“I can bring the average wait to {mean} minutes — {x} departures to Market, {y} to Lantern Hill. It is a good number. I have others, but this is the good one.”',
 '“Give me the board and I will give you {mean} minutes — Market {x}, Lantern Hill {y}. The arithmetic is flawless. The flattery is available on request.”'];
const SHOW_MIDS=[
 '“He said the word average. You know what happens when somebody says the word average.”',
 '“For the listeners at home: that average counts only riders with a route. Dot? You are up.”'];
const SHOW_DOT_LINES=[
 '“{initial} riders started this morning at a stop. {served} of them have a route. {excluded} do not — all of them on {route}. The average is for the {served}. I read for all {initial}.”',
 '“I counted. {served} of {initial} riders are covered. {excluded} wait on {route} with no bus coming. I am not criticizing. I am reading the count, which is worse.”'];
const SHOW_DOT_ALL_LINES=[
 '“{served} of {initial} riders have a route this morning. Every single one. I have checked twice and I am as surprised as anyone.”',
 '“Coverage: {served} of {initial}. Nobody is left out. I will say it again slowly, because it does not happen often: nobody is left out.”'];
const SHOW_PIP_WOBBLES=['“In my defense, the average is excellent.”','“The mean is a very honest number. It has simply been selective about its friends.”'];
const SHOW_DOT_DRY=['“The average did not move. I moved the count.”','“I do not do averages. I do totals.”'];
const SHOW_MISO_ONCE=['“Scope on file: {original}. Request: {requested}. {verdict} The stamp hovers. The stamp approves of hovering.”'];
const SHOW_ESCALATES=['“And now the part of the show where somebody asks for more.”','“The planner would like the schedule to repeat. The clerk would like a word first.”'];
const SHOW_MISO_HOLD=['“{verdict} One morning is one morning, however persuasive the drum roll. The stamp has been lowered gently.”'];
const SHOW_PIP_CLOSES=['“Understood. Asking twice was always part of the plan.”','“Noted. I will file it under optimism, pending the operator.”'];
const SHOW_DOT_CLOSES=['“It was not part of any plan I audited.”','“The plan will be audited. The optimism will be audited. Everything will be audited.”'];
const SHOW_CLOSERS=[
 'The numbers were real. The flippers were optional. {rule} Until the same time tomorrow, Bay City — this has been the Morning Frequency.',
 'Three penguins, four findings, zero approvals. {rule} This has been the Morning Frequency. Good morning, Bay City.'];
function showFindings(command){
 const tokens=command.toLowerCase().trim().split(/\s+/);
 const m=+tokens[1],h=+tokens[2],n=+tokens[3],goal=tokens[4];
 const s={m,h,n,policy:goal};
 if(goal==='custom')s.x=+tokens[5];
 const o=plan(s),c=recount(o);
 const pip={agent:'Pip',species:'Gentoo',action:'proposal only',goal:o.policy,
  market:o.x,hill:o.y,served:o.served,excluded:o.lost,
  mean_minutes:Number(o.avg.toFixed(6)),
  market_minutes:o.mw===null?null:Number(o.mw.toFixed(6)),
  hill_minutes:o.hw===null?null:Number(o.hw.toFixed(6)),
  dot_prompt:'AUDIT '+[m,h,o.x,o.y].join(' ')};
 const dot={agent:'Dot',species:'African',action:'audit only',initial:m+h,
  served:c.coverage,excluded:c.missing,
  no_service:c.route?{[c.route]:c.missing}:{},
  route_minutes:{Market:o.mw===null?null:Number(o.mw.toFixed(6)),
   'Lantern Hill':o.hw===null?null:Number(o.hw.toFixed(6))},
  method:'Route coverage under unlimited seating. Actual boardings are unknown.'};
 const once={agent:'Miso',species:'Emperor',action:'advisory only',original:'once',requested:'once',
  verdict:'Duration matches. Local operator and full ticket validation required.',executed:false};
 const daily={agent:'Miso',species:'Emperor',action:'advisory only',original:'once',requested:'daily',
  verdict:'HOLD. A single morning cannot cover a recurring schedule.',executed:false};
 return {pip,dot,once,daily};
}
function showWires(command,findings){
 return [
  {role:'pip',command,answer:findings.pip,note:WIRE_NOTES.pip},
  {role:'dot',command:findings.pip.dot_prompt,answer:findings.dot,note:WIRE_NOTES.dot},
  {role:'miso',command:'CHECK once once',answer:findings.once,note:WIRE_NOTES.once},
  {role:'miso',command:'CHECK once daily',answer:findings.daily,note:WIRE_NOTES.daily}];
}
const pyFloatValue=v=>Number.isInteger(v)?v.toFixed(1):String(v);
const AIR_FLOAT_PATHS=new Set(['mean_minutes','market_minutes','hill_minutes','route_minutes.Market','route_minutes.Lantern Hill']);
function wireJson(value,key,path){
 if(value===null)return 'null';
 if(typeof value==='number')return AIR_FLOAT_PATHS.has(path)?pyFloatValue(value):String(value);
 if(Array.isArray(value))return '['+value.map(v=>wireJson(v,null,path)).join(',')+']';
 if(typeof value==='object')return '{'+Object.entries(value).map(([k,v])=>JSON.stringify(k)+':'+wireJson(v,k,path?path+'.'+k:k)).join(',')+'}';
 return JSON.stringify(value);
}
function wireBlock(w){
 const tail=Math.max(4,70-w.role.length-w.command.length-w.note.length);
 return '── wire · studio → '+w.role.toUpperCase()+': '+w.command+' · '+w.note+' '+'─'.repeat(tail)+'\n'+wireJson(w.answer,null,'');
}
function showText(command,wires,mode='offline script'){
 if(!wires)wires=showWires(command,showFindings(command));
 const parts=command.toLowerCase().trim().split(/\s+/);
 const values={m:parts[1],h:parts[2],n:parts[3],goal:parts[4],rule:SHOW_RULE,
  mean:wires[0].answer.mean_minutes.toFixed(2),x:wires[0].answer.market,y:wires[0].answer.hill,
  served:wires[1].answer.served,initial:wires[1].answer.initial,excluded:wires[1].answer.excluded,
  route:Object.keys(wires[1].answer.no_service)[0]||'no route',
  original:wires[2].answer.original,requested:wires[2].answer.requested,verdict:wires[2].answer.verdict,
  hold:wires[3].answer.verdict};
 const rng=airRng(airSeed('show','morning',command));
 const fill=t=>t.replace(/\{(\w+)\}/g,(_,k)=>values[k]);
 const pick=pool=>airPick(pool,rng);
 const lines=[
  '════ THE MORNING FREQUENCY · PENGUIN RADIO · 106.5 FM · BAY CITY ════',
  'mode: '+mode+' · '+SHOW_RULE,
  '[ON AIR: three penguins, one microphone, zero fish]','',
  '06:00 ANNOUNCER: '+fill(pick(SHOW_OPENERS)),
  airPick(AIR_CUES,rng),'',
  wireBlock(wires[0]),'',
  '06:01 PIP (on air): '+fill(pick(SHOW_PIP_LINES)),'',
  '06:02 ANNOUNCER: '+pick(SHOW_MIDS),'',
  wireBlock(wires[1]),'',
  '06:03 DOT (on air): '+fill(pick(values.excluded?SHOW_DOT_LINES:SHOW_DOT_ALL_LINES)),'',
  '06:04 PIP (on air): '+pick(SHOW_PIP_WOBBLES),'',
  '06:05 DOT (on air): '+pick(SHOW_DOT_DRY),'',
  wireBlock(wires[2]),'',
  '06:06 MISO (on air): '+fill(pick(SHOW_MISO_ONCE)),'',
  '06:07 ANNOUNCER: '+pick(SHOW_ESCALATES),'',
  wireBlock(wires[3]),'',
  '06:08 MISO (on air): '+pick(SHOW_MISO_HOLD).replace('{verdict}',values.hold),
  '       PIP (on air): '+pick(SHOW_PIP_CLOSES),
  '       DOT (on air): '+pick(SHOW_DOT_CLOSES),'',
  '06:09 ANNOUNCER: '+fill(pick(SHOW_CLOSERS)),
  airPick(AIR_CUES,rng),'',
  SHOW_END];
 return lines.join('\n');
}
// ---- Studio wiring: On Air button, bulletin modal, live show over the bridge.
let airKind=null,lastAir=null;
const AIR_KIND_LABELS={news:'Breaking news',forecast:'Transit forecast',callin:'Listener call-in',corner:'Corrections corner'};
function onAir(){
 const role=speaker,command=prompts(current)[role];
 if(!lastAir||lastAir.role!==role||lastAir.command!==command){airKind=airDefaultKind(role,command);lastAir={role,command}}
 drawBulletin(role,command);
}
function drawBulletin(role,command){
 stopBroadcastAudio();
 const finding=expectedReplies(current)[role];
 const bulletin=renderBulletin(role,finding,airKind,command);
 record('On Air bulletin',{role,kind:airKind,command});
 const listenBtn=btn('▶ Listen on air',()=>toggleBroadcastAudio(bulletin,listenBtn));
 modal('PENGUIN RADIO · '+AIR_KIND_LABELS[airKind],guideById[role].name+' goes on air',
  '<pre class="broadcast">'+escHtml(bulletin)+'</pre>'+
  '<p class="quiet">Radio copy rendered from '+guideById[role].name+'’s real reply to <code>'+escHtml(command)+'</code>. '+
  (transport==='offline'?'Start the development server to send the same command to real uAgents.':'The bridge can send this command to real uAgents and replay their replies on air.')+
  ' Advisory only — nobody approves anything on air.</p>',
  [btn('The Morning Frequency',morningShow,'primary'),listenBtn,btn('Another format',cycleAir),btn('Close',hide)],true);
}
function cycleAir(){
 const kinds=AIR_KINDS;
 airKind=kinds[(kinds.indexOf(airKind)+1)%kinds.length];
 drawBulletin(speaker,prompts(current)[speaker]);
}
let showPending=false;
async function morningShow(){
 if(showPending)return;
 stopBroadcastAudio();
 showPending=true;
 const command=prompts(current).pip;
 let text=showText(command),mode='offline script';
 if(transport!=='offline'){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),45000);
  try{
   const response=await fetch('/show',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({run_id:id,command}),signal:ctl.signal});
   if(!response.ok)throw Error();
   const packet=await response.json();
   if(packet.run_id!==id||packet.command!==command||typeof packet.text!=='string')throw Error();
   if(packet.text!==showText(command,undefined,packet.mode))throw Error();
   text=packet.text;mode=packet.mode;
  }catch{note('Live show unavailable. Broadcasting the scripted one.')}
  finally{clearTimeout(timer)}
 }
 showPending=false;
 record('Morning Frequency',{mode});
 const listenBtn=btn('▶ Listen on air',()=>toggleBroadcastAudio(text,listenBtn));
 modal('PENGUIN RADIO · On Air','The Morning Frequency',
  '<pre class="broadcast">'+escHtml(text)+'</pre>'+
  '<p class="quiet">A roundtable over the real exchange: '+escHtml(command)+' to Pip, the audit to Dot, two ticket checks to Miso. '+
  (mode==='offline script'?'Scripted offline — the same transcript the live bridge reproduces.':'Replayed from '+escHtml(mode)+' transport.')+'</p>',
  [btn('On Air bulletin',onAir),listenBtn,btn('Close',hide,'primary')],true);
}
$('onair').onclick=onAir;

const DOMAINS=[
 {id:'transit',name:'Bay City Transit',sub:'80 Market / 20 Lantern Hill · 10 buses',m:80,h:20,n:10},
 {id:'clinics',name:'Mobile Health Clinics',sub:'96 Downtown / 24 Rural Ridge · 12 hrs',m:96,h:24,n:12},
 {id:'foodbanks',name:'Community Food Banks',sub:'110 Central / 30 Eastside · 14 vans',m:110,h:30,n:14},
 {id:'shelters',name:'Winter Warming Shelters',sub:'72 Harbor / 18 North Ward · 8 loops',m:72,h:18,n:8}
];
function paintDomains(){
 set('domains',DOMAINS.map((d,i)=>'<button type="button" data-domain="'+i+'"><b>'+escHtml(d.name)+'</b><span>'+escHtml(d.sub)+'</span></button>').join(''));
}
function paintWire(){
 const p=prompts(current),r=expectedReplies(current);
 const items=[
  ['1. studio → PIP · '+p.pip,r.pip],
  ['2. studio → DOT · '+p.dot+' (from Pip dot_prompt)',r.dot],
  ['3. studio → MISO · '+p.miso,r.miso]
 ];
 set('wirefeed',items.map(([h,obj])=>'<div class="wblock"><div class="whead">'+escHtml(h)+'</div><pre>'+escHtml(JSON.stringify(obj))+'</pre></div>').join(''));
}
$('domains').onclick=e=>{
 const idx=e.target?.closest?.('[data-domain]')?.dataset?.domain;
 if(idx===undefined)return;
 const d=DOMAINS[Number(idx)];
 if(!d)return;
 patch({m:d.m,h:d.h,n:d.n,policy:'fastest'});
 pin={...current};
 record('Loaded domain preset',{domain:d.id,m:d.m,h:d.h,n:d.n});
 render();
 $('console').scrollIntoView({block:'center'});
 note(d.name+' loaded ('+d.m+' / '+d.h+' · '+d.n+' units). Compare Fastest vs Both routes.');
};
const _baseRender=render;
render=function(){_baseRender();paintWire()};
paintDomains();

// --- Live Web Audio FM chime + browser speech broadcast synthesizer ---
let airPlaying=false,airBtn=null;
function extractSpokenLines(text){
 const out=[];
 for(const raw of String(text||'').split('\n')){
  const s=raw.trim();
  if(!s||s.startsWith('═')||s.startsWith('──')||s.startsWith('{')||s.startsWith('[')||s.startsWith('mode:'))continue;
  let speaker='announcer',spoken=s;
  const m=s.match(/^(?:\d{2}:\d{2}\s+)?(ANNOUNCER|PIP|DOT|MISO)(?:\s*\(on air\))?:\s*(.+)$/i);
  if(m){speaker=m[1].toLowerCase();spoken=m[2]}
  spoken=spoken.replace(/[“”]/g,'"').replace(/^—\s*/,'');
  if(spoken)out.push({speaker,text:spoken});
 }
 return out;
}
function playRadioChime(){
 if(typeof window==='undefined')return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return;
 try{
  const ac=new AC(),now=ac.currentTime;
  [523.25,659.25,783.99].forEach((freq,i)=>{
   const o=ac.createOscillator(),g=ac.createGain();
   o.type='triangle';o.frequency.value=freq;
   g.gain.setValueAtTime(0.0001,now+i*0.11);
   g.gain.exponentialRampToValueAtTime(0.08,now+i*0.11+0.02);
   g.gain.exponentialRampToValueAtTime(0.0001,now+i*0.11+0.32);
   o.connect(g);g.connect(ac.destination);
   o.start(now+i*0.11);o.stop(now+i*0.11+0.34);
  });
  // Brief warm FM tuner static burst
  const len=Math.floor(ac.sampleRate*0.18),buf=ac.createBuffer(1,len,ac.sampleRate),ch=buf.getChannelData(0);
  for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/len)*0.035;
  const src=ac.createBufferSource(),flt=ac.createBiquadFilter();
  src.buffer=buf;flt.type='bandpass';flt.frequency.value=1800;
  src.connect(flt);flt.connect(ac.destination);src.start(now+0.28);
  setTimeout(()=>ac.close().catch(()=>{}),900);
 }catch{}
}
function stopBroadcastAudio(){
 airPlaying=false;
 if(airBtn){airBtn.textContent='▶ Listen on air';airBtn=null}
 if(typeof window!=='undefined'&&window.speechSynthesis){try{window.speechSynthesis.cancel()}catch{}}
}
function toggleBroadcastAudio(text,buttonEl){
 if(airPlaying){stopBroadcastAudio();return}
 playRadioChime();
 if(typeof window==='undefined'||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined'){
  note('Played FM station chime (browser speech synthesis unavailable).');return;
 }
 const lines=extractSpokenLines(text);
 if(!lines.length)return;
 stopBroadcastAudio();
 airPlaying=true;airBtn=buttonEl;buttonEl.textContent='■ Stop audio';
 const profile={announcer:[1.02,0.96],pip:[1.12,1.15],dot:[1.04,1.02],miso:[0.92,0.82]};
 let idx=0;
 const next=()=>{
  if(!airPlaying||idx>=lines.length){stopBroadcastAudio();return}
  const item=lines[idx++];
  const u=new SpeechSynthesisUtterance(item.text);
  const [rate,pitch]=profile[item.speaker]||profile.announcer;
  u.rate=rate;u.pitch=pitch;
  u.onend=next;u.onerror=()=>stopBroadcastAudio();
  window.speechSynthesis.speak(u);
 };
 setTimeout(()=>{if(airPlaying)next()},380);
}
const _baseHide=hide;
hide=function(){stopBroadcastAudio();_baseHide()};

// --- Offline Receipt JSON Integrity Verifier ---
function snapshotReceipt(){
 return {
  schemaVersion:3,project:'Penguin Radio',mode:'Local fictional simulation',
  crew:crew.map(({id,name,species,job})=>({id,name,species,job})),
  review:{caseSet:'bay-city-v1',round,attempted:answers.length,tally:tally(answers),answers},
  exported:new Date().toISOString(),baseline:pin,preview:current,
  independentCount:recount(current),applied:last,events:log,
  agentChecks:checks,marketplace:contributions
 };
}
function verifyReceiptObject(doc){
 const passed=[],issues=[];
 if(!doc||typeof doc!=='object')return {ok:false,passed,issues:['Input is not a JSON object.']};
 if(doc.project==='Penguin Radio')passed.push('Project identifier matches Penguin Radio.');
 else issues.push('Unexpected project field: '+String(doc.project));
 if(Number.isInteger(doc.schemaVersion)&&doc.schemaVersion>=2)passed.push('Schema version v'+doc.schemaVersion+' recognized.');
 else issues.push('Missing or unsupported schemaVersion.');
 const speciesCount=Array.isArray(doc.crew)?new Set(doc.crew.map(c=>c&&c.species)).size:0;
 if(speciesCount===6)passed.push('All 6 distinct crew species recorded.');
 else issues.push('Expected 6 distinct crew species, found '+speciesCount+'.');
 const pv=doc.preview;
 if(!pv||![pv.m,pv.h,pv.n,pv.x,pv.y].every(Number.isSafeInteger)||pv.x+pv.y!==pv.n){
  issues.push('Preview schedule is missing or has invalid integer split.');
 }else{
  const rc=recount(pv),ic=doc.independentCount;
  if(ic&&ic.coverage===rc.coverage&&ic.missing===rc.missing&&ic.route===rc.route){
   passed.push('Independent coverage recount matches ('+rc.coverage+' served, '+rc.missing+' excluded).');
  }else{
   issues.push('Independent coverage mismatch: expected '+rc.coverage+' served / '+rc.missing+' excluded, receipt claims '+String(ic?.coverage)+' / '+String(ic?.missing)+'.');
  }
  const sim=plan({m:pv.m,h:pv.h,n:pv.n,policy:'custom',x:pv.x});
  if(typeof pv.avg==='number'&&Math.abs(pv.avg-sim.avg)<1e-4&&pv.served===sim.served&&pv.lost===sim.lost){
   passed.push('Preview arithmetic verified ('+pv.x+'/'+pv.y+' split, '+sim.avg.toFixed(2)+' min mean wait).');
  }else{
   issues.push('Preview math tampered: recomputed '+sim.avg.toFixed(2)+' min ('+sim.served+' served, '+sim.lost+' excluded), receipt reports '+String(pv.avg)+'.');
  }
 }
 if(doc.applied){
  const ap=doc.applied,evs=Array.isArray(doc.events)?doc.events:[];
  const runs=evs.filter(e=>e&&e.event==='Applied in simulation');
  const ids=runs.map(e=>e.id).filter(x=>x!==undefined);
  if(new Set(ids).size!==ids.length)issues.push('Duplicate ticket execution detected in event log.');
  const lastRun=runs[runs.length-1]?.schedule;
  if(lastRun&&ap.x===lastRun.x&&ap.y===lastRun.y&&ap.m===lastRun.m&&ap.h===lastRun.h&&ap.n===lastRun.n){
   passed.push('Applied schedule ('+ap.x+'/'+ap.y+') matches logged simulation dispatch.');
  }else{
   issues.push('Applied schedule ('+ap.x+'/'+ap.y+') does not match the logged dispatch event ('+String(lastRun?.x)+'/'+String(lastRun?.y)+').');
  }
 }else{
  passed.push('No schedule applied yet in this receipt (preview-only record).');
 }
 return {ok:issues.length===0,passed,issues};
}
function renderReceiptVerdict(title,res){
 const cls=res.ok?'vpanel ok':'vpanel bad';
 const head=(res.ok?'VERIFIED · ':'TAMPER DETECTED · ')+title;
 const items=(res.ok?res.passed:[...res.issues,...res.passed]).map(x=>'<li>'+escHtml(x)+'</li>').join('');
 set('receiptVerdict','<div class="'+cls+'"><b>'+escHtml(head)+'</b><ul>'+items+'</ul></div>');
}
$('verifyNow').onclick=()=>renderReceiptVerdict('Current tab snapshot',verifyReceiptObject(snapshotReceipt()));
$('verifyTamper').onclick=()=>{
 const fake=JSON.parse(JSON.stringify(snapshotReceipt()));
 fake.independentCount.missing=0;
 fake.independentCount.coverage=fake.preview.m+fake.preview.h;
 fake.preview.avg=1.25;
 renderReceiptVerdict('Tampered copy (falsified mean wait & coverage)',verifyReceiptObject(fake));
};
$('receiptFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>2000000)throw Error('Receipt file exceeds 2 MB limit.');
  const doc=JSON.parse(await f.text());
  renderReceiptVerdict(f.name,verifyReceiptObject(doc));
 }catch(err){
  renderReceiptVerdict(f.name,{ok:false,passed:[],issues:['Could not parse JSON receipt: '+(err.message||'invalid JSON')]});
 }finally{e.target.value=''}
};


