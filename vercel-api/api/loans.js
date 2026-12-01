import {cors,method,fail} from "../lib/http.js";
import {auth} from "../lib/auth.js";
import {store} from "../lib/store.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["GET"]))return;
 try{const u=auth(req);const data=await store("listApplications",{userId:u.sub});res.json({applications:data.applications||[],balanceLabel:"Subject to approved loan and posted repayments"});}
 catch(e){fail(res,e);}
}
