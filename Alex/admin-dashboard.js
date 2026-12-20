import {api,escapeHtml} from "./contacts.js";
import {exportAllContacts} from "./export-vcf.js";
import {playSound} from "./sounds.js";
import {getCountries,getCountryCallingCode} from "https://cdn.jsdelivr.net/npm/libphonenumber-js@1.11.20/+esm";

const $=id=>document.getElementById(id);
let page=1,totalPages=1,debounce,contactsById=new Map(),denialStarted=false;
const countryNames=new Intl.DisplayNames(["fr"],{type:"region"});

function fillCountries(select){
  const codes=getCountries().map(code=>({code,name:countryNames.of(code)||code,dial:getCountryCallingCode(code)})).sort((a,b)=>a.name.localeCompare(b.name,"fr"));
  for(const c of codes){const o=document.createElement("option");o.value=c.code;o.textContent=`${c.name} (+${c.dial})`;select.append(o);}
}
fillCountries($("country-filter"));fillCountries($("edit-country"));

function denyAccess(){
  if(denialStarted)return;
  denialStarted=true;
  $("dashboard-view").hidden=true;
  $("access-denied").hidden=false;
  let remaining=5;
  $("countdown").textContent=String(remaining);
  const timer=setInterval(()=>{
    remaining-=1;
    $("countdown").textContent=String(Math.max(remaining,0));
    if(remaining<=0){clearInterval(timer);location.replace("/");}
  },1000);
}
async function checkSession(){
  try{
    await api("/api/admin-session");
    $("dashboard-view").hidden=false;
    await loadContacts();
  }catch{
    denyAccess();
  }
}
$("logout-button").addEventListener("click",async()=>{
  try{await api("/api/admin-logout",{method:"POST",body:"{}"});}
  catch(err){window.AlexToast?.show(err.message,"error");}
  finally{location.replace("/admin-login.html");}
});
$("refresh-button").addEventListener("click",()=>loadContacts());

const exportModal=$("export-modal"),exportInput=$("export-filename");
function openExport(){exportModal.hidden=false;$("export-error").textContent="";exportInput.focus();exportInput.select();}
function closeExport(){exportModal.hidden=true;$("export-button").focus();}
$("export-button").addEventListener("click",openExport);
$("close-export").addEventListener("click",closeExport);
$("cancel-export").addEventListener("click",closeExport);
exportModal.addEventListener("click",e=>{if(e.target===exportModal)closeExport();});
$("export-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const filename=exportInput.value.replace(/\.vcf$/i,"").replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,64);
  if(!filename){$("export-error").textContent="Saisissez un nom de fichier valide.";return;}
  try{await exportAllContacts($("export-button"),filename);closeExport();playSound("export");}
  catch(err){$("export-error").textContent=err.message;}
});
["search-input","country-filter","category-filter","sort-filter"].forEach(id=>
  $(id).addEventListener(id==="search-input"?"input":"change",()=>{
    page=1;clearTimeout(debounce);debounce=setTimeout(loadContacts,250);
  })
);
$("prev-page").addEventListener("click",()=>{if(page>1){page--;loadContacts();}});
$("next-page").addEventListener("click",()=>{if(page<totalPages){page++;loadContacts();}});

