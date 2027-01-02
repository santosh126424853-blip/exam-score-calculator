import test from "node:test";
import assert from "node:assert/strict";
import {downloadBlob} from "../core/download-manager.js";

test("download manager releases object URLs on setup failures and after successful downloads",()=>{
 const originalDocument=Object.getOwnPropertyDescriptor(globalThis,"document");
 const originalWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
 const originalCreate=Object.getOwnPropertyDescriptor(URL,"createObjectURL");
 const originalRevoke=Object.getOwnPropertyDescriptor(URL,"revokeObjectURL");
 const revoked=[],scheduled=[];
 let appendFails=false,clicks=0,removals=0;
 try{
  Object.defineProperty(URL,"createObjectURL",{configurable:true,value:()=> "blob:test"});
  Object.defineProperty(URL,"revokeObjectURL",{configurable:true,value:url=>revoked.push(url)});
  Object.defineProperty(globalThis,"window",{configurable:true,value:{setTimeout:fn=>{scheduled.push(fn);return 1}}});
  Object.defineProperty(globalThis,"document",{configurable:true,value:{
   createElement:()=>({set href(value){},set download(value){},set hidden(value){},click(){clicks++},remove(){removals++}}),
   body:{append(){if(appendFails)throw new Error("append failed")}}
  }});
  assert.throws(()=>downloadBlob("not a blob"),TypeError);
  appendFails=true;
  assert.throws(()=>downloadBlob(new Blob(["x"])),/append failed/);
  assert.deepEqual(revoked,["blob:test"]);
  appendFails=false;
  downloadBlob(new Blob(["ok"]),"result.pdf");
  assert.equal(clicks,1);
  assert.equal(removals,2);
  assert.equal(scheduled.length,1);
  assert.deepEqual(revoked,["blob:test"]);
  scheduled[0]();
  assert.deepEqual(revoked,["blob:test","blob:test"]);
 }finally{
  for(const [target,key,descriptor] of [[globalThis,"document",originalDocument],[globalThis,"window",originalWindow],[URL,"createObjectURL",originalCreate],[URL,"revokeObjectURL",originalRevoke]]){
   if(descriptor)Object.defineProperty(target,key,descriptor);else delete target[key];
  }
 }
});

test("download manager revokes the URL if delayed cleanup cannot be scheduled",()=>{
 const originalWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
 const originalCreate=Object.getOwnPropertyDescriptor(URL,"createObjectURL");
 const originalRevoke=Object.getOwnPropertyDescriptor(URL,"revokeObjectURL");
 const originalDocument=Object.getOwnPropertyDescriptor(globalThis,"document");
 let revoked=0;
 try{
  Object.defineProperty(URL,"createObjectURL",{configurable:true,value:()=>"blob:fallback"});
  Object.defineProperty(URL,"revokeObjectURL",{configurable:true,value:()=>{revoked++}});
  Object.defineProperty(globalThis,"window",{configurable:true,value:{setTimeout(){throw new Error("timer unavailable")}}});
  Object.defineProperty(globalThis,"document",{configurable:true,value:{createElement:()=>({click(){},remove(){}}),body:{append(){}}}});
  downloadBlob(new Blob(["x"]));
  assert.equal(revoked,1);
 }finally{
  for(const [target,key,descriptor] of [[globalThis,"window",originalWindow],[URL,"createObjectURL",originalCreate],[URL,"revokeObjectURL",originalRevoke],[globalThis,"document",originalDocument]]){
   if(descriptor)Object.defineProperty(target,key,descriptor);else delete target[key];
  }
 }
});
