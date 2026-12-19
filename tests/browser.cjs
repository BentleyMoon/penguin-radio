// Optional headless rehearsal. Use Playwright Core and a local headless shell.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const server=process.argv[2];
const file=p=>pathToFileURL(path.resolve(__dirname,'..',p)).href;
const shots=process.env.RADIO_SHOTS;
async function run(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 const errors=[];
 try{
  if(shots)await fs.mkdir(shots,{recursive:true});
  for (const [width,height] of [[1366,768],[390,844],[320,640],[768,1024],[1440,900]]){
   const touch=width<=768;
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,acceptDownloads:true});
   page.setDefaultTimeout(4500);
   const get=id=>page.locator('#'+id);
   const press=async loc=>touch?loc.tap():loc.click();
   const click=id=>press(get(id));
   const action=n=>press(page.locator('#buttons button').nth(n));
   const story=n=>press(page.locator('#storybuttons button').nth(n));
   const has=async(id,text)=>assert((await get(id).innerText()).includes(text),id+' expected '+text);
   const shot=async(name)=>{if(shots){await page.waitForTimeout(350);await page.screenshot({path:path.join(shots,width+'-'+name+'.png')})}};
   const fits=async name=>{
    const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.id,e.scrollWidth,e.clientWidth]));
    assert.deepEqual(overflow,[],name+' at '+width+'px '+JSON.stringify(overflow));
   };
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:')&&!(server&&r.url().startsWith(server+'/')))errors.push(r.url())});
   const portable=width===390&&await fs.stat(path.resolve(__dirname,'../../Penguin-Radio-Portable.html')).catch(()=>null);
   await page.goto(file(portable?'../Penguin-Radio-Portable.html':'Penguin-Radio-Sandbox.html'));
   assert.equal(await page.evaluate(()=>innerWidth),width);
   assert(await page.evaluate(()=>Array.from(document.images).every(i=>i.complete&&i.naturalWidth)));
   await fits('studio');await shot('studio');await has('avg','3.00');await has('lost','20');
   if(width>=1366)assert(await get('authorize').evaluate(button=>button.getBoundingClientRect().bottom<=innerHeight));
   await click('connect');assert(!await get('requestChecks').isVisible());await fits('offline');await click('sourcesClose');
   if(!touch){
    await page.locator('#storybuttons button').first().focus();
    await page.keyboard.press('Enter');await has('dialogue','Mara');
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Restore service');
    await page.keyboard.press('Space');
   }else{await story(0);await has('dialogue','Mara');await story(0)}
   await has('avg','5.43');await has('lost','0');
   await click('compare');await has('body','10 / 0');await fits('compare');await action(0);
   await click('equal');await has('avg','6.00');
   await click('access');await click('authorize');await action(0);await fits('ticket');await shot('ticket');
   await page.keyboard.press('Escape');await click('authorize');await has('body','Every');
   await action(0);await has('body','Recurring request blocked');await action(0);await action(0);await has('repeat','already used');
   await action(3);await has('body','Matched');await action(1);await has('body','Receipt differs');await fits('audit');
   await action(2);await has('body','Unresolved');await action(0);await has('body','Matched');await click('close');
   await click('cases');await fits('cases');await shot('cases');
   for(const pick of [2,1,0,2,1,0]){await action(pick);await action(0)}
   await has('body','6 of 6');await fits('results');
   const download=page.waitForEvent('download');await action(1);
   const receipt=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
   assert.equal(receipt.applied.x,7);assert.equal(receipt.review.tally.correct,6);
   assert.equal(receipt.events.filter(e=>e.event==='Applied in simulation').length,1);
   assert.deepEqual(receipt.events.filter(e=>e.event==='Refused').map(e=>e.reason),['Duration changed','Ticket already used']);
   await action(0);await click('reset');await click('authorize');await action(0);await action(1);await action(1);
   assert.equal(await page.evaluate(()=>ticket),null);
   await click('authorize');await action(0);await click('close');
   await get('market').focus();await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>ticket),null);await has('mOut','81');
   await click('field');await action(1);await fits('guide');await click('close');await page.reload();await has('count','0');
   await has('mOut','80');assert.equal(await page.evaluate(()=>ticket),null);
   if(width===390||width===1366){
    await click('connect');
    await page.locator('#manual summary').click();
    const known=await page.evaluate(()=>expectedReplies(current));
    for (const r of ['pip','dot','miso'])await get(r+'Reply').fill(JSON.stringify(known[r]));
    await click('useRecording');await has('checkStatus','All three');await has('readings','Recorded');
    await get('dotReply').fill(JSON.stringify({...known.dot,excluded:0}));await click('useRecording');
    await has('checkStatus','disagrees');await fits('mismatch');await click('sourcesClose');
    await click('authorize');assert(await get('sources').isVisible());
    assert.equal(await page.evaluate(()=>grant(version,current)),false);
    await click('localOnly');await page.locator('#manual summary').click();await page.locator('#marketplace summary').click();
    async function add(slot,creator){
      await get('slot').selectOption(slot);await get('listing').fill('Test listing');
      await get('creator').fill(creator);await get('received').fill('2026-12-18T10:00');
      await get('promptText').fill('Public test');await get('responseText').fill('<b>Plain text</b>');await get('approved').check();
      await page.locator('#contribution button').click();
    }
    await add('opener','@Sample');await add('critique','sample');await has('marketStatus','different creator');
    await add('critique','@Other');await add('relay','@Third');await fits('marketplace');
    const creditsDownload=page.waitForEvent('download');await click('exportChecks');
    const credits=await (await creditsDownload).path();
    await click('returnStudio');await has('opener','<b>Plain text</b>');assert.equal(await page.locator('#opener b').count(),1);
    await story(0);await has('critique','@Other');await has('relay','@Third');await story(0);assert(!await get('relay').isVisible());
    await page.reload();await click('connect');await page.locator('#marketplace summary').click();
    await get('importCredits').setInputFiles(credits);await page.waitForFunction(()=>contributions.length===3);
    assert.equal(await page.evaluate(()=>ticket),null);await click('returnStudio');
    if(server){
      await page.goto(server);await click('connect');await click('requestChecks');
      await page.waitForFunction(()=>checks?.status==='matched');await has('readings','Local · uAgents');
      await fits('agents');await shot('checks');await click('returnStudio');await story(0);await has('sourceNote','20 left out');
      await story(0);assert.equal(await page.evaluate(()=>checks),null);
      await get('allocation').focus();await page.keyboard.press('ArrowLeft');
      await click('connect');await click('requestChecks');await page.waitForFunction(()=>checks?.status==='matched');
      await has('readings','custom 6');await click('returnStudio');
      await page.route('**/check',async route=>{await new Promise(r=>setTimeout(r,300));await route.abort().catch(()=>{})});
      await click('connect');await click('requestChecks');await click('sourcesClose');await page.waitForTimeout(400);
      assert.equal(await page.evaluate(()=>checks.status),'cancelled');
      await click('connect');await click('requestChecks');await page.waitForFunction(()=>checks?.status==='unavailable');
      assert.equal(await page.evaluate(()=>ticket),null);await click('localOnly');await click('sourcesClose');
      await page.unroute('**/check');
      await page.route('**/check',async route=>{
        const req=route.request().postDataJSON();
        const answer=await page.evaluate(()=>expectedReplies(current).pip);
        await route.fulfill({json:{...req,run_id:'wrong',source:'loopback',answer}});
      });
      await click('connect');await click('requestChecks');await page.waitForFunction(()=>checks?.status==='unavailable');
      assert.equal(await page.evaluate(()=>Object.keys(checks.results).length),0);
    }
   }
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height+' '+(touch?'touch':'keyboard and mouse')+(portable?' portable':'')+' passed');
   await page.close();
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
