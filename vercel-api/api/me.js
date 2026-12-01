import {cors,method,fail} from "../lib/http.js";
import {auth} from "../lib/auth.js";
import {store} from "../lib/store.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["GET"]))return;
 try{const u=auth(req);const user=await store("getUserById",{id:u.sub});if(!user)throw Object.assign(new Error("Account not found"),{status:404,publicMessage:"Account not found"});delete user.passwordHash;res.json({user});}
 catch(e){fail(res,e);}
}
