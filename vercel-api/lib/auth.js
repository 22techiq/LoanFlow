import jwt from "jsonwebtoken";
import {err} from "./http.js";
export function sign(user){return jwt.sign({sub:user.id,email:user.email,role:user.role||"borrower"},process.env.SESSION_SECRET,{expiresIn:"12h",issuer:"loanflow"});}
export function auth(req){
  const h=req.headers.authorization||"";
  if(!h.startsWith("Bearer ")) throw err("Please sign in.",401);
  try{return jwt.verify(h.slice(7),process.env.SESSION_SECRET,{issuer:"loanflow"});}
  catch{throw err("Session expired. Please sign in again.",401);}
}
export function admin(req){
  if(!process.env.ADMIN_API_KEY || req.headers["x-admin-key"]!==process.env.ADMIN_API_KEY) throw err("Administrator access required.",403);
}
