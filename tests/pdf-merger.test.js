import test from "node:test";
import assert from "node:assert/strict";
import {PDF_MERGER_LIMITS,reorderItems,validatePdfSelection} from "../tools/pdf-merger.js";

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
