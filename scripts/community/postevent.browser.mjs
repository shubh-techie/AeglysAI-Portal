/* Node24/installed Chrome. Intercepts static review bytes; no server/process changes. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,extname} from 'node:path';
const sharedPress = ['shared-press', 'shared-press-live'].includes(process.argv[2]);
const pressLive = process.argv[2] === 'press-live';
const judgesLive = process.argv[2] === 'judges-live';
const archivePublic = process.argv[2] === 'archive-public';
const judgesPublic = judgesLive || archivePublic || process.argv[2] === 'judges';
const judgesFixture = judgesPublic || process.argv[2] === 'judges-fixture';
const videosLive = archivePublic || ['videos', 'videos-live'].includes(process.argv[2]);
const live = process.argv[2]?.endsWith('-live');
let allowPlayerNetwork = false;
const galleryWidth = live || judgesPublic || videosLive || process.argv[2] === 'gallery-public' ? 3840 : 800;
const companionMode = process.argv[2]?.startsWith('companions-');
const base=resolve(process.env.HOME_EVIDENCE_ROOT??(companionMode ? '.community-drafts/postevent-004' : '.community-drafts/postevent')),out=resolve(base,`browser-${Date.now()}`);mkdirSync(out,{recursive:true});
const port=25000+process.pid%10000;
const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',`--remote-debugging-port=${port}`,`--user-data-dir=${out}/chrome`,'about:blank'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));let socket,seq=0,root=process.argv[2]?.endsWith('before')?resolve(base,'before-dist'):resolve(process.env.POSTEVENT_DIST ?? 'dist');const pending=new Map(),errors=[],missing=[],requests=[],results=[];
const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>reject(Error(method+' timed out')),20000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v);},reject});socket.send(JSON.stringify({id,method,params}));});
const evalJS=async expression=>{const x=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});assert.ok(!x.exceptionDetails,JSON.stringify(x.exceptionDetails));return x.result.value;};
const key=async (key, modifiers=0)=>{for(const type of['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code:key,modifiers,windowsVirtualKeyCode:{Tab:9,Enter:13,Escape:27,ArrowRight:39,Home:36,End:35}[key],...(type==='keyDown'&&key==='Enter'?{text:'\r'}:{})});};
const serve=async e=>{try{const u=new URL(e.request.url);requests.push(u.href);if(u.origin!=='http://localhost:4321'){if(allowPlayerNetwork){await call('Fetch.continueRequest',{requestId:e.requestId});return;}await call('Fetch.fulfillRequest',{requestId:e.requestId,responseCode:204});return;}if(live){await call('Fetch.continueRequest',{requestId:e.requestId});return;}const file=resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));assert.ok(file.startsWith(root+'/'));const exists=existsSync(file);if(!exists&&!u.pathname.endsWith('favicon.ico'))missing.push(file);await call('Fetch.fulfillRequest',{requestId:e.requestId,responseCode:exists?200:404,responseHeaders:[{name:'Content-Type',value:{'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'}[extname(file)]??'application/octet-stream'}],body:exists?readFileSync(file).toString('base64'):''});}catch(e){errors.push(String(e));}};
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

async function runSharedPress(){
 const ids=['purvanchal-surya-grand-finale','news-monitor-grand-finale','business-outstanders-platform','nerdbot-risk-intelligence','cyber-mag-engineering-community','programming-insider-authorization','techbullion-infrastructure','cyber-mag-policy-boundaries'];
 for(const width of [320,375,390,430,768,1024,1280,1440,1920])for(const theme of ['light','dark'])for(const js of [true,false])for(const route of ['','media/','hackathons/']){
  const home=route==='', archive=route==='hackathons/';
  await call('Emulation.setDeviceMetricsOverride',{width,height:960,deviceScaleFactor:1,mobile:width<640});
  await call('Emulation.setTouchEmulationEnabled',{enabled:width<640});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]});
  await call('Emulation.setScriptExecutionDisabled',{value:!js});
  const url='http://localhost:4321/'+route+'?press='+Date.now();
  await call('Page.navigate',{url});
  for(let i=0;i<100;i++){if(await evalJS(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'`))break;await pause(25);}
  assert.ok(await evalJS('document.documentElement.scrollWidth<=innerWidth'));
  const selector=archive?'#event-coverage':home?'#featured-media':'section[aria-labelledby="media-articles-heading"]';
  const state=await evalJS(`(()=>{
    const section=document.querySelector(${JSON.stringify(selector)});
    section.scrollIntoView({behavior:'instant'});
    const records=[...section.querySelectorAll('[data-media-id],[data-coverage-id]')];
    return {ids:records.map(el=>el.dataset.mediaId??el.dataset.coverageId), printHasLink:!!records[0].querySelector('a'), printText:records[0].textContent,
      newsLink:records[1].querySelector('a').href, thumbs:records.slice(0,2).map(el=>!!el.querySelector('[data-approved-editorial-thumbnail]')),
      ratios:records.slice(0,2).map(el=>{const r=el.querySelector('[data-event-media-thumbnail]').getBoundingClientRect();return r.width/r.height;}),
      decodedIcons:records.slice(0,2).every(el=>el.querySelector('[data-editorial-fallback-icon]').naturalWidth>0),
      overflow:(()=>{const controls=section.querySelector('.media-controls');if(!controls||controls.hidden)return false;const b=controls.getBoundingClientRect();return [...controls.querySelectorAll('button:not([hidden])')].some(el=>{const r=el.getBoundingClientRect();return r.left<b.left-1||r.right>b.right+1;});})()};
  })()`);
  assert.deepEqual(state.ids,archive?ids.slice(0,2):ids);
  assert.equal(state.printHasLink,false);
  assert.match(state.printText,/Page 2/);
  assert.match(state.newsLink,/^https:\/\/newsmonitor\.in\//);
  assert.deepEqual(state.thumbs,[true,true]);
   assert.deepEqual(await evalJS(`(async()=>{const images=[...document.querySelectorAll('${selector} [data-approved-editorial-thumbnail]')];images.forEach(img=>img.loading='eager');await Promise.all(images.map(img=>img.decode()));return images.map(img=>img.naturalWidth);})()`),[960,960]);
  assert.ok(state.ratios.every(r=>Math.abs(r-16/9)<.02));
  assert.equal(state.decodedIcons,true);
  assert.equal(state.overflow,false,JSON.stringify({route,width,theme,js}));
  if(js&&theme==='dark'&&[390,1440].includes(width)){
   const clip=await evalJS(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:0,y:Math.floor(r.top+scrollY),width:innerWidth,height:Math.ceil(r.height)+1,scale:1};})()`);
   const image=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});
   writeFileSync(`${out}/shared-${home?'home':archive?'archive':'media'}-${width}.png`,Buffer.from(image.data,'base64'));
  }
  if(!archive){
   const count=width>=1024?3:width>=640?2:1;
   const stats=()=>evalJS(`(()=>{
     const t=document.querySelector('.media-track'), r=t.getBoundingClientRect(), slides=[...t.children];
     const visible=slides.filter(s=>{const b=s.getBoundingClientRect();return b.left>=r.left-.75&&b.right<=r.right+.75});
     return {count:visible.length,first:visible[0]?.querySelector('[data-media-id]').dataset.mediaId, controls:!document.querySelector('.media-controls').hidden,status:document.querySelector('.media-status').textContent};
   })()`);
   const settle=async predicate=>{for(let i=0;i<65;i++){const a=await stats();if(predicate(a))return a;await pause(25);}throw Error(JSON.stringify(await stats()));};
   const firstId=ids[home?0:1],lastId=ids[ids.length-count];
   const initial=await stats();
   assert.deepEqual([initial.count,initial.first,initial.controls],[count,firstId,js]);
   if(js){
    await key('Tab');await evalJS('document.querySelector(".media-track").focus()');
    assert.ok(await evalJS('document.activeElement.matches(".media-track")&&getComputedStyle(document.activeElement).outlineStyle!=="none"'));
    const total=ids.length-Number(!home);
    const status=i=>`Articles ${i}–${i+count-1} of ${total}`;
    await key('End');await settle(x=>x.first===lastId&&x.status===status(total-count+1));
    await key('Home');await settle(x=>x.first===firstId&&x.status===status(1));
    await evalJS('document.querySelector("[data-next]").click()');await settle(x=>x.first!==firstId&&x.status===status(2));
    for(let i=0;i<40&&await evalJS('document.querySelector("[data-prev]").disabled');i++)await pause(25);
    await evalJS('document.querySelector("[data-prev]").click()');await settle(x=>x.first===firstId);
    if(home&&width===390){
     await evalJS('document.querySelector(".media-track").scrollIntoView({block:"center",behavior:"instant"})');
     const p=await evalJS(`(()=>{const r=document.querySelector('.media-track').getBoundingClientRect();return {x:Math.round(r.right-35),y:Math.round(r.top+70)};})()`);
     await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});for(const n of [50,100,150,220]){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:p.x-n}]});await pause(30);}
     await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await settle(x=>x.first!==firstId);
    }
   }else{
    await evalJS('const pressTrack=document.querySelector(".media-track");pressTrack.scrollTo({left:pressTrack.scrollWidth,behavior:"instant"})');
    await settle(x=>x.first===lastId);
   }
  }
  results.push({route,width,theme,js,...state});
 }
 assert.deepEqual(errors,[]);
 writeFileSync(`${base}/browser-results.json`,JSON.stringify(results,null,2));
 console.log(JSON.stringify({cases:results.length,output:out}));
}

try{
 let tabs;for(let i=0;i<120;i++){try{tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();if(tabs.length)break;}catch{}await pause(50);}assert.ok(tabs?.length);
 socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});socket.onmessage=e=>{const x=JSON.parse(e.data);if(x.id){const p=pending.get(x.id);pending.delete(x.id);if(p)x.error?p.reject(Error(JSON.stringify(x.error))):p.resolve(x.result);}if(x.method==='Fetch.requestPaused')void serve(x.params);if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.text);if(x.method==='Runtime.consoleAPICalled'&&x.params.type==='error')errors.push(x.params.args.map(a=>a.value??a.description));};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});await call('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.removeItem('aeglysai-theme')}catch{}"});

 if(sharedPress) await runSharedPress();
 else if(companionMode) await runCompanionChecks();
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
  if(process.argv[2]==='winners'){
   const winners=await evalJS(`(()=>{
    const section=document.querySelector('#results');
    const cards=[...section.querySelectorAll('[data-placement]')];
    const luminance=color=>{
      const channels=color.match(/\\d+(?:\\.\\d+)?/g).slice(0,3).map(n=>Number(n)/255);
      return channels.map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
        .reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
    };
    const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    return { placements:cards.map(c=>c.dataset.placement), bounds:cards.map(c=>c.getBoundingClientRect().toJSON()),
      fits:cards.every(c=>c.scrollWidth<=c.clientWidth&&c.getBoundingClientRect().right<=innerWidth),
      ratios:cards.flatMap(c=>[...c.querySelectorAll('p,h3')].map(e=>contrast(getComputedStyle(e).color,getComputedStyle(c).backgroundColor))),
      headingRatio:contrast(getComputedStyle(section.querySelector('h2')).color,getComputedStyle(document.querySelector('.hx-global-event')).backgroundColor),
      section:section.getBoundingClientRect().toJSON(), links:section.querySelectorAll('a').length };
   })()`);
   assert.deepEqual(winners.placements,['1','2','3']);
   assert.equal(winners.fits,true);
   assert.equal(winners.links,0);
   assert.ok(Math.min(...winners.ratios,winners.headingRatio)>=4.5,JSON.stringify(winners));
   const [first,second,third]=winners.bounds;
   if(width<768){
    assert.equal(first.width,third.width);
    assert.equal(second.width,third.width);
    assert.ok(first.bottom<=second.top&&second.bottom<=third.top);
   }else{
    assert.equal(second.width,third.width);
    assert.equal(second.top,third.top);
    assert.ok(first.bottom<=second.top&&second.right<=third.left&&first.width>second.width);
   }
   state.winners=winners;
   if(js&&[390,1440].includes(width)){
    const {top,height}=winners.section;
    const y=top+await evalJS('scrollY');
    const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:Math.floor(y),width,height:Math.ceil(height)+1,scale:1}});
    writeFileSync(`${out}/winners-${width}-${theme}.png`,Buffer.from(shot.data,'base64'));
   }
  }
  if(archivePublic || ['gallery-live','gallery','gallery-public'].includes(process.argv[2])){
   const section='#event-photos', action=section+' [data-event-gallery-action]', first=section+' [data-speaking-photo]';
   await evalJS("document.querySelector('#event-photos').scrollIntoView({behavior:'instant'})");
   const loaded="Array.from(document.querySelectorAll('#event-photos .sp-photo:not([hidden]) img')).filter(img=>img.getClientRects().length).every(img=>img.naturalWidth>0)";
   for(let i=0;i<40;i++){if(await evalJS(loaded))break;await pause(30);}
   assert.ok(await evalJS(loaded));
   const gallery=await evalJS(`(()=>{
    const s=document.querySelector('#event-photos'), r=s.getBoundingClientRect();
    const visible=[...s.querySelectorAll('.sp-photo:not([hidden])')].filter(e=>e.getClientRects().length);
    return {y:r.top+scrollY,height:r.height,visible:visible.length,
      fits:visible.every(e=>e.getBoundingClientRect().right<=innerWidth),
      originals:[...s.querySelectorAll('[data-speaking-photo]')].every(e=>e.pathname.endsWith(${JSON.stringify(galleryWidth===3840?'.webp':'.png')})),
      alt:visible.every(e=>e.querySelector('img').alt.length>0),
      featured:visible.length>1&&visible[0].offsetWidth>visible[1].offsetWidth,
      fallback:[...s.querySelectorAll('noscript li a')].filter(a=>a.getClientRects().length).length};
   })()`);
   assert.deepEqual([gallery.visible,gallery.fits,gallery.originals,gallery.alt],[width<600?1:4,true,true,true]);
   assert.equal(gallery.featured,width>=1024);
   assert.equal(gallery.fallback,js?0:width<600?4:1);
   if(js&&[390,1440].includes(width)){
    const image=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:Math.floor(gallery.y),width,height:Math.ceil(gallery.height)+1,scale:1}});
    writeFileSync(`${out}/gallery-${width}-${theme}.png`,Buffer.from(image.data,'base64'));
   }
   const focus=selector=>evalJS(`document.querySelector(${JSON.stringify(selector)}).focus()`);
   if(js){
    await focus(action); await key('Enter');
    const dialog=await evalJS(`(()=>{
      const d=document.querySelector('#aegython-photo-viewer'), r=d.getBoundingClientRect();
      return [d.open,getComputedStyle(d).backgroundColor,getComputedStyle(d.querySelector('h2')).color,getComputedStyle(d.querySelector('img')).objectFit,
        getComputedStyle(document.body).overflow,document.activeElement.hasAttribute('data-photo-close'),
        r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight];
    })()`);
    assert.deepEqual(dialog,[true,'rgb(255, 255, 255)','rgb(23, 37, 54)','contain','hidden',true,true]);
    await key('Tab',8);
    assert.ok(await evalJS("document.activeElement.hasAttribute('data-photo-next')"));
    await key('Tab');
    assert.ok(await evalJS("document.activeElement.hasAttribute('data-photo-close')"));
    await key('End');
    assert.equal(await evalJS("document.querySelector('[data-photo-counter]').textContent"),'5 / 5');
    await key('ArrowRight');
    assert.equal(await evalJS("document.querySelector('[data-photo-counter]').textContent"),'1 / 5');
    if(width===390){
     const point=await evalJS(`(()=>{
       const r=document.querySelector('[data-viewer-stage]').getBoundingClientRect();
       return {x:Math.round(r.left+r.width*.7),y:Math.round(r.top+Math.min(r.height/2,60))};
     })()`);
     await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
     await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x-90}]});
     await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     assert.equal(await evalJS("document.querySelector('[data-photo-counter]').textContent"),'2 / 5');
     await key('Home');
    }
    if([390,1440].includes(width)){
     for(let i=0;i<40;i++){if(await evalJS(`document.querySelector('[data-viewer-image]').naturalWidth===${galleryWidth}`))break;await pause(30);}
     assert.equal(await evalJS("document.querySelector('[data-viewer-image]').naturalWidth"),galleryWidth);
     const shot=await call('Page.captureScreenshot',{format:'png'});
     writeFileSync(`${out}/overlay-${width}-${theme}.png`,Buffer.from(shot.data,'base64'));
    }
    await key('Escape');
    for(let i=0;i<20;i++){if(await evalJS("document.activeElement.hasAttribute('data-event-gallery-action')"))break;await pause(10);}
    assert.ok(await evalJS("document.activeElement.hasAttribute('data-event-gallery-action') && !document.querySelector('#aegython-photo-viewer').open && document.body.style.overflow===''"));
   }else if([390,1440].includes(width)){
    const original=await evalJS(`document.querySelector(${JSON.stringify(first)}).href`);
    await focus(first); await key('Enter');
    for(let i=0;i<40;i++){if(await evalJS(`location.href===${JSON.stringify(original)}&&document.readyState==='complete'`))break;await pause(30);}
    assert.ok(await evalJS(`location.href===${JSON.stringify(original)}&&document.images[0].naturalWidth===${galleryWidth}`));
    await load();
   }
   state.gallery=gallery;
  }
  if(videosLive){
   const track='#aegython-video-track', section='#recordings', count=width>=1280?3:width>=640?2:1;
   const select=selector=>`document.querySelector(${JSON.stringify(selector)})`;
   await evalJS(`${select(section)}.scrollIntoView({behavior:'instant'})`);
   const read=()=>evalJS(`(()=>{
    const t=document.querySelector('#aegython-video-track'), slides=[...t.children], r=t.getBoundingClientRect();
    const visible=slides.filter(s=>{const b=s.getBoundingClientRect();return b.left>=r.left-.75&&b.right<=r.right+.75});
    return {count:visible.length,ids:slides.map(s=>s.querySelector('[data-recording-id]').dataset.recordingId),
      loaded:visible.every(s=>s.querySelector('img').naturalWidth===480),
      clipped:slides.some(s=>s.scrollWidth>s.clientWidth+1), equal:new Set(slides.map(s=>s.offsetHeight)).size===1,
      links:slides.map(s=>s.querySelector('.sp-recording-copy a').href),
      status:document.querySelector('[data-video-position]').textContent,
      controls:!document.querySelector('[data-video-controls]').hidden,
      first:visible[0]?.querySelector('[data-recording-id]').dataset.recordingId};
   })()`);
   const waitFor=async predicate=>{for(let i=0;i<80;i++){const data=await read();if(predicate(data))return data;await pause(25);}throw Error(JSON.stringify(await read()));};
   const start=await waitFor(data=>data.loaded);
   assert.deepEqual(start.ids,['MSEtaGedtxU','VGZLCaIqUSg','mXZp_LtcJ0k','Uw6hD61RqNM','OLASKGI-aFw','tn5RhKbzRcw']);
   assert.deepEqual([start.count,start.clipped,start.equal,start.controls],[count,false,true,js]);
   assert.deepEqual(start.links,start.ids.map(id=>'https://www.youtube.com/watch?v='+id+(id==='VGZLCaIqUSg'?'&t=3797s':'')));
   if([390,1440].includes(width)&&theme==='dark'){
    const box=await evalJS(`(()=>{const r=${select(section)}.getBoundingClientRect();return {y:r.top+scrollY,height:r.height};})()`);
    const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:Math.floor(box.y),width,height:Math.ceil(box.height)+1,scale:1}});
    writeFileSync(`${out}/videos-${width}-${js?'js':'no-js'}.png`,Buffer.from(shot.data,'base64'));
   }
   if(js){
    assert.equal(start.status,`Videos 1–${count} of 6`);
    await evalJS(`${select('[data-video-next]')}.click()`);
    await waitFor(data=>data.first==='VGZLCaIqUSg'&&data.status===`Videos 2–${count+1} of 6`);
    await evalJS(`${select('[data-video-prev]')}.click()`);
    await waitFor(data=>data.first==='MSEtaGedtxU'&&data.status===`Videos 1–${count} of 6`);
    await key('Tab');
    await evalJS(`${select(track)}.focus()`);
    assert.ok(await evalJS(`document.activeElement===${select(track)} && getComputedStyle(document.activeElement).outlineStyle!=='none'`));
    await key('End');
    await waitFor(data=>data.status===`Videos ${7-count}–6 of 6`&&data.loaded);
    await key('Home');
    await waitFor(data=>data.first==='MSEtaGedtxU'&&data.status===`Videos 1–${count} of 6`);
    if(width===390){
     const p=await evalJS(`(()=>{const r=${select(track)}.getBoundingClientRect();return {x:Math.round(r.left+r.width*.83),y:Math.round(r.top+75)};})()`);
     await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
     for(const fraction of [.25,.5,.75,1]){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:Math.round(p.x-225*fraction)}]});await pause(30);}
     await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await waitFor(data=>data.first!=='MSEtaGedtxU');
     assert.equal(await evalJS('document.querySelectorAll("iframe").length'),0);
    }
   }else{
    await evalJS(`${select(track)}.scrollLeft=${select(track)}.scrollWidth`);
    await waitFor(data=>data.first===start.ids[6-count]&&data.loaded);
    assert.equal(await evalJS('document.querySelectorAll("iframe").length'),0);
   }
   state.videoCarousel={visible:count,links:start.links,keyboard:js};
  }
  if(judgesFixture){
   const count=width>=1024?4:width>=600?2:1;
   const inspect=()=>evalJS(`(()=>{
     const panel=document.querySelector('#event-judges'), track=panel.querySelector('#aegython-judge-track'), details=panel.querySelector('details');
     const photo=panel.querySelector('img'), r=panel.getBoundingClientRect(), t=track.getBoundingClientRect(), slides=[...track.children];
     const visible=slides.filter(el=>{const b=el.getBoundingClientRect();return b.left>=t.left-1&&b.right<=t.right+1;});
     return {cards:slides.length, visible:visible.length, names:slides.map(el=>el.querySelector('h3').textContent),
       first:visible[0]?.querySelector('h3').textContent, initials:panel.querySelectorAll('.hx-judge-initials').length,
       open:details.open, clips:slides.some(el=>el.scrollWidth>el.clientWidth+1),
       photoLoaded:photo.complete&&photo.naturalWidth>0,radius:getComputedStyle(photo).borderRadius,
       controls:getComputedStyle(panel.querySelector('[data-judge-controls]')).display!=='none',
       position:panel.querySelector('[data-judge-position]').textContent,y:r.top+scrollY,height:r.height};
   })()`);
   const settle=async predicate=>{for(let i=0;i<80;i++){const x=await inspect();if(predicate(x))return x;await pause(25);}throw Error(JSON.stringify(await inspect()));};
   await evalJS('document.querySelector("#event-judges").scrollIntoView({behavior:"instant"})');
   const start=await settle(x=>x.photoLoaded);
   assert.deepEqual([start.cards,start.visible,start.initials,start.open,start.clips,start.radius,start.controls],
    [11,count,judgesPublic?0:10,false,false,'50%',js]);
   assert.equal(new Set(start.names).size,11);
   if(judgesPublic)assert.deepEqual(start.names.slice(0,5),['Rohit Kumar','Mahim Hingorani','Zarjish Bashar','DevenYadav','Saiprasad Charudatta Shrikhande']);
   const image=async label=>{
    await evalJS('document.activeElement.blur();document.querySelector("#event-judges").scrollIntoView({behavior:"instant"})');
    const {y,height}=await inspect();
    const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:Math.floor(y),width,height:Math.ceil(height)+1,scale:1}});
    writeFileSync(`${out}/judges-${label}-${width}-${theme}.png`,Buffer.from(shot.data,'base64'));
   };
   if(js){
    const counter=i=>count===1?`${i} of 11`:`${i}–${i+count-1} of 11`;
    assert.equal(start.position,counter(1));
    if([390,768,1440].includes(width)&&theme==='dark')await image('carousel');
    await evalJS('document.querySelector("[data-judge-next]").click()');
    await settle(x=>x.first===start.names[1]&&x.position===counter(2));
    await evalJS('document.querySelector("[data-judge-prev]").click()');
    await settle(x=>x.first===start.names[0]&&x.position===counter(1));
    await key('Tab');
    await evalJS('document.querySelector("#aegython-judge-track").focus()');
    assert.ok(await evalJS('getComputedStyle(document.activeElement).outlineStyle!=="none"'));
    await key('End');
    await settle(x=>x.first===start.names[11-count]&&x.position===counter(12-count));
    await key('Home');
    await settle(x=>x.first===start.names[0]&&x.position===counter(1));
    if(width===390){
     const p=await evalJS(`(()=>{const r=document.querySelector('#aegython-judge-track').getBoundingClientRect();return {x:Math.round(r.left+r.width*.83),y:Math.round(r.top+65)};})()`);
     await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
     for(const fraction of [.25,.5,.75,1]){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:Math.round(p.x-220*fraction)}]});await pause(30);}
     await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await settle(x=>x.first!==start.names[0]&&x.visible===1);
    }
   }else{
    await evalJS('const judgeTrack=document.querySelector("#aegython-judge-track");judgeTrack.scrollLeft=judgeTrack.scrollWidth');
    await settle(x=>x.first===start.names[11-count]);
   }
   await key('Tab');
   await evalJS('document.querySelector("#event-judges summary").focus()');
   assert.ok(await evalJS('getComputedStyle(document.activeElement).outlineStyle!=="none"'));
   await key('Enter');
   const expanded=await settle(x=>x.open&&x.visible===11);
   assert.equal(expanded.controls,false);
   assert.deepEqual(expanded.names,start.names);
   if(judgesPublic&&[390,1440].includes(width)&&theme==='dark'&&js){
    assert.ok(await evalJS(`(async()=>{const photos=[...document.querySelectorAll('#event-judges img')];photos.forEach(photo=>photo.loading='eager');await Promise.all(photos.map(photo=>photo.decode()));return photos.every(photo=>photo.naturalWidth>0);})()`));
    await image('all');
   }
   await evalJS('document.querySelector("#event-judges summary").focus()');
   await key('Enter');
   await settle(x=>!x.open&&x.visible===count);
   state.judgesFixture={start,expanded};
  }
  if(pressLive){
   const articleUrl='https://newsmonitor.in/practical-headlines-a-grand-conclave-of-ai-in-ranchi-competition-among-132-teams-from-4-countries/';
   await evalJS('document.querySelector("#event-coverage").scrollIntoView({behavior:"instant"})');
   const press=await evalJS(`(()=>{
    const s=document.querySelector('#event-coverage'), r=s.getBoundingClientRect(), items=[...s.querySelectorAll('[data-coverage-id]')];
    return {y:r.top+scrollY,height:r.height,ids:items.map(e=>e.dataset.coverageId),wide:getComputedStyle(s.querySelector('ul')).gridTemplateColumns.split(' ').length,
     clips:items.some(e=>e.scrollWidth>e.clientWidth+1),url:s.querySelector('a').href,
     hasImage:!!s.querySelector('img:not([data-editorial-fallback-icon]),iframe,object'),langs:items.map(e=>e.querySelector('h3').lang)};
   })()`);
   assert.deepEqual(press.ids,['purvanchal-surya-grand-finale','news-monitor-grand-finale']);
   assert.deepEqual([press.wide,press.clips,press.url,press.hasImage,press.langs],[width>=768?2:1,false,articleUrl,false,['hi','hi']]);
   if([390,1440].includes(width)&&theme==='dark'){
    const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:Math.floor(press.y),width,height:Math.ceil(press.height)+1,scale:1}});
    writeFileSync(`${out}/press-${width}-${js?'js':'no-js'}.png`,Buffer.from(shot.data,'base64'));
   }
   await key('Tab');
   await evalJS('document.querySelector("#event-coverage a").focus()');
   assert.ok(await evalJS('document.activeElement.matches("#event-coverage a") && getComputedStyle(document.activeElement).outlineStyle!=="none"'));
   assert.ok(await evalJS('document.activeElement.target==="_blank" && document.activeElement.relList.contains("noopener")'));
   state.press=press;
  }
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
   const baseline=readFileSync(resolve(process.env.POSTEVENT_BASELINE_DIST ?? resolve(base,'before-dist'),'hackathons/index.html'),'utf8');
   const content=baseline.slice(baseline.indexOf('class="hackathon-experience hx-global-event"'),baseline.indexOf('</main>'));
   const ids=[...new Set([...content.replace(/<script\b[\s\S]*?<\/script>/g,'').matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]))];
   const loadAnchor=async id=>{
     const url='http://localhost:4321/hackathons/?anchor='+Date.now()+'#'+encodeURIComponent(id);
     if(live) await call('Page.navigate',{url});
     else { await load(); await evalJS(`location.hash=${JSON.stringify(encodeURIComponent(id))}`); }
     const expected = live ? url : await evalJS('location.href.split("#")[0]') + '#' + encodeURIComponent(id);
     for(let i=0;i<100;i++){
       if(await evalJS(`location.href===${JSON.stringify(expected)}&&document.readyState==='complete'`))return;
       await pause(20);
     }
     throw Error('Anchor navigation timed out');
   };
   for(const js of [true,false]){
     await call('Emulation.setScriptExecutionDisabled',{value:!js});
     const failed=[];
     for(const id of ids){
       if((pressLive||videosLive||judgesFixture) && ['aegython-photo-viewer','aegython-photo-heading','aegython-photo-description'].includes(id))continue;
       await loadAnchor(id);
       const target=await evalJS(`(()=>{const el=document.getElementById(${JSON.stringify(id)});return !!el&&(el.matches("svg title, svg desc")||el.checkVisibility({contentVisibilityAuto:true}))&&(!el.closest('details[data-event-archive]')||el.closest('details[data-event-archive]').open);})()`);
       if(!target)failed.push(id);
     }
     results.push({js,anchors:ids.length-((pressLive||videosLive||judgesFixture)?3:0),failed});
     assert.deepEqual(failed,[]);
   if(await evalJS('!!document.querySelector("[data-speaking-photo]")')){
     await loadAnchor('event-photos');
     const opener='[data-speaking-photo]';
     assert.match(await evalJS(`document.querySelector('${opener}').href`), /\.(?:png|webp)$/);
     if(js){
       await evalJS(`document.querySelector('${opener}').focus()`);
       await key('Enter');
       assert.equal(await evalJS('document.querySelector("[data-speaking-lightbox]").open'),true);
       assert.equal(await evalJS('document.activeElement.matches("[data-photo-close]")'),true);
       assert.equal(await evalJS('document.querySelector("[data-photo-counter]").textContent'),'1 / 5');
       await key('ArrowRight');
       assert.equal(await evalJS('document.querySelector("[data-photo-counter]").textContent'),'2 / 5');
       assert.equal(await evalJS('document.querySelector("[data-viewer-image]").alt'),galleryWidth===3840?'A group in AEGYTHON hoodies and a trophy presentation. Private meeting panel obscured.':'Synthetic slide with letter B');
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
     await evalJS('document.querySelector("[data-video-thumbnail]").scrollIntoView({behavior:"instant"})');
     for(let i=0;i<40;i++){if(await evalJS('document.querySelector("[data-video-thumbnail]").naturalWidth > 0'))break;await pause(30);}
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
 if(process.argv[2]==='videos-live'){
  await call('Emulation.setScriptExecutionDisabled',{value:false});
  await call('Emulation.setTouchEmulationEnabled',{enabled:false});
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:950,deviceScaleFactor:1,mobile:false});
  await load();
  await evalJS('document.querySelector("#recordings").scrollIntoView({behavior:"instant"})');
  assert.equal(await evalJS('document.querySelectorAll("iframe").length'),0);
  allowPlayerNetwork = true;
  await evalJS('document.querySelector("[data-video-play]").focus()');
  await key('Enter');
  assert.equal(await evalJS('document.querySelector("#recordings iframe").src'),'https://www.youtube-nocookie.com/embed/MSEtaGedtxU');
  await pause(3500);
  const shot=await call('Page.captureScreenshot',{format:'png'});
  writeFileSync(`${out}/inline-playback.png`,Buffer.from(shot.data,'base64'));
 }
 writeFileSync(`${base}/${before?'before':process.env.POSTEVENT_DIST?'fixture':'after'}-results.json`,JSON.stringify({results,errors,missing,output:out},null,2));console.log(JSON.stringify({cases:results.length,output:out}));
 }
}finally{socket?.close();chrome.kill();}
