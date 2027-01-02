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

test("counts decimal numbers as one sentence instead of splitting at decimal points",()=>{
 assert.equal(countText("The result is 3.14. It is exact.").sentences,2);
});
test("uses sentence segmentation for common abbreviations and punctuation",()=>{
 assert.equal(countText("Dr. Rao arrived. Really? Yes!").sentences,3);
});
test("counts paragraphs consistently across Windows, Unix and legacy line endings",()=>{
 assert.equal(countText("First paragraph.\\r\\n\\r\\nSecond paragraph.").paragraphs,2);
 assert.equal(countText("First paragraph.\\r\\nSecond paragraph.").paragraphs,1);
 assert.equal(countText("First paragraph.\\r\\rSecond paragraph.").paragraphs,2);
});
test("does not count punctuation-only fragments as sentences",()=>{
 assert.equal(countText("... !!! ???").sentences,0);
});
test("counts whitespace-only lines and preserves Unicode grapheme character totals",()=>{
 const r=countText("नमस्ते 👨‍👩‍👧‍👦\\n\\nHello");
 assert.equal(r.characters,13);
 assert.equal(r.paragraphs,2);
});
test("word counter statistics are a labelled group rather than a noisy live region",async()=>{
 const {readFileSync}=await import("node:fs");
 const source=readFileSync(new URL("../tools/word-counter.js",import.meta.url),"utf8");
 assert.match(source,/setAttribute\("role","group"\)/);
 assert.match(source,/setAttribute\("aria-label","Live text statistics"\)/);
 assert.doesNotMatch(source,/setAttribute\("aria-live","polite"\)/);
});

