const base=()=>process.env.APPS_SCRIPT_URL;
export async function store(action,data={}){
  if(!base()||!process.env.APPS_SCRIPT_SECRET) throw new Error("Data service is not configured");
  const r=await fetch(base(),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret:process.env.APPS_SCRIPT_SECRET,action,data})});
  const out=await r.json().catch(()=>({ok:false,error:"Invalid data service response"}));
  if(!r.ok||!out.ok){const e=new Error(out.error||"Data service error");e.status=out.status||500;e.publicMessage=out.error||"Data service error";throw e;}
  return out.data;
}
