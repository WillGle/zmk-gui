// Live browser benchmark for https://zmk-gui.vercel.app/#/ (see perf/README.md)
// Usage: CHROME_BIN=/path/to/chromium node perf/live-bench.mjs
// Env: PERF_URL, PERF_OUT, PERF_RUNS (cold desktop runs), PERF_WARMUP (uncounted)
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const URL = process.env.PERF_URL || 'https://zmk-gui.vercel.app/#/';
const OUT = process.env.PERF_OUT || 'live.json';
const RUNS = +(process.env.PERF_RUNS || 15);
const WARMUP = +(process.env.PERF_WARMUP || 2);

const INIT = () => {
  window.__perf = { lcp: [], cls: 0, shifts: [], longtasks: [], events: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.lcp.push({start:e.startTime, size:e.size, el: e.element ? (e.element.tagName+(e.element.className?'.'+String(e.element.className).trim().split(/\s+/).slice(0,2).join('.'):'')+(e.element.textContent?':'+e.element.textContent.trim().slice(0,40):'')) : null}); }).observe({type:'largest-contentful-paint', buffered:true}); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__perf.cls += e.value; window.__perf.shifts.push({start:e.startTime, value:e.value}); } }).observe({type:'layout-shift', buffered:true}); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.longtasks.push({start:e.startTime, dur:e.duration}); }).observe({type:'longtask', buffered:true}); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.events.push({name:e.name, start:e.startTime, dur:e.duration, processingStart:e.processingStart}); }).observe({type:'event', buffered:true}); } catch {}
};

function summarize(page) {
  return page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0] || {};
    const paints = Object.fromEntries(performance.getEntriesByType('paint').map(p=>[p.name,p.startTime]));
    const res = performance.getEntriesByType('resource').map(r=>({name:r.name.split('/').slice(-1)[0], url:r.name, type:r.initiatorType, transfer:r.transferSize, decoded:r.decodedBodySize, encoded:r.encodedBodySize, dur:r.duration, start:r.startTime, respEnd:r.responseEnd, nextHopProtocol:r.nextHopProtocol, renderBlocking:r.renderBlockingStatus}));
    const mem = performance.memory ? {used:performance.memory.usedJSHeapSize, total:performance.memory.totalJSHeapSize, limit:performance.memory.jsHeapSizeLimit} : null;
    return {
      title: document.title,
      checkpoint: document.body.innerText.includes('Security Checkpoint'),
      ttfb: n.responseStart, domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd,
      domInteractive: n.domInteractive, duration: n.duration, redirect: n.redirectEnd-n.redirectStart,
      connect: n.connectEnd-n.connectStart, ssl: n.connectEnd-n.secureConnectionStart, dns: n.domainLookupEnd-n.domainLookupStart,
      requestStart: n.requestStart, responseStart: n.responseStart, responseEnd: n.responseEnd,
      fcp: paints['first-contentful-paint'] ?? null, fp: paints['first-paint'] ?? null,
      lcp: window.__perf?.lcp?.length ? window.__perf.lcp[window.__perf.lcp.length-1] : null,
      lcpAll: window.__perf?.lcp || [],
      cls: window.__perf?.cls ?? null, shifts: window.__perf?.shifts || [],
      longtasks: window.__perf?.longtasks || [],
      longtaskTotal: (window.__perf?.longtasks||[]).reduce((a,t)=>a+t.dur,0),
      events: (window.__perf?.events||[]).filter(e=>e.dur>=50),
      mem, resources: res,
      transferTotal: res.reduce((a,r)=>a+r.transfer,0),
      decodedTotal: res.reduce((a,r)=>a+r.decoded,0),
      reqCount: res.length, domNodes: document.querySelectorAll('*').length,
      images: [...document.images].map(i=>({src:i.currentSrc.split('/').slice(-1)[0], complete:i.complete, natural:[i.naturalWidth,i.naturalHeight], loading:i.loading})),
      dialogs: [...document.querySelectorAll('dialog')].map(d=>({open:d.open, imgs:d.querySelectorAll('img').length})),
    };
  });
}

