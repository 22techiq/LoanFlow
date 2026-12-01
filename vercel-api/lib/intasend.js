// IntaSend provider adapter. Confirm current API endpoint/payload with your merchant account docs.
// Secrets are read only on the server. Browser return URLs are never treated as proof of payment.
export async function createCheckout({email,phone,amount,currency,reference,callbackUrl,redirectUrl}){
  const key=process.env.INTASEND_SECRET_KEY;
  if(!key) throw new Error("Payment provider is not configured");
  const base=(process.env.INTASEND_BASE_URL||"https://payment.intasend.com").replace(/\/$/,"");
  const payload={
    customer:{email,phone},
    amount:Number(amount),
    currency,
    api_ref:reference,
    redirect_url:redirectUrl,
    webhook_url:callbackUrl
  };
  const response=await fetch(base+"/api/v1/checkout/",{
    method:"POST",
    headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json","Accept":"application/json"},
    body:JSON.stringify(payload)
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.detail||data.message||"Could not create payment checkout");
  return {checkoutUrl:data.url||data.checkout_url||data.invoice?.url||null,providerId:data.id||data.invoice?.invoice_id||data.invoice_id||null,rawStatus:data.status||"PENDING"};
}
export async function verifyPayment(invoiceId){
  const key=process.env.INTASEND_SECRET_KEY;
  if(!key) throw new Error("Payment provider is not configured");
  const base=(process.env.INTASEND_BASE_URL||"https://payment.intasend.com").replace(/\/$/,"");
  // Confirm the current status endpoint with IntaSend documentation before production.
  const r=await fetch(base+"/api/v1/payment/status/?invoice_id="+encodeURIComponent(invoiceId),{
    headers:{"Authorization":`Bearer ${key}`,"Accept":"application/json"}
  });
  const d=await r.json().catch(()=>({}));
  if(!r.ok) throw new Error("Unable to verify payment with provider");
  const status=String(d.invoice?.state||d.state||d.status||"").toUpperCase();
  return {paid:["COMPLETE","COMPLETED","SUCCESS","PAID"].includes(status),status,amount:Number(d.invoice?.amount||d.amount||0),currency:d.invoice?.currency||d.currency||null,reference:d.invoice?.api_ref||d.api_ref||null};
}
