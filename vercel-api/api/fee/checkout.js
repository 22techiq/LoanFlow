import {cors,method,body,fail,err} from "../../lib/http.js";
import {auth} from "../../lib/auth.js";
import {store} from "../../lib/store.js";
import {createCheckout} from "../../lib/intasend.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["POST"]))return;
 try{
  const u=auth(req),b=body(req);
  const application=await store("getApplication",{id:String(b.applicationId||""),userId:u.sub});
  if(!application)throw err("Application not found.",404);
  if(application.status!=="AWAITING_FEE")throw err("This application is not awaiting an assessment fee.");
  const amount=Number(process.env.PROCESSING_FEE_AMOUNT),currency=String(process.env.PROCESSING_FEE_CURRENCY||"KES").toUpperCase();
  if(!Number.isFinite(amount)||amount<=0)throw new Error("Processing fee is not configured");
  const feeLabel=process.env.PROCESSING_FEE_LABEL||"Loan application assessment fee";
  const reference=`LFEE-${application.id}-${Date.now()}`;
  const checkout=await createCheckout({email:u.email,phone:application.phone,amount,currency,reference,callbackUrl:process.env.APP_BASE_URL+"/api/fee/webhook",redirectUrl:process.env.APP_BASE_URL+"/?payment=return"});
  await store("createFeePayment",{applicationId:application.id,userId:u.sub,reference,providerId:checkout.providerId,amount,currency,feeLabel,provider:"intasend"});
  res.status(201).json({checkout_url:checkout.checkoutUrl,reference,amount,currency,feeLabel,disclosure:"Payment of this fee does not guarantee loan approval. The lender may decline the application after assessment. Refund/cancellation rights are governed by the displayed policy and applicable law."});
 }catch(e){fail(res,e);}
}
