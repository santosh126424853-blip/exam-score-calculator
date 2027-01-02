import test from "node:test";
import assert from "node:assert/strict";
import {calculatePercentage} from "../tools/percentage-calculator.js";

test("calculates X percent of Y",()=>assert.equal(calculatePercentage("of",20,150).value,30));
test("calculates what percent one value is of another",()=>assert.equal(calculatePercentage("is-what",25,200).value,12.5));
test("calculates percentage increase",()=>assert.equal(calculatePercentage("change",100,125).value,25));
test("calculates percentage decrease",()=>assert.equal(calculatePercentage("change",200,150).value,-25));
test("uses absolute original value for negative baselines",()=>assert.equal(calculatePercentage("change",-100,-75).value,25));
test("rejects division by zero",()=>assert.throws(()=>calculatePercentage("is-what",4,0),/zero/));
test("rejects percentage change from zero",()=>assert.throws(()=>calculatePercentage("change",0,4),/zero/));
test("rejects invalid, infinite and oversized values",()=>{for(const v of ["", "abc", Infinity, 1e16])assert.throws(()=>calculatePercentage("of",v,10))});
test("rejects unknown calculation modes",()=>assert.throws(()=>calculatePercentage("unknown",1,2),/valid calculation/));
test("rejects calculations that overflow the supported numeric range",()=>assert.throws(()=>calculatePercentage("of",1e15,1e15),/supported range/));
test("preserves precision for fractional percentage values",()=>assert.equal(calculatePercentage("of",12.5,80).value,10));

test("rejects whitespace-only values",()=>{
 assert.throws(()=>calculatePercentage("of","   ",20),/valid number/);
 assert.throws(()=>calculatePercentage("is-what",20,"  "),/valid number/);
});
test("normalizes negative zero in percentage decrease",()=>{
 assert.equal(calculatePercentage("change",100,100).value,0);
 assert.equal(Object.is(calculatePercentage("change",100,100).value,-0),false);
});
test("handles negative original values without dividing by a signed baseline",()=>{
 assert.equal(calculatePercentage("change",-200,-150).value,25);
});

test("preserves up to eight fractional digits in calculated output",()=>{
 const r=calculatePercentage("is-what",1,30000000);
 assert.equal(r.value,0.0000033333333333333333);
});
test("accepts valid negative values for percentage-of and ratio calculations",()=>{
 assert.equal(calculatePercentage("of",10,-80).value,-8);
 assert.equal(calculatePercentage("is-what",-25,-200).value,12.5);
});
test("rejects numeric strings with whitespace only and values beyond absolute bounds",()=>{
 assert.throws(()=>calculatePercentage("of"," ",10),/valid number/);
 assert.throws(()=>calculatePercentage("change",1,1e16),/valid number/);
});
test("percentage change reports a negative result when the value decreases across zero",()=>{
 assert.equal(calculatePercentage("change",50,-50).value,-200);
});
test("handles extremely small and large valid ratios without non-finite results",()=>{
 assert.ok(Math.abs(calculatePercentage("is-what",1e-10,1e15).value-1e-23)<1e-38);
 assert.throws(()=>calculatePercentage("is-what",1e15,1e-10),/supported range/);
});
test("percentage UI retains full supported display precision and explains its baseline",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../tools/percentage-calculator.js",import.meta.url),"utf8");
 assert.match(source,/maximumFractionDigits:8/);
 assert.match(source,/absolute original value as its baseline/);
 assert.ok(source.includes("input.min=String(-MAX_VALUE);input.max=String(MAX_VALUE)"));
});
