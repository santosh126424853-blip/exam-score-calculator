import test from "node:test";
import assert from "node:assert/strict";
import {validateFiles,formatBytes,DEFAULT_FILE_LIMITS} from "../core/file-manager.js";

test("accepts files by their declared MIME type",()=>{
 const file={name:"scan.pdf",type:"application/pdf",size:100};
 assert.deepEqual(validateFiles([file],{accept:["application/pdf"]}),[file]);
});
test("accepts common supported extensions when browser MIME type is empty",()=>{
 for(const [name,type] of [["scan.pdf","application/pdf"],["photo.jpg","image/jpeg"],["photo.jpeg","image/jpeg"],["photo.png","image/png"],["photo.webp","image/webp"],["sheet.txt","text/plain"],["page.html","text/html"]]){
  const file={name,type:"",size:10};
  assert.equal(validateFiles([file],{accept:[type]})[0],file);
 }
});
test("supports MIME wildcards and explicit extension rules",()=>{
 assert.equal(validateFiles([{name:"photo.webp",type:"image/webp",size:1}],{accept:["image/*"]}).length,1);
 assert.equal(validateFiles([{name:"photo.jpg",type:"",size:1}],{accept:["image/*"]}).length,1);
 assert.equal(validateFiles([{name:"photo.png",type:"",size:1}],{accept:["image/*"]}).length,1);
 assert.throws(()=>validateFiles([{name:"notes.txt",type:"",size:1}],{accept:["image/*"]}),/Unsupported file type/);
 assert.equal(validateFiles([{name:"doc.pdf",type:"",size:1}],{accept:[".pdf"]}).length,1);
});
test("does not allow a misleading extension when a conflicting MIME type is present",()=>{
 assert.throws(()=>validateFiles([{name:"virus.pdf",type:"text/plain",size:1}],{accept:["application/pdf"]}),/Unsupported file type/);
});
test("rejects empty selections, excess files and oversized files",()=>{
 assert.throws(()=>validateFiles([]),/choose a file/i);
 assert.throws(()=>validateFiles([{name:"a",size:1},{name:"b",size:1}],{maxCount:1}),/up to 1/);
 assert.throws(()=>validateFiles([{name:"large.pdf",type:"application/pdf",size:101}],{accept:["application/pdf"],maxBytes:100}),/larger than/);
});
test("rejects invalid validation limits and file sizes",()=>{
 assert.throws(()=>validateFiles([{name:"a",size:1}],{maxCount:0}),RangeError);
 assert.throws(()=>validateFiles([{name:"a",size:1}],{maxBytes:-1}),RangeError);
 assert.throws(()=>validateFiles([{name:"bad",size:NaN}]),/invalid file size/i);
});
test("formats bytes and exposes bounded default limits",()=>{
 assert.equal(formatBytes(1024),"1.0 KB");
 assert.equal(formatBytes(-1),"0 B");
 assert.equal(DEFAULT_FILE_LIMITS.pdf.count,30);
});
