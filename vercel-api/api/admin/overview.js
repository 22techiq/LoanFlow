import {cors,method,fail} from "../../lib/http.js";
import {admin} from "../../lib/auth.js";
import {store} from "../../lib/store.js";
export default async function handler(req,res){
 cors(req,res);if(!method(req,res,["GET"]))return;
 try{admin(req);res.json(await store("adminOverview",{}));}catch(e){fail(res,e);}
}
