import fs from "node:fs";

const input = "dist/assets/index-yara-black-v22.js";
const output = "dist/assets/index-yara-cloud-v44.js";
let source = fs.readFileSync(input, "utf8");
const printLogoHex = fs.readFileSync("scripts/yara-print-logo.hex", "utf8").trim();

function replaceExact(find, replacement, label) {
  const count = source.split(find).length - 1;
  if (count === 0 && label === "restore active Supabase session after reload") {
    const messageAt = source.indexOf("Could not connect to storage");
    const suffix = "}finally{r(!1)}})()},[])";
    const suffixAt = source.indexOf(suffix, messageAt);
    if (messageAt < 0 || suffixAt < 0) throw new Error(`${label}: startup block not found`);
    source =
      source.slice(0, suffixAt) +
      "}try{let e=await YZCloud.restoreSession();e&&(e.data&&t(z7(e.data)),s({role:e.role,designerId:e.designerId}))}catch{}finally{r(!1)}})()},[])" +
      source.slice(suffixAt + suffix.length);
    return;
  }
  if (count !== 1) throw new Error(`${label}: expected one match, found ${count}`);
  source = source.replace(find, replacement);
}

function replaceCount(find, replacement, expected, label) {
  const count = source.split(find).length - 1;
  if (count !== expected) throw new Error(`${label}: expected ${expected} matches, found ${count}`);
  source = source.split(find).join(replacement);
}

function replaceSection(startMarker, endMarker, replacement, label) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error(`${label}: section markers not found`);
  source = source.slice(0, start) + replacement + source.slice(end);
}

let adapter = fs.readFileSync("scripts/cloud-adapter.txt", "utf8").trim();
adapter = adapter
  .replace(
    'else for(let t of e.tasks||[])t.designerId===t.id||await YZClient.from(`tasks`).update({status:t.status}).eq(`id`,t.id).eq(`designer_id`,t.id);await YZSaveUpdates(e,t.id)',
    'else for(let n of e.tasks||[])n.designerId===t.id&&YZAssert((await YZClient.from(`tasks`).update({status:n.status}).eq(`id`,n.id).eq(`designer_id`,t.id)).error);await YZSaveUpdates(e,t.id)'
  )
  .replace(
    'subscribe(e,t){let n=``;return setInterval(async()=>{try{let e=await YZLoadState(),r=JSON.stringify(e);r!==n&&(n=r,t(r))}catch{}},3500),()=>{}}',
    'subscribe(e,t){let n=``,r=setInterval(async()=>{try{let e=await YZLoadState(),r=JSON.stringify(e);r!==n&&(n=r,t(r))}catch{}},3500);return()=>clearInterval(r)}'
  );
