import test from "node:test";
import assert from "node:assert/strict";
import {countText} from "../tools/word-counter.js";
test("counts words, characters and paragraphs",()=>assert.deepEqual(countText("Hello world.\n\nExamGati is useful!"),{words:5,characters:33,charactersNoSpaces:28,paragraphs:2,sentences:2}));
test("counts apostrophes and hyphenated words as single words",()=>assert.equal(countText("don't state-of-the-art").words,2));
test("counts Unicode grapheme clusters",()=>{const r=countText("नमस्ते 👨‍👩‍👧‍👦");assert.equal(r.characters,5)});
test("handles empty and whitespace-only text",()=>assert.deepEqual(countText("  \n \n "),{words:0,characters:6,charactersNoSpaces:0,paragraphs:0,sentences:0}));
test("counts punctuation-separated sentences",()=>assert.equal(countText("One. Two! Three?").sentences,3));

test("counts combining marks as part of Hindi and other Unicode words",()=>{
 assert.equal(countText("नमस्ते भारत").words,2);
 assert.equal(countText("किताबें पढ़ना अच्छा है").words,4);
});
