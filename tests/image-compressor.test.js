import test from "node:test";
import assert from "node:assert/strict";
import {validateCompressionOptions} from "../tools/image-compressor.js";
test("accepts valid compression settings",()=>assert.deepEqual(validateCompressionOptions({quality:"75",width:"2000",format:"image/jpeg"}),{quality:.75,maxWidth:2000,format:"image/jpeg"}));
test("quality must stay within 10 to 95 percent",()=>{assert.throws(()=>validateCompressionOptions({quality:9,width:1000,format:"image/jpeg"}));assert.throws(()=>validateCompressionOptions({quality:96,width:1000,format:"image/jpeg"}))});
test("width and format are validated",()=>{assert.throws(()=>validateCompressionOptions({quality:75,width:0,format:"image/jpeg"}));assert.throws(()=>validateCompressionOptions({quality:75,width:1000,format:"image/gif"}))});
