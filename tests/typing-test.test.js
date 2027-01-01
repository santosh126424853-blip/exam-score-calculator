import test from "node:test";
import assert from "node:assert/strict";
import {calculateTypingStats,calculateTypingSessionStats,getTypingPassage,scoreTypingPassage,TYPING_TEXT,TYPING_DURATIONS} from "../tools/typing-test.js";

test("legacy character stats remain stable",()=>{
 assert.deepEqual(calculateTypingStats("hello","",60),{correctCharacters:0,typedCharacters:0,accuracy:0,wpm:0});
 const perfect=calculateTypingStats("hello","hello",60);
 assert.equal(perfect.accuracy,100);assert.equal(perfect.correctCharacters,5);assert.equal(perfect.wpm,1);
 const typo=calculateTypingStats("hello","hxllo",60);
 assert.equal(typo.accuracy,80);assert.equal(typo.correctCharacters,4);
});
test("session stats use correct characters and elapsed time",()=>{
 assert.deepEqual(calculateTypingSessionStats(100,110,60),{wpm:20,accuracy:91,correctCharacters:100,wrongCharacters:10});
 assert.equal(calculateTypingSessionStats(0,0,0).accuracy,100);
});
test("passage scoring reports correct, wrong and missed words",()=>{
 assert.deepEqual(scoreTypingPassage("one two three","one too"),{correctCharacters:4,wrongCharacters:3,typedCharacters:7,correctWords:1,wrongWords:1,missedWords:1,totalWords:3});
});
test("difficulty sets return non-empty passages and rotate safely",()=>{
 for(const level of ["easy","medium","hard"])assert.ok(getTypingPassage(level).length>100);
 assert.equal(getTypingPassage("unknown"),TYPING_TEXT);
 assert.equal(getTypingPassage("easy",3),getTypingPassage("easy",0));
});
test("supported test durations include quick and longer sessions",()=>assert.deepEqual(TYPING_DURATIONS,[60,120,300,600]));
