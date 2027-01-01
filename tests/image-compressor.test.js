import test from "node:test";
import assert from "node:assert/strict";
import {validateCompressionOptions,calculateCompressionDimensions} from "../tools/image-compressor.js";
test("accepts valid compression settings",()=>assert.deepEqual(validateCompressionOptions({quality:"75",width:"2000",format:"image/jpeg"}),{quality:.75,maxWidth:2000,format:"image/jpeg"}));
test("quality must stay within 10 to 95 percent",()=>{assert.throws(()=>validateCompressionOptions({quality:9,width:1000,format:"image/jpeg"}));assert.throws(()=>validateCompressionOptions({quality:96,width:1000,format:"image/jpeg"}))});
test("width and format are validated",()=>{assert.throws(()=>validateCompressionOptions({quality:75,width:0,format:"image/jpeg"}));assert.throws(()=>validateCompressionOptions({quality:75,width:1000,format:"image/gif"}))});

test("caps extreme portrait and landscape dimensions to browser-safe limits",()=>{assert.deepEqual(calculateCompressionDimensions(1000,40000,2000),{width:250,height:10000});assert.deepEqual(calculateCompressionDimensions(40000,1000,10000),{width:10000,height:250})});
test("preserves aspect ratio while applying width and pixel limits",()=>{const d=calculateCompressionDimensions(8000,4000,2000);assert.equal(d.width,2000);assert.equal(d.height,1000);assert.ok(d.width*d.height<=16000000)});
test("rejects invalid or oversized source dimensions",()=>{assert.throws(()=>calculateCompressionDimensions(0,100,1000));assert.throws(()=>calculateCompressionDimensions(10000,5000,10000))});

test("Image compressor prevents overlapping work after settings or file changes",async()=>{const source=await (await import("node:fs/promises")).readFile(new URL("../tools/image-compressor.js",import.meta.url),"utf8");assert.match(source,/processing=false/);assert.match(source,/run\.disabled=processing\|\|!source/);assert.match(source,/if\(!source\|\|processing\)return;processing=true/);assert.match(source,/finally\{processing=false;run\.disabled=!source\}/)});
