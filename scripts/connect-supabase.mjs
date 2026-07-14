import fs from "node:fs";

const input = "dist/assets/index-yara-black-v22.js";
const output = "dist/assets/index-yara-cloud-v25.js";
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

replaceSection("var jZ=", ",RZ=", adapter, "Supabase adapter");
replaceSection("function H7(", "function U7(", login, "Supabase login");
replaceExact("M7=()=>Math.random().toString(36).slice(2,10)", "M7=()=>crypto.randomUUID()", "UUID generation");
replaceExact("let D=e=>s(e),O=()=>{s(null),p(`dashboard`)}", "let D=e=>{e.data&&t(z7(e.data)),s({role:e.role,designerId:e.designerId})},O=()=>{YZCloud.signOut(),s(null),p(`dashboard`)}", "cloud session handoff");
replaceSection(
  ",M=(t,n,r)=>{",
  ",N=t=>{",
  ',M=()=>{alert(`For security, invite a designer from Supabase Authentication. Their profile will then appear here automatically.`)}',
  "secure designer invitation"
);
replaceExact(
  "changeOfficialPassword=(t,n)=>t!==e.adminAuth.password?!1:(k({...e,adminAuth:{...e.adminAuth,password:n}}),!0)",
  "changeOfficialPassword=()=>{alert(`Use Forgot password on the sign-in page to securely change your Supabase password.`);return!1}",
  "Supabase password management"
);

fs.writeFileSync(output, source);

for (const htmlPath of ["dist/index.html", "dist/client/index.html"]) {
  let html = fs.readFileSync(htmlPath, "utf8");
  html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2"><\/script>/g, "");
  html = html.replace(/<script type="module"[^>]*src="\/assets\/index-[^"]+\.js"><\/script>/, '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script type="module" crossorigin src="/assets/index-yara-cloud-v25.js"></script>');
  fs.writeFileSync(htmlPath, html);
}

let sw = fs.readFileSync("dist/sw.js", "utf8");
sw = sw.replace(/assets\/index-yara-(?:black-v22|cloud-v\d+)\.js/g, "assets/index-yara-cloud-v25.js");
sw = sw.replace(/revision:"yara-(?:black-v22|cloud-v\d+)"/g, 'revision:"yara-cloud-v25"');
fs.writeFileSync("dist/sw.js", sw);

fs.copyFileSync(output, "dist/client/assets/index-yara-cloud-v25.js");
fs.copyFileSync("dist/sw.js", "dist/client/sw.js");

console.log(`Wrote ${output} (${source.length} bytes)`);
