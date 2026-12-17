import crypto from "node:crypto";
import {initializeApp,cert,getApps} from "firebase-admin/app";
import {getFirestore,FieldValue} from "firebase-admin/firestore";
import {parsePhoneNumberFromString} from "libphonenumber-js/max";

export function json(res,status,data){res.status(status).setHeader("Content-Type","application/json; charset=utf-8").send(JSON.stringify(data));}
export function method(req,res,allowed){if(!allowed.includes(req.method)){res.setHeader("Allow",allowed.join(", "));json(res,405,{error:"Méthode non autorisée."});return false;}return true;}
export function db(){
 if(!getApps().length){
  const projectId=process.env.FIREBASE_PROJECT_ID;
  const clientEmail=process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey=(process.env.FIREBASE_PRIVATE_KEY||"").replace(/\\n/g,"\n");
  if(!projectId||!clientEmail||!privateKey)throw new Error("Configuration Firebase Admin incomplète dans les variables Vercel.");
  initializeApp({credential:cert({projectId,clientEmail,privateKey}),projectId});
 }
 return getFirestore();
}
export function env(name){const v=process.env[name];if(!v)throw new Error(`Variable ${name} manquante.`);return v;}
export function safeEqual(a,b){const aa=Buffer.from(String(a));const bb=Buffer.from(String(b));return aa.length===bb.length&&crypto.timingSafeEqual(aa,bb);}
export function sign(payload){const body=Buffer.from(JSON.stringify(payload)).toString("base64url");const sig=crypto.createHmac("sha256",env("SESSION_SECRET")).update(body).digest("base64url");return `${body}.${sig}`;}
export function verify(token){try{const [body,sig]=String(token||"").split(".");const expected=crypto.createHmac("sha256",env("SESSION_SECRET")).update(body).digest("base64url");if(!safeEqual(sig,expected))return null;const data=JSON.parse(Buffer.from(body,"base64url").toString());if(data.sub!=="admin"||!Number.isFinite(data.exp)||data.exp<Date.now())return null;return data;}catch{return null;}}
export function requireAdmin(req,res){const token=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("alex_admin="))?.slice("alex_admin=".length);const session=verify(token);if(!session){json(res,401,{error:"Session administrateur expirée. Reconnectez-vous."});return false;}return true;}
export function originAllowed(req){const origin=req.headers.origin;const allowed=process.env.APP_ORIGIN;if(!origin)return true;if(allowed)return origin===allowed;const host=req.headers.host;return !!host&&origin===`https://${host}`||origin===`http://${host}`;}
export function validateContact(body){
 const fullName=String(body.fullName||"").trim().replace(/\s+/g," ");
 const country=String(body.country||"").toUpperCase();
 const category=String(body.category||"");
 if(fullName.length<2||fullName.length>80||/[<>]/.test(fullName))throw new Error("Nom complet invalide.");
 if(!/^[A-Z]{2}$/.test(country))throw new Error("Pays invalide.");
 if(!["Femme","Homme","Lesbienne"].includes(category))throw new Error("Catégorie invalide.");
 const phoneText=String(body.phone||"").trim();
 const parsed=parsePhoneNumberFromString(phoneText,country);
 if(!parsed||!parsed.isValid())throw new Error("Numéro WhatsApp invalide.");
 const categoryEmoji={Femme:"👧",Homme:"👦",Lesbienne:"🏳️‍🌈"}[category];
 return {fullName,country,phone:phoneText,phoneE164:parsed.number,category,emoji:categoryEmoji,generatedName:`${fullName} 🔥AV1${categoryEmoji}`};
}
export function rateKey(req){const ip=String(req.headers["x-forwarded-for"]||req.socket?.remoteAddress||"unknown").split(",")[0].trim();return crypto.createHmac("sha256",env("SESSION_SECRET")).update(ip).digest("hex");}
export async function rateLimit(dbx,key,limit=8,windowMs=60*60*1000){
 const ref=dbx.collection("rateLimits").doc(key);const now=Date.now();
 return dbx.runTransaction(async tx=>{const snap=await tx.get(ref);const d=snap.exists?snap.data():{};const start=d.start||now;const count=now-start>windowMs?1:(d.count||0)+1;tx.set(ref,{start:now-start>windowMs?now:start,count,expiresAt:new Date(now+windowMs*2)},{merge:true});return count<=limit;});
}
export function timestampToIso(v){if(v?.toDate)return v.toDate().toISOString();if(v instanceof Date)return v.toISOString();return v||new Date().toISOString();}
export function contactData(snap){const d=snap.data();return {...d,id:snap.id,createdAt:timestampToIso(d.createdAt),updatedAt:timestampToIso(d.updatedAt)};}
