import bcrypt from "bcryptjs";
import {cors,method,body,fail,err} from "../lib/http.js";
import {store} from "../lib/store.js";
import {sign} from "../lib/auth.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["POST"]))return;
 try{
  const b=body(req),email=String(b.email||"").trim().toLowerCase(),password=String(b.password||"");
  if(!email||!password)throw err("Email and password are required.");
  const user=await store("getUser",{email});
  if(!user||!(await bcrypt.compare(password,user.passwordHash)))throw err("Invalid email or password.",401);
  res.status(200).json({token:sign(user),message:"Signed in."});
 }catch(e){fail(res,e);}
}
