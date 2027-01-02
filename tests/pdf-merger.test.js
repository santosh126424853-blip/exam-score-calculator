import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SPLIT_PDF_LIMITS,parseSplitRanges,splitGroups} from "../tools/split-pdf.js";
import {PDF_MERGER_LIMITS,reorderItems,sortPageReferences,shouldInsertAfterPage,validatePdfSelection,sortPdfFiles,removePdfFile,mergePdfFiles} from "../tools/pdf-merger.js";

test("Split PDF limits are bounded",()=>{
 assert.equal(SPLIT_PDF_LIMITS.maxBytes,80*1024*1024);
 assert.equal(SPLIT_PDF_LIMITS.maxPages,100);
 assert.equal(SPLIT_PDF_LIMITS.maxOutputBytes,120*1024*1024);
});
test("page ranges parse individual pages and ranges",()=>{
 assert.deepEqual(parseSplitRanges("1-3,5,8-10",10),[{start:1,end:3},{start:5,end:5},{start:8,end:10}]);
});
test("page ranges reject malformed, reversed and out of bounds ranges",()=>{
 assert.throws(()=>parseSplitRanges("",5),/Enter page/);
 assert.throws(()=>parseSplitRanges("3-1",5),RangeError);
 assert.throws(()=>parseSplitRanges("1-6",5),RangeError);
 assert.throws(()=>parseSplitRanges("1,x",5),/Use page/);
});
test("overlapping ranges are rejected",()=>{
 assert.throws(()=>parseSplitRanges("1-3,3-5",5),/overlap/);
});
test("individual-page mode creates one group per page",()=>{
 assert.deepEqual(splitGroups(3,"pages",""),[{start:1,end:1},{start:2,end:2},{start:3,end:3}]);
});
test("range mode returns the selected groups",()=>{
 assert.deepEqual(splitGroups(6,"ranges","2-4,6"),[{start:2,end:4},{start:6,end:6}]);
});
test("invalid split modes are rejected",()=>{
 assert.throws(()=>splitGroups(3,"unknown",""),/valid split method/);
});

test("Split PDF shows a completed cancellation status",()=>{const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");assert.ok(source.includes('status.textContent="Cancelled."'))});

test("Split PDF handles zoom preview failures without an unhandled rejection",()=>{const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");assert.ok(source.includes('openSplitPageZoom(doc,number).catch(()=>{status.textContent="Could not open the zoomed page preview."})'))});

test("Split PDF cancellation releases the active controller",()=>{const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");assert.ok(source.includes('controller?.abort();controller=null;cancel.hidden=true;run.disabled=processing||!file;status.textContent="Cancelled."'))});

test("PDF merger checks cancellation after asynchronous page acquisition",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes("page=await item.doc.getPage(item.page);\n     checkAbort(signal);\n     const viewport=page.getViewport({scale:0.22});"))});


test("PDF merger checks cancellation after asynchronous document loading",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes("could not be read. It may be damaged or unsupported.\")}\n   checkAbort(signal);\n   pageCount+="));});

test("PDF merger limits and file selection validation",()=>{
 assert.equal(PDF_MERGER_LIMITS.maxFiles,30);
 assert.equal(PDF_MERGER_LIMITS.maxBytes,100*1024*1024);
 assert.deepEqual(validatePdfSelection([{name:"a.pdf",type:"application/pdf",size:100}]).map(x=>x.name),["a.pdf"]);
 assert.throws(()=>validatePdfSelection([{name:"fake.pdf",type:"text/plain",size:100}]),/Unsupported file type/);
 assert.deepEqual(validatePdfSelection([{name:"blank-mime.pdf",type:"",size:100}]).map(x=>x.name),["blank-mime.pdf"]);
 assert.throws(()=>validatePdfSelection([{name:"a.txt",type:"text/plain",size:10}]),/Unsupported file type/);
 assert.throws(()=>validatePdfSelection(Array.from({length:31},(_,i)=>({name:i+".pdf",type:"application/pdf",size:1}))),/up to 30/);
 assert.throws(()=>validatePdfSelection([{name:"a.pdf",type:"application/pdf",size:60*1024*1024},{name:"b.pdf",type:"application/pdf",size:60*1024*1024}]),/combined input size must be 100 MB or less/);
});
test("PDF merger file and page reorder preserve exact order",()=>{
 assert.deepEqual(reorderItems(["a","b","c"],2,0),["c","a","b"]);
 const pages=[{key:"0:1",fileIndex:0,page:1},{key:"0:2",fileIndex:0,page:2},{key:"1:1",fileIndex:1,page:1}];
 assert.deepEqual(sortPageReferences(pages,["1:1","0:2"]).map(x=>x.key),["0:1","1:1","0:2"]);
});
test("PDF merger ignores duplicate and unknown page-order keys",()=>{
 const pages=[{key:"0:1",fileIndex:0,page:1},{key:"0:2",fileIndex:0,page:2},{key:"1:1",fileIndex:1,page:1}];
 assert.deepEqual(sortPageReferences(pages,["1:1","1:1","missing"]).map(x=>x.key),["0:1","0:2","1:1"]);
});
test("PDF merger rejects invalid file and page reorder positions",()=>{
 assert.throws(()=>reorderItems(["a"],0,1),RangeError);
 assert.throws(()=>reorderItems(["a"],-1,0),RangeError);
});

test("PDF merger serializes active merges after cancellation and waits for merge cleanup",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes("processing=false,mergeTask=null"));assert.ok(source.includes("if(processing||files.length<2)return;"));assert.ok(source.includes("processing=false;if(operation===revision)cancel.hidden=true;merge.disabled=files.length<2"));assert.ok(source.includes("await mergeTask?.catch(()=>{})"))});

