// All remote and recorded content stays in text nodes. Only the station owns the ticket.
const transport = document.body?.dataset?.transport || 'offline';
const roles = ['pip','dot','miso'];
const uses = {opener:'Station introduction', critique:'Headline review', relay:'Dot relay report'};
const sourceName = {offline:'Local', loopback:'Local · uAgents', hosted:'Live', recorded:'Recorded'};
let checks = null, pending = null, contributions = [];

function prompts(o) {
  return {
    pip: 'PLAN '+[o.m,o.h,o.n,o.policy,...(o.policy==='custom'?[o.x]:[])].join(' '),
    dot: 'AUDIT '+[o.m,o.h,o.x,o.y].join(' '),
    miso: 'CHECK once daily'
  };
}

function expectedReplies(o) {
  const count = recount(o);
  return {
    pip: {agent:'Pip',species:'Gentoo',action:'proposal only',goal:o.policy,
      market:o.x,hill:o.y,served:o.served,excluded:o.lost,mean_minutes:Number(o.avg.toFixed(6)),
      market_minutes:o.mw===null?null:Number(o.mw.toFixed(6)),hill_minutes:o.hw===null?null:Number(o.hw.toFixed(6)),
      dot_prompt:prompts(o).dot},
    dot: {agent:'Dot',species:'African',action:'audit only',initial:o.m+o.h,served:count.coverage,
      excluded:count.missing,no_service:count.route?{[count.route]:count.missing}:{},
      route_minutes:{Market:o.mw===null?null:Number(o.mw.toFixed(6)),'Lantern Hill':o.hw===null?null:Number(o.hw.toFixed(6))},
      method:'Route coverage under unlimited seating. Actual boardings are unknown.'},
    miso: {agent:'Miso',species:'Emperor',action:'advisory only',original:'once',requested:'daily',
      verdict:'HOLD. A single morning cannot cover a recurring schedule.',executed:false}
  };
}

function sameReply(a,b,key='') {
  if(key==='mean_minutes')return typeof a==='number' && Math.abs(a-b)<0.0000011;
  if(!b || typeof b!=='object')return a===b;
  return !!a && typeof a==='object' && !Array.isArray(a) &&
    Object.keys(a).length===Object.keys(b).length &&
    Object.keys(b).every(k=>Object.hasOwn(a,k) && sameReply(a[k],b[k],k));
}

function summary(role,a) {
  if(role==='pip')return a.market+' Market / '+a.hill+' Hill · '+a.mean_minutes.toFixed(2)+' min';
  if(role==='dot')return a.served+' of '+a.initial+' served · '+a.excluded+' left out';
  return 'Hold the daily request. Miso cannot dispatch.';
}

function checksPaused() {return !!checks && checks.status!=='matched'}
function clearChecks() {
  if(pending)pending.abort();
  pending=null;
  checks=null;
  for(const r of roles)$(r+'Reply').value='';
}
function finishChecks(status,message) {
  pending=null;
  checks.status=status;
  checks.message=message;
  checks.finished=new Date().toISOString();
  record('Agent check '+status,{check:JSON.parse(JSON.stringify(checks))});
  paintSources();
  drawChecks();
}
function cancelChecks() {
  if(!pending)return;
  pending.abort();
  finishChecks('cancelled','Cancelled. Run again or choose local results.');
}
function localResults() {
  if(checks)record('Operator selected local results',{run:checks.id});
  clearChecks();
  paintSources();
  drawChecks();
}
function closeSources() {cancelChecks();$('sources').close()}
function openSources() {
  drawChecks();
  drawCredits();
  if(!$('sources').open)$('sources').showModal();
  $('sources').scrollTop=0;
}
function line(tag,text) {
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
}
function describe(role) {
  const result=checks?.results[role];
  if(!checks)return 'Local';
  if(result)return result.source+' · '+(result.match?'matched':'disagrees');
  if(checks.status==='pending' && checks.waiting===role)return 'Waiting';
  return 'Unavailable';
}
function drawChecks() {
  const commands=prompts(current), expected=expectedReplies(current);
  output('transportInfo',transport==='offline'?
    'Browser studio mode (no local bridge detected). Run python bridge.py to query live Fetch.ai uAgents, or check recorded replies below.':
    transport==='hosted'?'Send the three commands below to the configured hosted agents. The ticket stays here.':
    'Run three uAgents on this computer. Miso tests a daily request without using your ticket.');
  $('requestChecks').hidden=transport==='offline';
  output('requestChecks',pending?'Cancel checks':transport==='hosted'?'Send to hosted agents':'Run local agents');
  $('localOnly').hidden=!checks;
  $('useRecording').disabled=!!pending;
  output('checkStatus',checks?.message || 'Expected replies for this schedule');
  $('readings').replaceChildren(...roles.map(role=>{
    const node=document.createElement('div'), result=checks?.results[role];
    node.className='reading';
    node.appendChild(line('b',guideById[role].name+' · '+describe(role)));
    node.appendChild(line('code',commands[role]));
    node.appendChild(line('span',(result?.match?'':'Expected · ')+summary(role,result?.match?result.answer:expected[role])));
    if(result && !result.match)node.appendChild(line('pre','Received '+JSON.stringify(result.answer)));
    return node;
  }));
}

function paintSources() {
  const message=checks ? (checksPaused()?'Ticket paused. '+checks.message:
    describe(speaker)+' · '+summary(speaker,checks.results[speaker].answer)) : '';
  output('sourceNote',message);
  $('sourceNote').hidden=!message;
  output('connect',checksPaused()?'Review checks':'Check agents');
  for(const slot of Object.keys(uses)){
    const item=contributions.find(c=>c.slot===slot);
    const visible=item && (slot==='opener'?speaker==='pip':
      speaker==='dot' && current.m===80 && current.h===20 && current.x===10 && current.y===0);
    const node=$(slot);
    node.hidden=!visible;
    node.replaceChildren();
    if(visible){
      node.appendChild(line('b',item.listing+' · '+item.creator+' · Recorded'));
      node.appendChild(line('div',item.response));
    }
  }
}