adapter = adapter.replace(
  'for(let t of e.brands||[]){YZAssert((await YZClient.from(`deliverable_types`).delete().eq(`brand_id`,t.id)).error);let e=(t.deliverables||[]).map(e=>({brand_id:t.id,name:e}));e.length&&YZAssert((await YZClient.from(`deliverable_types`).insert(e)).error)}',
  'for(let t of e.brands||[]){let{data:n,error:r}=await YZClient.from(`deliverable_types`).select(`id,name`).eq(`brand_id`,t.id);YZAssert(r);let i=[...new Map((t.deliverables||[]).map(e=>String(e||``).trim()).filter(Boolean).map(e=>[e.toLowerCase(),e])).values()],a=new Set(i.map(e=>e.toLowerCase())),o=new Set((n||[]).map(e=>String(e.name||``).toLowerCase()));for(let e of n||[])a.has(String(e.name||``).toLowerCase())||YZAssert((await YZClient.from(`deliverable_types`).delete().eq(`id`,e.id)).error);let s=i.filter(e=>!o.has(e.toLowerCase())).map(e=>({brand_id:t.id,name:e}));s.length&&YZAssert((await YZClient.from(`deliverable_types`).insert(s)).error)}'
);
adapter = adapter.replace(
  'async set(e,t){let n=typeof t===`string`?JSON.parse(t):t;return await YZSaveState(n),{key:e,value:JSON.stringify(n)}}',
  'async set(e,t){let n=typeof t===`string`?JSON.parse(t):t;return globalThis.YZSaveQueue=(globalThis.YZSaveQueue||Promise.resolve()).catch(()=>{}).then(()=>YZSaveState(n)),await globalThis.YZSaveQueue,{key:e,value:JSON.stringify(n)}}'
);
let login = fs.readFileSync("scripts/cloud-login.txt", "utf8").trim();
const designers = fs.readFileSync("scripts/cloud-designers.txt", "utf8").trim();
const yaraAI = 'function YaraAI({data:e}){let[t,n]=(0,b.useState)(``),[r,i]=(0,b.useState)(!1),[a,o]=(0,b.useState)(!1),[s,c]=(0,b.useState)([]),[l,u]=(0,b.useState)(``),d=typeof window<`u`&&(window.SpeechRecognition||window.webkitSpeechRecognition),f=()=>{if(!d){u(`Voice recognition is not supported in this browser. Use Chrome or Edge.`);return}let e=new d;e.continuous=!1,e.interimResults=!0,e.lang=`en-IN`,e.onstart=()=>{i(!0),u(`Listening…`)},e.onresult=t=>{let e=Array.from(t.results).map(e=>e[0].transcript).join(` `);n(e)},e.onerror=e=>{i(!1),u(e.error===`not-allowed`?`Microphone permission was denied.`:`Voice recognition stopped. Try again.`)},e.onend=()=>{i(!1),u(`Voice captured. Review the proposed action before approving.`)},e.start()};return(0,Q.jsxs)(`div`,{className:`st-stack`,children:[(0,Q.jsxs)(`div`,{className:`st-card st-yara-ai-card`,children:[(0,Q.jsxs)(`div`,{className:`st-card-title-row`,children:[(0,Q.jsxs)(`div`,{className:`st-card-title`,children:[`Yara AI`,(0,Q.jsx)(`span`,{className:`st-ai-badge`,children:`VOICE`})]}),(0,Q.jsx)(`span`,{className:`st-muted`,children:`Approval required`})]}),(0,Q.jsx)(`p`,{className:`st-muted`,children:`Speak a question or describe a project change. Nothing is changed until you approve it.`}),(0,Q.jsxs)(`button`,{className:`st-btn st-btn-primary st-ai-mic`,onClick:f,disabled:r,children:[(0,Q.jsx)(`span`,{className:`st-ai-mic-orb ${r?`is-listening`:``}`,children:r?`◉`:`◉`}),r?` Listening…`:` Start voice conversation`]}),r&&(0,Q.jsx)(`div`,{className:`st-ai-wave`,children:Array.from({length:18},(e,t)=>(0,Q.jsx)(`i`,{style:{animationDelay:`${t*45}ms`}},t))}),u&&(0,Q.jsx)(`div`,{className:`st-settings-message`,children:l})]}),(0,Q.jsxs)(`div`,{className:`st-card`,children:[(0,Q.jsx)(`div`,{className:`st-card-title`,children:`Voice transcript`}),(0,Q.jsx)(`textarea`,{className:`st-input st-ai-transcript`,value:t,onChange:e=>n(e.target.value),placeholder:`Example: add a task for Lumen Coffee Co. and assign it to Aisha for Friday…`}),(0,Q.jsx)(`div`,{className:`st-ai-approval`,children:t.trim()?(0,Q.jsxs)(Q.Fragment,{children:[(0,Q.jsx)(`div`,{className:`st-ai-proposal`,children:(0,Q.jsxs)(Q.Fragment,{children:[(0,Q.jsx)(`strong`,{children:`Proposed command`}),(0,Q.jsx)(`span`,{children:t})]} )}),(0,Q.jsxs)(`div`,{className:`st-ai-actions`,children:[(0,Q.jsx)(`button`,{className:`st-btn st-btn-primary`,onClick:()=>{c([...s,{text:t,at:new Date().toISOString()}]),o(!0)},children:`Approve and save voice note`}),(0,Q.jsx)(`button`,{className:`st-btn`,onClick:()=>{n(``),o(!1)},children:`Clear`})]})]}):(0,Q.jsx)(`div`,{className:`st-muted`,children:`Your approved voice notes will appear here.`})}),(0,Q.jsx)(`div`,{className:`st-ai-note-list`,children:s.map((e,t)=>(0,Q.jsxs)(`div`,{className:`st-ai-note`,children:[(0,Q.jsx)(`span`,{children:`Approved`}),e.text]},t))}),a&&(0,Q.jsx)(`div`,{className:`st-settings-message`,children:`Approved. This voice note was saved in this session. Review the proposed command before applying project-data changes.`})]})]})}';

