import test from "node:test";
import assert from "node:assert/strict";
import {tools,categories} from "../tools/catalog.js";
import {readFileSync} from "node:fs";

test("catalog contains exactly the 15 intended tools with unique ids and paths",()=>{
 assert.equal(tools.length,15);
 assert.equal(new Set(tools.map(t=>t.id)).size,15);
 assert.equal(new Set(tools.map(t=>t.path)).size,15);
 for(const tool of tools){
  assert.ok(tool.id&&tool.name&&tool.description&&tool.path.startsWith("/"));
  assert.ok(categories.some(category=>category.id===tool.category),tool.id+" has a valid category");
 }
});
test("all catalog tools have a non-empty description and supported category",()=>{
 assert.ok(tools.every(t=>t.description.trim().length>10));
 assert.deepEqual(new Set(tools.map(t=>t.category)),new Set(categories.map(c=>c.id)));
});
test("privacy policy route is reserved and not duplicated by a tool route",()=>{
 assert.equal(tools.some(t=>t.path==="/privacy-policy"),false);
});

test("every catalog tool has a lazy-loaded implementation in the app router",()=>{
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 const modules={"score-calculator":"score-calculator.js","photo-signature-resizer":"photo-resizer.js","pdf-merger":"pdf-merger.js","pdf-compressor":"pdf-compressor.js","image-to-pdf":"image-to-pdf.js","pdf-to-jpg":"pdf-to-jpg.js","split-pdf":"split-pdf.js","image-compressor":"image-compressor.js","age-calculator":"age-calculator.js","typing-test":"typing-test.js","qr-code-generator":"qr-generator-ui.js","gst-calculator":"gst-calculator.js","emi-calculator":"emi-calculator.js","percentage-calculator":"percentage-calculator.js","word-counter":"word-counter.js"};
 for(const tool of tools){
  assert.ok(modules[tool.id],tool.id+" has a module mapping");
  assert.ok(app.includes('./tools/'+modules[tool.id]),tool.id+" module is imported by app.js");
  assert.ok(app.includes('tool.id==="'+tool.id+'"'),tool.id+" has a route branch");
 }
});
test("every public tool route is present in the sitemap and Pages fallback exists",()=>{
 const sitemap=readFileSync(new URL("../sitemap.xml",import.meta.url),"utf8");
 const redirects=readFileSync(new URL("../_redirects",import.meta.url),"utf8");
 for(const tool of tools)assert.ok(sitemap.includes("https://examgati.pages.dev"+tool.path),tool.path+" is in sitemap");
 assert.match(sitemap,/\/privacy-policy/);
 assert.match(redirects,/\/\* \/index\.html 200/);
});

