import fs from "node:fs";

const input = "dist/assets/index-yara-black-v22.js";
const output = "dist/assets/index-yara-cloud-v28.js";
let source = fs.readFileSync(input, "utf8");

function replaceExact(find, replacement, label) {
  const count = source.split(find).length - 1;
  if (count !== 1) throw new Error(`${label}: expected one match, found ${count}`);
  source = source.replace(find, replacement);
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
const login = fs.readFileSync("scripts/cloud-login.txt", "utf8").trim();
const designers = fs.readFileSync("scripts/cloud-designers.txt", "utf8").trim();

adapter = adapter.replace(
  "},async signOut(){YZClient&&await YZClient.auth.signOut()}",
  "},async createDesigner(e,t,n){let{data:r}=await YZClient.auth.getSession(),i=r?.session?.access_token;if(!i)throw Error(`Your administrator session has expired. Please sign in again.`);let a=await fetch(`/api/designers`,{method:`POST`,headers:{Authorization:`Bearer ${i}`,[`Content-Type`]:`application/json`},body:JSON.stringify({name:e,email:t,password:n})}),o=await a.json().catch(()=>({}));if(!a.ok)throw Error(o.error||`Could not add the designer.`);return o},async signOut(){YZClient&&await YZClient.auth.signOut()}"
);

replaceSection("var jZ=", ",RZ=", adapter, "Supabase adapter");
replaceSection("function H7(", "function U7(", login, "Supabase login");
replaceSection("function J7(", "function Y7(", designers, "cloud designer form");
replaceExact("M7=()=>Math.random().toString(36).slice(2,10)", "M7=()=>crypto.randomUUID()", "UUID generation");
replaceExact("let D=e=>s(e),O=()=>{s(null),p(`dashboard`)}", "let D=e=>{e.data&&t(z7(e.data)),s({role:e.role,designerId:e.designerId})},O=()=>{YZCloud.signOut(),s(null),p(`dashboard`)}", "cloud session handoff");
replaceSection(
  ",M=(t,n,r)=>{",
  ",N=t=>{",
  ',M=async(t,n,r)=>{await YZCloud.createDesigner(String(t||``).trim(),String(n||``).trim().toLowerCase(),String(r||``));let i=z7(await YZLoadState());await k(i);return!0}',
  "secure designer creation"
);
replaceExact(
  "changeOfficialPassword=(t,n)=>t!==e.adminAuth.password?!1:(k({...e,adminAuth:{...e.adminAuth,password:n}}),!0)",
  "changeOfficialPassword=()=>{alert(`Use Forgot password on the sign-in page to securely change your Supabase password.`);return!1}",
  "Supabase password management"
);
replaceExact(
  '};u();let m=[{Metric:`Report month`',
  '};r.push(`1 1 1 rg 0 0 595 842 re f\nBT /FB 68 Tf 0 0 0 rg 228 768 Td (yara) Tj ET\n.84 .84 .84 rg 94 750 407 12 re f\nBT /F1 7 Tf 0 0 0 rg 273 753 Td (Monthly Report) Tj ET\n`),u();let m=[{Metric:`Report month`',
  "portrait PDF cover"
);
replaceExact(
  'let k=r.length;r=r.map((e,t)=>e+`.7 .7 .7 RG',
  'let k=r.length;r=r.map((e,t)=>t===0?e:e+`.7 .7 .7 RG',
  "omit footer from PDF cover"
);
replaceExact(
  '(Page ${t+1} of ${k}) Tj ET',
  '(Page ${t} of ${k-1}) Tj ET',
  "number PDF report pages after cover"
);
replaceExact(
  'N[n]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 612] /Resources << /Font << /F1 ${j} 0 R /FB ${M} 0 R >>',
  'N[n]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${t===0?`595 842`:`842 612`}] /Resources << /Font << /F1 ${j} 0 R /FB ${M} 0 R >>',
  "portrait cover and landscape report pages"
);

fs.writeFileSync(output, source);

for (const htmlPath of ["dist/index.html", "dist/client/index.html"]) {
  let html = fs.readFileSync(htmlPath, "utf8");
  html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2"><\/script>/g, "");
  html = html.replace(/<script type="module"[^>]*src="\/assets\/index-[^"]+\.js"><\/script>/, '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script type="module" crossorigin src="/assets/index-yara-cloud-v28.js"></script>');
  fs.writeFileSync(htmlPath, html);
}

const sw = `const YARA_VERSION = "v28";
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

fs.copyFileSync(output, "dist/client/assets/index-yara-cloud-v28.js");
fs.copyFileSync("dist/sw.js", "dist/client/sw.js");
fs.copyFileSync("dist/registerSW.js", "dist/client/registerSW.js");

console.log(`Wrote ${output} (${source.length} bytes)`);
