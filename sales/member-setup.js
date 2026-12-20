/* Member setup: right after sign-up (and for older accounts), the member
   1) confirms their email with the emailed link or 6-digit code (when the shop's email sending is on), then
   2) turns on alerts on this phone, linked to their account.
   Alerts are only alerts: they are not a sign-in and prove nothing about who holds the phone.
   The one-phone rule is kept by the server (a new sign-in signs every other device out). */
(function(){
'use strict';
const TOK='mmm-wallet-token', DONE='mmm-setup-alerts';
const API=(localStorage.getItem('mmm-wallet-api')||(location.hostname==='localhost'||location.hostname==='127.0.0.1'?'http://localhost:5005':location.origin)).replace(/\/$/,'');
const raw=window.fetch.bind(window);
let open=false, policy=null;

async function call(path,opt){const h={'Content-Type':'application/json'};const t=localStorage.getItem(TOK);if(t)h.Authorization='Bearer '+t;
 const r=await raw(API+path,Object.assign({cache:'no-store'},opt||{},{headers:h}));let j={};try{j=await r.json()}catch(e){}
 if(!r.ok)throw Object.assign(new Error(j.error||('Error '+r.status)),{status:r.status,data:j});return j}

// Any member request that comes back "confirm your email first" opens the setup screen.
window.fetch=async function(){const r=await raw.apply(window,arguments);
 try{if(r.status===403&&!open){r.clone().json().then(j=>{if(j&&j.code==='VERIFY_EMAIL')start()}).catch(()=>{})}}catch(e){}
 return r};

const css=`.ms-wrap{position:fixed;inset:0;z-index:9999;background:rgba(48,36,92,.55);display:flex;align-items:flex-end;justify-content:center;padding:0}
.ms{background:#fff;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));font-size:15px;line-height:1.45;font-family:var(--sans,system-ui,-apple-system,sans-serif);color:#2c2547;box-shadow:0 -8px 30px rgba(0,0,0,.18)}
@media(min-width:600px){.ms-wrap{align-items:center}.ms{border-radius:22px}}
.ms h2{font-size:22px;font-weight:800;line-height:1.2;margin:0 0 8px;color:#4f3a9a}.ms p{margin:6px 0}.ms small{color:#6b6488}
.ms .steps{display:flex;gap:6px;margin:0 0 14px}.ms .steps i{flex:1;height:5px;border-radius:5px;background:#e6e0f5}.ms .steps i.on{background:#9b86e0}
.ms label{display:block;margin:12px 0 4px;font-weight:600;font-size:14px}
.ms input{width:100%;box-sizing:border-box;font:600 24px/1 ui-monospace,monospace;letter-spacing:.35em;text-align:center;padding:14px;border:2px solid #d9d0f2;border-radius:14px}
.ms input:focus{outline:none;border-color:#9b86e0}
.ms .b{display:block;width:100%;margin-top:12px;padding:14px;border:0;border-radius:14px;background:#7a62d3;color:#fff;font-size:16px;font-weight:700;font-family:inherit;cursor:pointer}
.ms .b[disabled]{opacity:.55}.ms .g{background:#f1edfb;color:#4f3a9a}.ms .l{background:none;color:#4f3a9a;padding:10px;font-weight:600}
.ms .note{margin-top:12px;padding:11px 12px;border-radius:12px;background:#efe9fb;color:#47388a;font-size:13.5px}
.ms .bad{margin-top:10px;padding:10px 12px;border-radius:12px;background:#fde8ee;color:#8a2442;font-size:14px}
.ms .ok{margin-top:10px;padding:10px 12px;border-radius:12px;background:#e3f6ee;color:#1f6b4c;font-size:14px}`;

let box;
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function sheet(){if(box)return box;const st=el('style');st.textContent=css;document.head.appendChild(st);
 const w=el('div','ms-wrap');w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','ms-h');
 box=el('div','ms');w.appendChild(box);document.body.appendChild(w);document.documentElement.style.overflow='hidden';return box}
function close(reload){const w=box&&box.parentNode;if(w)w.remove();box=null;open=false;document.documentElement.style.overflow='';if(reload)location.reload();else if(window.MMMSetupBadge&&MMMSetupBadge.refresh)setTimeout(MMMSetupBadge.refresh,300)}
function head(step,total,title,text){const b=sheet();b.textContent='';
 if(total>1){const s=el('div','steps');for(let i=1;i<=total;i++)s.appendChild(el('i',i<=step?'on':''));b.appendChild(s)}
 const h=el('h2','',title);h.id='ms-h';h.tabIndex=-1;b.appendChild(h);if(text)b.appendChild(el('p','',text));setTimeout(()=>h.focus(),30);return b}
function msg(b,cls,t){let m=b.querySelector('.ms-msg');if(!m){m=el('div','ms-msg');m.setAttribute('aria-live','polite');b.appendChild(m)}m.textContent='';if(t)m.appendChild(el('div',cls,t))}

// ---- step 1: email code
function emailStep(st,total,after){after=after||alertStep;
 const b=head(1,total,'Confirm your email','To protect your account and your credit, we need to know this email is yours. We\u2019ll email a confirm link (and a 6-digit code) to '+st.email+'.');
 const send=el('button','b','Email me the link');send.type='button';b.appendChild(send);
 const form=el('div');form.hidden=true;
 const lab=el('label','','6-digit code from the email');lab.htmlFor='ms-code';
 const inp=el('input');inp.id='ms-code';inp.inputMode='numeric';inp.autocomplete='one-time-code';inp.maxLength=6;inp.pattern='[0-9]*';
 const go=el('button','b','Confirm');go.type='button';const again=el('button','b l','Send a new email');again.type='button';
 const tapped=el('button','b g','I tapped the link');tapped.type='button';
 form.append(tapped,lab,inp,go,again);b.appendChild(form);
 b.appendChild(el('div','note','Wrong email on your account? Contact Magic Mouse Memories and we\u2019ll fix it for you.'));
 async function doSend(){send.disabled=again.disabled=true;msg(b);
  try{const j=await call('/api/verify/email/send',{method:'POST'});if(j.verified)return after(total);
   send.hidden=true;form.hidden=false;msg(b,'ok','Email sent to '+j.sentTo+'. Tap the link in it (it works for 48 hours), then come back here. Or type the code from the email below (10 minutes). Check spam if you don\u2019t see it.')}
  catch(e){msg(b,'bad',e.message)}send.disabled=again.disabled=false}
 send.onclick=doSend;again.onclick=doSend;
 // email-link v1: the link is confirmed in the browser the email opens; back in the app, check the server
 let done=false;async function recheck(say){if(done)return;try{const v=await call('/api/verify/status');if(v.verified){done=true;document.removeEventListener('visibilitychange',vis);return after(total)}if(say)msg(b,'bad','Not confirmed yet. Open the newest email from Magic Mouse Memories and tap the link, then tap the button on that page.')}catch(e){if(say)msg(b,'bad',e.message)}}
 function vis(){if(!document.hidden&&!form.hidden)recheck(false)}document.addEventListener('visibilitychange',vis);
 tapped.onclick=()=>recheck(true);
 inp.addEventListener('input',()=>{inp.value=inp.value.replace(/\D/g,'').slice(0,6);if(inp.value.length===6)go.click()});
 go.onclick=async()=>{if(inp.value.length!==6){msg(b,'bad','Type the 6 numbers from the email.');return}go.disabled=true;
  try{await call('/api/verify/email/check',{method:'POST',body:JSON.stringify({code:inp.value})});done=true;document.removeEventListener('visibilitychange',vis);after(total)}
  catch(e){msg(b,'bad',e.message);inp.select()}go.disabled=false};
}

// ---- step 2: alerts on this phone
function alertStep(total){
 const step=total>1?2:1;const M=window.MMMPush;
 const b=head(step,total,'Turn on alerts on this phone','Get an alert when a new item, preorder or closet piece is posted, and about your account. You can silence them later in your phone\u2019s Settings.');
 const finish=el('button','b g','Done');finish.type='button';finish.onclick=()=>{localStorage.setItem(DONE,'1');close(true)};
 const skip=el('button','b l','Not now');skip.type='button';skip.onclick=()=>{localStorage.setItem(DONE,'later');close(true)};
 const why=M?M.why():'browser';
 if(why==='home'||!M){
  b.appendChild(el('div','note',why==='home'
   ?'On iPhone, alerts only work from the Home Screen app. Tap the Share button, then \u201cAdd to Home Screen\u201d. Open MMM Sales from your Home Screen and sign in there. Your account moves to the app, and we\u2019ll ask about alerts then.'
   :'This browser can\u2019t show alerts. You can still use your account here.'));
  skip.textContent='Continue without alerts';b.appendChild(skip);return}
 if(('Notification' in window)&&Notification.permission==='denied'){
  b.appendChild(el('div','bad','Alerts are blocked for MMM Sales on this phone. To allow them: Settings \u203a Notifications \u203a MMM Sales \u203a Allow Notifications. Then open this page again.'));
  skip.textContent='Continue without alerts';b.appendChild(skip);return}
 const on=el('button','b','Turn on alerts');on.type='button';b.append(on,skip);
 on.onclick=async()=>{on.disabled=true;msg(b);
  try{const s=await M.enable();await call('/api/me/alerts',{method:'POST',body:JSON.stringify({endpoint:s.endpoint})});
   on.remove();skip.remove();msg(b,'ok','Alerts are on and linked to your account on this phone.');b.appendChild(finish)}
  catch(e){on.disabled=false;
   if(e.code==='denied'||(('Notification' in window)&&Notification.permission==='denied')){on.remove();skip.textContent='Continue without alerts';
    msg(b,'bad','Alerts weren\u2019t allowed, so they\u2019re off. You can allow them later: Settings \u203a Notifications \u203a MMM Sales.')}
   else msg(b,'bad',e.message||'Alerts couldn\u2019t be turned on. Try again.')}};
}

async function start(){
 if(open||!localStorage.getItem(TOK))return;open=true;
 let st;try{st=await call('/api/verify/status')}catch(e){open=false;return}
 const needEmail=st.required&&!st.verified;
 if(needEmail){emailStep(st,2);return}
 // alerts: once per device, unless already linked here
 if(localStorage.getItem(DONE)){open=false;return}
 let ep='';try{const r=await navigator.serviceWorker?.getRegistration();const s=r&&await r.pushManager.getSubscription();ep=s?s.endpoint:''}catch(e){}
 try{const a=await call('/api/me/alerts'+(ep?'?endpoint='+encodeURIComponent(ep):''));if(a.thisDevice){localStorage.setItem(DONE,'1');open=false;return}}catch(e){open=false;return}
 alertStep(1);
}

// Sign-in note: signing in on this phone moves the account here.
async function note(){const card=document.getElementById('si-card');if(!card)return;
 try{policy=await call('/api/verify/policy')}catch(e){return}
 if(!policy.oneDevice||card.querySelector('.ms-one'))return;
 const p=el('p','fine ms-one','One phone per account: signing in here moves your account to this phone and signs out your other phone. Lost or new phone? Sign in here with a link sent to your email.');
 p.style.textAlign='left';const m=document.getElementById('si-msg');card.insertBefore(p,m||null)}

// setup-badge v1: the account page's setup list opens one step on its own when the member taps it.
async function openEmail(){if(open||!localStorage.getItem(TOK))return;open=true;
 let st;try{st=await call('/api/verify/status')}catch(e){open=false;return}
 if(st.verified){close(true);return}
 emailStep(st,1,()=>{const b=head(1,1,'Email confirmed','Thanks! Your email is confirmed.');const d=el('button','b','Done');d.type='button';d.onclick=()=>close(true);b.appendChild(d)})}
function openAlerts(){if(open)return;open=true;alertStep(1)}
window.MMMSetup={start,email:openEmail,alerts:openAlerts};
function boot(){start();note();
 // a new account or a new sign-in on this page: run setup once the key appears
 let last=localStorage.getItem(TOK);setInterval(()=>{const t=localStorage.getItem(TOK);if(t&&t!==last){last=t;localStorage.removeItem(DONE);start()}last=t},1500)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
