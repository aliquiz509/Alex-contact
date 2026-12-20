import {db,method,requireAdmin,contactData,json} from "./_lib.js";
function esc(v=""){return String(v).replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");}
function fold(line){const chars=[...line],out=[];let part="",bytes=0;for(const ch of chars){const n=Buffer.byteLength(ch,"utf8");if(bytes+n>73){out.push(part);part=" "+ch;bytes=n+1;}else{part+=ch;bytes+=n;}}out.push(part);return out.join("\r\n");}
export default async function handler(req,res){
 if(!method(req,res,["GET"]))return;if(!requireAdmin(req,res))return;
 try{
  const database=db();let cursor=null,count=0,chunks=[];
  const requested=String(req.query.filename||"ALEX-CONTACT-ALL");
  const filename=requested.replace(/\.vcf$/i,"").replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,64)||"ALEX-CONTACT-ALL";
  while(true){
   let query=database.collection("contacts").orderBy("createdAt","asc").limit(500);
   if(cursor)query=query.startAfter(cursor);
   const snap=await query.get();if(snap.empty)break;
   for(const doc of snap.docs){const c=contactData(doc);chunks.push(["BEGIN:VCARD","VERSION:3.0",`FN:${esc(c.generatedName)}`,`N:${esc(c.generatedName)};;;;`,`TEL;TYPE=CELL:${esc(c.phoneE164)}`,"END:VCARD"].map(fold).join("\r\n"));count++;}
   cursor=snap.docs[snap.docs.length-1];if(snap.size<500)break;
  }
  const output=chunks.join("\r\n")+(count?"\r\n":"");
  res.status(200);res.setHeader("Content-Type","text/vcard; charset=utf-8");res.setHeader("Content-Disposition",`attachment; filename="${filename}.vcf"`);res.setHeader("X-Exported-Count",String(count));res.setHeader("Cache-Control","no-store");res.send(output);
 }catch(e){json(res,500,{error:e.message||"Exportation VCF impossible."});}
}
