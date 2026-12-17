import fs from "node:fs";
const required=["index.html","admin.html","logo.png","favicon.svg","api/register.js","api/admin-login.js","api/contacts.js","vercel.json"];
for(const f of required){if(!fs.existsSync(f))throw new Error(`Fichier manquant: ${f}`);}
console.log("Structure ALEX CONTACT : OK");
