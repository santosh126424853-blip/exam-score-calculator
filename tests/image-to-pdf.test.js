import test from "node:test";import assert from "node:assert/strict";import {IMAGE_TO_PDF_LIMITS,reorderImages,imagePageDimensions} from "../tools/image-to-pdf.js";
test("Image to PDF safety limits",()=>{assert.equal(IMAGE_TO_PDF_LIMITS.maxFiles,50);assert.equal(IMAGE_TO_PDF_LIMITS.maxBytes,80*1024*1024);assert.equal(IMAGE_TO_PDF_LIMITS.maxOutputBytes,120*1024*1024)});
test("image reorder preserves all items",()=>assert.deepEqual(reorderImages(["a","b","c"],0,2),["b","c","a"]));
test("invalid reorder positions are rejected",()=>assert.throws(()=>reorderImages(["a"],0,1),RangeError));
test("A4 page fits image without stretching",()=>{const d=imagePageDimensions(1200,800,"a4");assert.equal(d.width,841.89);assert.equal(d.height,595.28);assert.ok(d.imageWidth<=d.width&&d.imageHeight<=d.height)});
test("original page dimensions follow rotation",()=>assert.deepEqual(imagePageDimensions(800,1200,"original",90),{width:1200,height:800}));
test("invalid mode and oversized image are rejected",()=>{assert.throws(()=>imagePageDimensions(1,1,"letter"));assert.throws(()=>imagePageDimensions(5000,5000,"a4"),RangeError)});
