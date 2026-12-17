import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
const required=["index.html","admin.html","logo.png","favicon.svg","style.css","responsive.css","admin.css","register.js","admin.js","contacts.js","export-vcf.js","firebase-config.js","api/_lib.js","api/register.js","api/admin-login.js","api/admin-session.js","api/admin-logout.js","api/contacts.js","api/admin-actions.js","api/export-vcf.js","firestore.rules","vercel.json"];
for(const file of required) if(!fs.existsSync(file)) throw new Error(`Fichier manquant: ${file}`);
const jsFiles=["register.js","admin.js","contacts.js","export-vcf.js","firebase-config.js","api/_lib.js","api/register.js","api/admin-login.js","api/admin-session.js","api/admin-logout.js","api/contacts.js","api/admin-actions.js","api/export-vcf.js"];
for(const file of jsFiles){const r=spawnSync(process.execPath,["--check",file],{encoding:"utf8"});if(r.status!==0)throw new Error(`Syntaxe invalide dans ${file}:\n${r.stderr||r.stdout}`);}
for(const htmlFile of ["index.html","admin.html"]){const html=fs.readFileSync(htmlFile,"utf8");const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);const dup=ids.filter((id,i)=>ids.indexOf(id)!==i);if(dup.length)throw new Error(`${htmlFile}: IDs dupliqués: ${[...new Set(dup)].join(", ")}`);for(const m of html.matchAll(/(?:src|href)=["']\/(?!\/)([^"']+)["']/g)){const asset=m[1].split(/[?#]/)[0];if(!asset.startsWith("api/")&&!fs.existsSync(path.join(".",asset)))throw new Error(`${htmlFile}: ressource locale introuvable: /${asset}`);}}
const home=fs.readFileSync("index.html","utf8");for(const id of ["register-form","fullName","country","phone","dial-code","form-error","submit-button","success-panel","year"]){if(!new RegExp(`\\bid=["']${id}["']`).test(home))throw new Error(`index.html: élément #${id} manquant`);}
console.log(`Vérification réussie : ${required.length} fichiers requis, ${jsFiles.length} scripts JavaScript et références HTML.`);
