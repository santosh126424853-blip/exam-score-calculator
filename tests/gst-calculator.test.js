import test from "node:test";
import assert from "node:assert/strict";
import {calculateGST,GST_RATES,GST_MAX_AMOUNT} from "../tools/gst-calculator.js";
test("keeps all supported GST rates",()=>assert.deepEqual(GST_RATES,[0,0.1,0.25,3,5,18,40]));
test("adds GST to an exclusive intra-state amount",()=>{const r=calculateGST(100,18);assert.equal(r.taxable,100);assert.equal(r.cgst,9);assert.equal(r.sgst,9);assert.equal(r.igst,0);assert.equal(r.total,118)});
test("calculates inter-state IGST",()=>{const r=calculateGST(100,18,"exclusive","inter");assert.equal(r.igst,18);assert.equal(r.cgst,0);assert.equal(r.sgst,0)});
test("extracts GST from an inclusive amount",()=>{const r=calculateGST(118,18,"inclusive");assert.equal(r.taxable,100);assert.equal(r.totalTax,18);assert.equal(r.total,118)});
test("handles zero GST",()=>{const r=calculateGST(100,0);assert.equal(r.totalTax,0);assert.equal(r.total,100)});
test("rejects invalid amount, rate, mode and supply",()=>{assert.throws(()=>calculateGST("",18));assert.throws(()=>calculateGST(-1,18));assert.throws(()=>calculateGST(100,12));assert.throws(()=>calculateGST(100,18,"bad"));assert.throws(()=>calculateGST(100,18,"exclusive","bad"))});

test("rounds GST components to paise and keeps split tax balanced",()=>{
 const r=calculateGST(100.05,18,"exclusive","intra");
 assert.equal(r.totalTax,18.01);
 assert.equal(r.cgst,9.01);
 assert.equal(r.sgst,9);
 assert.equal(Math.round((r.cgst+r.sgst)*100),Math.round(r.totalTax*100));
 assert.equal(r.total,118.06);
});
test("rejects whitespace-only GST amount",()=>assert.throws(()=>calculateGST("   ",18)));
test("rounds inclusive taxable amount and tax consistently",()=>{
 const r=calculateGST(100,18,"inclusive","inter");
 assert.equal(r.taxable,84.75);
 assert.equal(r.igst,15.25);
 assert.equal(r.taxable+r.igst,r.total);
});

test("rejects null, undefined and blank GST amounts instead of treating them as zero",()=>{
 for(const value of [null,undefined,"","   "])assert.throws(()=>calculateGST(value,18),/valid amount/);
});
test("rejects missing or blank GST rates instead of treating them as zero",()=>{
 for(const value of [null,undefined,"","   "])assert.throws(()=>calculateGST(100,value),/valid GST rate/);
});
test("still accepts a genuine zero amount and zero GST rate",()=>{
 const result=calculateGST(0,0);
 assert.equal(result.taxable,0);assert.equal(result.totalTax,0);assert.equal(result.total,0);
});

test("rounds entered currency to paise before applying GST",()=>{
 const r=calculateGST("100.005",18);
 assert.equal(r.taxable,100.01);
 assert.equal(r.totalTax,18);
 assert.equal(r.total,118.01);
});
test("keeps odd-paise intra-state tax split exactly balanced",()=>{
 const r=calculateGST("0.05",18,"exclusive","intra");
 assert.equal(r.totalTax,0.01);
 assert.equal(r.cgst,0.01);
 assert.equal(r.sgst,0);
 assert.equal(r.cgst+r.sgst,r.totalTax);
});
test("handles special selectable rates and inclusive zero-rated amount",()=>{
 assert.equal(calculateGST(100,0.1).totalTax,0.1);
 assert.equal(calculateGST(100,0.25).totalTax,0.25);
 assert.equal(calculateGST(100,3).totalTax,3);
 assert.equal(calculateGST(100,40).totalTax,40);
 assert.equal(calculateGST(0,18,"inclusive","inter").igst,0);
});
test("rejects unsafe amounts above the exact paise calculation ceiling",()=>{
 assert.throws(()=>calculateGST(GST_MAX_AMOUNT+0.01,18),/valid amount/);
 assert.throws(()=>calculateGST("Infinity",18),/valid amount/);
 assert.throws(()=>calculateGST("NaN",18),/valid amount/);
});
test("rounds inclusive tax using integer paise and keeps total exact",()=>{
 const r=calculateGST("1180.00",18,"inclusive","inter");
 assert.equal(r.taxable,1000);
 assert.equal(r.igst,180);
 assert.equal(r.totalTax,180);
 assert.equal(r.total,1180);
});
