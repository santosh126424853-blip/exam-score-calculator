import test from "node:test";import {readFileSync} from "node:fs";import assert from "node:assert/strict";import {IMAGE_TO_PDF_LIMITS,reorderImages,shouldInsertAfterImage,imagePageDimensions,getImageEmbeddingFormat,validateImageSelection,trackEmbeddedImageBytes} from "../tools/image-to-pdf.js";
test("Image to PDF safety limits",()=>{assert.equal(IMAGE_TO_PDF_LIMITS.maxFiles,50);assert.equal(IMAGE_TO_PDF_LIMITS.maxBytes,80*1024*1024);assert.equal(IMAGE_TO_PDF_LIMITS.maxOutputBytes,120*1024*1024)});
test("image reorder preserves all items",()=>assert.deepEqual(reorderImages(["a","b","c"],0,2),["b","c","a"]));
test("invalid reorder positions are rejected",()=>assert.throws(()=>reorderImages(["a"],0,1),RangeError));
test("A4 page fits image without stretching",()=>{const d=imagePageDimensions(1200,800,"a4");assert.equal(d.width,841.89);assert.equal(d.height,595.28);assert.ok(d.imageWidth<=d.width&&d.imageHeight<=d.height)});
test("original page dimensions follow rotation",()=>assert.deepEqual(imagePageDimensions(800,1200,"original",90),{width:1200,height:800}));
test("invalid mode and oversized image are rejected",()=>{assert.throws(()=>imagePageDimensions(1,1,"letter"));assert.throws(()=>imagePageDimensions(5000,5000,"a4"),RangeError)});

test("PNG input is kept lossless and WebP is safely converted to PNG",()=>{
 assert.equal(getImageEmbeddingFormat({name:"transparent.png",type:"image/png"}),"png");
 assert.equal(getImageEmbeddingFormat({name:"photo.webp",type:"image/webp"}),"png");
});
test("JPEG input uses JPEG embedding",()=>{
 assert.equal(getImageEmbeddingFormat({name:"photo.jpg",type:"image/jpeg"}),"jpeg");
});
test("unsupported image types are rejected",()=>{
 assert.throws(()=>getImageEmbeddingFormat({name:"photo.gif",type:"image/gif"}),/JPG, PNG or WebP/);
});

