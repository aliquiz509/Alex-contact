import {json,method,originAllowed} from "./_lib.js";
export default async function handler(req,res){if(!method(req,res,["POST"]))return;if(!originAllowed(req)){json(res,403,{error:"Origine non autorisée."});return;}res.setHeader("Set-Cookie","alex_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0");json(res,200,{ok:true});}
