import test from "node:test";
import assert from "node:assert/strict";
import {calculateEMI} from "../tools/emi-calculator.js";
test("calculates standard monthly EMI",()=>{const r=calculateEMI(500000,8.5,5);assert.ok(Math.abs(r.emi-10258.2656635)<0.001);assert.equal(r.months,60);assert.ok(r.totalInterest>0)});
test("handles zero interest without division by zero",()=>{const r=calculateEMI(120000,0,1);assert.equal(r.emi,10000);assert.equal(r.totalPayment,120000);assert.equal(r.totalInterest,0)});
test("keeps total payment equal to EMI times months",()=>{const r=calculateEMI(250000,7.2,3);assert.ok(Math.abs(r.totalPayment-r.emi*r.months)<1e-7)});
test("rejects zero or negative principal and tenure",()=>{assert.throws(()=>calculateEMI(0,8,5));assert.throws(()=>calculateEMI(-1,8,5));assert.throws(()=>calculateEMI(1000,8,0))});
test("rejects invalid interest and excessive tenure",()=>{assert.throws(()=>calculateEMI(1000,-1,2));assert.throws(()=>calculateEMI(1000,101,2));assert.throws(()=>calculateEMI(1000,8,101))});
test("rejects blank, non-finite and oversized values",()=>{assert.throws(()=>calculateEMI("",8,2));assert.throws(()=>calculateEMI(1000,"abc",2));assert.throws(()=>calculateEMI(1e16,8,2))});

test("converts fractional years to a whole monthly instalment count",()=>{
 const r=calculateEMI(12000,0,1.1);
 assert.equal(r.months,13);
 assert.equal(r.emi,12000/13);
});
test("rejects a positive tenure shorter than one monthly instalment",()=>{
 assert.throws(()=>calculateEMI(1000,8,0.01),/1,200 monthly payments/);
});
test("rejects whitespace-only numeric input",()=>{
 assert.throws(()=>calculateEMI("   ",8,2));
});

test("handles extremely small positive interest rates without numeric cancellation",()=>{
 const r=calculateEMI(120000,1e-12,10);
 assert.ok(Number.isFinite(r.emi));
 assert.ok(Math.abs(r.emi-1000)<1e-8);
 assert.ok(r.totalInterest>=0);
});
