import {cors,method,body,fail} from "../../lib/http.js";
import {store} from "../../lib/store.js";
import {verifyPayment} from "../../lib/intasend.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["POST"]))return;
 try{
  const b=body(req);
  const invoiceId=String(b.invoice_id||b.invoice?.invoice_id||b.id||"");
  if(!invoiceId){res.status(200).json({received:true});return;}
  // Verify independently with provider API; never trust the webhook payload alone.
  const payment=await store("getFeePaymentByProviderId",{providerId:invoiceId});
  if(payment){
    const v=await verifyPayment(invoiceId);
    if(v.paid && Number(v.amount)===Number(payment.amount) && String(v.currency||"").toUpperCase()===String(payment.currency).toUpperCase()){
      await store("markFeePaid",{paymentId:payment.id,providerId:invoiceId,verified:true});
    }
  }
  res.status(200).json({received:true});
 }catch(e){fail(res,e);}
}