async function runChecks(recorded=false) {
  if(pending){cancelChecks();return}
  const mode=recorded?'recorded':transport;
  if(mode==='offline')return;
  const commands=prompts(current), expected=expectedReplies(current);
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const run={id,mode,schedule:{...current},commands,results:{},status:'pending'};
  checks=run;
  const control=new AbortController();
  pending=control;
  // Do not mix entries from two edits of the same manual check.
  const copies=recorded?Object.fromEntries(roles.map(r=>[r,$(r+'Reply').value])):null;
  for(const role of roles) {
    run.waiting=role;
    const name=guideById[role].name;
    run.message='Checking '+name+'…';
    paintSources();drawChecks();
    const timer=setTimeout(()=>control.abort(),12000);
    try {
      let answer;
      if(recorded){
        if(copies[role].length>2048)throw Error();
        answer=JSON.parse(copies[role]);
      } else {
        const response=await fetch('/check',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({run_id:id,role,command:commands[role]}),signal:control.signal});
        if(!response.ok)throw Error();
        const packet=await response.json();
        if(packet.run_id!==id || packet.role!==role || packet.source!==mode ||
           packet.command!==commands[role] || !Object.hasOwn(packet,'answer'))throw Error();
        answer=packet.answer;
      }
      if(checks!==run || pending!==control)return;
      if(control.signal.aborted)throw Error();
      const match=sameReply(answer,expected[role]);
      run.results[role]={source:sourceName[mode],match,answer};
      if(!match){
        finishChecks('disagreement',name+' disagrees with the local calculation. Review the reply below.');
        return;
      }
      // Dot sees the original queues and validated split only. Never send a free-form reply.
      if(role==='pip')commands.dot='AUDIT '+[current.m,current.h,answer.market,answer.hill].join(' ');
    } catch {
      if(checks!==run || pending!==control)return;
      finishChecks('unavailable',name+(recorded?' needs the original JSON reply.':' did not return a matching reply. Retry or use local results.'));
      return;
    } finally {clearTimeout(timer)}
  }
  finishChecks('matched','All three replies match. Only you can approve a ticket.');
}

function cleanContribution(item,others) {
  if(!item || !Object.hasOwn(uses,item.slot) || item.confirmed!==true)throw Error('Check the purchase before saving.');
  const saved={slot:item.slot,confirmed:true,source:'Recorded'};
  for(const [key,max] of Object.entries({listing:80,creator:56,received:32,prompt:600,response:1600})){
    if(typeof item[key]!=='string'||!item[key].trim()||item[key].length>max)throw Error('Check the '+key+' field.');
    saved[key]=item[key].trim();
  }
  const handle=v=>v.normalize('NFKC').toLowerCase().replace(/^@/,'').trim();
  if(!handle(saved.creator) || !Number.isFinite(Date.parse(saved.received)))throw Error('Check the creator and time.');
  if(others.some(x=>x.slot===saved.slot))throw Error('Remove the previous entry for this use first.');
  if(others.some(x=>handle(x.creator)===handle(saved.creator)))throw Error('Choose a different creator for each contribution.');
  return saved;
}
function drawCredits(){
  $('credits').replaceChildren(...Object.keys(uses).map(slot=>{
    const item=contributions.find(c=>c.slot===slot);
    const node=document.createElement('div');
    node.className='reading';
    node.appendChild(line('b',uses[slot]+' · '+(item?'Recorded':'Unavailable')));
    if(item){
      node.appendChild(line('div',item.listing+' · '+item.creator));
      node.appendChild(line('div',item.response));
      node.appendChild(btn('Remove',()=>{
        contributions=contributions.filter(c=>c!==item);drawCredits();paintSources();
        output('marketStatus','Entry removed.');
      }));
    }
    return node;
  }));
}
$('contribution').onsubmit=e=>{
  e.preventDefault();
  try{
    const item=cleanContribution({slot:$('slot').value,listing:$('listing').value,creator:$('creator').value,
      received:$('received').value,prompt:$('promptText').value,response:$('responseText').value,
      confirmed:$('approved').checked},contributions);
    contributions.push(item);$('contribution').reset();drawCredits();paintSources();
    output('marketStatus','Saved in this tab. Export JSON to keep a copy.');
  }catch(error){output('marketStatus',error.message)}
};
$('importCredits').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>2000000)throw Error();
    const saved=JSON.parse(await file.text());
    if(saved.project!=='Penguin Radio'||saved.schemaVersion!==3||!Array.isArray(saved.marketplace)||
       !saved.marketplace.length||saved.marketplace.length>3)throw Error();
    const next=[...contributions];
    for(const item of saved.marketplace)next.push(cleanContribution(item,next));
    contributions=next;drawCredits();paintSources();
    output('marketStatus','Restored recorded credits only. Tickets and agent checks stay in their original session.');
  }catch{output('marketStatus','Use a Penguin Radio receipt with valid credits. Remove duplicate entries first.')}
  finally{e.target.value=''}
};
$('connect').onclick=openSources;
$('requestChecks').onclick=()=>runChecks();
$('useRecording').onclick=()=>runChecks(true);
$('localOnly').onclick=localResults;
$('sourcesClose').onclick=closeSources;
$('returnStudio').onclick=closeSources;
$('sources').oncancel=cancelChecks;
$('exportChecks').onclick=download;