adapter = adapter
  .replace(
    'var YZRecovery=location.hash.includes(`type=recovery`)||new URLSearchParams(location.search).get(`type`)===`recovery`',
    'var YZRecovery=location.hash.includes(`type=recovery`)||new URLSearchParams(location.search).get(`type`)===`recovery`||new URLSearchParams(location.search).has(`code`)'
  )
  .replace(
    'async resetPassword(e){if(!e.trim())throw Error(`Enter your email first.`);let{error:t}=await YZClient.auth.resetPasswordForEmail(e.trim(),{redirectTo:location.origin});if(t)throw t}',
    'async resetPassword(e){if(!e.trim())throw Error(`Enter your email first.`);let t=new URL(location.origin);t.searchParams.set(`type`,`recovery`);let{error:n}=await YZClient.auth.resetPasswordForEmail(e.trim(),{redirectTo:t.toString()});if(n)throw n}'
  )
  .replace(
    'async updatePassword(e){if(e.length<8)throw Error(`Use at least 8 characters.`);let{error:t}=await YZClient.auth.updateUser({password:e});if(t)throw t;await YZClient.auth.signOut(),history.replaceState({},document.title,location.pathname),YZRecovery=!1}',
    'async updatePassword(e){if(e.length<8)throw Error(`Use at least 8 characters.`);let{data:t,error:n}=await YZClient.auth.getSession();if(n)throw n;if(!t?.session){let t=new URLSearchParams(location.search).get(`code`);if(t){let{error:e}=await YZClient.auth.exchangeCodeForSession(t);if(e)throw Error(`This reset link has expired or was already used. Request a new password reset email.`)}}let{data:r,error:i}=await YZClient.auth.getSession();if(i)throw i;if(!r?.session)throw Error(`The recovery link is not ready or has expired. Open the newest reset email link and try again.`);let{error:a}=await YZClient.auth.updateUser({password:e});if(a)throw a;history.replaceState({},document.title,location.pathname),YZRecovery=!1;let o=await YZCurrentProfile(),s=await YZLoadState();return{role:o.role,designerId:o.role===`designer`?o.id:void 0,data:s}}'
  );

adapter = adapter.replace(
  'YZCloud={async login(e,t,n){',
  'YZCloud={async restoreSession(){if(!YZClient)return null;let{data:e,error:t}=await YZClient.auth.getSession();if(t||!e?.session)return null;let n=await YZCurrentProfile(),r=await YZLoadState();return{role:n.role,designerId:n.role===`designer`?n.id:void 0,data:r}},async login(e,t,n){'
);
adapter = adapter.replace(
  'async login(e,t,n){if(!YZClient)throw Error(`Supabase could not load. Check your internet connection.`);let{error:r}=await YZClient.auth.signInWithPassword({email:e.trim(),password:t});if(r)throw r;let i=await YZCurrentProfile();if(i.role!==n)throw await YZClient.auth.signOut(),Error(n===`admin`?`This account is not a YARA administrator.`:`This account is not a designer.`);let a=await YZLoadState();return{role:i.role,designerId:i.role===`designer`?i.id:void 0,data:a}}',
  'async login(e,t,n){if(!YZClient)throw Error(`Supabase could not load. Check your internet connection.`);let r=e.trim().toLowerCase();if(n===`admin`){if(r.includes(`@`)){let{error:e}=await YZClient.auth.signInWithPassword({email:r,password:t});if(e)throw e}else{let e=await fetch(`/api/auth/login`,{method:`POST`,headers:{[`Content-Type`]:`application/json`},body:JSON.stringify({userId:r,password:t})}),n=await e.json().catch(()=>({}));if(!e.ok)throw Error(n.error||`Sign in failed.`);let{error:i}=await YZClient.auth.setSession({access_token:n.access_token,refresh_token:n.refresh_token});if(i)throw i}}else{let e=r.includes(`@`)?r:`${r}@designer.yaraofficial.com`,{error:n}=await YZClient.auth.signInWithPassword({email:e,password:t});if(n)throw n}let i=await YZCurrentProfile();if(i.role!==n)throw await YZClient.auth.signOut(),Error(n===`admin`?`This account is not a YARA administrator.`:`This account is not a designer.`);let a=await YZLoadState();return{role:i.role,designerId:i.role===`designer`?i.id:void 0,data:a}}'
);
adapter = adapter.replace(
  'username:e.login_email||``',
  'username:(e.login_email||``).endsWith(`@designer.yaraofficial.com`)?e.login_email.slice(0,-`@designer.yaraofficial.com`.length):e.login_email||``'
);
adapter = adapter.replace(
  'return{brands:s,designers:c,tasks:l,adminAuth:{username:``,password:``},settings:',
  'let{data:u}=await YZClient.auth.getUser();return{brands:s,designers:c,tasks:l,adminAuth:{username:u?.user?.user_metadata?.username||`admin`,password:``},settings:'
);

