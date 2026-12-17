import {json,method} from "./_lib.js";
export default async function handler(req,res){if(!method(req,res,["POST"]))return;res.setHeader("Set-Cookie","alex_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0");json(res,200,{ok:true});}
