import fs from "node:fs";

const input = "dist/assets/index-yara-black-v22.js";
const output = "dist/assets/index-yara-cloud-v35.js";
let source = fs.readFileSync(input, "utf8");
const printLogoHex = fs.readFileSync("scripts/yara-print-logo.hex", "utf8").trim();

function replaceExact(find, replacement, label) {
  const count = source.split(find).length - 1;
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
    'async updatePassword(e){if(e.length<8)throw Error(`Use at least 8 characters.`);let{data:t,error:n}=await YZClient.auth.getSession();if(n)throw n;if(!t?.session){let t=new URLSearchParams(location.search).get(`code`);if(t){let{error:e}=await YZClient.auth.exchangeCodeForSession(t);if(e)throw Error(`This reset link has expired or was already used. Request a new password reset email.`)}}let{data:r,error:i}=await YZClient.auth.getSession();if(i)throw i;if(!r?.session)throw Error(`The recovery link is not ready or has expired. Open the newest reset email link and try again.`);let{error:a}=await YZClient.auth.updateUser({password:e});if(a)throw a;await YZClient.auth.signOut(),history.replaceState({},document.title,location.pathname),YZRecovery=!1}'
  );

adapter = adapter.replace(
  'async login(e,t,n){if(!YZClient)throw Error(`Supabase could not load. Check your internet connection.`);let{error:r}=await YZClient.auth.signInWithPassword({email:e.trim(),password:t});if(r)throw r;let i=await YZCurrentProfile();if(i.role!==n)throw await YZClient.auth.signOut(),Error(n===`admin`?`This account is not a YARA administrator.`:`This account is not a designer.`);let a=await YZLoadState();return{role:i.role,designerId:i.role===`designer`?i.id:void 0,data:a}}',
  'async login(e,t,n){if(!YZClient)throw Error(`Supabase could not load. Check your internet connection.`);let r=e.trim().toLowerCase(),i=n===`designer`&&!r.includes(`@`)?`${r}@designer.yaraofficial.com`:r,{error:a}=await YZClient.auth.signInWithPassword({email:i,password:t});if(a)throw a;let o=await YZCurrentProfile();if(o.role!==n)throw await YZClient.auth.signOut(),Error(n===`admin`?`This account is not a YARA administrator.`:`This account is not a designer.`);let s=await YZLoadState();return{role:o.role,designerId:o.role===`designer`?o.id:void 0,data:s}}'
);
adapter = adapter.replace(
  'username:e.login_email||``',
  'username:(e.login_email||``).endsWith(`@designer.yaraofficial.com`)?e.login_email.slice(0,-`@designer.yaraofficial.com`.length):e.login_email||``'
);

login = login
  .replace('!i.trim()||!o){d(`Enter both email and password.`)', '!i.trim()||!o){d(`Enter both ${n===`designer`?`user ID`:`email`} and password.`)')
  .replace('className:`st-label`,children:`Email`', 'className:`st-label`,children:n===`designer`?`User ID`:`Email`')
  .replace('className:`st-input`,type:`email`,placeholder:`name@example.com`', 'className:`st-input`,type:n===`designer`?`text`:`email`,placeholder:n===`designer`?`e.g. midlaj`:`name@example.com`')
  .replace('autoComplete:`email`', 'autoComplete:`username`')
  .replace('`Use the designer email invited by YARA OFFICIAL.`', '`Use the User ID and password given by YARA OFFICIAL.`');
login = login.replace(
  '[g,_]=(0,b.useState)(``),[v,y]=(0,b.useState)(``),x=e=>',
  '[g,_]=(0,b.useState)(``),[v,y]=(0,b.useState)(``);(0,b.useEffect)(()=>{let e=YZClient?.auth.onAuthStateChange((e,t)=>{(e===`PASSWORD_RECOVERY`||YZRecovery)&&h(!0)}).data?.subscription;return()=>e?.unsubscribe()},[]);let x=e=>'
);

adapter = adapter.replace(
  "},async signOut(){YZClient&&await YZClient.auth.signOut()}",
  "},async createDesigner(e,t,n){let{data:r}=await YZClient.auth.getSession(),i=r?.session?.access_token;if(!i)throw Error(`Your administrator session has expired. Please sign in again.`);let a=await fetch(`/api/designers`,{method:`POST`,headers:{Authorization:`Bearer ${i}`,[`Content-Type`]:`application/json`},body:JSON.stringify({name:e,userId:t,password:n})}),o=await a.json().catch(()=>({}));if(!a.ok)throw Error(o.error||`Could not add the designer.`);return o},async deleteDesigner(e){let{data:t}=await YZClient.auth.getSession(),n=t?.session?.access_token;if(!n)throw Error(`Your administrator session has expired. Please sign in again.`);let r=await fetch(`/api/designers/${encodeURIComponent(e)}`,{method:`DELETE`,headers:{Authorization:`Bearer ${n}`}}),i=await r.json().catch(()=>({}));if(!r.ok)throw Error(i.error||`Could not delete the designer.`);return i},async signOut(){YZClient&&await YZClient.auth.signOut()}"
);

replaceSection("var jZ=", ",RZ=", adapter, "Supabase adapter");
replaceSection("function H7(", "function U7(", login, "Supabase login");
replaceSection("function J7(", "function Y7(", designers, "cloud designer form");
replaceExact("M7=()=>Math.random().toString(36).slice(2,10)", "M7=()=>crypto.randomUUID()", "UUID generation");
replaceExact("let D=e=>s(e),O=()=>{s(null),p(`dashboard`)}", "let D=e=>{e.data&&t(z7(e.data)),s({role:e.role,designerId:e.designerId})},O=()=>{YZCloud.signOut(),s(null),p(`dashboard`)}", "cloud session handoff");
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
  "changeOfficialPassword=()=>{alert(`Use Forgot password on the sign-in page to securely change your Supabase password.`);return!1}",
  "Supabase password management"
);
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

fs.writeFileSync(output, source);

for (const htmlPath of ["dist/index.html", "dist/client/index.html"]) {
  let html = fs.readFileSync(htmlPath, "utf8");
  html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2"><\/script>/g, "");
  html = html.replace(/<script type="module"[^>]*src="\/assets\/index-[^"]+\.js"><\/script>/, '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script type="module" crossorigin src="/assets/index-yara-cloud-v35.js"></script>');
  fs.writeFileSync(htmlPath, html);
}

const sw = `const YARA_VERSION = "v35";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(key => caches.delete(key)));
    await self.clients.claim();
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    await Promise.all(windows.map(client => client.navigate(client.url)));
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

fs.copyFileSync(output, "dist/client/assets/index-yara-cloud-v35.js");
fs.copyFileSync("dist/sw.js", "dist/client/sw.js");
fs.copyFileSync("dist/registerSW.js", "dist/client/registerSW.js");

console.log(`Wrote ${output} (${source.length} bytes)`);
