import bcrypt from "bcryptjs";
import {cors,method,body,fail,err} from "../lib/http.js";
import {store} from "../lib/store.js";
import {sign} from "../lib/auth.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["POST"]))return;
 try{
  const b=body(req),name=String(b.name||"").trim(),email=String(b.email||"").trim().toLowerCase(),phone=String(b.phone||"").trim(),password=String(b.password||"");
  if(name.length<2||!email.includes("@")||phone.length<7||password.length<10)throw err("Enter a valid name, email, phone and password of at least 10 characters.");
  const passwordHash=await bcrypt.hash(password,12);
  const user=await store("register",{name,email,phone,passwordHash});
  res.status(201).json({token:sign(user),message:"Account created."});
 }catch(e){fail(res,e);}
}
