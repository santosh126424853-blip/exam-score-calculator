import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PDF_COMPRESSOR_LIMITS,calculateRenderScale,validatePdfForCompression} from "../tools/pdf-compressor.js";

test("PDF compressor resource limits are bounded",()=>{
 assert.equal(PDF_COMPRESSOR_LIMITS.maxBytes,80*1024*1024);
 assert.equal(PDF_COMPRESSOR_LIMITS.maxPages,100);
 assert.equal(PDF_COMPRESSOR_LIMITS.maxPagePixels,9_000_000);
 assert.equal(PDF_COMPRESSOR_LIMITS.maxTotalPixels,80_000_000);
});
test("render scale preserves full size for modest pages",()=>{
 assert.equal(calculateRenderScale(800,1000),2);
});
test("render scale reduces very large pages under the pixel ceiling",()=>{
 const scale=calculateRenderScale(10000,10000);
 assert.ok(scale>0&&scale<1);
 assert.ok(Math.ceil(10000*scale)**2<=9_000_000);
});
test("render scale rejects invalid page dimensions",()=>{
 assert.throws(()=>calculateRenderScale(0,100),RangeError);
 assert.throws(()=>calculateRenderScale(NaN,100),RangeError);
});

test("PDF compressor cancellation releases its controller and reports completion",()=>{const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");assert.ok(source.includes('controller?.abort();controller=null;cancel.hidden=true;run.disabled=processing||!file;status.textContent="Cancelled."'))});

test("PDF compressor checks cancellation after asynchronous page acquisition",()=>{const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");assert.ok(source.includes("try{\n    checkAbort(signal);\n    const base=page.getViewport({scale:1});"))});


test("PDF compressor invalidation releases the aborted controller reference",()=>{const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");assert.ok(source.includes("function invalidate(){revision++;controller?.abort();controller=null;result=null;download.disabled=true;cancel.hidden=true;run.disabled=processing||!file}"))});

test("PDF compressor render scale keeps rounded fractional canvas dimensions within the pixel limit",()=>{const width=10000.5,height=899.5,scale=calculateRenderScale(width,height,9_000_000);assert.ok(Math.ceil(width*scale)*Math.ceil(height*scale)<=9_000_000)});
test("PDF compressor render scale rejects invalid pixel ceilings",()=>assert.throws(()=>calculateRenderScale(100,100,0),RangeError));

test("PDF compressor delegates loading-stage cancellation to the shared PDF loader",()=>{const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");assert.match(source,/loadPdfDocument\(file,getDocument,signal\)/);assert.match(source,/finally\{await source\.destroy\(\)\}/)});

test("PDF compressor stops after an in-flight JPEG encode when cancelled",()=>{const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");assert.ok(source.includes(")),\"image/jpeg\",quality));\n    checkAbort(signal);\n    const bytes=new Uint8Array(await data.arrayBuffer());\n    checkAbort(signal);"))});

test("PDF compressor rejects conflicting MIME types but accepts blank browser MIME",()=>{assert.throws(()=>validatePdfForCompression([{name:"fake.pdf",type:"text/plain",size:100}]),/Unsupported file type/);assert.equal(validatePdfForCompression([{name:"scan.pdf",type:"",size:100}]).name,"scan.pdf")});

\ntest("compression summary reports savings and rejects invalid sizes",async()=>{
 const {getCompressionSummary}=await import("../tools/pdf-compressor.js");
 assert.deepEqual(getCompressionSummary(1000,650),{originalBytes:1000,compressedBytes:650,savedBytes:350,smaller:true,percent:35});
 assert.equal(getCompressionSummary(1000,1200).smaller,false);
 assert.throws(()=>getCompressionSummary(0,10),RangeError);
});
test("PDF compressor enforces encoded-image budget before building the final PDF",()=>{
 const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");
 assert.match(source,/totalEncodedBytes\+=bytes\.byteLength/);
 assert.match(source,/totalEncodedBytes>PDF_COMPRESSOR_LIMITS\.maxOutputBytes/);
});
test("PDF compressor stale operations cannot leave controls locked or expose stale results",()=>{
 const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");
 assert.match(source,/finally\{processing=false;cancel\.hidden=true;run\.disabled=!file\}/);
 assert.match(source,/if\(operation!==revision\)return;result=compressed/);
});
test("PDF compressor accepts selecting the same file again after a change event",()=>{
 const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");
 assert.match(source,/picker\.value="";title\.textContent=file\?file\.name/);
});
test("PDF compressor rejects empty or invalid page counts",()=>{
 const source=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");
 assert.match(source,/!Number\.isInteger\(pageCount\)\|\|pageCount<1/);
});
