import {api,escapeHtml} from "./contacts.js";
import {exportAllContacts} from "./export-vcf.js";
import {getCountries, getCountryCallingCode} from "https://cdn.jsdelivr.net/npm/libphonenumber-js@1.11.20/+esm";
const $=id=>document.getElementById(id);
const loginView=$("login-view"), dashboard=$("dashboard-view");
let page=1, totalPages=1, debounce, countries=[];
const countryNames=new Intl.DisplayNames(["fr"],{type:"region"});
function fillCountries(select){const codes=getCountries().map(code=>({code,name:countryNames.of(code)||code,dial:getCountryCallingCode(code)})).sort((a,b)=>a.name.localeCompare(b.name,"fr"));for(const c of codes){const o=document.createElement("option");o.value=c.code;o.textContent=`${c.name} (+${c.dial})`;select.append(o);}}
fillCountries($("country-filter"));fillCountries($("edit-country"));
function showDashboard(){loginView.hidden=true;dashboard.hidden=false;loadContacts();}
async function checkSession(){try{await api("/api/admin-session");showDashboard();}catch{loginView.hidden=false;dashboard.hidden=true;}}
$("login-form").addEventListener("submit",async e=>{e.preventDefault();$("login-error").textContent="";const b=e.currentTarget.querySelector("button");b.disabled=true;b.textContent="Vérification…";try{await api("/api/admin-login",{method:"POST",body:JSON.stringify({id:$("admin-id").value,password:$("admin-password").value})});$("admin-password").value="";showDashboard();}catch(err){$("login-error").textContent=err.message;}finally{b.disabled=false;b.textContent="Accéder au dashboard";}});
$("logout-button").addEventListener("click",async()=>{try{await api("/api/admin-logout",{method:"POST",body:"{}"});}finally{dashboard.hidden=true;loginView.hidden=false;}});
$("refresh-button").addEventListener("click",()=>loadContacts());$("export-button").addEventListener("click",e=>exportAllContacts(e.currentTarget));
["search-input","country-filter","category-filter","sort-filter"].forEach(id=>$(id).addEventListener(id==="search-input"?"input":"change",()=>{page=1;clearTimeout(debounce);debounce=setTimeout(loadContacts,250);}));
$("prev-page").addEventListener("click",()=>{if(page>1){page--;loadContacts();}});$("next-page").addEventListener("click",()=>{if(page<totalPages){page++;loadContacts();}});
async function loadContacts(){
 $("table-status").textContent="Chargement des contacts…";$("contacts-body").innerHTML="";
 try{
  const params=new URLSearchParams({page:String(page),limit:"25",q:$("search-input").value.trim(),country:$("country-filter").value,category:$("category-filter").value,sort:$("sort-filter").value});
  const data=await api("/api/contacts?"+params);totalPages=data.totalPages||1;
  $("stat-total").textContent=data.stats.total;$("stat-femme").textContent=data.stats.femme;$("stat-homme").textContent=data.stats.homme;$("stat-lesbienne").textContent=data.stats.lesbienne;
  $("results-count").textContent=`${data.total} contact(s) correspondant(s)`;$("page-label").textContent=`Page ${page} / ${totalPages}`;
  $("prev-page").disabled=page<=1;$("next-page").disabled=page>=totalPages;
  $("table-status").textContent=data.items.length?"":"Aucun contact trouvé.";
  $("contacts-body").innerHTML=data.items.map(c=>`<tr><td>${escapeHtml(c.fullName)}</td><td><strong>${escapeHtml(c.generatedName)}</strong></td><td>${escapeHtml(c.countryName||c.country)}</td><td>${escapeHtml(c.phoneE164)}</td><td><span class="category-pill">${escapeHtml(c.category)}</span></td><td>${new Date(c.createdAt).toLocaleDateString("fr-FR")}</td><td><div class="row-actions"><button data-edit="${escapeHtml(c.id)}">Modifier</button><button class="delete" data-delete="${escapeHtml(c.id)}">Supprimer</button></div></td></tr>`).join("");
  $("contacts-body").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>openEdit(data.items.find(x=>x.id===b.dataset.edit))));
  $("contacts-body").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>removeContact(b.dataset.delete)));
 }catch(err){$("table-status").textContent=err.message;if(err.message.toLowerCase().includes("session")){dashboard.hidden=true;loginView.hidden=false;}}
}
function openEdit(c){if(!c)return;$("edit-id").value=c.id;$("edit-name").value=c.fullName;$("edit-country").value=c.country;$("edit-phone").value=c.phone;$("edit-category").value=c.category;$("edit-error").textContent="";$("edit-modal").hidden=false;$("edit-name").focus();}
function closeEdit(){$("edit-modal").hidden=true;}
$("close-modal").addEventListener("click",closeEdit);$("cancel-edit").addEventListener("click",closeEdit);$("edit-modal").addEventListener("click",e=>{if(e.target===$("edit-modal"))closeEdit();});
$("edit-form").addEventListener("submit",async e=>{e.preventDefault();$("edit-error").textContent="";const body={action:"update",id:$("edit-id").value,fullName:$("edit-name").value.trim(),country:$("edit-country").value,phone:$("edit-phone").value.trim(),category:$("edit-category").value};try{await api("/api/admin-actions",{method:"POST",body:JSON.stringify(body)});closeEdit();await loadContacts();}catch(err){$("edit-error").textContent=err.message;}});
async function removeContact(id){if(!confirm("Supprimer définitivement ce contact ? Cette action est irréversible."))return;try{await api("/api/admin-actions",{method:"POST",body:JSON.stringify({action:"delete",id})});await loadContacts();}catch(err){alert(err.message);}}
checkSession();