async function coldRun(browser, opts, label) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  const t0 = Date.now();
  await page.goto(URL, {waitUntil:'load', timeout:60000});
  const loadMs = Date.now()-t0;
  await page.waitForTimeout(2000);
  const data = await summarize(page);
  data.label=label; data.wallLoadMs=loadMs; data.wallSettledMs=Date.now()-t0;
  await ctx.close();
  return data;
}
async function throttledRun(browser) {
  const ctx = await browser.newContext({viewport:{width:1280,height:800}});
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', {rate:4});
  const t0=Date.now();
  await page.goto(URL, {waitUntil:'load', timeout:60000});
  const loadMs=Date.now()-t0;
  await page.waitForTimeout(2000);
  const data = await summarize(page);
  data.label='desktop-cpu4x'; data.wallLoadMs=loadMs; data.wallSettledMs=Date.now()-t0;
  await ctx.close();
  return data;
}
async function warmRuns(browser, n=5) {
  const ctx = await browser.newContext({viewport:{width:1280,height:800}});
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  const out=[];
  for (let i=0;i<n;i++){
    const t0=Date.now();
    // NOTE: goto() to the same URL+hash is a no-op navigation (no reload,
    // stale PerformanceEntries). reload() forces a real second load.
    if (i === 0) await page.goto(URL, {waitUntil:'load', timeout:60000});
    else await page.reload({waitUntil:'load', timeout:60000});
    const loadMs=Date.now()-t0;
    await page.waitForTimeout(1500);
    const d=await summarize(page); d.label=`warm-${i}`; d.wallLoadMs=loadMs; d.wallSettledMs=Date.now()-t0; out.push(d);
  }
  await ctx.close(); return out;
}

async function interactions(browser) {
  const ctx = await browser.newContext({viewport:{width:1280,height:800}});
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  await page.goto(URL, {waitUntil:'load'});
  await page.waitForTimeout(1500);
  const R = {};
  // Theme change: in-page dispatch (native value setter so React sees it) -> dataset applied, to next paint
  R.theme = [];
  for (const v of ['dark','nord','light','dracula','gruvbox','catppuccin','solarized','']) {
    R.theme.push({value:v, ...(await page.evaluate(async (val) => {
      const sel = document.querySelector('select[aria-label="Theme"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;
      const t0 = performance.now();
      setter.call(sel, val);
      sel.dispatchEvent(new Event('input',{bubbles:true}));
      sel.dispatchEvent(new Event('change',{bubbles:true}));
      const appliedSync = (document.documentElement.dataset.theme||'')===val;
      const toPaintMs = await new Promise(res=>requestAnimationFrame(()=>res(performance.now()-t0)));
      return {toPaintMs, appliedSync, applied: document.documentElement.dataset.theme||''};
    }, v))});
    await page.waitForTimeout(150);
  }
  // Modal open/close via real Playwright clicks; timestamp = click issued -> dialog.open flip observed
  const dialogOpen = () => page.evaluate(()=>[...document.querySelectorAll('dialog')].some(d=>d.open));
  R.aboutOpen=[]; R.aboutClose=[];
  for (let i=0;i<5;i++){
    let t0=Date.now();
    await page.getByRole('button',{name:'About ZMK Studio'}).click();
    await page.waitForFunction(()=>[...document.querySelectorAll('dialog')].some(d=>d.open), null, {timeout:5000});
    R.aboutOpen.push(Date.now()-t0);
    t0=Date.now();
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>![...document.querySelectorAll('dialog')].some(d=>d.open), null, {timeout:5000}).catch(()=>{});
    R.aboutClose.push(Date.now()-t0);
    await page.waitForTimeout(200);
  }
  R.licenseOpen=[]; R.licenseClose=[];
  for (let i=0;i<3;i++){
    let t0=Date.now();
    await page.getByRole('button',{name:'License NOTICE'}).click();
    await page.waitForFunction(()=>[...document.querySelectorAll('dialog')].some(d=>d.open), null, {timeout:5000});
    R.licenseOpen.push(Date.now()-t0);
    t0=Date.now();
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>![...document.querySelectorAll('dialog')].some(d=>d.open), null, {timeout:5000}).catch(()=>{});
    R.licenseClose.push(Date.now()-t0);
    await page.waitForTimeout(200);
  }
  const keytestUrl = URL.split('#')[0] + '#/keytest';
  R.keytestNav=[];
  for (let i=0;i<5;i++){
    const t0=Date.now();
    await page.evaluate(()=>{location.hash='#/keytest';});
    await page.waitForFunction(()=>document.body.innerText.includes('Active Keys'), null, {timeout:10000});
    R.keytestNav.push(Date.now()-t0);
    await page.waitForTimeout(300);
    const t1=Date.now();
    await page.evaluate(()=>{location.hash='#/';});
    await page.waitForFunction(()=>document.body.innerText.includes('Connect your keyboard'), null, {timeout:10000});
    R['keytestToConnect_'+i]=Date.now()-t1;
    await page.waitForTimeout(300);
  }
  await page.evaluate(()=>{location.hash='#/keytest';});
  await page.waitForFunction(()=>document.body.innerText.includes('Active Keys'), null, {timeout:10000});
  await page.waitForTimeout(500);
  // Key press: dispatch -> first DOM mutation (React commit) and -> next paint, in-page
  R.keyPress=[];
  for (const code of ['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','KeyQ']) {
    R.keyPress.push({code, ...(await page.evaluate(async (c) => {
      return await new Promise((resolve)=>{
        const t0=performance.now();
        let done=false;
        const obs=new MutationObserver(()=>{
          if (done) return; done=true;
          const mutMs=performance.now()-t0;
          requestAnimationFrame(()=>resolve({toMutationMs:mutMs, toPaintMs:performance.now()-t0}));
          obs.disconnect();
        });
        obs.observe(document.body,{subtree:true, childList:true, characterData:true, attributes:true});
        window.dispatchEvent(new KeyboardEvent('keydown',{code:c, key:c.slice(-1).toLowerCase(), bubbles:true, cancelable:true}));
        setTimeout(()=>{if(!done){done=true; obs.disconnect(); resolve({toMutationMs:null,toPaintMs:null});}},2000);
      });
    }, code))});
    await page.evaluate((c)=>{window.dispatchEvent(new KeyboardEvent('keyup',{code:c, key:c.slice(-1).toLowerCase(), bubbles:true}));}, code);
    await page.waitForTimeout(250);
  }
  R.eventTimings = await page.evaluate(()=> (window.__perf?.events||[]));
  R.memoryAfter = await page.evaluate(()=> performance.memory ? {used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize} : null);
  R.domAfter = await page.evaluate(()=>document.querySelectorAll('*').length);
  await ctx.close();
  return R;
}

