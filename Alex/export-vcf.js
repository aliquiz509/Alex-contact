export async function exportAllContacts(button) {
  const original=button.textContent; button.disabled=true; button.textContent="Préparation du fichier…";
  try{
    const response=await fetch("/api/export-vcf",{credentials:"same-origin"});
    if(!response.ok){const e=await response.json().catch(()=>({}));throw new Error(e.error||"Exportation impossible.");}
    const blob=await response.blob(); const url=URL.createObjectURL(blob); const a=document.createElement("a");
    a.href=url;a.download="ALEX-CONTACT-ALL.vcf";document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
    const count=response.headers.get("X-Exported-Count");button.textContent=`${count||"Tous"} contacts exportés`;
    setTimeout(()=>button.textContent=original,3500);
  }catch(err){alert(err.message);button.textContent=original;}
  finally{button.disabled=false;}
}