login = login
  .replace('!i.trim()||!o){d(`Enter both email and password.`)', '!i.trim()||!o){d(`Enter both ${n===`designer`?`user ID`:`email`} and password.`)')
  .replace('className:`st-label`,children:`Email`', 'className:`st-label`,children:n===`designer`?`User ID`:`Email`')
  .replace('className:`st-input`,type:`email`,placeholder:`name@example.com`', 'className:`st-input`,type:n===`designer`?`text`:`email`,placeholder:n===`designer`?`e.g. midlaj`:`name@example.com`')
  .replace('autoComplete:`email`', 'autoComplete:`username`')
  .replace('`Use the designer email invited by YARA OFFICIAL.`', '`Use the User ID and password given by YARA OFFICIAL.`');
login = login
  .replace(
    '[g,_]=(0,b.useState)(``),[v,y]=(0,b.useState)(``),x=e=>',
    '[g,_]=(0,b.useState)(``),[v,y]=(0,b.useState)(``),[E,T]=(0,b.useState)(``),[A,P]=(0,b.useState)(!1),x=e=>'
  )
  .replace(
    '!i.trim()||!o){d(`Enter both ${n===`designer`?`user ID`:`email`} and password.`)',
    '!i.trim()||!o){d(`Enter both ${n===`designer`?`user ID`:`User ID or email`} and password.`)'
  )
  .replace(
    'className:`st-label`,children:n===`designer`?`User ID`:`Email`',
    'className:`st-label`,children:n===`designer`?`User ID`:`User ID or email`'
  )
  .replace(
    'className:`st-input`,type:n===`designer`?`text`:`email`,placeholder:n===`designer`?`e.g. midlaj`:`name@example.com`',
    'className:`st-input`,type:`text`,placeholder:n===`designer`?`e.g. midlaj`:`admin or name@example.com`'
  )
  .replace(
    'C=async()=>{try{await YZCloud.resetPassword(i),d(`Password reset email sent. Check your inbox.`)}catch(e){d(e?.message||`Could not send the reset email.`)}}',
    'C=async()=>{if(!E.trim()){d(`Enter the administrator recovery email.`);return}try{await YZCloud.resetPassword(E),d(`Password reset email sent. Check your inbox.`),P(!1),T(``)}catch(e){d(e?.message||`Could not send the reset email.`)}}'
  )
  .replace(
    'n===`admin`&&(0,Q.jsx)(`button`,{type:`button`,className:`st-forgotbtn`,onClick:C,children:`Forgot password?`})',
    'n===`admin`&&(0,Q.jsxs)(Q.Fragment,{children:[(0,Q.jsx)(`button`,{type:`button`,className:`st-forgotbtn`,onClick:()=>P(e=>!e),children:A?`Cancel password reset`:`Forgot password?`}),A&&(0,Q.jsxs)(`div`,{className:`st-recoverybox`,children:[(0,Q.jsx)(`label`,{className:`st-label`,children:`Recovery email`}),(0,Q.jsx)(`input`,{className:`st-input`,type:`email`,placeholder:`name@example.com`,value:E,onChange:e=>T(e.target.value),autoComplete:`email`}),(0,Q.jsx)(`button`,{type:`button`,className:`st-btn st-btn-primary`,onClick:C,children:`Send reset email`})]})]})'
  )
  .replace(
    'n===`admin`?`Use the administrator email invited through Supabase.`:`Use the User ID and password given by YARA OFFICIAL.`',
    'n===`admin`?`Use your administrator User ID or Supabase email with your password.`:`Use the User ID and password given by YARA OFFICIAL.`'
  );
login = login.replace(
  '[g,_]=(0,b.useState)(``),[v,y]=(0,b.useState)(``),[E,T]=(0,b.useState)(``),[A,P]=(0,b.useState)(!1),x=e=>',
  '[g,_]=(0,b.useState)(``),[v,y]=(0,b.useState)(``),[E,T]=(0,b.useState)(``),[A,P]=(0,b.useState)(!1);(0,b.useEffect)(()=>{let e=YZClient?.auth.onAuthStateChange((e,t)=>{(e===`PASSWORD_RECOVERY`||YZRecovery)&&h(!0)}).data?.subscription;return()=>e?.unsubscribe()},[]);let x=e=>'
);
login = login.replace(
  'try{await YZCloud.updatePassword(g),h(!1),_(``),y(``),d(`Password changed. Sign in with your new password.`)}',
  'try{let e=await YZCloud.updatePassword(g);h(!1),_(``),y(``),d(`Password changed. Opening your dashboard...`),t(e)}'
);

