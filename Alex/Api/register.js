import {db,json,method,validateContact,rateKey,rateLimit,originAllowed} from "./_lib.js";
export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;
 if(!originAllowed(req)){json(res,403,{error:"Origine non autorisée."});return;}
 try{
  if(req.body?.consent!==true){json(res,400,{error:"Le consentement est obligatoire."});return;}
  let c;try{c=validateContact(req.body||{});}catch(validationError){json(res,400,{error:validationError.message||"Informations invalides."});return;}
  const database=db();const allowed=await rateLimit(database,`register_${rateKey(req)}`,8,60*60*1000);
  if(!allowed){json(res,429,{error:"Trop de tentatives. Réessayez plus tard."});return;}
  const id=(await import("node:crypto")).createHash("sha256").update(c.phoneE164).digest("hex");
  const ref=database.collection("contacts").doc(id);
  await database.runTransaction(async tx=>{
   const old=await tx.get(ref);if(old.exists)throw Object.assign(new Error("Ce numéro WhatsApp est déjà inscrit."),{code:"DUPLICATE"});
   const now=new Date();tx.create(ref,{...c,countryName:new Intl.DisplayNames(["fr"],{type:"region"}).of(c.country)||c.country,countryCode:"+"+((await import("libphonenumber-js/max")).getCountryCallingCode(c.country)),createdAt:now,updatedAt:now});
  });
  json(res,201,{ok:true,message:"Félicitations ! Votre inscription a été effectuée avec succès."});
 }catch(e){if(e.code==="DUPLICATE"){json(res,409,{error:"Ce numéro WhatsApp est déjà inscrit."});return;}json(res,500,{error:"Le service d'inscription est temporairement indisponible. Réessayez plus tard."});}
}
