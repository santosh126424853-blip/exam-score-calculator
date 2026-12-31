import test from "node:test";
import assert from "node:assert/strict";
import {calculateTypingStats,TYPING_TEXT} from "../tools/typing-test.js";

test("empty input has zero accuracy and speed",()=>{
 assert.deepEqual(calculateTypingStats("hello","",60),{correctCharacters:0,typedCharacters:0,accuracy:0,wpm:0});
});
test("perfect typing produces full accuracy",()=>{
 const stats=calculateTypingStats("hello","hello",60);
 assert.equal(stats.accuracy,100);
 assert.equal(stats.correctCharacters,5);
 assert.equal(stats.wpm,1);
});
test("mistyped characters reduce accuracy",()=>{
 const stats=calculateTypingStats("hello","hxllo",60);
 assert.equal(stats.accuracy,80);
 assert.equal(stats.correctCharacters,4);
});
test("elapsed time is clamped to avoid division by zero",()=>{
 assert.equal(calculateTypingStats("hello","hello",0).wpm,60);
});
test("typing prompt is non-empty",()=>assert.ok(TYPING_TEXT.length>50));