import {db,json,method,env,safeEqual,sign,rateKey,rateLimit,originAllowed} from "./_lib.js";
export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;if(!originAllowed(req)){json(res,403,{error:"Origine non autorisée."});return;}
 try{
  const database=db();const ok=await rateLimit(database,`login_${rateKey(req)}`,6,15*60*1000);
  if(!ok){json(res,429,{error:"Trop de tentatives de connexion. Réessayez dans 15 minutes."});return;}
  const id=String(req.body?.id||""),password=String(req.body?.password||"");
  if(!safeEqual(id,env("ADMIN_ID"))||!safeEqual(password,env("ADMIN_PASSWORD"))){json(res,401,{error:"Identifiant ou mot de passe incorrect."});return;}
  const token=sign({sub:"admin",iat:Date.now(),exp:Date.now()+8*60*60*1000,nonce:cryptoRandom()});
  res.setHeader("Set-Cookie",`alex_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`);
  json(res,200,{ok:true});
 }catch(e){json(res,500,{error:"Connexion impossible. Vérifiez la configuration serveur."});}
}
function cryptoRandom(){return Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);}
