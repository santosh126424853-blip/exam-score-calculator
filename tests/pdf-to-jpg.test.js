import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PDF_TO_JPG_LIMITS,parsePageSelection,validatePdfForJpg,calculateJpgScale,calculateJpgDimensions,trackJpgOutputBytes,crc32,createStoredZip} from "../tools/pdf-to-jpg.js";

test("PDF to JPG limits are explicit",()=>{
 assert.equal(PDF_TO_JPG_LIMITS.maxBytes,50*1024*1024);
 assert.equal(PDF_TO_JPG_LIMITS.maxPages,100);
 assert.equal(PDF_TO_JPG_LIMITS.maxPagePixels,16_000_000);
 assert.equal(PDF_TO_JPG_LIMITS.maxTotalPixels,80_000_000);
});
test("page selection expands ranges and deduplicates pages",()=>{
 assert.deepEqual(parsePageSelection("1-3, 5,3",6),[1,2,3,5]);
});
test("page selection rejects malformed and out-of-range values",()=>{
 assert.throws(()=>parsePageSelection("",5),/Enter page/);
 assert.throws(()=>parsePageSelection("3-1",5),RangeError);
 assert.throws(()=>parsePageSelection("1,7",5),RangeError);
 assert.throws(()=>parsePageSelection("1,x",5),/Use page/);
});
test("JPG render scale respects the per-page pixel limit",()=>{
 const scale=calculateJpgScale(10000,10000);
 assert.ok(Math.ceil(10000*scale)**2<=PDF_TO_JPG_LIMITS.maxPagePixels);
});
test("JPG render scale rejects invalid dimensions",()=>{
 assert.throws(()=>calculateJpgScale(0,100),RangeError);
});
test("CRC32 matches the standard check value",()=>{
 assert.equal(crc32(new TextEncoder().encode("123456789")),0xcbf43926);
});
test("ZIP archive includes local and central directory records",async()=>{
 const zip=createStoredZip([{name:"page-001.jpg",data:new Uint8Array([1,2,3])}]);
 const bytes=new Uint8Array(await zip.arrayBuffer());
 const view=new DataView(bytes.buffer);
 assert.equal(view.getUint32(0,true),0x04034b50);
 assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
 assert.equal(zip.type,"application/zip");
});

test("PDF to JPG shows a completed cancellation status",()=>{const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");assert.ok(source.includes('status.textContent="Cancelled."'))});

test("PDF to JPG cancellation releases its controller reference",()=>{const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");assert.ok(source.includes('controller?.abort();controller=null;cancel.hidden=true;run.disabled=processing||!file;status.textContent="Cancelled."'))});

test("PDF to JPG checks cancellation after asynchronous page acquisition",()=>{const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");assert.ok(source.includes("try{\n    checkAbort(signal);\n    const base=page.getViewport({scale:1}),dimensions=calculateJpgDimensions(base.width,base.height),viewport=page.getViewport({scale:dimensions.scale});"))});


test("PDF to JPG invalidation releases the aborted controller reference",()=>{const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");assert.ok(source.includes("const invalidate=()=>{revision++;controller?.abort();controller=null;result=null;download.disabled=true;cancel.hidden=true;run.disabled=processing||!file}"))});

test("JPG render scale keeps rounded fractional canvas dimensions within the pixel limit",()=>{const width=10000.5,height=1599.5,scale=calculateJpgScale(width,height,16_000_000);assert.ok(Math.ceil(width*scale)*Math.ceil(height*scale)<=16_000_000)});
test("JPG render scale rejects invalid pixel ceilings",()=>assert.throws(()=>calculateJpgScale(100,100,0),RangeError));

test("PDF to JPG delegates loading-stage cancellation to the shared PDF loader",()=>{const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");assert.match(source,/loadPdfDocument\(file,getDocument,signal\)/);assert.match(source,/finally\{await doc\.destroy\(\)\}/)});

test("PDF to JPG stops after an in-flight JPEG encode when cancelled",()=>{const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");assert.ok(source.includes(")),\"image/jpeg\",quality));\n    checkAbort(signal);\n    const data=new Uint8Array(await blob.arrayBuffer());checkAbort(signal);"))});

test("PDF to JPG rejects conflicting MIME types but accepts blank browser MIME",()=>{assert.throws(()=>validatePdfForJpg([{name:"fake.pdf",type:"text/plain",size:100}]),/Unsupported file type/);assert.equal(validatePdfForJpg([{name:"scan.pdf",type:"",size:100}]).name,"scan.pdf")});

test("PDF to JPG rejects non-finite page area and unsafe pixel ceilings",()=>{
 assert.throws(()=>calculateJpgScale(1e200,1e200),RangeError);
 assert.throws(()=>calculateJpgScale(100,100,1.5),RangeError);
});
test("JPG canvas dimensions remain within the rounded pixel budget",()=>{
 for(const [width,height] of [[10000.5,1599.5],[612,792],[1,1000000]]){
  const result=calculateJpgDimensions(width,height,16_000_000);
  assert.ok(result.pixels<=16_000_000);
  assert.equal(result.pixels,result.width*result.height);
 }
});
test("JPG output byte budget rejects invalid and cumulative oversized data",()=>{
 assert.equal(trackJpgOutputBytes(100,200),300);
 assert.throws(()=>trackJpgOutputBytes(-1,1),/Invalid JPG output size/);
 assert.throws(()=>trackJpgOutputBytes(PDF_TO_JPG_LIMITS.maxOutputBytes,1),/120 MB/);
});
test("ZIP creation rejects invalid entry lists and names",()=>{
 assert.throws(()=>createStoredZip([]),RangeError);
 assert.throws(()=>createStoredZip([{name:"",data:new Uint8Array([1])}]),/non-empty/);
});
test("PDF to JPG validates direct conversion input using shared PDF rules",()=>{
 assert.throws(()=>validatePdfForJpg([{name:"wrong.txt",type:"text/plain",size:1}]),/Unsupported file type/);
 assert.throws(()=>validatePdfForJpg([{name:"huge.pdf",type:"application/pdf",size:PDF_TO_JPG_LIMITS.maxBytes+1}]),/larger/);
});
test("PDF to JPG rejects malformed page counts and always enforces final ZIP size",()=>{
 const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");
 assert.match(source,/!Number\.isInteger\(count\)\|\|count<1/);
 assert.match(source,/if\(blob\.size>PDF_TO_JPG_LIMITS\.maxOutputBytes\)/);
});
test("PDF to JPG allows selecting the same file again after selection changes",()=>{
 const source=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");
 assert.match(source,/picker\.value="";title\.textContent=file\?file\.name/);
});