test("lazy-loaded tools mount only for the latest active route",()=>{
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.match(app,/function renderRoute\(path\)\s*\{\s*const shouldFocus=hasRenderedRoute;\s*hasRenderedRoute=true;\s*const thisRoute=\+\+routeVersion;/);
 assert.equal((app.match(/thisRoute===routeVersion/g)||[]).length,30);
 assert.equal((app.match(/catch\(error=>\{if\(thisRoute===routeVersion\)showError\(error\)\}\)/g)||[]).length,15);
 assert.doesNotMatch(app,/currentRoute/);
});

test("QR PNG downloads use the shared download manager",()=>{
 const qr=readFileSync(new URL("../tools/qr-generator-ui.js",import.meta.url),"utf8");
 assert.match(qr,/import \{downloadBlob\} from "\.\.\/core\/download-manager\.js"/);
 assert.match(qr,/downloadBlob\(blob,"examgati-qr-"/);
 assert.doesNotMatch(qr,/URL\.createObjectURL/);
});

test("PDF preview workers finish before document cleanup",()=>{
 const merger=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.match(merger,/Promise\.allSettled\(Array\.from\(\{length:Math\.min\(PDF_MERGER_LIMITS\.previewWorkers,queue\.length\)\},worker\)\)/);
 assert.match(merger,/const failedWorker=workerResults\.find\(result=>result\.status==="rejected"\)/);
});

test("PDF zoom redraws use a serial queue and await queued cleanup",()=>{
 const merger=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.ok(merger.includes("const redrawQueue=createSerialTaskQueue()"));
 assert.ok(merger.includes("return redrawQueue.run(async()=>{"));
 assert.ok(merger.includes("await redrawQueue.drain()"));
 assert.ok(merger.includes("page?.cleanup?.()"));
});

test("Split PDF zoom redraws are serialized and cleanup waits for queued renders",()=>{
 const split=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.match(split,/let redrawQueue=Promise\.resolve\(\)/);
 assert.match(split,/const task=redrawQueue\.then\(async\(\)=>\{/);
 assert.match(split,/redrawQueue=task\.catch\(\(\)=>\{\}\)/);
 assert.match(split,/try\{await redrawQueue\}catch\{\}/);
 assert.match(split,/finally\{\s*page\?\.cleanup\?\.\(\)/);
});

test("Split PDF page selection controls follow the selected split mode",()=>{
 const split=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.match(split,/const rangeMode=mode\.value==="ranges";rangeLabel\.hidden=!rangeMode;invalidate\(\)/);
 assert.match(split,/previews\.querySelectorAll\("\.split-pdf-page-pick"\)\.forEach\(label=>\{label\.hidden=!rangeMode\}\)/);
 assert.match(split,/if\(rangeMode&&previewDoc\)syncSplitPageChecks\(previews,range\.value,previewDoc\.numPages\)/);
 assert.match(split,/const loadedPreview=await renderSplitPagePreviews\(file,previews,previewAbort\.signal\)/);
});

test("PDF zoom disposal is shared and awaited",()=>{
 const merger=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 const split=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 assert.match(merger,/function dispose\(\)\{\s*if\(disposePromise\)return disposePromise;\s*closed=true;/);
 assert.match(merger,/disposePromise=\(async\(\)=>\{[\s\S]*?await doc\.destroy\(\);\s*\}\)\(\);\s*return disposePromise;/);
 assert.match(split,/function dispose\(\)\{\s*if\(disposePromise\)return disposePromise;\s*closed=true;/);
 assert.match(split,/try\{await redrawQueue\}catch\{\}\s*currentPage\?\.cleanup\?\.\(\)/);
 assert.match(split,/disposePromise=\(async\(\)=>\{[\s\S]*?overlay\.remove\(\);returnFocus\?\.focus\?\.\(\);if\(activeSplitZoom===dispose\)activeSplitZoom=null;/);
});
test("PDF page reorder buttons stay synchronized after moving pages",()=>{
 const merger=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.match(merger,/function syncPdfPageMoveControls\(host\)/);
 assert.equal((merger.match(/syncPdfPageMoveControls\(host\);onPageOrder/g)||[]).length,2);
});

test("PDF page move controls are initialized after preview rendering",()=>{
 const merger=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.match(merger,/function syncPdfPageMoveControls\(host\)/);
 assert.match(merger,/for\(const tile of tiles\)if\(tile\)host\.append\(tile\);\s*syncPdfPageMoveControls\(host\);\s*return queue\.length/);
 assert.equal((merger.match(/syncPdfPageMoveControls\(host\);onPageOrder/g)||[]).length,2);
});

test("PDF tools cancel stale work and ignore results after file selection changes",()=>{
 const merger=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 const split=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 const jpg=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");
 const compressor=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");
 assert.match(merger,/async function acceptSelection\(input\)\{\s*controller\?\.abort\(\)/);
 assert.match(merger,/const operation=revision;const selectedFiles=files\.slice\(\)/);
 assert.match(merger,/if\(operation!==revision\)return;result=merged/);
 assert.match(split,/const selection=\+\+selectionVersion;picker\.value="";invalidate\(\)/);
 assert.match(split,/if\(selection!==selectionVersion\)return/);
 for(const source of [jpg,compressor]){
  assert.match(source,/revision\+\+;controller\?\.abort\(\)/);
  assert.match(source,/const operation=\+\+revision/);
  assert.match(source,/if\(operation!==revision\)return/);
 }
});

test("PDF zoom dialogs restore keyboard focus when closed",()=>{
 const merger=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 const split=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 for(const source of [merger,split]){
  assert.match(source,/const returnFocus=document\.activeElement/);
  assert.match(source,/overlay\.remove\(\);returnFocus\?\.focus\?\.\(\)/);
 }
});

test("Score Calculator ignores stale async results after mode or input changes and does not advertise PDF uploads",()=>{
 const score=readFileSync(new URL("../tools/score-calculator.js",import.meta.url),"utf8");
 assert.match(score,/let operation = 0;\s*let activeController = null;\s*let disposed = false;/);
 assert.match(score,/function invalidate\(\)\s*\{\s*operation\+\+;/);
 assert.match(score,/if\(disposed\|\|currentOperation!==operation\)return/);
 assert.match(score,/if\(!disposed&&currentOperation===operation\)/);
 assert.match(score,/return \(\) => \{ disposed=true; operation\+\+;/);
 assert.doesNotMatch(score,/makeFileInput\("\.html,\.htm,\.txt,\.pdf,text\/html,text\/plain,application\/pdf"\)/);
});

test("Image tools invalidate in-flight and completed output when settings change",()=>{
 const photo=readFileSync(new URL("../tools/photo-resizer.js",import.meta.url),"utf8");
 const compressor=readFileSync(new URL("../tools/image-compressor.js",import.meta.url),"utf8");
 assert.match(photo,/function invalidateSettings\\(\\)\\{\\s*operationId\\+\\+;clearResult\\(\\);run\\.disabled=processing\\|\\|!source/);
 assert.match(photo,/for\(const control of \[width,height,target,format,fitMode\]\)control\.addEventListener\("input",invalidateSettings\)/);
 assert.match(photo,/const selectedSource=source;const settings=\{width:width\.value,height:height\.value,targetKB:target\.value,format:format\.value,fitMode:fitMode\.value\}/);
 assert.match(compressor,/function invalidateResult\(\)\{\s*operationId\+\+;result=null;download\.disabled=true;run\.disabled=processing\|\|!source/);
 assert.match(compressor,/const selectedSource=source;let settings;try\{settings=\{quality:quality\.value,width:width\.value,format:format\.value\}/);
});

test("PDF conversion and split tools invalidate stale results when options change",()=>{
 const split=readFileSync(new URL("../tools/split-pdf.js",import.meta.url),"utf8");
 const jpg=readFileSync(new URL("../tools/pdf-to-jpg.js",import.meta.url),"utf8");
 const compressor=readFileSync(new URL("../tools/pdf-compressor.js",import.meta.url),"utf8");
 assert.match(split,/let file=null,result=null,controller=null,previewController=null,previewDoc=null,selectionVersion=0,operationVersion=0/);
 assert.match(split,/const invalidate=\(\)=>\{operationVersion\+\+;controller\?\.abort\(\)/);
 assert.match(split,/const operation=\+\+operationVersion;const selectedFile=file,selectedMode=mode\.value,selectedRanges=range\.value/);
 assert.match(split,/if\(operation!==operationVersion\)return;result=splitResult/);
 assert.match(jpg,/const invalidate=\(\)=>\{revision\+\+;controller\?\.abort\(\)/);
 assert.match(jpg,/const operation=\+\+revision;const selectedFile=file;const selection=pageInput\.value/);
 assert.match(compressor,/function invalidate\(\)\{revision\+\+;controller\?\.abort\(\)/);
 assert.match(compressor,/const operation=\+\+revision;const selectedFile=file;const selectedQuality=Number\(range\.value\)\/100/);
});

test("PDF Merger cancels active merge when page order changes or user cancels",()=>{
 const source=readFileSync(new URL("../tools/pdf-merger.js",import.meta.url),"utf8");
 assert.match(source,/cancel\.hidden=true;pageOrder=order;clearResult\(\);merge\.disabled=processing\|\|files\.length<2/);
 assert.match(source,/if\(processing\|\|files\.length<2\)return/);
 assert.match(source,/await mergeTask\?\.catch\(\(\)=>\{\}\)/);
 assert.match(source,/cancel\.addEventListener\("click",\(\)=>\{revision\+\+;controller\?\.abort\(\)/);
});

test("download object URLs remain available long enough for slower browsers and clean up on failure",()=>{
 const source=readFileSync(new URL("../core/download-manager.js",import.meta.url),"utf8");
 assert.match(source,/setTimeout/);
 assert.match(source,/URL\.revokeObjectURL\(url\)/);
 assert.match(source,/link\.remove\(\)/);
 assert.match(source,/finally/);
});

test("Score Calculator aborts answer-key network requests when inputs change or tool closes",()=>{
 const score=readFileSync(new URL("../tools/score-calculator.js",import.meta.url),"utf8");
 assert.match(score,/async function fetchAnswerKey\(url, signal\)/);
 assert.match(score,/credentials: "omit", referrerPolicy: "no-referrer", signal/);
 assert.match(score,/referrerPolicy: "no-referrer", signal/);
 assert.match(score,/let activeController = null/);
 assert.match(score,/activeController\?\.abort\(\)/);
 assert.match(score,/fetchAnswerKey\(answerUrl,controller\.signal\)/);
 assert.match(score,/disposed=true; operation\+\+; activeController\?\.abort\(\)/);
});

test("route navigation uses standard immediate scroll behavior",()=>{
 const router=readFileSync(new URL("../core/router.js",import.meta.url),"utf8");
 assert.match(router,/window\.scrollTo\(\{top:0,behavior:"auto"\}\)/);
 assert.doesNotMatch(router,/behavior:"instant"/);
});

test("route metadata updates canonical and social preview URLs",()=>{
 const seo=readFileSync(new URL("../core/seo-manager.js",import.meta.url),"utf8");
 assert.match(seo,/meta\[property="og:title"\]/);
 assert.match(seo,/meta\[property="og:description"\]/);
 assert.match(seo,/meta\[property="og:url"\]/);
 assert.match(seo,/meta\[name="twitter:card"\]/);
 assert.match(seo,/link\[rel="canonical"\]/);
 assert.ok(seo.includes('const pageUrl=new URL(window.location.pathname,"https://examgati.pages.dev").href;'));
});

test("homepage ships canonical and social metadata in the initial HTML",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.ok(html.includes('<link rel="canonical" href="https://examgati.pages.dev/">'));
 assert.ok(html.includes('<meta property="og:type" content="website">'));
 assert.ok(html.includes('<meta property="og:site_name" content="ExamGati">'));
 assert.ok(html.includes('<meta property="og:title" content="ExamGati — Free Online Tools">'));
 assert.ok(html.includes('<meta property="og:url" content="https://examgati.pages.dev/">'));
 assert.ok(html.includes('<meta name="twitter:card" content="summary">'));
 assert.ok(html.includes('<meta name="twitter:title" content="ExamGati — Free Online Tools">'));
});

test("desktop and mobile navigation menus stay mutually exclusive and dismiss accessibly",()=>{
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.match(app,/desktopMenuTrigger\.addEventListener\("click",\(\)=>\{const open=menu\.hidden;closeMenus\(\);if\(open\)\{/);
 assert.match(app,/mobileMenuTrigger\.addEventListener\("click",\(\)=>\{const open=mobileNav\.hidden;closeMenus\(\);if\(open\)\{/);
 assert.match(app,/document\.addEventListener\("click",e=>\{if\(!e\.target\.closest\("\.site-header"\)\)closeMenus\(\)\}\)/);
 assert.match(app,/e\.key==="Escape"&&\(!menu\.hidden\|\|!mobileNav\.hidden\)/);
 assert.match(app,/closeMenus\(\{restoreFocus:true\}\)/);
 assert.match(app,/mobileMenuTrigger\.setAttribute\("aria-label","Close navigation"\)/);
 assert.match(app,/mobileButton\.setAttribute\("aria-label","Open navigation"\)/);
});

test("site scrolling respects reduced-motion accessibility preferences",()=>{
 const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
 assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*html\s*\{\s*scroll-behavior:\s*auto\s*\}\s*\}/);
});

test("interactive controls have visible keyboard focus and forced-colors support",()=>{
 const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
 assert.match(css,/:where\(a,button,input,select,textarea,\[tabindex\]\):focus-visible\{outline:3px solid #315ce8;outline-offset:3px\}/);
 assert.match(css,/@media\(forced-colors:active\)\{[^}]*focus-visible\{outline:2px solid Highlight\}/);
});

test("calculator results are cleared when their inputs change",()=>{
 const gst=readFileSync(new URL("../tools/gst-calculator.js",import.meta.url),"utf8");
 const emi=readFileSync(new URL("../tools/emi-calculator.js",import.meta.url),"utf8");
 const percentage=readFileSync(new URL("../tools/percentage-calculator.js",import.meta.url),"utf8");
 assert.match(gst,/\[amount,rate,mode,supply\]\.forEach\(control=>control\.addEventListener\(control===amount\?"input":"change",clearStaleResult\)\)/);
 assert.match(emi,/form\.addEventListener\("input",\(\)=>\{error\.textContent="";result\.replaceChildren\(\)\}\)/);
 assert.match(percentage,/\[first,second\]\.forEach\(input=>input\.addEventListener\("input",\(\)=>\{error\.textContent="";result\.replaceChildren\(\)\}\)\)/);
});

test("homepage keeps category navigation in the header and uses a compact responsive tool grid",()=>{
 const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
 assert.match(css,/\.tool-filter-row\{display:none!important\}/);
 assert.match(css,/\.tools-grid\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:900px\)\{\s*\.tools-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:680px\)\{\s*\.tools-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});
