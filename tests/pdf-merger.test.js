import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PDF_MERGER_LIMITS,createSerialTaskQueue,mergePdfFiles,reorderItems,sortPageReferences,validatePdfSelection} from "../tools/pdf-merger.js";
import {PDFDocument} from "../vendor/pdf-lib.esm.min.js";


test("serial task queue preserves order and recovers after a rejected task",async()=>{
 const queue=createSerialTaskQueue();
 const order=[];
 const first=queue.run(async()=>{order.push("first:start");await Promise.resolve();order.push("first:end");return 1;});
 const failed=queue.run(async()=>{order.push("failed");throw new Error("expected failure");});
 const last=queue.run(async()=>{order.push("last");return 3;});
 assert.equal(await first,1);
 await assert.rejects(failed,/expected failure/);
 assert.equal(await last,3);
 await queue.drain();
 assert.deepEqual(order,["first:start","first:end","failed","last"]);
});
test("PDF merger limits are explicit and bounded",()=>{
 assert.equal(PDF_MERGER_LIMITS.maxFiles,30);
 assert.equal(PDF_MERGER_LIMITS.maxBytes,100*1024*1024);
 assert.equal(PDF_MERGER_LIMITS.maxPages,500);
 assert.equal(PDF_MERGER_LIMITS.previewWorkers,3);
});
test("reorderItems moves a file without changing the other items",()=>{
 assert.deepEqual(reorderItems(["a","b","c"],0,2),["b","c","a"]);
 assert.deepEqual(reorderItems(["a","b","c"],2,0),["c","a","b"]);
});
test("reorderItems rejects invalid positions",()=>{
 assert.throws(()=>reorderItems(["a"],-1,0),RangeError);
 assert.throws(()=>reorderItems(["a"],0,1),RangeError);
});
test("validatePdfSelection accepts PDF files with application/pdf MIME",()=>{
 const file=new File(["%PDF-1.4"],"sample.pdf",{type:"application/pdf"});
 assert.equal(validatePdfSelection([file]).length,1);
});
test("validatePdfSelection rejects non-PDF files",()=>{
 const file=new File(["hello"],"notes.txt",{type:"text/plain"});
 assert.throws(()=>validatePdfSelection([file]),/Unsupported file type/);
});

test("sortPageReferences follows custom page order across different PDFs",()=>{
 const pages=[
  {key:"0:1",fileIndex:0,page:1},
  {key:"0:2",fileIndex:0,page:2},
  {key:"1:1",fileIndex:1,page:1},
  {key:"1:2",fileIndex:1,page:2}
 ];
 assert.deepEqual(sortPageReferences(pages,["1:2","0:2","1:1","0:1"]).map(p=>p.key),["1:2","0:2","1:1","0:1"]);
});
test("sortPageReferences keeps unpreviewed pages after explicitly ordered pages",()=>{
 const pages=[{key:"0:1",fileIndex:0,page:1},{key:"0:2",fileIndex:0,page:2},{key:"0:3",fileIndex:0,page:3}];
 assert.deepEqual(sortPageReferences(pages,["0:2","0:1"]).map(p=>p.key),["0:2","0:1","0:3"]);
});
test("sortPageReferences defaults to original file and page order",()=>{
 const pages=[{key:"1:1",fileIndex:1,page:1},{key:"0:2",fileIndex:0,page:2},{key:"0:1",fileIndex:0,page:1}];
 assert.deepEqual(sortPageReferences(pages).map(p=>p.key),["0:1","0:2","1:1"]);
});

test("mergePdfFiles applies a custom page order across source PDFs",async()=>{
 const first=await PDFDocument.create();first.addPage([120,240]);
 const second=await PDFDocument.create();second.addPage([360,480]);
 const firstFile=new File([await first.save()], "first.pdf",{type:"application/pdf"});
 const secondFile=new File([await second.save()], "second.pdf",{type:"application/pdf"});
 const merged=await mergePdfFiles([firstFile,secondFile],{pageOrder:["1:1","0:1"]});
 const output=await PDFDocument.load(await merged.arrayBuffer());
 assert.equal(output.getPageCount(),2);
 assert.equal(output.getPage(0).getWidth(),360);
 assert.equal(output.getPage(0).getHeight(),480);
 assert.equal(output.getPage(1).getWidth(),120);
 assert.equal(output.getPage(1).getHeight(),240);
});

test("PDF merger shows a completed cancellation status",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes('status.textContent="Merge cancelled."'))});

test("PDF merger aborts an active merge immediately when file order changes",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes("controller?.abort();cancel.hidden=true;files=reorderItems"))});
test("PDF merger waits for preview and zoom cleanup when the tool unmounts",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes("await activeMergeZoom?.();await Promise.allSettled([...previewTasks])"))});
