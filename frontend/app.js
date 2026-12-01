const API = (window.LOANFLOW_CONFIG?.API_BASE_URL || "").replace(/\/$/,"");
const $ = (s)=>document.querySelector(s);
let token = sessionStorage.getItem("lf_token") || "";
let user = null;
$("#year").textContent = new Date().getFullYear();

function message(text, error=false){const el=$("#message");el.textContent=text;el.className="message show"+(error?" error":"");}
async function api(path, opts={}) {
  const res = await fetch(API+path,{...opts,headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{}),...(opts.headers||{})}});
  const data = await res.json().catch(()=>({error:"Unexpected server response"}));
  if(!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
function showApp(on){
  $("#authBox").classList.toggle("hidden",on);$("#appBox").classList.toggle("hidden",!on);
  $("#logoutBtn").classList.toggle("hidden",!on);$("#authState").textContent=on?"Signed in":"Not signed in";
}
async function refresh(){
  if(!token)return;
  try{
    const data=await api("/api/me");user=data.user;$("#userName").textContent=user.name;showApp(true);
    const loans=await api("/api/loans");
    const list=$("#applicationList");
    if(!loans.applications.length){list.className="empty";list.textContent="No applications yet.";}
    else {list.className="";list.innerHTML=loans.applications.map(a=>`<div class="step"><b>${safe(a.status)}</b><span><strong>${safe(a.currency)} ${Number(a.amount).toLocaleString()}</strong><small>${safe(a.reference)} · ${safe(a.createdAt||"")}</small>${a.status==="AWAITING_FEE"?`<button class="btn primary" data-pay="${safe(a.id)}">Pay disclosed assessment fee</button>`:""}</span></div>`).join("");}
    const latest=loans.applications[0];$("#currentStatus").textContent=latest?latest.status:"No application";
    $("#balance").textContent=loans.balanceLabel||"—";
    list.querySelectorAll("[data-pay]").forEach(b=>b.addEventListener("click",()=>checkout(b.dataset.pay)));
  }catch(e){token="";sessionStorage.removeItem("lf_token");showApp(false);message(e.message,true);}
}
function safe(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function auth(form,path){
  const body=Object.fromEntries(new FormData(form).entries());
  try{const d=await api(path,{method:"POST",body:JSON.stringify(body)});token=d.token;sessionStorage.setItem("lf_token",token);message(d.message||"Signed in successfully.");await refresh();}
  catch(e){message(e.message,true);}
}
$("#registerForm").addEventListener("submit",e=>{e.preventDefault();auth(e.target,"/api/register")});
$("#loginForm").addEventListener("submit",e=>{e.preventDefault();auth(e.target,"/api/login")});
$("#logoutBtn").addEventListener("click",()=>{token="";sessionStorage.removeItem("lf_token");showApp(false);message("You have signed out.");});
$("#loanForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target;const body=Object.fromEntries(new FormData(f).entries());body.consent=f.elements.consent.checked;
  try{const d=await api("/api/apply",{method:"POST",body:JSON.stringify(body)});message("Application submitted. Review the fee disclosure and pay only if the amount and terms are clear.");await refresh();}
  catch(err){message(err.message,true);}
});
async function checkout(applicationId){
  try{
    const d=await api("/api/fee/checkout",{method:"POST",body:JSON.stringify({applicationId,method:"intasend"})});
    if(d.checkout_url) location.href=d.checkout_url; else message("Payment session created. Follow the provider instructions.");
  }catch(e){message(e.message,true);}
}
if(token)refresh();
