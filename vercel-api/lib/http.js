export function cors(req,res){
  const allowed=(process.env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
  const origin=req.headers.origin;
  if(origin && (allowed.includes(origin) || process.env.NODE_ENV!=="production")) res.setHeader("Access-Control-Allow-Origin",origin);
  res.setHeader("Vary","Origin");
  res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers","Content-Type,Authorization,X-Admin-Key");
  res.setHeader("Access-Control-Max-Age","86400");
}
export function method(req,res,allowed){
  if(req.method==="OPTIONS"){res.status(204).end();return false;}
  if(!allowed.includes(req.method)){res.status(405).json({error:"Method not allowed"});return false;}
  return true;
}
export function body(req){return typeof req.body==="object"&&req.body?req.body:{};}
export function fail(res,e){console.error(e);res.status(e.status||500).json({error:e.publicMessage||"Request could not be completed"});}
export function err(message,status=400){const e=new Error(message);e.status=status;e.publicMessage=message;return e;}
