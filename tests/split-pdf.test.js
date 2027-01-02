import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SPLIT_PDF_LIMITS,parseSplitRanges,splitGroups,validateSplitPdf,trackSplitOutputBytes,calculateSplitPreviewDimensions} from "../tools/split-pdf.js";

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


test("Split PDF checks cancellation after asynchronous document loading",()=>{const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");assert.ok(source.includes("This PDF could not be opened. It may be damaged or password-protected.\")}\n checkAbort(signal);\n const total="));});

test("Split PDF keeps Run locked while an aborted operation is still settling",()=>{const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");assert.match(source,/if\(!file\|\|processing\)return/);assert.match(source,/run\.disabled=processing\|\|!file;status\.textContent=""/);assert.match(source,/finally\{processing=false;if\(operation===operationVersion\)cancel\.hidden=true;run\.disabled=processing\|\|!file\}/)});

test("Split PDF checks cancellation after copying and saving each output group",()=>{const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");assert.ok(source.includes("const pages=await doc.copyPages(source,indices);\n  checkAbort(signal);"));assert.ok(source.includes("const saved=await doc.save({useObjectStreams:true});\n  checkAbort(signal);"))});

test("Split PDF preserves AbortError from file reads instead of reporting a damaged PDF",()=>{const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");assert.ok(source.includes('catch(error){if(error?.name==="AbortError")throw error;'))});

test("Split PDF rejects conflicting MIME types but accepts blank browser MIME",()=>{assert.throws(()=>validateSplitPdf([{name:"fake.pdf",type:"text/plain",size:100}]),/Unsupported file type/);assert.equal(validateSplitPdf([{name:"scan.pdf",type:"",size:100}]).name,"scan.pdf")});

test("Split PDF page previews use the shared abort-safe PDF loader",()=>{
 const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.ok(source.includes('import {loadPdfDocument} from "../core/pdf-loader.js"'));
 assert.ok(source.includes('loadPdfDocument(file,getDocument,signal,"This PDF preview could not be opened.'));
 assert.ok(!source.includes("const task=getDocument({data:await file.arrayBuffer()})"));
});

test("Split PDF tracks cumulative output bytes safely",()=>{
 assert.equal(trackSplitOutputBytes(100,200),300);
 assert.throws(()=>trackSplitOutputBytes(-1,1),/Invalid split output size/);
 assert.throws(()=>trackSplitOutputBytes(SPLIT_PDF_LIMITS.maxOutputBytes,1),/120 MB/);
});
test("Split PDF thumbnail dimensions stay under per-page pixel budget",()=>{
 for(const [width,height] of [[612,792],[100000,100000],[1000000,1]]){
  const d=calculateSplitPreviewDimensions(width,height);
  assert.ok(d.pixels<=SPLIT_PDF_LIMITS.maxPreviewPagePixels);
  assert.equal(d.pixels,d.width*d.height);
 }
});
test("Split PDF rejects invalid preview dimensions",()=>{
 assert.throws(()=>calculateSplitPreviewDimensions(0,100),RangeError);
 assert.throws(()=>calculateSplitPreviewDimensions(100,100,1.5),RangeError);
});
test("Split PDF enforces final ZIP archive size and bounded page preview allocation",()=>{
 const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.match(source,/if\(blob\.size>SPLIT_PDF_LIMITS\.maxOutputBytes\)/);
 assert.match(source,/maxPreviewPixels:20_000_000,maxPreviewPagePixels:350_000/);
 assert.match(source,/if\(totalPreviewPixels\+dimensions\.pixels>SPLIT_PDF_LIMITS\.maxPreviewPixels\)\{previewLimited=true;break\}/);assert.match(source,/You can still split all pages by entering page ranges/);
});
test("Split PDF clears picker value to allow selecting the same file again",()=>{
 const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.match(source,/const selection=\+\+selectionVersion;picker\.value="";invalidate\(\)/);
});
test("Split PDF validates direct conversion inputs using shared PDF validation",()=>{
 const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.match(source,/validateSplitPdf\(\[file\]\)/);
});
test("Split PDF integration creates valid individual PDFs in a ZIP",async()=>{
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 const {splitPdfFile}=await import("../tools/split-pdf.js");
 const source=await PDFDocument.create();
 source.addPage([120,200]);source.addPage([240,300]);source.addPage([360,400]);
 const bytes=await source.save();
 const file=new Blob([bytes],{type:"application/pdf"});
 Object.defineProperty(file,"name",{value:"source.pdf"});
 const result=await splitPdfFile(file,{mode:"ranges",ranges:"1,3"});
 assert.equal(result.count,2);
 assert.ok(result.blob.size<=SPLIT_PDF_LIMITS.maxOutputBytes);
 assert.equal(result.totalPages,3);
 assert.equal(result.outputBytes>0,true);
});
test("Split PDF respects an already-aborted signal",async()=>{
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 const {splitPdfFile}=await import("../tools/split-pdf.js");
 const doc=await PDFDocument.create();doc.addPage();const bytes=await doc.save();
 const file=new Blob([bytes],{type:"application/pdf"});Object.defineProperty(file,"name",{value:"source.pdf"});
 const controller=new AbortController();controller.abort();
 await assert.rejects(()=>splitPdfFile(file,{signal:controller.signal}),error=>error.name==="AbortError");
});

test("Split PDF preview cap does not block conversion of the full document",()=>{
 const source=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.match(source,/previewLimited=true;break/);
 assert.match(source,/if\(previewLimited\)\{const message=document\.createElement\("p"\)/);
 assert.doesNotMatch(source,/Page previews exceed the 20 MP preview limit/);
});
