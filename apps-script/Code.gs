/**
 * LoanFlow by McOwino — Google Sheets data service.
 * Script Properties:
 * SPREADSHEET_ID, API_SHARED_SECRET, ADMIN_EMAILS
 * Deploy as Web App, execute as owner. Only Vercel should call this endpoint.
 */
const SHEETS = {
  Users:["id","name","email","phone","passwordHash","role","createdAt"],
  Applications:["id","reference","userId","country","currency","amount","termMonths","purpose","monthlyIncome","status","createdAt","updatedAt","decisionReason","approvedAmount","interestRate"],
  FeePayments:["id","applicationId","userId","reference","providerId","amount","currency","feeLabel","provider","status","verified","createdAt"],
  Loans:["id","applicationId","userId","principal","currency","interestRate","termMonths","balance","status","disbursedAt","createdAt"],
  Repayments:["id","loanId","userId","amount","currency","method","providerReference","status","paidAt","createdAt"],
  AuditLogs:["id","actor","action","entityId","details","createdAt"]
};
function setupSheets(){
  const ss=SpreadsheetApp.openById(prop_("SPREADSHEET_ID"));
  Object.keys(SHEETS).forEach(name=>{
    let sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);
    if(sh.getLastRow()===0)sh.appendRow(SHEETS[name]);
  });
  return "LoanFlow sheets ready";
}
function doPost(e){
  try{
    const body=JSON.parse((e.postData&&e.postData.contents)||"{}");
    if(!safeEqual_(String(body.secret||""),prop_("API_SHARED_SECRET")))return json_({ok:false,error:"Unauthorized",status:401});
    const data=body.data||{};let result;
    switch(body.action){
      case "register":result=register_(data);break;
      case "getUser":result=getUser_(data.email);break;
      case "getUserById":result=getUserById_(data.id);break;
      case "createApplication":result=createApplication_(data);break;
      case "listApplications":result=listApplications_(data.userId);break;
      case "getApplication":result=getApplication_(data.id,data.userId);break;
      case "createFeePayment":result=createFeePayment_(data);break;
      case "getFeePayment":result=getFeePayment_(data.providerId,data.userId);break;
      case "getFeePaymentByProviderId":result=getFeePayment_(data.providerId,null);break;
      case "markFeePaid":result=markFeePaid_(data);break;
      case "adminDecision":result=adminDecision_(data);break;
      case "adminOverview":result=adminOverview_();break;
      default:throw new Error("Unknown action");
    }
    return json_({ok:true,data:result});
  }catch(err){return json_({ok:false,error:err.message||"Server error",status:400});}
}
function register_(d){
  const sh=sheet_("Users"),email=String(d.email||"").toLowerCase();
  if(find_(sh,"email",email))throw new Error("An account with this email already exists.");
  const id=uid_(),now=new Date().toISOString();
  sh.appendRow([id,d.name,email,d.phone,d.passwordHash,"borrower",now]);
  audit_("system","REGISTER",id,{email});
  return {id,name:d.name,email,role:"borrower"};
}
function getUser_(email){const r=find_(sheet_("Users"),"email",String(email).toLowerCase());return r?userObj_(r):null;}
function getUserById_(id){const r=find_(sheet_("Users"),"id",id);return r?userObj_(r):null;}
function userObj_(r){return {id:r.id,name:r.name,email:r.email,phone:r.phone,passwordHash:r.passwordHash,role:r.role};}
function createApplication_(d){
  const user=getUserById_(d.userId);if(!user)throw new Error("User not found.");
  // One global fee is only a configuration placeholder. Restrict unsupported jurisdictions in production.
  const id=uid_(),ref="LFA-"+Date.now().toString(36).toUpperCase();
  const now=new Date().toISOString();
  sheet_("Applications").appendRow([id,ref,d.userId,d.country,d.currency,d.amount,d.termMonths,d.purpose,d.monthlyIncome,"AWAITING_FEE",now,now,"",0,0]);
  audit_(d.userId,"APPLICATION_CREATED",id,{amount:d.amount,currency:d.currency});
  return {id,reference:ref,status:"AWAITING_FEE",createdAt:now,phone:user.phone};
}
function listApplications_(userId){
  const rows=objects_(sheet_("Applications")).filter(x=>x.userId===userId).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  return {applications:rows};
}
function getApplication_(id,userId){
  const r=find_(sheet_("Applications"),"id",id);
  if(!r||(userId&&r.userId!==userId))return null;
  const u=getUserById_(r.userId);
  return {id:r.id,reference:r.reference,userId:r.userId,phone:u&&u.phone,status:r.status,amount:Number(r.amount),currency:r.currency};
}
function createFeePayment_(d){
  const sh=sheet_("FeePayments");
  const id=uid_(),now=new Date().toISOString();
  sh.appendRow([id,d.applicationId,d.userId,d.reference,d.providerId||"",d.amount,d.currency,d.feeLabel,d.provider,"PENDING",false,now]);
  audit_(d.userId,"FEE_CHECKOUT_CREATED",id,{amount:d.amount,currency:d.currency});
  return {id};
}
function getFeePayment_(providerId,userId){
  const r=find_(sheet_("FeePayments"),"providerId",providerId);
  if(!r||(userId&&r.userId!==userId))return null;
  return {id:r.id,applicationId:r.applicationId,userId:r.userId,amount:Number(r.amount),currency:r.currency,status:r.status};
}
function markFeePaid_(d){
  const sh=sheet_("FeePayments"),r=find_(sh,"id",d.paymentId);
  if(!r||String(r.providerId)!==String(d.providerId))throw new Error("Payment record mismatch.");
  if(String(r.verified)!=="true"&&r.verified!==true){
    update_(sh,r._row,{status:"PAID",verified:true});
    const app=find_(sheet_("Applications"),"id",r.applicationId);
    if(app&&app.status==="AWAITING_FEE")update_(sheet_("Applications"),app._row,{status:"PENDING_REVIEW",updatedAt:new Date().toISOString()});
    audit_("payment-provider","FEE_PAYMENT_VERIFIED",r.id,{applicationId:r.applicationId});
  }
  return {verified:true,applicationId:r.applicationId};
}
function adminDecision_(d){
  const emails=prop_("ADMIN_EMAILS").split(",").map(x=>x.trim().toLowerCase());
  // Vercel admin key gates this action. Require an admin email label for audit attribution.
  if(d.adminEmail&&!emails.includes(String(d.adminEmail).toLowerCase()))throw new Error("Admin email is not authorized.");
  const sh=sheet_("Applications"),r=find_(sh,"id",d.applicationId);
  if(!r||r.status!=="PENDING_REVIEW")throw new Error("Application is not awaiting review.");
  if(d.decision==="APPROVE"){
    if(!(Number(d.principal)>0)||Number(d.principal)>Number(r.amount))throw new Error("Approved principal must be positive and no greater than requested amount.");
    const rate=Number(d.interestRate);if(!Number.isFinite(rate)||rate<0||rate>100)throw new Error("Invalid annual interest rate.");
    update_(sh,r._row,{status:"APPROVED",decisionReason:d.reason,approvedAmount:d.principal,interestRate:rate,updatedAt:new Date().toISOString()});
    const loanId=uid_();sheet_("Loans").appendRow([loanId,r.id,r.userId,d.principal,r.currency,rate,r.termMonths,d.principal,"APPROVED_NOT_DISBURSED","",new Date().toISOString()]);
    audit_(d.adminEmail||"admin","APPLICATION_APPROVED",r.id,{loanId,principal:d.principal,rate});
  }else{
    update_(sh,r._row,{status:"DECLINED",decisionReason:d.reason,updatedAt:new Date().toISOString()});
    audit_(d.adminEmail||"admin","APPLICATION_DECLINED",r.id,{reason:d.reason});
  }
  return {id:r.id,status:d.decision==="APPROVE"?"APPROVED":"DECLINED",decisionReason:d.reason};
}
function adminOverview_(){
  const apps=objects_(sheet_("Applications")),fees=objects_(sheet_("FeePayments")),loans=objects_(sheet_("Loans"));
  return {totalApplications:apps.length,pendingReview:apps.filter(x=>x.status==="PENDING_REVIEW").length,approved:apps.filter(x=>x.status==="APPROVED").length,declined:apps.filter(x=>x.status==="DECLINED").length,feesCollected:fees.filter(x=>x.status==="PAID").reduce((s,x)=>s+Number(x.amount||0),0),loansCreated:loans.length};
}
function audit_(actor,action,entityId,details){sheet_("AuditLogs").appendRow([uid_(),actor,action,entityId,JSON.stringify(details||{}),new Date().toISOString()]);}
function prop_(k){const v=PropertiesService.getScriptProperties().getProperty(k);if(!v)throw new Error("Missing Script Property: "+k);return v;}
function sheet_(name){const ss=SpreadsheetApp.openById(prop_("SPREADSHEET_ID"));const sh=ss.getSheetByName(name);if(!sh)throw new Error("Run setupSheets() first.");return sh;}
function objects_(sh){const v=sh.getDataRange().getValues();if(v.length<2)return [];const h=v[0];return v.slice(1).filter(r=>r.some(x=>x!=="")).map((r,i)=>{const o={_row:i+2};h.forEach((k,j)=>o[k]=r[j]);return o;});}
function find_(sh,key,value){return objects_(sh).find(o=>String(o[key])===String(value))||null;}
function update_(sh,row,obj){const headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];Object.keys(obj).forEach(k=>{const c=headers.indexOf(k);if(c>=0)sh.getRange(row,c+1).setValue(obj[k]);});}
function uid_(){return Utilities.getUuid();}
function safeEqual_(a,b){if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0;}
function json_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