test("PDF merger provides a dedicated pointer drag handle for touch page reordering",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes("function enablePointerPageReorder(handle,tile,host,onPageOrder)"));assert.ok(source.includes('drag.className="pdf-merge-drag-handle"'));assert.ok(source.includes('handle.addEventListener("pointermove"'));assert.ok(source.includes('handle.setPointerCapture?.(pointerId)'));assert.ok(source.includes('handle.addEventListener("pointercancel",finish)'))});

test("PDF merger checks cancellation after asynchronous page copying",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes("const copied=await output.copyPages(sources[item.fileIndex],[item.page-1]);checkAbort(signal);output.addPage(copied[0])"))});

test("PDF merger preserves AbortError from file reads instead of reporting a damaged PDF",()=>{const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");assert.ok(source.includes('catch(error){if(error?.name==="AbortError")throw error;'))});

test("PDF page drag uses horizontal position within a grid row",()=>{
 const source={top:10,bottom:110},target={left:120,right:220,top:10,bottom:110,width:100,height:100};
 assert.equal(shouldInsertAfterPage(source,target,190,35),true);
 assert.equal(shouldInsertAfterPage(source,target,140,85),false);
});
test("PDF page drag uses vertical position when moving between grid rows",()=>{
 const source={top:10,bottom:110},target={left:10,right:110,top:130,bottom:230,width:100,height:100};
 assert.equal(shouldInsertAfterPage(source,target,35,190),true);
 assert.equal(shouldInsertAfterPage(source,target,85,150),false);
});
test("PDF page drag completion refreshes adjacent move controls",()=>{
 const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.match(source,/handle\.releasePointerCapture\(event\.pointerId\);\n  syncPdfPageMoveControls\(host\);/);
});

test("PDF merger page previews use the shared abort-safe PDF loader",()=>{
 const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.ok(source.includes('import {loadPdfDocument} from "../core/pdf-loader.js"'));
 assert.ok(source.includes('loadPdfDocument(file,getDocument,signal,"This PDF preview could not be opened.'));
 assert.ok(!source.includes("const task=getDocument({data:await file.arrayBuffer()})"));
});

test("PDF file sorting is natural, case-insensitive and stable for equal names",()=>{
 const files=[{name:"page10.pdf"},{name:"Page2.pdf"},{name:"page1.pdf"}];
 assert.deepEqual(sortPdfFiles(files).map(x=>x.name),["page1.pdf","Page2.pdf","page10.pdf"]);
});
test("PDF file removal returns a new list and validates its index",()=>{
 const files=[{name:"a.pdf"},{name:"b.pdf"},{name:"c.pdf"}];
 assert.deepEqual(removePdfFile(files,1).map(x=>x.name),["a.pdf","c.pdf"]);
 assert.equal(files.length,3);
 assert.throws(()=>removePdfFile(files,-1),RangeError);
 assert.throws(()=>removePdfFile(files,3),RangeError);
});
test("PDF merge validates actual file types and readable file objects before loading",async()=>{
 await assert.rejects(()=>mergePdfFiles([{name:"fake.pdf",type:"text/plain",size:10,arrayBuffer:async()=>new ArrayBuffer(1)}]),/Unsupported file type/);
 await assert.rejects(()=>mergePdfFiles([{name:"no-reader.pdf",type:"application/pdf",size:10}]),/cannot be read by this browser/);
});
test("PDF Merger explains the preview cap and exposes file management controls",()=>{
 const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.match(source,/return queue\.length/);
 assert.match(source,/Preview capped at 100 pages; all pages will still be merged/);
 assert.match(source,/sortFiles\.textContent="Sort files A–Z"/);
 assert.match(source,/clearFiles\.textContent="Clear all"/);
 assert.match(source,/remove\.textContent="Remove"/);
 assert.match(source,/function removePdfFile\(files,index\)/);
});

test("PDF merger integration preserves page dimensions and applies page thumbnail order",async()=>{
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 async function makePdf(name,width){
  const doc=await PDFDocument.create();doc.addPage([width,100]);
  const bytes=await doc.save();
  const blob=new Blob([bytes],{type:"application/pdf"});
  Object.defineProperty(blob,"name",{value:name});
  return blob;
 }
 const first=await makePdf("first.pdf",100),second=await makePdf("second.pdf",200);
 const merged=await mergePdfFiles([first,second],{pageOrder:["1:1","0:1"]});
 const result=await PDFDocument.load(await merged.arrayBuffer());
 assert.equal(result.getPageCount(),2);
 assert.deepEqual(result.getPages().map(page=>Math.round(page.getWidth())),[200,100]);
});
test("PDF merger respects an already-aborted signal before processing files",async()=>{
 const controller=new AbortController();controller.abort();
 const file={name:"empty.pdf",type:"application/pdf",size:0,arrayBuffer:async()=>new ArrayBuffer(0)};
 await assert.rejects(()=>mergePdfFiles([file],{signal:controller.signal}),error=>error.name==="AbortError");
});
