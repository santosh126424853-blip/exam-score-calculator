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

test("clamps month-end birthdays to the last valid day of the target month",()=>{
 const february=calculateAge("31/01/2000","28/02/2023");
 assert.deepEqual({years:february.years,months:february.months,days:february.days},{years:23,months:1,days:0});
 const leapFebruary=calculateAge("31/01/2000","29/02/2024");
 assert.deepEqual({years:leapFebruary.years,months:leapFebruary.months,days:leapFebruary.days},{years:24,months:1,days:0});
 const september=calculateAge("31/08/2000","30/09/2024");
 assert.deepEqual({years:september.years,months:september.months,days:september.days},{years:24,months:1,days:0});
});
test("keeps exact month anniversaries distinct from the following day",()=>{
 const exact=calculateAge("15/04/2000","15/05/2024");
 const next=calculateAge("15/04/2000","16/05/2024");
 assert.deepEqual({years:exact.years,months:exact.months,days:exact.days},{years:24,months:1,days:0});
 assert.deepEqual({years:next.years,months:next.months,days:next.days},{years:24,months:1,days:1});
});

test("treats Date inputs as local calendar dates consistently",()=>{
 const birth=new Date(2000,0,31,23,45),today=new Date(2024,2,1,0,15);
 const age=calculateAge(birth,today);
 assert.deepEqual({years:age.years,months:age.months,days:age.days},{years:24,months:1,days:1});
});
test("rejects Date inputs outside supported calendar years",()=>{
 const beforeEra=new Date(0);beforeEra.setFullYear(0,0,1);
 assert.throws(()=>calculateAge(beforeEra,new Date(2026,0,1)),/valid dates/);
});
test("uses the documented February 28 anniversary for leap-day births in non-leap years",()=>{
 const age=calculateAge("29/02/2000","28/02/2023");
 assert.deepEqual({years:age.years,months:age.months,days:age.days},{years:23,months:0,days:0});
 assert.equal(age.nextBirthdayDays,365);
});
test("returns a non-negative whole number of days until the next birthday",()=>{
 for(const today of ["01/01/2024","28/02/2024","29/02/2024","01/03/2024","31/12/2024"]){
  const age=calculateAge("29/02/2000",today);
  assert.ok(Number.isInteger(age.nextBirthdayDays)&&age.nextBirthdayDays>=0);
 }
});
