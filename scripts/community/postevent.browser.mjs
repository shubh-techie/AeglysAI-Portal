/* Node24/installed Chrome. Intercepts static review bytes; no server/process changes. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,extname} from 'node:path';
const companionMode = process.argv[2]?.startsWith('companions-');
const base=resolve(process.env.HOME_EVIDENCE_ROOT??(companionMode ? '.community-drafts/postevent-004' : '.community-drafts/postevent')),out=resolve(base,`browser-${Date.now()}`);mkdirSync(out,{recursive:true});
const port=25000+process.pid%10000;
const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',`--remote-debugging-port=${port}`,`--user-data-dir=${out}/chrome`,'about:blank'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));let socket,seq=0,root=process.argv[2]?.endsWith('before')?resolve(base,'before-dist'):resolve(process.env.POSTEVENT_DIST ?? 'dist');const pending=new Map(),errors=[],missing=[],requests=[],results=[];
const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>reject(Error(method+' timed out')),20000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v);},reject});socket.send(JSON.stringify({id,method,params}));});
const evalJS=async expression=>{const x=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});assert.ok(!x.exceptionDetails,JSON.stringify(x.exceptionDetails));return x.result.value;};
const key=async key=>{for(const type of['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:{Tab:9,Enter:13,Escape:27,ArrowRight:39,Home:36,End:35}[key],...(type==='keyDown'&&key==='Enter'?{text:'\r'}:{})});};
const serve=async e=>{try{const u=new URL(e.request.url);requests.push(u.href);if(u.origin!=='http://localhost:4321'){await call('Fetch.fulfillRequest',{requestId:e.requestId,responseCode:204});return;}const file=resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));assert.ok(file.startsWith(root+'/'));const exists=existsSync(file);if(!exists&&!u.pathname.endsWith('favicon.ico'))missing.push(file);await call('Fetch.fulfillRequest',{requestId:e.requestId,responseCode:exists?200:404,responseHeaders:[{name:'Content-Type',value:{'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'}[extname(file)]??'application/octet-stream'}],body:exists?readFileSync(file).toString('base64'):''});}catch(e){errors.push(String(e));}};
const load=async()=>{const url='http://localhost:4321/hackathons/?phase2='+Date.now();await call('Page.navigate',{url});for(let i=0;i<120;i++){if(await evalJS(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'`)){await pause(80);return;}await pause(30);}throw Error('Navigation timeout');};
const companionRoutes=['community','community/submit','hackathons/events','hackathons/community'];
async function runCompanionChecks() {
 const before=process.argv[2]==='companions-before';
 const navigate=async (route,id='')=>{
  const url=`http://localhost:4321/${route}/?closure=${Date.now()}${id?`#${encodeURIComponent(id)}`:''}`;
  await call('Page.navigate',{url});
  for(let attempt=0;attempt<100;attempt++){
   if(await evalJS(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'`))return;
   await pause(20);
  }
  throw Error(`Timed out: ${url}`);
 };
 for(const width of before?[390,1440]:[320,375,390,430,768,1024,1280,1440])
 for(const theme of before?['dark']:['light','dark'])
 for(const js of before?[true]:[true,false]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]});
  await call('Emulation.setScriptExecutionDisabled',{value:!js});
  for(const route of companionRoutes){
   await navigate(route);
   assert.ok(await evalJS(`document.documentElement.scrollWidth<=innerWidth && matchMedia('(prefers-color-scheme: ${theme})').matches`),`${route} at ${width}`);
   if(!before){
    assert.equal(await evalJS('document.querySelector("[data-event-closure] a").getAttribute("href")'),'/hackathons/');
    assert.equal(await evalJS(`document.querySelectorAll('a[href*="docs.google.com/forms"]').length`),0);
   }
   if(js&&theme==='dark'&&[390,1440].includes(width)){
    const height=await evalJS('document.documentElement.scrollHeight');
    const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height,scale:1}});
    writeFileSync(`${out}/${before?'before':'after'}-${route.replaceAll('/','-')}-${width}.png`,Buffer.from(shot.data,'base64'));
   }
   if(!before&&[390,1440].includes(width)&&theme==='dark'){
    await key('Tab');
    assert.ok(await evalJS(`(()=>{const link=document.querySelector('[data-event-closure] a');link.focus();return document.activeElement===link && getComputedStyle(link).outlineStyle!=='none';})()`),route);
    await key('Enter');
    for(let n=0;n<120;n++){
     if(await evalJS('location.pathname==="/hackathons/"&&document.readyState==="complete"'))break;
     await pause(20);
    }
    assert.ok(await evalJS('location.pathname==="/hackathons/"&&!!document.querySelector("#project-submissions")'));
   }
   results.push({route,width,theme,js});
  }
 }
 if(!before)for(const js of [true,false]){
  await call('Emulation.setScriptExecutionDisabled',{value:!js});
  for(const route of companionRoutes){
   const previous=readFileSync(resolve(base,'before-dist',route,'index.html'),'utf8');
   const ids=[...new Set([...previous.replace(/<script\b[\s\S]*?<\/script>/g,'').matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]))];
   for(const id of ids){
    await navigate(route,id);
    assert.ok(await evalJS(`document.getElementById(${JSON.stringify(id)})!==null && decodeURIComponent(location.hash.slice(1))===${JSON.stringify(id)}`),`${route}#${id}`);
   }
   results.push({route,js,anchors:ids.length});
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 writeFileSync(`${base}/${before?'before':'after'}-browser.json`,JSON.stringify({results,output:out},null,2));
 console.log(JSON.stringify({cases:results.length,output:out}));
}

try{
 let tabs;for(let i=0;i<120;i++){try{tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();if(tabs.length)break;}catch{}await pause(50);}assert.ok(tabs?.length);
 socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});socket.onmessage=e=>{const x=JSON.parse(e.data);if(x.id){const p=pending.get(x.id);pending.delete(x.id);if(p)x.error?p.reject(Error(JSON.stringify(x.error))):p.resolve(x.result);}if(x.method==='Fetch.requestPaused')void serve(x.params);if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.text);if(x.method==='Runtime.consoleAPICalled'&&x.params.type==='error')errors.push(x.params.args.map(a=>a.value??a.description));};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});await call('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.removeItem('aeglysai-theme')}catch{}"});

 if(companionMode) await runCompanionChecks();
 else {


 const before=process.argv[2]==='before';
 for(const width of (before?[390,1440]:[320,375,390,430,768,1024,1280,1440]))for(const theme of ['light','dark'])for(const js of (before?[true]:[true,false])){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});
  await call('Emulation.setTouchEmulationEnabled',{enabled:width<768});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]});
  const firstRequest = requests.length;
  await call('Emulation.setScriptExecutionDisabled',{value:!js});await load();
  assert.ok(await evalJS(`matchMedia('(prefers-color-scheme: ${theme})').matches`));
  assert.deepEqual(requests.slice(firstRequest).filter(url=>!url.startsWith('http://localhost:4321/')),[]);
  const state=await evalJS(`(()=>{const hero=document.querySelector('.hx-hero'),link=document.querySelector('#project-submissions .hx-actions a')||hero.querySelector('.hx-actions a'),h=hero.querySelector('h1'),r=h.getBoundingClientRect();return{heading:h.textContent,headingMarkup:h.outerHTML,brandMarkup:hero.querySelector(".hx-event-brand").outerHTML,introduction:hero.querySelector(".hx-lead").textContent,headingFont:getComputedStyle(h).fontSize,headingLineHeight:getComputedStyle(h).lineHeight,headingRect:h.getBoundingClientRect().toJSON(),networkRect:hero.querySelector(".hx-network").getBoundingClientRect().toJSON(),heroHeight:hero.getBoundingClientRect().height,cta:link.textContent,href:link.href,overflow:document.documentElement.scrollWidth>innerWidth,headingWidth:r.width,viewport:innerWidth,images:[...hero.querySelectorAll("img")].every(i=>i.complete&&i.naturalWidth>0),iframe:document.querySelectorAll('iframe').length,network:!!document.querySelector('.hx-network')}})()`);
  assert.equal(state.overflow,false,JSON.stringify({width,theme,js,state}));assert.equal(state.images,true);assert.equal(state.iframe,0);
  state.pageHeight=await evalJS('document.documentElement.scrollHeight');
  if(!before){
   assert.equal(state.heading,'BUILD INTELLIGENCE. SECURE TOMORROW.');
   assert.equal(state.cta,'Watch Grand Finale');
   await key('Tab');
   const focus=async selector=>await evalJS(`document.querySelector(${JSON.stringify(selector)}).focus();getComputedStyle(document.activeElement).outlineStyle`);
   assert.notEqual(await focus('#project-submissions a[href="#challenges"]'),'none');
   await key('Enter');assert.equal(await evalJS('location.hash'),'#challenges');
   assert.equal(await evalJS('document.querySelectorAll("details[data-event-archive][open]").length'),0);
   assert.notEqual(await focus('details[data-event-archive] > summary'),'none');
   await key('Enter');assert.equal(await evalJS('document.querySelector("details[data-event-archive]").open'),true);
   await key('Enter');assert.equal(await evalJS('document.querySelector("details[data-event-archive]").open'),false);
  }
  if(js&&(width===390||width===1440)){
   await evalJS('scrollTo({top:0,behavior:"instant"});document.activeElement.blur()');
   await pause(100);
   const image=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:state.pageHeight,scale:1}});
   writeFileSync(`${out}/${before?'before':'after'}-${width}-${theme}.png`,Buffer.from(image.data,'base64'));
  }
  results.push({width,theme,js,...state});
 }
 if(!before){
   await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
   await call('Emulation.setScriptExecutionDisabled',{value:false});
   await load();
   await evalJS(`document.querySelector('[data-node="0"]').focus()`);
   await key('Enter');
   assert.equal(await evalJS(`document.querySelector('[data-node="0"]').getAttribute("aria-pressed")`),'true');
   assert.match(await evalJS('document.querySelector(".hx-network-selection").textContent'),/IDENTITY connections highlighted/);
   await evalJS('document.querySelector("[data-network-reset]").focus()');
   await key('Enter');
   assert.equal(await evalJS(`document.querySelector('[data-node="0"]').getAttribute("aria-pressed")`),'false');
   results.push({heroNetworkKeyboard:true});
   const baseline=readFileSync(resolve(base,'before-dist/hackathons/index.html'),'utf8');
   const content=baseline.slice(baseline.indexOf('class="hackathon-experience hx-global-event"'),baseline.indexOf('</main>'));
   const ids=[...new Set([...content.replace(/<script\b[\s\S]*?<\/script>/g,'').matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]))];
   const loadAnchor=async id=>{
     const url='http://localhost:4321/hackathons/?anchor='+Date.now()+'#'+encodeURIComponent(id);
     await call('Page.navigate',{url});
     for(let i=0;i<100;i++){
       if(await evalJS(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'`))return;
       await pause(20);
     }
     throw Error('Anchor navigation timed out');
   };
   for(const js of [true,false]){
     await call('Emulation.setScriptExecutionDisabled',{value:!js});
     const failed=[];
     for(const id of ids){
       await loadAnchor(id);
       const target=await evalJS(`(()=>{const el=document.getElementById(${JSON.stringify(id)});return !!el&&(el.matches("svg title, svg desc")||el.checkVisibility({contentVisibilityAuto:true}))&&(!el.closest('details[data-event-archive]')||el.closest('details[data-event-archive]').open);})()`);
       if(!target)failed.push(id);
     }
     results.push({js,anchors:ids.length,failed});
     assert.deepEqual(failed,[]);
   if(await evalJS('!!document.querySelector("[data-speaking-photo]")')){
     await loadAnchor('event-photos');
     const opener='[data-speaking-photo]';
     assert.match(await evalJS(`document.querySelector('${opener}').href`), /\.webp$/);
     if(js){
       await evalJS(`document.querySelector('${opener}').focus()`);
       await key('Enter');
       assert.equal(await evalJS('document.querySelector("[data-speaking-lightbox]").open'),true);
       assert.equal(await evalJS('document.activeElement.matches("[data-photo-close]")'),true);
       assert.equal(await evalJS('document.querySelector("[data-photo-counter]").textContent'),'1 / 2');
       await key('ArrowRight');
       assert.equal(await evalJS('document.querySelector("[data-photo-counter]").textContent'),'2 / 2');
       assert.equal(await evalJS('document.querySelector("[data-viewer-image]").alt'),'Fixture shape B');
       await key('Escape');
       assert.equal(await evalJS('document.querySelector("[data-speaking-lightbox]").open'),false);
       assert.equal(await evalJS(`document.activeElement===document.querySelector('${opener}')`),true);
     }
     results.push({js,gallery:true});
   }
   if(await evalJS('!!document.querySelector("[data-video-play]")')){
     await loadAnchor('recordings');
     const video='[data-recording-id="MSEtaGedtxU"] [data-video-play]';
     assert.equal(await evalJS(`document.querySelector(${JSON.stringify(video)}).href`),'https://www.youtube.com/watch?v=MSEtaGedtxU');
     assert.equal(await evalJS('document.querySelectorAll("iframe").length'),0);
     assert.ok(await evalJS('document.querySelector("[data-video-thumbnail]").naturalWidth > 0'));
     if(js){
       const externalBefore=requests.filter(url=>url.startsWith('https://www.youtube-nocookie.com')).length;
       await evalJS(`document.querySelector(${JSON.stringify(video)}).focus()`);
       await key('Enter');
       assert.equal(await evalJS('document.activeElement.tagName'),'IFRAME');
       assert.equal(await evalJS('document.activeElement.src'),'https://www.youtube-nocookie.com/embed/MSEtaGedtxU');
       await pause(100);
       assert.equal(requests.filter(url=>url.startsWith('https://www.youtube-nocookie.com')).length,externalBefore+1);
     }
     results.push({js,recording:true});
   }
   }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 writeFileSync(`${base}/${before?'before':process.env.POSTEVENT_DIST?'fixture':'after'}-results.json`,JSON.stringify({results,errors,missing,output:out},null,2));console.log(JSON.stringify({cases:results.length,output:out}));
 }
}finally{socket?.close();chrome.kill();}
