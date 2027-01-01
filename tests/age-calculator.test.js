import test from "node:test";
import assert from "node:assert/strict";
import {parseDDMMYYYY,calculateAge} from "../tools/age-calculator.js";

test("parses valid DD/MM/YYYY dates",()=>{
 const d=parseDDMMYYYY("09/08/2001");
 assert.equal(d.getUTCFullYear(),2001);
 assert.equal(d.getUTCMonth(),7);
 assert.equal(d.getUTCDate(),9);
});
test("rejects invalid calendar dates and formats",()=>{
 for(const value of ["31/04/2000","29/02/1900","1/2/2000","00/12/2000","12/13/2000","abc"])
  assert.throws(()=>parseDDMMYYYY(value));
});
test("accepts leap day in a leap year",()=>assert.equal(parseDDMMYYYY("29/02/2000").getUTCDate(),29));
test("calculates age across month end",()=>{
 const age=calculateAge("31/01/2000","01/03/2024");
 assert.deepEqual({years:age.years,months:age.months,days:age.days},{years:24,months:1,days:1});
});
test("rejects a future date of birth",()=>assert.throws(()=>calculateAge("01/01/2030","31/12/2029"),/future/));
test("calculates exact birthday as zero days until next birthday",()=>{
 const age=calculateAge("31/12/2000","31/12/2026");
 assert.equal(age.nextBirthdayDays,365);
});
test("handles leap-day birthday in a non-leap year",()=>{
 const age=calculateAge("29/02/2000","01/03/2023");
 assert.equal(age.years,23);
 assert.equal(age.months,0);
 assert.equal(age.days,1);
});
test("supports calendar years below 100 without JavaScript Date year remapping",()=>{
 const date=parseDDMMYYYY("01/01/0099");
 assert.equal(date.getUTCFullYear(),99);
 const age=calculateAge("01/01/0099","01/01/0100");
 assert.deepEqual({years:age.years,months:age.months,days:age.days},{years:1,months:0,days:0});
});
test("rejects invalid Date objects instead of returning NaN age values",()=>{
 assert.throws(()=>calculateAge(new Date("invalid"),new Date("2026-01-01")),/valid dates/);
 assert.throws(()=>calculateAge("01/01/2000",new Date("invalid")),/valid dates/);
});
