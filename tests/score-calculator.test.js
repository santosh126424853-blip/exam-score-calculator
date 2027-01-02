import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import { calculateScore, parseAnswerPairs, isPdfAnswerFile, isSupportedAnswerFile } from "../tools/score-calculator.js";

test("parses direct numbered answers",()=>{
 const parsed=parseAnswerPairs("1. A\n2. C\n3. D");
 assert.equal(parsed.answers.get(1),"A");
 assert.equal(parsed.answers.get(2),"C");
 assert.equal(parsed.answers.get(3),"D");
 assert.deepEqual(parsed.conflicts,[]);
});

test("parses Digialm-style correct answer labels",()=>{
 const parsed=parseAnswerPairs("Question No: 1 Correct Answer: B\nQuestion No: 2 Right Answer: D");
 assert.equal(parsed.answers.get(1),"B");
 assert.equal(parsed.answers.get(2),"D");
});

test("detects conflicting duplicate answers",()=>{
 const parsed=parseAnswerPairs("1. A\n1. B");
 assert.deepEqual(parsed.conflicts,[1]);
 assert.equal(parsed.answers.has(1),false);
});

test("calculates correct, wrong, skipped and negative marks",()=>{
 const candidate=new Map([[1,"A"],[2,"D"],[4,"C"]]);
 const official=new Map([[1,"A"],[2,"B"],[3,"C"],[4,"C"]]);
 const result=calculateScore(candidate,official,2,0.5);
 assert.equal(result.correct,2);
 assert.equal(result.wrong,1);
 assert.equal(result.skipped,1);
 assert.equal(result.score,3.5);
});

test("rejects invalid marking values",()=>{
 assert.throws(()=>calculateScore(new Map(),new Map(),-1,0.25),/greater than zero/);
});

test("uses official key as denominator and reports extra candidate answers",()=>{
 const candidate=new Map([[1,"A"],[2,"B"],[9,"C"]]);
 const official=new Map([[1,"A"],[2,"D"],[3,"B"]]);
 const result=calculateScore(candidate,official,1,0.25);
 assert.equal(result.totalQuestions,3);
 assert.equal(result.correct,1);
 assert.equal(result.wrong,1);
 assert.equal(result.skipped,1);
 assert.equal(result.unmatchedCandidate,1);
 assert.equal(result.score,0.75);
});

test("does not attach a later question's answer label to the previous question",()=>{
 const parsed=parseAnswerPairs("Question No: 1\nQuestion No: 2 Correct Answer: C");
 assert.equal(parsed.answers.has(1),false);
 assert.equal(parsed.answers.get(2),"C");
});

test("recognizes candidate marked-answer labels",()=>{
 const parsed=parseAnswerPairs("Question No: 14 Your Answer: D\nQuestion No: 15 Marked Answer: A");
 assert.equal(parsed.answers.get(14),"D");
 assert.equal(parsed.answers.get(15),"A");
});

test("rejects zero positive marks",()=>{
 assert.throws(()=>calculateScore(new Map(),new Map(),0,0.25),/greater than zero/);
});

test("detects PDF answer files by MIME type or filename extension",()=>{
 assert.equal(isPdfAnswerFile({type:"application/pdf",name:"scan"}),true);
 assert.equal(isPdfAnswerFile({type:"",name:"answer.PDF"}),true);
 assert.equal(isPdfAnswerFile({type:"text/plain",name:"answers.txt"}),false);
 assert.equal(isPdfAnswerFile({type:"text/plain",name:"misleading.pdf"}),false);
 assert.equal(isPdfAnswerFile({type:"application/octet-stream",name:"answers.pdf"}),false);
 assert.equal(isPdfAnswerFile({type:"",name:"answers.txt"}),false);
 assert.equal(isPdfAnswerFile(null),false);
});