async function loadContacts(){
  if(denialStarted)return;
  $("table-status").textContent="Chargement des contacts…";
  $("table-status").setAttribute("aria-busy","true");
  $("contacts-body").innerHTML="";
  try{
    const params=new URLSearchParams({
      page:String(page),limit:"25",q:$("search-input").value.trim(),
      country:$("country-filter").value,category:$("category-filter").value,sort:$("sort-filter").value
    });
    const data=await api("/api/contacts?"+params);
    contactsById=new Map(data.items.map(c=>[c.id,c]));
    totalPages=data.totalPages||1;
    $("stat-total").textContent=data.stats.total;
    $("stat-femme").textContent=data.stats.femme;
    $("stat-homme").textContent=data.stats.homme;
    $("stat-lesbienne").textContent=data.stats.lesbienne;
    $("results-count").textContent=`${data.total} contact(s) correspondant(s)`;
    $("page-label").textContent=`Page ${page} / ${totalPages}`;
    $("prev-page").disabled=page<=1;
    $("next-page").disabled=page>=totalPages;
    $("table-status").textContent=data.items.length?"":"Aucun contact trouvé.";
    $("table-status").setAttribute("aria-busy","false");
    $("contacts-body").innerHTML=data.items.map(c=>`
      <tr class="contact-row" data-contact="${escapeHtml(c.id)}" tabindex="0" role="button" aria-label="Afficher les informations de ${escapeHtml(c.generatedName)}">
        <td data-label="Nom généré"><strong>${escapeHtml(c.generatedName)}</strong></td>
        <td data-label="Numéro de téléphone">${escapeHtml(c.phoneE164)}</td>
      </tr>`).join("");
  }catch(err){
    $("table-status").textContent=err.message;
    $("table-status").setAttribute("aria-busy","false");
    window.AlexToast?.show(err.message,"error");
    if(err.message.toLowerCase().includes("session"))denyAccess();
  }
}
function openDetails(c){
  if(!c)return;
  $("detail-generated-name").textContent=c.generatedName||"—";
  $("detail-full-name").textContent=c.fullName||"—";
  $("detail-phone").textContent=c.phoneE164||"—";
  $("detail-local-phone").textContent=c.phone||"—";
  $("detail-country").textContent=c.countryName||c.country||"—";
  $("detail-country-code").textContent=c.countryCode||"—";
  $("detail-reference").textContent=c.id?c.id.slice(0,10).toUpperCase():"—";
  $("detail-category").textContent=c.category||"—";
  $("detail-created").textContent=c.createdAt?new Date(c.createdAt).toLocaleString("fr-FR"):"—";
  $("detail-updated").textContent=c.updatedAt?new Date(c.updatedAt).toLocaleString("fr-FR"):"—";
  $("detail-modal").dataset.contactId=c.id;
  $("detail-modal").hidden=false;
}
function closeDetails(){$("detail-modal").hidden=true;}
$("contacts-body").addEventListener("click",e=>{
  const row=e.target.closest("[data-contact]");
  if(row)openDetails(contactsById.get(row.dataset.contact));
});
$("contacts-body").addEventListener("keydown",e=>{
  if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-contact]")){
    e.preventDefault();openDetails(contactsById.get(e.target.dataset.contact));
  }
});
$("close-details").addEventListener("click",closeDetails);
$("detail-close-button").addEventListener("click",closeDetails);
$("detail-modal").addEventListener("click",e=>{if(e.target===$("detail-modal"))closeDetails();});
$("detail-edit").addEventListener("click",()=>{
  const c=contactsById.get($("detail-modal").dataset.contactId);
  closeDetails();openEdit(c);
});
$("detail-delete").addEventListener("click",async()=>{
  const id=$("detail-modal").dataset.contactId;
  closeDetails();await removeContact(id);
});
function openEdit(c){
  if(!c)return;
  $("edit-id").value=c.id;$("edit-name").value=c.fullName;$("edit-country").value=c.country;
  $("edit-phone").value=c.phone;$("edit-category").value=c.category;$("edit-error").textContent="";
  $("edit-modal").hidden=false;$("edit-name").focus();
}
function closeEdit(){$("edit-modal").hidden=true;}
$("close-modal").addEventListener("click",closeEdit);
$("cancel-edit").addEventListener("click",closeEdit);
$("edit-modal").addEventListener("click",e=>{if(e.target===$("edit-modal"))closeEdit();});
$("edit-form").addEventListener("submit",async e=>{
  e.preventDefault();$("edit-error").textContent="";
  const body={action:"update",id:$("edit-id").value,fullName:$("edit-name").value.trim(),country:$("edit-country").value,phone:$("edit-phone").value.trim(),category:$("edit-category").value};
  try{
    await api("/api/admin-actions",{method:"POST",body:JSON.stringify(body)});
    closeEdit();window.AlexToast?.show("Contact modifié avec succès.","success");await loadContacts();
  }catch(err){$("edit-error").textContent=err.message;window.AlexToast?.show(err.message,"error");}
});
async function removeContact(id){
  if(!confirm("Supprimer définitivement ce contact ? Cette action est irréversible."))return;
  try{await api("/api/admin-actions",{method:"POST",body:JSON.stringify({action:"delete",id})});await loadContacts();window.AlexToast?.show("Contact supprimé.","success");}
  catch(err){window.AlexToast?.show(err.message,"error");if(err.message.toLowerCase().includes("session"))denyAccess();}
}
checkSession();
