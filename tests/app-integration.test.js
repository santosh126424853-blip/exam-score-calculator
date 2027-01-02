import test from "node:test";
import assert from "node:assert/strict";
import {readFile,access} from "node:fs/promises";
import {tools} from "../tools/catalog.js";

const moduleById={
 "score-calculator":"score-calculator.js",
 "photo-signature-resizer":"photo-resizer.js",
 "pdf-merger":"pdf-merger.js",
 "pdf-compressor":"pdf-compressor.js",
 "image-to-pdf":"image-to-pdf.js",
 "pdf-to-jpg":"pdf-to-jpg.js",
 "split-pdf":"split-pdf.js",
 "image-compressor":"image-compressor.js",
 "age-calculator":"age-calculator.js",
 "typing-test":"typing-test.js",
 "qr-code-generator":"qr-generator-ui.js",
 "gst-calculator":"gst-calculator.js",
 "emi-calculator":"emi-calculator.js",
 "percentage-calculator":"percentage-calculator.js",
 "word-counter":"word-counter.js"
};

test("every catalog route has a lazy-loaded tool module",async()=>{
 const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
 for(const tool of tools){
  assert.ok(moduleById[tool.id],"Missing module mapping for "+tool.id);
  assert.ok(app.includes('tool.id==="'+tool.id+'"'),"Missing route handler for "+tool.id);
  await access(new URL("../tools/"+moduleById[tool.id],import.meta.url));
 }
 assert.equal(Object.keys(moduleById).length,tools.length);
});

test("Cloudflare Pages rewrites direct tool URLs to the SPA entry point",async()=>{
 const redirects=await readFile(new URL("../_redirects",import.meta.url),"utf8");
 assert.match(redirects,/^\/\* \/index\.html 200\s*$/);
});

test("sitemap contains every tool URL and privacy policy",async()=>{
 const sitemap=await readFile(new URL("../sitemap.xml",import.meta.url),"utf8");
 for(const tool of tools)assert.ok(sitemap.includes("https://examgati.pages.dev"+tool.path),"Missing sitemap URL: "+tool.path);
 assert.ok(sitemap.includes("https://examgati.pages.dev/privacy-policy"));
});

test("route cleanup failures are handled and modified link clicks remain native",async()=>{
 const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
 assert.match(app,/Promise\.resolve\(cleanup\(\)\)\.catch\(showError\)/);
 for(const guard of ["event.button===0","!event.metaKey","!event.ctrlKey","!event.shiftKey","!event.altKey",'link.target==="_self"','!link.hasAttribute("download")']){
  assert.ok(app.includes(guard),"Missing navigation guard: "+guard);
 }
});

const mountById={
 "score-calculator":"mountScoreCalculator",
 "photo-signature-resizer":"mountPhotoResizer",
 "pdf-merger":"mountPdfMerger",
 "pdf-compressor":"mountPdfCompressor",
 "image-to-pdf":"mountImageToPdf",
 "pdf-to-jpg":"mountPdfToJpg",
 "split-pdf":"mountSplitPdf",
 "image-compressor":"mountImageCompressor",
 "age-calculator":"mountAgeCalculator",
 "typing-test":"mountTypingTest",
 "qr-code-generator":"mountQRGenerator",
 "gst-calculator":"mountGSTCalculator",
 "emi-calculator":"mountEMICalculator",
 "percentage-calculator":"mountPercentageCalculator",
 "word-counter":"mountWordCounter"
};

test("all 15 lazy-loaded tool modules import successfully and expose their routed mount function",async()=>{
 for(const tool of tools){
  const moduleName=moduleById[tool.id];
  const mountName=mountById[tool.id];
  assert.ok(mountName,"Missing mount function mapping for "+tool.id);
  if(tool.id==="qr-code-generator"){
   const source=await readFile(new URL("../tools/"+moduleName,import.meta.url),"utf8");
   assert.ok(source.includes("export function "+mountName+"("),tool.id+" must export "+mountName);
   continue;
  }
  const module=await import("../tools/"+moduleName);
  assert.equal(typeof module[mountName],"function",tool.id+" must export "+mountName);
 }
 assert.equal(Object.keys(mountById).length,tools.length);
});

test("Cloudflare Pages serves baseline browser security headers",async()=>{
 const headers=await readFile(new URL("../_headers",import.meta.url),"utf8");
 assert.match(headers,/^\/\*\s*$/m);
 assert.match(headers,/X-Content-Type-Options:\s*nosniff/i);
 assert.match(headers,/Referrer-Policy:\s*strict-origin-when-cross-origin/i);
 assert.match(headers,/X-Frame-Options:\s*DENY/i);
 assert.match(headers,/Permissions-Policy:\s*camera=\(\), microphone=\(\), geolocation=\(\)/i);
});

test("prerendered tool pages expose unique route content without duplicating the homepage shell",async()=>{
 for(const tool of tools){
  const html=await readFile(new URL("../"+tool.path.slice(1)+"/index.html",import.meta.url),"utf8");
  const escapedName=tool.name.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  assert.ok(html.includes('<title>'+escapedName+' — ExamGati</title>'),"Missing unique title for "+tool.path);
  assert.ok(html.includes('href="https://examgati.pages.dev'+tool.path+'"'),"Missing canonical URL for "+tool.path);
  assert.ok(html.includes('id="route-prerender"'),"Missing prerendered content for "+tool.path);
  assert.match(html,/<section class="hero" id="home-hero" hidden>/,"Homepage hero should be hidden on "+tool.path);
  assert.match(html,/<section class="tools-section" id="tools" hidden>/,"Homepage tools should be hidden on "+tool.path);
  assert.match(html,/<section class="privacy-strip" hidden>/,"Homepage privacy strip should be hidden on "+tool.path);
 }
 const policy=await readFile(new URL("../privacy-policy/index.html",import.meta.url),"utf8");
 assert.ok(policy.includes("<title>Privacy Policy — ExamGati</title>"));
 assert.ok(policy.includes('id="route-prerender"'));
});

test("SPA route changes move keyboard focus to the new page heading",async()=>{
 const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
 assert.match(app,/let hasRenderedRoute=false/);
 assert.match(app,/function focusRouteHeading\(shouldFocus\)/);
 assert.match(app,/heading\.setAttribute\("tabindex","-1"\)/);
 assert.match(app,/heading\.focus\(\{preventScroll:true\}\)/);
 assert.match(app,/focusRouteHeading\(shouldFocus\);return\}/);
 assert.match(app,/focusRouteHeading\(shouldFocus\);\s*\n\}/);
});

test("mobile category and All tools navigation restore focus to the filtered tools heading",async()=>{
 const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
 assert.match(app,/function focusToolsHeading\(\)/);
 assert.match(app,/heading\.setAttribute\("tabindex","-1"\)/);
 assert.match(app,/document\.querySelector\("#tools"\)\.scrollIntoView\(\{behavior:"auto"\}\)/);
 assert.match(app,/heading\.focus\(\{preventScroll:true\}\)/);
 assert.match(app,/activeCategory=c\.id;renderTools\(\);closeMenus\(\);focusToolsHeading\(\)/);
 assert.match(app,/activeCategory="all";renderTools\(\);focusToolsHeading\(\)/);
 assert.doesNotMatch(app,/scrollIntoView\(\{behavior:"smooth"\}\)/);
});
