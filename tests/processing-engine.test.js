import test from "node:test";
import assert from "node:assert/strict";
import {runTask,cancelTask,isProcessing} from "../core/processing-engine.js";

test("processing engine rejects invalid tasks without locking the engine",async()=>{
 await assert.rejects(runTask(null),/processing task is required/i);
 assert.equal(isProcessing(),false);
});

test("processing engine clamps progress and stringifies progress labels",async()=>{
 const updates=[];
 const result=await runTask(async({progress})=>{
  progress(-10,"Starting");
  progress(45.5,42);
  progress(150,"Complete");
  return "done";
 },{onProgress:(value,label)=>updates.push([value,label])});
 assert.equal(result,"done");
 assert.deepEqual(updates,[[0,"Starting"],[45.5,"42"],[100,"Complete"]]);
 assert.equal(isProcessing(),false);
});

test("processing engine prevents overlapping jobs and releases the lock after completion",async()=>{
 let finish;
 const first=runTask(()=>new Promise(resolve=>{finish=resolve}));
 assert.equal(isProcessing(),true);
 await assert.rejects(runTask(async()=>"second"),/another task is already running/i);
 finish("first");
 assert.equal(await first,"first");
 assert.equal(isProcessing(),false);
 assert.equal(await runTask(async()=>"next"),"next");
});

test("processing engine rejects a task cancelled before it starts",async()=>{
 const controller=new AbortController();
 controller.abort();
 await assert.rejects(runTask(async()=>"not run",{signal:controller.signal}),error=>error?.name==="AbortError");
 assert.equal(isProcessing(),false);
});

test("processing engine propagates cancellation during an active task and releases its lock",async()=>{
 let finish;
 const pending=runTask(()=>new Promise(resolve=>{finish=resolve}));
 assert.equal(isProcessing(),true);
 cancelTask();
 finish("late result");
 await assert.rejects(pending,error=>error?.name==="AbortError");
 assert.equal(isProcessing(),false);
 assert.equal(await runTask(async()=>"recovered"),"recovered");
});

test("processing engine removes external abort listeners after a task completes",async()=>{
 const controller=new AbortController();
 await runTask(async()=>"complete",{signal:controller.signal});
 controller.abort();
 assert.equal(isProcessing(),false);
});
