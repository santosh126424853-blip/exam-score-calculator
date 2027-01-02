import test from "node:test";
import assert from "node:assert/strict";
import {calculateTypingStats,calculateTypingSessionStats,createTypingPassageQueue,getTypingPassage,scoreTypingPassage,TYPING_TEXT,TYPING_DURATIONS,TYPING_TOPICS} from "../tools/typing-test.js";
test("legacy character stats remain stable",()=>{assert.deepEqual(calculateTypingStats("hello","",60),{correctCharacters:0,typedCharacters:0,accuracy:0,wpm:0});const p=calculateTypingStats("hello","hello",60);assert.equal(p.accuracy,100);assert.equal(p.wpm,1);const e=calculateTypingStats("hello","hxllo",60);assert.equal(e.accuracy,80)});
test("session stats calculate live WPM and accuracy",()=>{assert.deepEqual(calculateTypingSessionStats(100,110,60),{wpm:20,accuracy:91,correctCharacters:100,wrongCharacters:10});assert.equal(calculateTypingSessionStats(0,0,0).accuracy,100)});
test("passage scoring reports correct, wrong and missed words",()=>assert.deepEqual(scoreTypingPassage("one two three","one too"),{correctCharacters:6,wrongCharacters:1,typedCharacters:7,correctWords:1,wrongWords:1,missedWords:1,totalWords:3}));
test("passage bank contains exam, general knowledge and news-style topics",()=>{assert.ok(TYPING_TEXT.length>100);assert.ok(TYPING_TOPICS.includes("Current Affairs and News"));assert.ok(getTypingPassage("unknown").length>100)});
test("duration creates a longer passage queue for longer tests",()=>{assert.equal(createTypingPassageQueue(60).length,1);assert.equal(createTypingPassageQueue(120).length,2);assert.equal(createTypingPassageQueue(300).length,5);assert.equal(createTypingPassageQueue(600).length,10);assert.equal(createTypingPassageQueue(900).length,12)});
test("random queue has no duplicate passages before the pool is exhausted",()=>{const q=createTypingPassageQueue(600,"All topics",()=>0.42);assert.equal(new Set(q.map(p=>p.id)).size,q.length)});
test("topic filter only returns passages from selected topic",()=>{const q=createTypingPassageQueue(600,"Environment",()=>0.5);assert.ok(q.length>0);assert.ok(q.every(p=>p.topic==="Environment"))});
test("difficulty filter restores easy, medium and hard passage selection",()=>{for(const level of ["easy","medium","hard"]){const q=createTypingPassageQueue(600,"All topics",()=>0.31,level);assert.ok(q.length>0);assert.ok(q.every(p=>p.level===level))}});
test("topic and difficulty filters combine without returning unrelated topics",()=>{const q=createTypingPassageQueue(600,"Environment",()=>0.2,"hard");assert.ok(q.length>0);assert.ok(q.every(p=>p.topic==="Environment"&&p.level==="hard"))});
test("a new passage batch avoids immediately repeating the previous passage when alternatives exist",()=>{const first=createTypingPassageQueue(60,"All topics",()=>0.1,"all");const next=createTypingPassageQueue(60,"All topics",()=>0.1,"all",first[0].id);assert.notEqual(next[0].id,first[0].id)});
test("supported durations remain available",()=>assert.deepEqual(TYPING_DURATIONS,[60,120,300,600,900]));

test("typing UI passes the completed passage ID when rotating to a fresh batch",async()=>{const {readFile}=await import("node:fs/promises");const source=await readFile(new URL("../tools/typing-test.js",import.meta.url),"utf8");assert.match(source,/const previousId=queue\[queueIndex\]\?\.id\|\|"";\s*queueIndex\+\+;\s*if\(queueIndex>=queue\.length\)\{queue=createTypingPassageQueue\(duration,topic,Math\.random,level,previousId\)/)});

test("session stats keep accuracy bounded for inconsistent or non-finite inputs",()=>{assert.deepEqual(calculateTypingSessionStats(120,100,60),{wpm:20,accuracy:100,correctCharacters:100,wrongCharacters:0});assert.deepEqual(calculateTypingSessionStats(Infinity,NaN,60),{wpm:0,accuracy:100,correctCharacters:0,wrongCharacters:0});assert.deepEqual(calculateTypingSessionStats(-5,-2,-1),{wpm:0,accuracy:100,correctCharacters:0,wrongCharacters:0})});

test("ignores the final separator space used to advance after a completed passage",()=>{
 const score=scoreTypingPassage("one two three","one two three ");
 assert.equal(score.correctCharacters,13);
 assert.equal(score.wrongCharacters,0);
 assert.equal(score.typedCharacters,13);
 assert.equal(score.correctWords,3);
 assert.equal(score.wrongWords,0);
});
test("15-minute sessions receive the largest available randomized passage batch",()=>{
 const q=createTypingPassageQueue(900,"All topics",()=>0.37);
 assert.equal(q.length,12);
 assert.equal(new Set(q.map(p=>p.id)).size,12);
});
