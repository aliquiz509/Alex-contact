import {db,json,method,requireAdmin,contactData} from "./_lib.js";
export default async function handler(req,res){
 if(!method(req,res,["GET"]))return;if(!requireAdmin(req,res))return;
 try{
  const database=db(),q=String(req.query.q||"").trim().toLowerCase(),country=String(req.query.country||""),category=String(req.query.category||""),sort=req.query.sort==="oldest"?"asc":"desc";
  const page=Math.max(1,Math.min(100000,Number(req.query.page)||1)),limit=Math.max(1,Math.min(100,Number(req.query.limit)||25));
  // Statistiques globales exactes, calculées depuis les documents Firestore.
  const all=await database.collection("contacts").get();const stats={total:all.size,femme:0,homme:0,lesbienne:0};
  all.docs.forEach(d=>{const c=d.data().category;if(c==="Femme")stats.femme++;if(c==="Homme")stats.homme++;if(c==="Lesbienne")stats.lesbienne++;});
  let items=all.docs.map(contactData);
  if(country)items=items.filter(x=>x.country===country);
  if(category)items=items.filter(x=>x.category===category);
  if(q)items=items.filter(x=>[x.fullName,x.generatedName,x.phoneE164,x.phone].some(v=>String(v||"").toLowerCase().includes(q)));
  items.sort((a,b)=>sort==="asc"?new Date(a.createdAt)-new Date(b.createdAt):new Date(b.createdAt)-new Date(a.createdAt));
  const total=items.length,totalPages=Math.max(1,Math.ceil(total/limit));
  json(res,200,{items:items.slice((page-1)*limit,page*limit),total,totalPages,page,stats});
 }catch(e){json(res,500,{error:e.message||"Impossible de charger les contacts."});}
}
