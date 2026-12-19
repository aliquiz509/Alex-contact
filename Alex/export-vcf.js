export async function exportAllContacts(button, filename) {
  const original=button.textContent;button.disabled=true;button.textContent="Préparation du fichier…";
  try{
    const response=await fetch(`/api/export-vcf?filename=${encodeURIComponent(filename)}`,{credentials:"same-origin"});
    if(!response.ok){const e=await response.json().catch(()=>({}));throw new Error(e.error||"Exportation impossible.");}
    const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement("a");
    const safe=String(filename||"ALEX-CONTACT-ALL").replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,64)||"ALEX-CONTACT-ALL";
    a.href=url;a.download=`${safe}.vcf`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    const count=response.headers.get("X-Exported-Count");button.textContent=`${count||"Tous"} contacts exportés`;window.AlexToast?.show("Exportation terminée.","success");
    setTimeout(()=>button.textContent=original,3000);
  }catch(err){window.AlexToast?.show(err.message,"error");button.textContent=original;throw err;}
  finally{button.disabled=false;}
}