test("replacing selected images closes the active zoom before revoking image URLs",()=>{const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");assert.match(source,/function handleSelectedFiles\(selected\)\{invalidateOperation\(\);status\.textContent="";error\.textContent="";activeZoomDispose\?\.\(\);activeZoomDispose=null;controller\?\.abort\(\);controller=null;clear\(\)/);assert.match(source,/picker\.addEventListener\("change",\(\)=>handleSelectedFiles\(picker\.files\)\)/)});


test("Image to PDF ignores stale conversion results after settings or selection changes",()=>{
 const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");
 assert.match(source,/let items=.*operationVersion=0/);
 assert.match(source,/const operation=\+\+operationVersion;const selectedItems=items\.slice\(\);const selectedPageSize=size\.value/);
 assert.match(source,/if\(operation!==operationVersion\)return;result=output/);
 assert.match(source,/size\.addEventListener\("change",\(\)=>\{invalidateOperation\(\)/);
 assert.match(source,/cancel\.addEventListener\("click",\(\)=>\{invalidateOperation\(\)/);
});


test("invalidating Image to PDF work resets the busy controls and stale result",()=>{
 const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");
 assert.match(source,/function invalidateOperation\(\)\{operationVersion\+\+;controller\?\.abort\(\);controller=null;cancel\.hidden=true;make\.disabled=processing\|\|!items\.length;result=null;download\.disabled=true\}/);
 assert.match(source,/size\.addEventListener\("change",\(\)=>\{invalidateOperation\(\)/);
 assert.match(source,/cancel\.addEventListener\("click",\(\)=>\{invalidateOperation\(\)/);
});

test("Image to PDF zoom dialog traps keyboard focus and restores its opener",()=>{
 const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");
 assert.match(source,/const returnFocus=document\.activeElement/);
 assert.match(source,/overlay\.setAttribute\("aria-modal","true"\)/);
 assert.match(source,/overlay\.setAttribute\("aria-label","Zoomed image preview: "/);
 assert.match(source,/if\(e\.key==="Escape"\)\{e\.preventDefault\(\);dispose\(\);return\}/);
 assert.match(source,/if\(e\.key==="Tab"\)\{const focusable=\[minus,plus,close\]/);
 assert.match(source,/last\.focus\(\)/);
 assert.match(source,/first\.focus\(\)/);
 assert.match(source,/returnFocus\?\.focus\?\.\(\)/);
});


test("Image to PDF checks cancellation after asynchronous image decoding and encoding",()=>{const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");assert.ok(source.includes("try{bitmap=await createImageBitmap(file,{imageOrientation:\"from-image\"})}\n  catch"));assert.ok(source.includes("try{\n   checkAbort(signal);"));assert.ok(source.includes("const sourceBytes=await file.arrayBuffer();checkAbort(signal);"));assert.ok(source.includes("const encodedBytes=await blob.arrayBuffer();checkAbort(signal);"));});

test("Image to PDF rejects non-quarter-turn rotations",()=>assert.throws(()=>imagePageDimensions(100,100,"a4",45),/multiple of 90/));
test("Image to PDF accepts supported quarter-turn rotations",()=>assert.deepEqual(imagePageDimensions(800,1200,"original",270),{width:1200,height:800}));
test("Image to PDF validates individual and combined file sizes and formats",()=>{
 assert.equal(validateImageSelection([{name:"a.png",type:"image/png",size:100}]).length,1);
 assert.throws(()=>validateImageSelection([{name:"a.gif",type:"image/gif",size:100}]),/Unsupported file type/);
 assert.throws(()=>validateImageSelection([{name:"a.png",type:"image/png",size:IMAGE_TO_PDF_LIMITS.maxFileBytes+1}]),/larger than/);
 assert.throws(()=>validateImageSelection(Array.from({length:5},(_,i)=>({name:i+".jpg",type:"image/jpeg",size:17*1024*1024}))),/Combined image size/);
});

test("Image to PDF provides pointer-based touch reordering with a dedicated handle",()=>{const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");assert.ok(source.includes("function enableImagePointerReorder(handle,item,host,onReorder)"));assert.ok(source.includes('drag.className="image-to-pdf-drag-handle"'));assert.ok(source.includes('handle.addEventListener("pointermove"'));assert.ok(source.includes('handle.setPointerCapture?.(pointerId)'));assert.ok(source.includes('handle.addEventListener("pointercancel",finish)'))});

test("Image to PDF provides an accessible per-image remove action and releases its preview URL",()=>{const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");assert.ok(source.includes('remove.className="secondary-button image-to-pdf-remove"'));assert.ok(source.includes('remove.setAttribute("aria-label","Remove "+item.file.name)'));assert.ok(source.includes("URL.revokeObjectURL(item.url)"));assert.ok(source.includes("items=items.filter(entry=>entry!==item)"))});

test("Image to PDF drag uses horizontal position within a grid row",()=>{
 const source={top:10,bottom:110},target={left:120,top:10,bottom:110,width:100,height:100};
 assert.equal(shouldInsertAfterImage(source,target,190,35),true);
 assert.equal(shouldInsertAfterImage(source,target,140,85),false);
});
test("Image to PDF drag uses vertical position between grid rows",()=>{
 const source={top:10,bottom:110},target={left:10,top:130,bottom:230,width:100,height:100};
 assert.equal(shouldInsertAfterImage(source,target,35,190),true);
 assert.equal(shouldInsertAfterImage(source,target,85,150),false);
});

test("Image to PDF applies a cumulative budget to embedded image data",()=>{
 assert.equal(IMAGE_TO_PDF_LIMITS.maxEmbeddedBytes,100*1024*1024);
 const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");
 assert.match(source,/trackEmbeddedImageBytes\(embeddedBytes,sourceBytes\.byteLength\)/);
 assert.match(source,/trackEmbeddedImageBytes\(embeddedBytes,bytes\.byteLength\)/);
 assert.equal(trackEmbeddedImageBytes(20,30),50);
 assert.throws(()=>trackEmbeddedImageBytes(IMAGE_TO_PDF_LIMITS.maxEmbeddedBytes,1),/exceeds 100 MB/);
 assert.throws(()=>trackEmbeddedImageBytes(-1,1),/Invalid prepared image data size/);
});
test("Image to PDF validates direct conversion inputs and strict rotations",()=>{
 const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");
 assert.match(source,/validateImageSelection\(list\.map\(\(entry,index\)=>\{/);
 assert.match(source,/!Number\.isFinite\(rotation\)\|\|!Number\.isInteger\(rotation\)\|\|rotation%90!==0/);
});
test("Image to PDF reselects the same file and handles dropped files without assigning input.files",()=>{
 const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");
 assert.match(source,/finally\{picker\.value=""\}\}picker\.addEventListener\("change",\(\)=>handleSelectedFiles\(picker\.files\)\)/);
 assert.match(source,/handleSelectedFiles\(e\.dataTransfer\.files\)/);
 assert.doesNotMatch(source,/picker\.files=e\.dataTransfer\.files/);
});
test("Image to PDF keeps create action disabled while an operation is active",()=>{
 const source=readFileSync(new URL("../tools/image-to-pdf.js",import.meta.url),"utf8");
 assert.match(source,/make\.disabled=processing\|\|!items\.length\}\}\);cancel\.addEventListener/);
});

test("Image to PDF MIME matching is case-insensitive",()=>{
 assert.equal(getImageEmbeddingFormat({name:"photo.PNG",type:"IMAGE/PNG"}),"png");
 assert.equal(getImageEmbeddingFormat({name:"photo.JPG",type:"IMAGE/JPEG"}),"jpeg");
});
