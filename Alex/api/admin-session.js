import {json,method,requireAdmin} from "./_lib.js";
export default async function handler(req,res){if(!method(req,res,["GET"]))return;if(!requireAdmin(req,res))return;json(res,200,{ok:true});}