adapter = adapter.replace(
  "},async signOut(){YZClient&&await YZClient.auth.signOut()}",
  "},async updateUserId(e,t){let{data:n}=await YZClient.auth.getSession(),r=n?.session?.access_token;if(!r)throw Error(`Your administrator session has expired. Please sign in again.`);let i=await fetch(`/api/account/user-id`,{method:`POST`,headers:{Authorization:`Bearer ${r}`,[`Content-Type`]:`application/json`},body:JSON.stringify({userId:e,currentPassword:t})}),a=await i.json().catch(()=>({}));if(!i.ok)throw Error(a.error||`Could not change the User ID.`);return a.user_id},async createDesigner(e,t,n){let{data:r}=await YZClient.auth.getSession(),i=r?.session?.access_token;if(!i)throw Error(`Your administrator session has expired. Please sign in again.`);let a=await fetch(`/api/designers`,{method:`POST`,headers:{Authorization:`Bearer ${i}`,[`Content-Type`]:`application/json`},body:JSON.stringify({name:e,userId:t,password:n})}),o=await a.json().catch(()=>({}));if(!a.ok)throw Error(o.error||`Could not add the designer.`);return o},async deleteDesigner(e){let{data:t}=await YZClient.auth.getSession(),n=t?.session?.access_token;if(!n)throw Error(`Your administrator session has expired. Please sign in again.`);let r=await fetch(`/api/designers/${encodeURIComponent(e)}`,{method:`DELETE`,headers:{Authorization:`Bearer ${n}`}}),i=await r.json().catch(()=>({}));if(!r.ok)throw Error(i.error||`Could not delete the designer.`);return i},async signOut(){YZClient&&await YZClient.auth.signOut()}"
);

