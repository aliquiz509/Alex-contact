import {db,json,method,requireAdmin,validateContact} from "./_lib.js";
import crypto from "node:crypto";
export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;if(!requireAdmin(req,res))return;
 try{
  const database=db(),action=String(req.body?.action||""),id=String(req.body?.id||"");
  if(!/^[a-f0-9]{64}$/.test(id)){json(res,400,{error:"Identifiant de contact invalide."});return;}
  const ref=database.collection("contacts").doc(id),snap=await ref.get();if(!snap.exists){json(res,404,{error:"Contact introuvable."});return;}
  if(action==="delete"){await ref.delete();json(res,200,{ok:true});return;}
  if(action!=="update"){json(res,400,{error:"Action inconnue."});return;}
  const c=validateContact(req.body);const newId=crypto.createHash("sha256").update(c.phoneE164).digest("hex");
  const countryName=new Intl.DisplayNames(["fr"],{type:"region"}).of(c.country)||c.country;
  const {getCountryCallingCode}=await import("libphonenumber-js/max");
  const payload={...c,countryName,countryCode:"+"+getCountryCallingCode(c.country),updatedAt:new Date()};
  if(newId===id){await ref.update(payload);}
  else{
   const newRef=database.collection("contacts").doc(newId);
   await database.runTransaction(async tx=>{const existing=await tx.get(newRef);if(existing.exists)throw new Error("Ce numéro est déjà utilisé par un autre contact.");tx.create(newRef,{...payload,createdAt:snap.data().createdAt});tx.delete(ref);});
  }
  json(res,200,{ok:true});
 }catch(e){json(res,400,{error:e.message||"Modification impossible."});}
}
