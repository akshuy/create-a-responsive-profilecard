const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const dir = path.resolve('work/edge-test-profile-' + Date.now());
fs.mkdirSync(dir, {recursive:true});
const browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'
], {stdio:'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let port;
  for(let i=0;i<100;i++) {
    try { port=Number(fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0]); if(port) break; } catch {}
    await sleep(100);
  }
  if(!port) throw Error('Browser did not start');
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let seq=0; const pending=new Map(); const errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)} else if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));};
  function send(method,params={}) {return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
  async function evalPage(expression) {const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
  await send('Page.navigate',{url:pathToFileURL(path.resolve('outputs/index.html')).href});
  for(let i=0;i<100;i++){if(await evalPage("document.readyState === 'complete' && !!document.querySelector('#name')?.textContent")) break;await sleep(50);}
  const assert=(v,msg)=>{if(!v) throw Error(msg);};
  assert(await evalPage("document.documentElement.dataset.theme") === 'dark','Device theme');
  await evalPage("document.querySelector('#theme-toggle').click()");
  assert(await evalPage("document.documentElement.dataset.theme") === 'light','Toggle theme');
  await send('Page.reload'); await sleep(500);
  assert(await evalPage("document.documentElement.dataset.theme") === 'light','Theme persistence');
  for(const [route,check] of [['profile',"data.name === 'Akshay' && data.location === 'India'"],['skills',"data.length === 3 && data[0].name === 'Python & Django'"],['contact',"!!data.Email && !!data.GitHub && !!data.LinkedIn && !!data.Upwork"]]){
    await evalPage("document.querySelector('[data-route="+route+"]').click()");
    assert(await evalPage("document.querySelector('#status').textContent") === 'Loading…','Loading '+route);
    await sleep(400);
    assert(await evalPage("(()=>{const data=JSON.parse(document.querySelector('#json').textContent);return "+check+"})()"),'Response '+route);
    assert(await evalPage("document.querySelector('#status').textContent") === '200 OK','Status '+route);
  }
  await send('Page.bringToFront');
  await evalPage("document.querySelector('#copy').scrollIntoView({block:'center'})");
  const rect = await evalPage("(()=>{const r=document.querySelector('#copy').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...rect});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...rect});
  await sleep(700);
  assert(await evalPage("document.querySelector('#copy').textContent") === 'Copied!','Copy feedback: ' + await evalPage("document.querySelector('#copy').textContent"));
  const clipboardCheck = require("node:child_process").spawnSync("powershell.exe",["-NoProfile","-Command","if ((Get-Clipboard -Raw) -match 'Upwork') { exit 0 } else { exit 1 }"]);
  console.log("System clipboard verified:", clipboardCheck.status === 0);
  for(const width of [320,768,1440]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    await sleep(100);
    const result=await evalPage("({width:innerWidth,scroll:document.documentElement.scrollWidth,buttons:[...document.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44),json:!!document.querySelector('#json').textContent})");
    console.log('Layout',JSON.stringify(result));
    assert(result.scroll<=width && result.buttons && result.json,'Layout '+width);
  }
  assert(errors.length===0,'Console exceptions: '+errors.join('; '));
  console.log('PASS device theme, toggle, refresh persistence, 3 routes, loading, copy feedback, layouts, no exceptions');
  ws.close();
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>browser.kill());






