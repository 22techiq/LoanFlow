import {cors,method,body,fail,err} from "../lib/http.js";
import {auth} from "../lib/auth.js";
import {store} from "../lib/store.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["POST"]))return;
 try{
  const u=auth(req),b=body(req);
  const amount=Number(b.amount),termMonths=Number(b.termMonths),income=Number(b.monthlyIncome);
  if(!b.consent)throw err("Consent is required.");
  if(!Number.isFinite(amount)||amount<=0||!Number.isInteger(termMonths)||termMonths<1||termMonths>60||!Number.isFinite(income)||income<0)throw err("Enter valid loan amount, term and monthly income.");
  if(!b.purpose||String(b.purpose).trim().length<10)throw err("Please explain the loan purpose.");
  const result=await store("createApplication",{userId:u.sub,country:String(b.country||""),currency:String(b.currency||"").toUpperCase(),amount,termMonths,purpose:String(b.purpose).trim(),monthlyIncome:income});
  res.status(201).json({application:result,message:"Application received. The assessment fee and its terms will be shown before payment."});
 }catch(e){fail(res,e);}
}
