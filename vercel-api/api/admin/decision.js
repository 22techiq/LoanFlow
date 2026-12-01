import {cors,method,body,fail,err} from "../../lib/http.js";
import {admin} from "../../lib/auth.js";
import {store} from "../../lib/store.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["POST"]))return;
 try{
  admin(req);const b=body(req),decision=String(b.decision||"").toUpperCase();
  if(!["APPROVE","DECLINE"].includes(decision))throw err("Decision must be APPROVE or DECLINE.");
  if(!b.reason||String(b.reason).trim().length<5)throw err("A decision reason is required.");
  const result=await store("adminDecision",{applicationId:String(b.applicationId||""),decision,reason:String(b.reason).trim(),principal:Number(b.approvedAmount||0),interestRate:Number(b.interestRate||0),adminEmail:String(b.adminEmail||"")});
  res.json({application:result});
 }catch(e){fail(res,e);}
}