replaceSection("var jZ=", ",RZ=", adapter, "Supabase adapter");
replaceSection("function H7(", "function U7(", login, "Supabase login");
replaceSection("function J7(", "function Y7(", designers, "cloud designer form");
replaceExact("function U7(", yaraAI + "function U7(", "Yara AI panel");
const enhancedYaraAI = fs.readFileSync("scripts/yara-ai-enhanced.txt", "utf8").trim();
source = source.replace(/function YaraAI\([\s\S]*?\}function U7\(/, enhancedYaraAI + "function U7(");
source = source.replace(/f=\(\)=>\{let t=e\.tasks\|\|\[\],[\s\S]*?\},p=\(\)=>\{/,'f=()=>{let t=e.tasks||[],n=t.filter(e=>e.status==="done").length,r=t.filter(e=>e.status==="ongoing").length,i=t.filter(e=>e.status==="hold").length,a=t.filter(e=>e.status!=="done"&&e.dueDate&&new Date(e.dueDate)<new Date).length,o=e.brands||[],s=e.designers||[],c=t.reduce((e,t)=>e+(t.updates||[]).length,0);o("Workspace context: "+t.length+" tasks across "+o.length+" brands and "+s.length+" designers. "+n+" done, "+r+" ongoing, "+i+" on hold, "+a+" overdue, with "+c+" progress updates.");window.speechSynthesis&&window.speechSynthesis.speak(new SpeechSynthesisUtterance("Here is the current workspace summary: "+t.length+" tasks, "+r+" ongoing, "+a+" overdue, and "+n+" done."))},p=()=>{');
source = source.replace(/p=\(\)=>\{if\(!t\.trim\(\)\)\{u\("Speak or type a request first\."\);return\}[\s\S]*?\},m=\(\)=>\{/, 'p=async()=>{if(!t.trim()){u("Speak or type a request first.");return}let n=t.trim(),r=n.toLowerCase(),i=r.includes("analy")||r.includes("summary")||r.includes("how many"),a=r.includes("change")||r.includes("edit")||r.includes("move")||r.includes("assign")||r.includes("add"),s=e.tasks||[],c=s.filter(e=>e.status==="done").length,l=s.filter(e=>e.status==="ongoing").length,d=s.filter(e=>e.status==="hold").length,f=s.filter(e=>e.status!=="done"&&e.dueDate&&new Date(e.dueDate)<new Date).length,h=s.reduce((e,t)=>e+(t.updates||[]).length,0),g=()=>i?`Here is the current board: ${s.length} tasks, ${l} ongoing, ${d} on hold, ${c} done, ${f} overdue, and ${h} progress updates.`:a?`I understand. I prepared this project-change proposal: ${n}. Please review and approve it before anything is saved.`:`I heard you say: ${n}. You can ask me about tasks, designers, brands, deadlines, workload, or proposed changes.`;u("Yara AI is thinking…");let m=g();try{let y=await fetch("/api/yara-ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:n,context:{brands:e.brands,designers:e.designers,tasks:e.tasks}})}),t=await y.json();t.reply&&(m=t.reply)}catch{}o(m),u("Reply ready. Approval is still required for changes."),window.speechSynthesis&&window.speechSynthesis.speak(new SpeechSynthesisUtterance(m))},m=()=>{');
source = source.replace('o=e.brands||[],s=e.designers||[],c=', 'bR=e.brands||[],s=e.designers||[],c=').replace('tasks across "+o.length+" brands', 'tasks across "+bR.length+" brands');
source = source.replace('let e=t.trim();window.speechSynthesis&&e&&window.speechSynthesis.speak(new SpeechSynthesisUtterance("I heard: "+e+". Review the proposal before approving."))','let e=t.trim();if(e){let n=e.toLowerCase(),r=n.includes("analy")?"I can analyze the current board and prepare a proposal.":n.includes("change")||n.includes("edit")||n.includes("move")?"I prepared a change proposal. Review it and approve before saving.":"I heard your request. You can ask me to analyze work or prepare an edit.";a(r),window.speechSynthesis&&window.speechSynthesis.speak(new SpeechSynthesisUtterance(r))}');
replaceExact(
  "{id:`settings`,label:`Settings`,icon:YARASettingsIcon}",
  "{id:`settings`,label:`Settings`,icon:YARASettingsIcon},{id:`yara-ai`,label:`Yara AI`,icon:YARASettingsIcon}",
  "Yara AI navigation tab"
);
replaceExact(
  "n===`settings`&&(0,Q.jsx)(YARASettings,{...e})",
  "n===`settings`&&(0,Q.jsx)(YARASettings,{...e}),n===`yara-ai`&&(0,Q.jsx)(YaraAI,{...e})",
  "Yara AI route"
);
replaceExact("M7=()=>Math.random().toString(36).slice(2,10)", "M7=()=>crypto.randomUUID()", "UUID generation");
replaceExact("let D=e=>s(e),O=()=>{s(null),p(`dashboard`)}", "let D=e=>{e.data&&t(z7(e.data)),s({role:e.role,designerId:e.designerId})},O=()=>{YZCloud.signOut(),s(null),p(`dashboard`)}", "cloud session handoff");
replaceExact(
  '}catch{let e=L7();try{await LZ.set(A7,JSON.stringify(e))}catch{a(`Could not connect to storage â€” working in-memory only, changes won\'t be saved.`)}t(e)}finally{r(!1)}})()},[])',
  '}catch{let e=L7();try{await LZ.set(A7,JSON.stringify(e))}catch{a(`Could not connect to storage â€” working in-memory only, changes won\'t be saved.`)}t(e)}try{let e=await YZCloud.restoreSession();e&&(e.data&&t(z7(e.data)),s({role:e.role,designerId:e.designerId}))}catch{}finally{r(!1)}})()},[])',
  "restore active Supabase session after reload"
);
replaceExact(
  'k=(0,b.useCallback)(async e=>{t(e);try{await LZ.set(A7,JSON.stringify(e))}catch{a(`Changes are showing locally but couldn\'t be saved to shared storage.`)}},[])',
  'k=(0,b.useCallback)(async e=>{t(e);try{await LZ.set(A7,JSON.stringify(e)),a(null)}catch{a(`Changes are showing locally but couldn\'t be saved to shared storage.`)}},[])',
  "clear storage warning after a successful save"
);
replaceSection(
  ",M=(t,n,r)=>{",
  ",N=t=>{",
  ',M=async(t,n,r)=>{await YZCloud.createDesigner(String(t||``).trim(),String(n||``).trim().toLowerCase(),String(r||``));let i=z7(await YZLoadState());t(i),a(null);return!0}',
  "secure designer creation"
);
replaceSection(
  ",N=t=>{",
  ",ee=t=>{",
  ',N=async n=>{await YZCloud.deleteDesigner(n);let r=z7(await YZLoadState());t(r),a(null);return!0}',
  "permanent designer deletion"
);
replaceExact(
  "changeOfficialPassword=(t,n)=>t!==e.adminAuth.password?!1:(k({...e,adminAuth:{...e.adminAuth,password:n}}),!0)",
  "changeOfficialPassword=()=>{alert(`Use Forgot password on the sign-in page to securely change your Supabase password.`);return!1},changeOfficialUserId=async(n,r)=>{let i=await YZCloud.updateUserId(n,r),a={...e,adminAuth:{...e.adminAuth,username:i}};t(a);return i}",
  "Supabase password management"
);
replaceExact(
  "changeAdminPassword:changeOfficialPassword,addBrandDeliverable",
  "changeAdminPassword:changeOfficialPassword,changeAdminUserId:changeOfficialUserId,addBrandDeliverable",
  "admin User ID settings handler"
);

const cloudSettings = 'function YARASettings({data:e,updateSettings:t,changeAdminPassword:n,changeAdminUserId:r}){let[i,a]=(0,b.useState)(e.settings?.studioName||`YARA OFFICIAL`),[o,s]=(0,b.useState)(e.settings?.defaultDesignerPassword||`designer123`),[c,l]=(0,b.useState)(e.settings?.recoveryCode||`YARA-RESET-2026`),[u,d]=(0,b.useState)(e.adminAuth?.username||`admin`),[f,p]=(0,b.useState)(``),[m,h]=(0,b.useState)(``),[g,_]=(0,b.useState)(!1),v=()=>{if(!i.trim()||!o.trim()||!c.trim()){h(`All settings fields are required.`);return}t({studioName:i.trim(),defaultDesignerPassword:o.trim(),recoveryCode:c.trim()}),h(`Settings saved successfully.`)},y=async()=>{let t=u.trim().toLowerCase();if(!/^[a-z0-9._-]{3,32}$/.test(t)){h(`Use 3 to 32 letters, numbers, dots, underscores, or hyphens for the User ID.`);return}if(!f){h(`Enter your current password to confirm this change.`);return}_(true),h(``);try{let n=await r(t,f);d(n),p(``),h(`User ID changed successfully. Use ${n} the next time you sign in.`)}catch(e){h(e?.message||`Could not change the User ID.`)}finally{_(!1)}};return(0,Q.jsxs)(`div`,{className:`st-stack`,children:[(0,Q.jsxs)(`div`,{className:`st-card`,children:[(0,Q.jsx)(`div`,{className:`st-card-title`,children:`Appearance`}),(0,Q.jsx)(`div`,{className:`st-muted`,children:`Choose the interface theme for the login page and studio tracker.`}),(0,Q.jsxs)(`div`,{className:`st-themechoices`,children:[(0,Q.jsx)(`button`,{className:`st-btn ${e.settings?.theme!==`light`?`is-selected`:``}`,onClick:()=>t({theme:`dark`}),children:`Black theme`}),(0,Q.jsx)(`button`,{className:`st-btn ${e.settings?.theme===`light`?`is-selected`:``}`,onClick:()=>t({theme:`light`}),children:`White theme`})]})]}),(0,Q.jsxs)(`div`,{className:`st-settings-grid`,children:[(0,Q.jsxs)(`div`,{className:`st-card`,children:[(0,Q.jsx)(`div`,{className:`st-card-title`,children:`Studio preferences`}),(0,Q.jsx)(`label`,{className:`st-label`,children:`Studio display name`}),(0,Q.jsx)(`input`,{className:`st-input`,value:i,onChange:e=>a(e.target.value)}),(0,Q.jsx)(`label`,{className:`st-label`,children:`Default password for new designers`}),(0,Q.jsx)(`input`,{className:`st-input`,value:o,onChange:e=>s(e.target.value)}),(0,Q.jsx)(`label`,{className:`st-label`,children:`Admin recovery code`}),(0,Q.jsx)(`input`,{className:`st-input`,value:c,onChange:e=>l(e.target.value)}),(0,Q.jsx)(`div`,{className:`st-muted st-settings-note`,children:`Keep this recovery code private.`}),(0,Q.jsx)(`button`,{className:`st-btn st-btn-primary`,onClick:v,children:`Save preferences`})]}),(0,Q.jsxs)(`div`,{className:`st-card`,children:[(0,Q.jsx)(`div`,{className:`st-card-title`,children:`YARA OFFICIAL security`}),(0,Q.jsx)(`div`,{className:`st-muted`,children:`Your recovery email stays unchanged and is never shown on the sign-in form.`}),(0,Q.jsx)(`label`,{className:`st-label`,children:`User ID`}),(0,Q.jsx)(`input`,{className:`st-input`,type:`text`,value:u,onChange:e=>d(e.target.value),autoComplete:`username`}),(0,Q.jsx)(`label`,{className:`st-label`,children:`Current password`}),(0,Q.jsx)(`input`,{className:`st-input`,type:`password`,value:f,onChange:e=>p(e.target.value),autoComplete:`current-password`}),(0,Q.jsx)(`button`,{className:`st-btn st-btn-primary`,onClick:y,disabled:g,children:g?`Changing User ID...`:`Change User ID`}),(0,Q.jsx)(`button`,{className:`st-btn`,style:{marginTop:10},onClick:()=>n(),children:`Password reset information`})]})]}),m&&(0,Q.jsx)(`div`,{className:`st-settings-message`,children:m})]})}';
replaceSection("function YARASettings(", "function W7(", cloudSettings, "cloud security settings");
replaceExact(
  'u=()=>{r.push(`0 0 0 rg 24 558 794 30 re f\\nBT /FB 15 Tf 1 1 1 rg 36 568 Td (YARA OFFICIAL - STUDIO TRACKER REPORT) Tj ET\\nBT /F1 8 Tf .3 .3 .3 rg 36 544 Td (${l(Q7(t))} | Complete operational report) Tj ET\\n`),i=r.length-1,o=530,a=0}',
  'u=()=>{r.push(`1 1 1 rg 0 0 595 842 re f\\nq 240 0 0 48 178 770 cm /Im1 Do Q\\n.84 .84 .84 rg 94 750 407 12 re f\\nBT /F1 7 Tf 0 0 0 rg 273 753 Td (Monthly Report) Tj ET\\nBT /F1 8 Tf .3 .3 .3 rg 24 733 Td (${l(Q7(t))} | Complete operational report) Tj ET\\n`),i=r.length-1,o=716,a=0}',
  "branded portrait PDF page header"
);
replaceExact(
  'p=(e,t,n)=>{o<90&&u(),',
  'p=(e,t,n)=>{let q=547/t.reduce((e,t)=>e+t.w,0);t=t.map(e=>({...e,w:e.w*q}));o<120&&u(),',
  "fit detailed report tables to portrait page width"
);
replaceExact(
  '.92 .92 .92 rg .65 .65 .65 RG 24 ${o-20} 794 20 re B',
  '.92 .92 .92 rg .65 .65 .65 RG 24 ${o-20} 547 20 re B',
  "portrait section heading width"
);
replaceExact(
  'a=()=>{o<60&&u();',
  'a=()=>{o<80&&u();',
  "portrait table header page break"
);
replaceExact(
  'o-h<34&&(u(),a())',
  'o-h<50&&(u(),a())',
  "portrait table row page break"
);
replaceExact(
  '24 24 m 818 24 l S',
  '24 24 m 571 24 l S',
  "portrait PDF footer rule"
);
replaceExact(
  '740 12 Td (Page ${t+1} of ${k}) Tj ET',
  '500 12 Td (Page ${t+1} of ${k}) Tj ET',
  "portrait PDF page number"
);
replaceExact(
  'let A=r.length,j=3+2*A,M=j+1,N=[]',
  'let A=r.length,j=3+2*A,M=j+1,W=M+1,N=[]',
  "reserve PDF object for company logo"
);
replaceExact(
  'N[n]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 612] /Resources << /Font << /F1 ${j} 0 R /FB ${M} 0 R >>',
  'N[n]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${j} 0 R /FB ${M} 0 R >> /XObject << /Im1 ${W} 0 R >>',
  "portrait A4 report pages"
);
replaceExact(
  'N[M]=`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;let P=`%PDF-1.4\\n%YARA\\n`',
  'N[M]=`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;N[W]=`<< /Type /XObject /Subtype /Image /Width 300 /Height 60 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length '+String(printLogoHex.length+1)+' >>\\nstream\\n'+printLogoHex+'>\\nendstream`;let P=`%PDF-1.4\\n%YARA\\n`',
  "embed supplied company logo in PDF"
);
replaceCount('for(let e=1;e<=M;e++)', 'for(let e=1;e<=W;e++)', 2, "include logo in PDF object loops");
replaceExact('xref\\n0 ${M+1}', 'xref\\n0 ${W+1}', "include logo in PDF xref count");
replaceExact('/Size ${M+1}', '/Size ${W+1}', "include logo in PDF trailer size");

source = source.replace('e.onend=()=>{i(!1),u("Voice captured. Review the proposal before approving any change.")}', 'e.onend=()=>{i(!1),u("Voice captured. Yara AI is preparing a reply.");let t=document.querySelector(".st-ai-transcript")?.value||"";window.speechSynthesis&&t&&window.speechSynthesis.speak(new SpeechSynthesisUtterance("I heard: "+t+". Review the proposal, then approve it before any project change."))}');
fs.writeFileSync(output, source);

for (const htmlPath of ["dist/index.html", "dist/client/index.html"]) {
  let html = fs.readFileSync(htmlPath, "utf8");
  html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2"><\/script>/g, "");
  html = html.replace(/<script type="module"[^>]*src="\/assets\/index-[^"]+\.js"><\/script>/, '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script type="module" crossorigin src="/assets/index-yara-cloud-v44.js"></script>');
  fs.writeFileSync(htmlPath, html);
}

const sw = `const YARA_VERSION = "v44";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request, { cache: "no-store" }));
});
`;
fs.writeFileSync("dist/sw.js", sw);

const registerSw = `if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
    registration.update();
  });
}`;
fs.writeFileSync("dist/registerSW.js", registerSw);

fs.copyFileSync(output, "dist/client/assets/index-yara-cloud-v44.js");
fs.copyFileSync("dist/sw.js", "dist/client/sw.js");
fs.copyFileSync("dist/registerSW.js", "dist/client/registerSW.js");

console.log(`Wrote ${output} (${source.length} bytes)`);
