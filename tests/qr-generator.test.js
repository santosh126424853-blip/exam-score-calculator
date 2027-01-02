import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildQRPayload} from "../tools/qr-generator.js";
test("website accepts only valid HTTP(S) URLs",()=>{assert.equal(buildQRPayload("website",{url:"https://example.com"}),"https://example.com/");assert.throws(()=>buildQRPayload("website",{url:"javascript:alert(1)"}),/HTTP and HTTPS/)});
test("WhatsApp payload encodes message and normalizes phone",()=>assert.equal(buildQRPayload("whatsapp",{phone:"+91 98765-43210",message:"Hello ExamGati"}),"https://wa.me/919876543210?text=Hello%20ExamGati"));
test("UPI validates payee and amount",()=>{assert.match(buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"25"}),/^upi:\/\/pay\?/);assert.throws(()=>buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"0"}),/at least ₹0.01/)});
test("Wi-Fi escapes delimiters and requires password for protected networks",()=>{assert.match(buildQRPayload("wifi",{ssid:"Home;Net",password:"p;ass"}),/S:Home\\;Net;P:p\\;ass/);assert.throws(()=>buildQRPayload("wifi",{ssid:"Home",password:""}),/password is required/)});
test("contact creates a vCard payload",()=>assert.match(buildQRPayload("contact",{name:"Asha",phone:"+919876543210"}),/BEGIN:VCARD[\s\S]*FN:Asha[\s\S]*END:VCARD/));
test("email validates address and encodes subject",()=>assert.equal(buildQRPayload("email",{email:"a@example.com",subject:"Exam update"}),"mailto:a@example.com?subject=Exam+update"));
test("rejects unsupported types and payloads over 2,000 characters",()=>{assert.throws(()=>buildQRPayload("text",{text:"hello"}),/supported QR type/);assert.throws(()=>buildQRPayload("website",{url:"https://example.com/"+ "a".repeat(2100)}),/2,000/)});

test("contact vCard escapes field delimiters and line breaks",()=>{const payload=buildQRPayload("contact",{name:"Asha;Admin\nTEL:99999999",organization:"A,B"});assert.match(payload,/FN:Asha\\;Admin\\nTEL:99999999/);assert.match(payload,/ORG:A\\,B/)});
test("contact validates optional phone and email fields",()=>{assert.throws(()=>buildQRPayload("contact",{name:"Asha",phone:"bad"}),/valid contact phone/);assert.throws(()=>buildQRPayload("contact",{name:"Asha",email:"bad"}),/valid contact email/)});
test("Wi-Fi escapes line breaks in SSID and password",()=>{assert.match(buildQRPayload("wifi",{ssid:"Home\nGuest",password:"pass\nword"}),/S:Home\\nGuest;P:pass\\nword/)});

test("website QR rejects embedded login credentials",()=>{assert.throws(()=>buildQRPayload("website",{url:"https://user:secret@example.com"}),/embedded login credentials/)});
test("UPI amount must round to at least one paisa",()=>{assert.throws(()=>buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"0.001"}),/at least ₹0.01/);assert.equal(new URLSearchParams(buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"0.01"}).split("?")[1]).get("am"),"0.01")});

test("Wi-Fi QR form masks password, supports visibility toggle and disables it for open networks",()=>{
 const source=readFileSync(new URL("../tools/qr-generator-ui.js",import.meta.url),"utf8");
 assert.ok(source.includes('input.type="password"'));
 assert.ok(source.includes('showPassword.type="checkbox"'));
 assert.ok(source.includes('password.type=showPassword.checked?"text":"password"'));
 assert.ok(source.includes('const open=select.value==="nopass"'));
 assert.ok(source.includes('password.disabled=open'));
 assert.ok(source.includes('showPassword.checked=false'));
 assert.ok(source.includes('password.type=showPassword.checked?"text":"password"'));
});

test("UPI amount uses exact paise and rejects fractions beyond two decimal places",()=>{
 const payload=value=>new URLSearchParams(buildQRPayload("upi",{payeeAddress:"demo@upi",amount:value}).split("?")[1]).get("am");
 assert.equal(payload("1.01"),"1.01");
 assert.equal(payload("1"),"1.00");
 assert.equal(payload("0002.5"),"2.50");
 assert.throws(()=>buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"1.005"}),/no more than 2 decimal places/);
 assert.throws(()=>buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"0.001"}),/no more than 2 decimal places/);
 assert.throws(()=>buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"0"}),/at least ₹0.01/);
});
test("UPI amount rejects unsafe integer paise instead of rounding a large payment",()=>{
 assert.throws(()=>buildQRPayload("upi",{payeeAddress:"demo@upi",amount:"90071992547409.92"}),/supported range/);
});

test("Email and Contact QR reject URI query and fragment injection in email fields",()=>{for(const email of ["a@example.com?cc=attacker@example.net","a@example.com#fragment","a@example.com&bcc=x@example.net"]){assert.throws(()=>buildQRPayload("email",{email}),/valid email address/);assert.throws(()=>buildQRPayload("contact",{name:"Asha",email}),/valid contact email/)}assert.match(buildQRPayload("email",{email:"student+exam@example.com"}),/^mailto:/)});

test("QR payload size limit counts UTF-8 bytes rather than JavaScript characters",()=>{
 assert.throws(()=>buildQRPayload("whatsapp",{phone:"+919876543210",message:"😀".repeat(501)}),/2,000 UTF-8 bytes/);
 assert.match(buildQRPayload("whatsapp",{phone:"+919876543210",message:"नमस्ते"}),/^https:\/\/wa\.me\//);
});
test("QR download protects against stale asynchronous canvas callbacks",()=>{
 const source=readFileSync(new URL("../tools/qr-generator-ui.js",import.meta.url),"utf8");
 assert.match(source,/payloadAtRequest!==lastPayload\|\|!preview\.contains\(canvas\)/);
 assert.match(source,/typeof canvas\.toBlob!=="function"/);
 assert.match(source,/download\.disabled=true;error\.textContent=""/);
});
test("QR encoder handles supplementary Unicode code points as four-byte UTF-8",()=>{
 const source=readFileSync(new URL("../vendor/qrcode.js",import.meta.url),"utf8");
 assert.match(source,/this\.data\.codePointAt\(i\)/);
 assert.match(source,/if \(code > 0xFFFF\) i\+\+/);
 assert.match(source,/byteArray\[0\] = 0xF0/);
});
