import test from "node:test";
import assert from "node:assert/strict";
import {calculateResize,validateResizeOptions,calculateImagePlacement} from "../tools/photo-resizer.js";
test("resize preserves aspect ratio and never enlarges",()=>{const r=calculateResize(4000,2000,1000,1000);assert.equal(r.width,1000);assert.equal(r.height,500);assert.equal(calculateResize(400,200,1000,1000).width,400)});
test("resize applies megapixel safety cap",()=>{const r=calculateResize(10000,10000,10000,10000);assert.ok(r.width*r.height<=16_000_000)});
test("resize rejects invalid or extreme dimensions",()=>{assert.throws(()=>calculateResize(0,200,100,100),/between 1 and 10,000/);assert.throws(()=>calculateResize(100,100,10001,100),/between 1 and 10,000/)});
test("options accept supported formats and limits",()=>assert.deepEqual(validateResizeOptions({width:"600",height:"800",targetKB:"250",format:"image/jpeg"}),{width:600,height:800,targetKB:250,format:"image/jpeg",fitMode:"contain"}));
test("options reject dimensions, target size and formats outside limits",()=>{assert.throws(()=>validateResizeOptions({width:0,height:800,targetKB:250,format:"image/jpeg"}));assert.throws(()=>validateResizeOptions({width:600,height:800,targetKB:11000,format:"image/jpeg"}));assert.throws(()=>validateResizeOptions({width:600,height:800,targetKB:250,format:"image/gif"}))});

test("Photo resizer prevents overlapping work after settings or file changes",async()=>{const source=await (await import("node:fs/promises")).readFile(new URL("../tools/photo-resizer.js",import.meta.url),"utf8");assert.match(source,/processing=false/);assert.match(source,/run\.disabled=processing\|\|!source/);assert.match(source,/if\(!source\|\|processing\)return;processing=true/);assert.match(source,/finally\{processing=false;run\.disabled=!source\}/)});

test("Photo resizer explains that target file size does not apply to lossless PNG",async()=>{const source=await (await import("node:fs/promises")).readFile(new URL("../tools/photo-resizer.js",import.meta.url),"utf8");assert.ok(source.includes('target.disabled=png'));assert.ok(source.includes('PNG is lossless; target file size does not apply.'));assert.ok(source.includes('Target size is approximate and applies to JPG/WebP.'))});

test("Photo resizer releases the canvas backing buffer on success and failure",async()=>{const source=await (await import("node:fs/promises")).readFile(new URL("../tools/photo-resizer.js",import.meta.url),"utf8");assert.match(source,/finally\{bitmap\.close\?\.\(\);if\(canvas\)\{canvas\.width=0;canvas\.height=0\}\}/)});

test("exact output framing supports contain without distortion",()=>{
 const p=calculateImagePlacement(400,200,600,600,"contain");
 assert.equal(p.canvasWidth,600);assert.equal(p.canvasHeight,600);
 assert.equal(p.width,600);assert.equal(p.height,300);
 assert.equal(p.x,0);assert.equal(p.y,150);
});
test("fill framing crops symmetrically to exact output dimensions",()=>{
 const p=calculateImagePlacement(400,200,600,600,"cover");
 assert.equal(p.canvasWidth,600);assert.equal(p.canvasHeight,600);
 assert.equal(p.width,1200);assert.equal(p.height,600);
 assert.equal(p.x,-300);assert.equal(p.y,0);
});
test("exact framing rejects invalid modes and unsafe output dimensions",()=>{
 assert.throws(()=>calculateImagePlacement(400,200,600,600,"stretch"),/Fit inside or Fill and crop/);
 assert.throws(()=>validateResizeOptions({width:5000,height:5000,targetKB:200,format:"image/jpeg"}),/16-megapixel/);
});
test("exam presets and unsupported encoder fallback are explained in the UI",async()=>{
 const source=await (await import("node:fs/promises")).readFile(new URL("../tools/photo-resizer.js",import.meta.url),"utf8");
 assert.ok(source.includes('ssc-signature'));assert.ok(source.includes('rrb-sm-2026'));
 assert.ok(source.includes('blob.type!==format'));
 assert.ok(source.includes('Choose Fit inside or Fill and crop.'));
});

test("Photo resizer displays the resized output and revokes its object URL",async()=>{
 const source=await (await import("node:fs/promises")).readFile(new URL("../tools/photo-resizer.js",import.meta.url),"utf8");
 assert.ok(source.includes('resultPreview.className="photo-result-preview"'));
 assert.ok(source.includes('resultImg.alt="Resized image preview"'));
 assert.ok(source.includes('URL.revokeObjectURL(resultURL)'));
 assert.ok(source.includes('if(resultURL)URL.revokeObjectURL(resultURL)'));
});