test("extracts text from a PDF answer key and destroys its document",async()=>{
 let destroyed=0,cleaned=0;
 const pdf={numPages:2,async getPage(number){return {async getTextContent(){return {items:[{str:String(number)+". "},{str:number===1?"A":"C"}]}},cleanup(){cleaned++}}},async destroy(){destroyed++}};
 const text=await (await import("../tools/score-calculator.js")).extractPdfText({size:1024,arrayBuffer:async()=>new ArrayBuffer(1)},()=>({promise:Promise.resolve(pdf),destroy(){}}));
 assert.equal(text,"1. A\n2. C");assert.equal(destroyed,1);assert.equal(cleaned,2);
});
test("rejects oversized PDF answer files before opening them",async()=>{
 let opened=false;
 await assert.rejects((await import("../tools/score-calculator.js")).extractPdfText({size:51*1024*1024,arrayBuffer:async()=>new ArrayBuffer(1)},()=>{opened=true}),/50 MB or smaller/);
 assert.equal(opened,false);
});
test("rejects PDF answer keys with more than 200 pages and still destroys them",async()=>{
 let destroyed=0;
 const pdf={numPages:201,async destroy(){destroyed++}};
 await assert.rejects((await import("../tools/score-calculator.js")).extractPdfText({size:10,arrayBuffer:async()=>new ArrayBuffer(1)},()=>({promise:Promise.resolve(pdf),destroy(){}})),/more than 200 pages/);
 assert.equal(destroyed,1);
});

test("all Score Calculator answer-key and response file pickers accept PDF files",()=>{
 const source=readFileSync(new URL("../tools/score-calculator.js",import.meta.url),"utf8");
 assert.equal((source.match(/makeFileInput\("\.html,\.htm,\.txt,\.pdf,application\/pdf,text\/html,text\/plain"\)/g)||[]).length,5);
});

test("Score Calculator preserves AbortError when answer-key URL fetch is cancelled",()=>{
 const source=readFileSync(new URL("../tools/score-calculator.js",import.meta.url),"utf8");
 assert.ok(source.includes('if(signal?.aborted||error?.name==="AbortError")throw new DOMException("The operation was cancelled.","AbortError")'));
 assert.ok(source.includes("This website blocked browser access (CORS/login restriction)"));
});

test("accepts only supported answer-file MIME types or blank-MIME extensions",()=>{
 assert.equal(isSupportedAnswerFile({type:"application/pdf",name:"key"}),true);
 assert.equal(isSupportedAnswerFile({type:"text/plain",name:"key"}),true);
 assert.equal(isSupportedAnswerFile({type:"text/html",name:"key"}),true);
 assert.equal(isSupportedAnswerFile({type:"application/xhtml+xml",name:"key"}),true);
 assert.equal(isSupportedAnswerFile({type:"",name:"answer.PDF"}),true);
 assert.equal(isSupportedAnswerFile({type:"",name:"answer.html"}),true);
 assert.equal(isSupportedAnswerFile({type:"",name:"answer.txt"}),true);
 assert.equal(isSupportedAnswerFile({type:"image/png",name:"answer.png"}),false);
 assert.equal(isSupportedAnswerFile({type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",name:"key.docx"}),false);
 assert.equal(isSupportedAnswerFile({type:"application/octet-stream",name:"key.pdf"}),false);
 assert.equal(isSupportedAnswerFile(null),false);
});
test("Score Calculator validates answer files and checks cancellation around text reads",()=>{
 const source=readFileSync(new URL("../tools/score-calculator.js",import.meta.url),"utf8");
 assert.match(source,/if\s*\(!isSupportedAnswerFile\(file\)\)\s*throw new Error\("Choose a PDF, HTML or TXT answer file\."\)/);
 assert.match(source,/if\s*\(signal\?\.aborted\)\s*throw new DOMException\("The operation was cancelled\.","AbortError"\)/);
});

test("PDF extraction preserves cancellation during the final page and cleans up",async()=>{
 const controller=new AbortController();let cleaned=0,destroyed=0;
 const pdf={numPages:1,async getPage(){return {async getTextContent(){controller.abort();return {items:[{str:"1. A"}]}},cleanup(){cleaned++}}},async destroy(){destroyed++}};
 await assert.rejects((await import("../tools/score-calculator.js")).extractPdfText({size:12,arrayBuffer:async()=>new ArrayBuffer(1)},()=>({promise:Promise.resolve(pdf),destroy(){}}),controller.signal),error=>error.name==="AbortError");
 assert.equal(cleaned,1);assert.equal(destroyed,1);
});
