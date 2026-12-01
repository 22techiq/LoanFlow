import {cors,method,fail,err} from "../../lib/http.js";
import {auth} from "../../lib/auth.js";
import {store} from "../../lib/store.js";
import {verifyPayment} from "../../lib/intasend.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["GET"]))return;
 try{
  const u=auth(req),invoiceId=String(req.query.invoice_id||"");
  if(!invoiceId)throw err("invoice_id is required.");
  const payment=await store("getFeePayment",{providerId:invoiceId,userId:u.sub});
  if(!payment)throw err("Payment record not found.",404);
  const result=await verifyPayment(invoiceId);
  if(result.paid){
    if(Number(result.amount)!==Number(payment.amount)||String(result.currency||"").toUpperCase()!==String(payment.currency).toUpperCase())throw err("Payment amount or currency mismatch. Contact support.",409);
    await store("markFeePaid",{paymentId:payment.id,providerId:invoiceId,verified:true});
  }
  res.json({paid:result.paid,status:result.status,message:result.paid?"Payment verified. Your application is now awaiting lender review.":"Payment has not been confirmed yet."});
 }catch(e){fail(res,e);}
}
