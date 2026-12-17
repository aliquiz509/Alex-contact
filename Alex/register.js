import "./firebase-config.js";
import { parsePhoneNumberFromString, getCountries, getCountryCallingCode } from "https://cdn.jsdelivr.net/npm/libphonenumber-js@1.11.20/+esm";

const $ = (id) => document.getElementById(id);
const form = $("register-form");
const countrySelect = $("country");
const phoneInput = $("phone");
const dialCode = $("dial-code");
const errorBox = $("form-error");
const submitButton = $("submit-button");
const countryNames = new Intl.DisplayNames(["fr"], {type:"region"});
const allowed = getCountries().map(code => ({code, name:countryNames.of(code) || code, dial:"+"+getCountryCallingCode(code)})).sort((a,b)=>a.name.localeCompare(b.name,"fr"));
for (const c of allowed) { const opt=document.createElement("option"); opt.value=c.code; opt.textContent=`${c.name} (${c.dial})`; countrySelect.append(opt); }
countrySelect.value="HT";
function updateDial(){ const c=allowed.find(x=>x.code===countrySelect.value); dialCode.textContent=c?.dial || "+"; const hint=$("phone-hint"); if(hint) hint.textContent=c?`Indicatif du pays : ${c.dial}`:"Choisissez votre pays."; }
countrySelect.addEventListener("change",updateDial); updateDial();
$("year").textContent=new Date().getFullYear();

form.addEventListener("submit", async (event)=>{
  event.preventDefault(); errorBox.textContent="";
  const fullName=$("fullName").value.trim(), country=countrySelect.value, raw=phoneInput.value.trim();
  const selected=form.querySelector('input[name="category"]:checked');
  if(!fullName || !country || !raw || !selected || !$("consent").checked){errorBox.textContent="Veuillez remplir tous les champs et accepter le consentement.";return;}
  let parsed;
  try { parsed=parsePhoneNumberFromString(raw, country); } catch {}
  if(!parsed || !parsed.isValid()){errorBox.textContent="Ce numéro WhatsApp ne semble pas valide pour le pays sélectionné.";return;}
  const c=allowed.find(x=>x.code===country);
  const original=submitButton.innerHTML; submitButton.disabled=true; submitButton.textContent="Inscription en cours…";
  try{
    const response=await fetch("/api/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fullName,country,countryCode:c.dial,phone:raw,phoneE164:parsed.number,category:selected.value,consent:true})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.error || `Impossible de finaliser l'inscription (erreur ${response.status}). Réessayez.`);
    if(data.ok !== true) throw new Error(data.error || "Le serveur n'a pas confirmé l'inscription. Vos informations sont conservées.");
    form.querySelectorAll("input,select").forEach(el=>el.disabled=true);
    $("success-panel").hidden=false;
    submitButton.hidden=true;
  }catch(err){errorBox.textContent=err.message || "Une erreur réseau est survenue.";}
  finally{submitButton.disabled=false;submitButton.innerHTML=original;}
});