const browser = await chromium.launch({executablePath: process.env.CHROME_BIN||undefined, args:['--no-sandbox']});
const result = {url:URL, browserVersion:browser.version(), runs:{cold:RUNS, warmup:WARMUP, cpu4x:5, warm:5, mobile:5}, at:new Date().toISOString(), cold:[], cpu4x:[], warm:[], mobile:[], interactions:null};
// Preflight: rapid earlier benchmarking can trip Vercel's bot checkpoint
// (403 "Security Checkpoint" page instead of the app). Wait it out rather
// than recording numbers for the checkpoint page.
for (let attempt=0; attempt<6; attempt++) {
  const ctx = await browser.newContext({viewport:{width:1280,height:800}});
  const page = await ctx.newPage();
  await page.goto(URL, {waitUntil:'load', timeout:60000}).catch(()=>{});
  const blocked = await page.evaluate(()=>document.body.innerText.includes('Security Checkpoint')).catch(()=>true);
  await ctx.close();
  if (!blocked) break;
  console.log(`preflight ${attempt+1}: Vercel checkpoint page; waiting 60s`);
  result.checkpointWaits = (result.checkpointWaits||0)+1;
  await new Promise(r=>setTimeout(r,60000));
}
// Uncounted warmups: absorb first-launch / edge-cache-MISS outliers, then measure.
for (let i=0;i<WARMUP;i++){ await coldRun(browser,{viewport:{width:1280,height:800}},'warmup'); console.log(`warmup ${i+1}/${WARMUP}`); }
for (let i=0;i<RUNS;i++){ result.cold.push(await coldRun(browser,{viewport:{width:1280,height:800}},'desktop-cold')); console.log(`cold ${i+1}/${RUNS}`); }
for (let i=0;i<5;i++){ result.cpu4x.push(await throttledRun(browser)); console.log(`cpu4x ${i+1}/5`); }
result.warm = await warmRuns(browser,5); console.log('warm done');
for (let i=0;i<5;i++){ result.mobile.push(await coldRun(browser,{viewport:{width:390,height:844}, isMobile:true, hasTouch:true, userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Mobile Safari/537.36'},'mobile-cold')); console.log(`mobile ${i+1}/5`); }
result.interactions = await interactions(browser); console.log('interactions done');
result.finishedAt = new Date().toISOString();
writeFileSync(OUT, JSON.stringify(result,null,2));
console.log('WROTE',OUT);
const stats=(arr,get)=>{const v=arr.map(get).filter(x=>x!=null).map(Number).sort((a,b)=>a-b); if(!v.length) return null; const q=p=>v[Math.min(v.length-1,Math.floor(p*v.length))]; return {n:v.length,min:+v[0].toFixed(1),median:+q(.5).toFixed(1),p90:+q(.9).toFixed(1),max:+v[v.length-1].toFixed(1),mean:+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)};};
for (const [name,arr] of [['cold',result.cold],['cpu4x',result.cpu4x],['warm',result.warm],['mobile',result.mobile]]){
  console.log(name, {ttfb:stats(arr,x=>x.ttfb), fcp:stats(arr,x=>x.fcp), lcp:stats(arr,x=>x.lcp?.start), load:stats(arr,x=>x.load), dcl:stats(arr,x=>x.domContentLoaded), cls:stats(arr,x=>x.cls), longtaskTotal:stats(arr,x=>x.longtaskTotal), transferTotal:stats(arr,x=>x.transferTotal), reqCount:stats(arr,x=>x.reqCount)});
}
console.log('interactions', JSON.stringify(result.interactions,null,2).slice(0,5000));
await browser.close();
