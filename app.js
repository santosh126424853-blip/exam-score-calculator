import { categories, tools } from "./tools/catalog.js";
import { createRouter } from "./core/router.js";
import { showError } from "./core/error-handler.js";
import { setPageMetadata } from "./core/seo-manager.js";
import { toast } from "./core/ui.js";

const grid=document.querySelector("#tools-grid");
const filters=document.querySelector("#tool-filter-row");
const menu=document.querySelector("#category-menu");
const menuContent=document.querySelector("#category-menu-content");
const mobileNav=document.querySelector("#mobile-nav");
let activeCategory="all";
let activeToolCleanup=null;
let routeVersion=0;

function card(tool){
 const a=document.createElement("a"); a.className="tool-card"; a.href=tool.path; a.dataset.route=tool.path;
 const icon=document.createElement("span"); icon.className="tool-icon tone-"+tool.tone; icon.setAttribute("aria-hidden","true"); icon.textContent=tool.icon;
 const title=document.createElement("h3"); title.textContent=tool.name;
 const desc=document.createElement("p"); desc.textContent=tool.description;
 a.append(icon,title,desc); return a;
}
function renderTools(){
 const visible=activeCategory==="all"?tools:tools.filter(t=>t.category===activeCategory);
 grid.replaceChildren(...visible.map(card));
 document.querySelector("#tool-count").textContent="";
 [...filters.querySelectorAll("button")].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.category===activeCategory)));
}
function renderNavigation(){
 filters.replaceChildren();
 const all=document.createElement("button"); all.className="filter-chip"; all.type="button"; all.dataset.category="all"; all.textContent="All tools"; all.setAttribute("aria-pressed","true"); filters.append(all);
 categories.forEach(c=>{const b=document.createElement("button");b.className="filter-chip";b.type="button";b.dataset.category=c.id;b.textContent=c.name;b.setAttribute("aria-pressed","false");filters.append(b)});
 menuContent.replaceChildren();
 categories.forEach(c=>{
  const group=document.createElement("div");group.className="menu-group";const h=document.createElement("h3");h.textContent=c.name;group.append(h);
  tools.filter(t=>t.category===c.id).forEach(t=>{const a=document.createElement("a");a.href=t.path;a.dataset.route=t.path;a.textContent=t.name;group.append(a)});
  menuContent.append(group);
 });
 const mobileCats=document.querySelector("#mobile-category-links");mobileCats.replaceChildren();
 categories.forEach(c=>{const b=document.createElement("button");b.className="mobile-category-link";b.type="button";b.textContent=c.name;b.addEventListener("click",()=>{activeCategory=c.id;renderTools();mobileNav.hidden=true;document.querySelector("#mobile-menu-button").setAttribute("aria-expanded","false");document.querySelector("#mobile-menu-button").setAttribute("aria-label","Open navigation");document.querySelector("#tools").scrollIntoView({behavior:"smooth"})});mobileCats.append(b)});
}
function closeMenus({restoreFocus=false}={}){const desktopWasOpen=!menu.hidden,mobileWasOpen=!mobileNav.hidden;menu.hidden=true;document.querySelector("#all-tools-trigger").setAttribute("aria-expanded","false");mobileNav.hidden=true;const mobileButton=document.querySelector("#mobile-menu-button");mobileButton.setAttribute("aria-expanded","false");mobileButton.setAttribute("aria-label","Open navigation");if(restoreFocus){if(mobileWasOpen)mobileButton.focus();else if(desktopWasOpen)document.querySelector("#all-tools-trigger").focus()}}
function disposeActiveTool(){
 const cleanup=activeToolCleanup;
 activeToolCleanup=null;
 if(!cleanup)return;
 try{Promise.resolve(cleanup()).catch(showError)}catch(error){showError(error)}
}
function isPlainPrimaryClick(event,link){
 return !event.defaultPrevented&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&(!link.target||link.target==="_self")&&!link.hasAttribute("download");
}
function renderRoute(path){
 const thisRoute=++routeVersion;
 disposeActiveTool();
 const tool=tools.find(t=>t.path===path);
 const hero=document.querySelector("#home-hero"),section=document.querySelector("#tools"),privacy=document.querySelector(".privacy-strip");
 if(path==="/"||path==="/index.html"){hero.hidden=false;section.hidden=false;privacy.hidden=false;document.querySelector("#route-view")?.remove();setPageMetadata("ExamGati — Free Online Tools","Free browser-based PDF, image and everyday utility tools.");return}
 hero.hidden=true;section.hidden=true;privacy.hidden=true;
 let view=document.querySelector("#route-view");if(!view){view=document.createElement("section");view.id="route-view";document.querySelector("main").prepend(view)}
 if(path==="/privacy-policy"){
  view.className="tool-page privacy-policy-page";view.replaceChildren();
  const back=document.createElement("a");back.className="back-link";back.href="/";back.dataset.route="/";back.textContent="← All tools";
  const h=document.createElement("h1");h.textContent="Privacy Policy";
  const updated=document.createElement("p");updated.className="policy-updated";updated.textContent="ExamGati · Last updated: 31 December 2026";
  const intro=document.createElement("p");intro.textContent="ExamGati provides free browser-based utilities. This page explains how the site and its tools handle information.";
  const sections=[
   ["Files you select","PDF and image tools process selected files locally in your browser. ExamGati does not receive or store those files on its own server. Files and generated results remain in your browser session unless you choose to download them."],
   ["Information and analytics","The current Phase 2 build does not require an account and does not intentionally collect personal information through the tools. No analytics service is configured in this build. Your browser, hosting provider or network may still process standard technical request data when you visit the site."],
   ["External services","The site may link to third-party services such as Telegram. Opening an external link is subject to that provider's own privacy policy. If you choose to enter an Answer Key URL in Score Calculator, your browser requests that address directly; the external website may receive your IP address and normal request metadata. ExamGati does not proxy or upload your files for this request. The request omits browser credentials and the ExamGati page referrer. The current build uses locally bundled processing libraries; fonts use your device's available system fonts."],
   ["Your choices","You can close the page to clear temporary in-memory tool state. You can also clear site data in your browser settings. Downloaded files are controlled by you and your device."],
   ["Changes and contact","This policy may be updated as ExamGati features change. For questions about this policy, use the ExamGati Telegram contact link in the site footer."]
  ];
  view.append(back,h,updated,intro);
  for(const [title,body] of sections){const section=document.createElement("section");section.className="policy-section";const heading=document.createElement("h2");heading.textContent=title;const paragraph=document.createElement("p");paragraph.textContent=body;section.append(heading,paragraph);view.append(section)}
  setPageMetadata("Privacy Policy — ExamGati","Learn how ExamGati handles files and information when you use its browser-based tools.");return;
 }
 if(!tool){view.className="tool-page not-found";view.innerHTML='<h1>Page not found</h1><p>The page you are looking for does not exist.</p><a class="primary-button" href="/" data-route="/">Back to home</a>';setPageMetadata("Page not found — ExamGati");return}
 view.className="tool-page";view.replaceChildren();
 const back=document.createElement("a");back.className="back-link";back.href="/";back.dataset.route="/";back.textContent="← All tools";
 const h=document.createElement("h1");h.textContent=tool.name;
 const p=document.createElement("p");p.textContent=tool.description;
 const workspace=document.createElement("div");workspace.className="tool-workspace";
 view.append(back,h,p,workspace);setPageMetadata(tool.name+" — ExamGati",tool.description+" Free online tool.");
 if(tool.id==="age-calculator"){
  import("./tools/age-calculator.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountAgeCalculator(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="typing-test"){
  import("./tools/typing-test.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountTypingTest(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="score-calculator"){
  import("./tools/score-calculator.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountScoreCalculator(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="percentage-calculator"){
  import("./tools/percentage-calculator.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)module.mountPercentageCalculator(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="gst-calculator"){
  import("./tools/gst-calculator.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)module.mountGSTCalculator(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="emi-calculator"){
  import("./tools/emi-calculator.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)module.mountEMICalculator(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="word-counter"){
  import("./tools/word-counter.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)module.mountWordCounter(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="qr-code-generator"){
  import("./tools/qr-generator-ui.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)module.mountQRGenerator(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="photo-signature-resizer"){
  import("./tools/photo-resizer.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountPhotoResizer(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="image-compressor"){
  import("./tools/image-compressor.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountImageCompressor(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="pdf-merger"){
  import("./tools/pdf-merger.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountPdfMerger(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="pdf-compressor"){
  import("./tools/pdf-compressor.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountPdfCompressor(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="pdf-to-jpg"){
  import("./tools/pdf-to-jpg.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountPdfToJpg(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="split-pdf"){
  import("./tools/split-pdf.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountSplitPdf(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else if(tool.id==="image-to-pdf"){
  import("./tools/image-to-pdf.js").then(module=>{if(workspace.isConnected&&thisRoute===routeVersion)activeToolCleanup=module.mountImageToPdf(workspace)}).catch(error=>{if(thisRoute===routeVersion)showError(error)});
 }else{
  const note=document.createElement("div");note.className="tool-note";note.textContent="This tool is being built on the new ExamGati processing engine. It will be marked ready only after functionality and edge-case tests pass.";workspace.append(note);
 }
}
const router=createRouter(renderRoute);
document.addEventListener("click",e=>{
 const routeLink=e.target.closest("[data-route]");if(routeLink&&isPlainPrimaryClick(e,routeLink)){e.preventDefault();closeMenus();router.navigate(routeLink.dataset.route);return}
 const scrollLink=e.target.closest("[data-scroll-tools]");if(scrollLink&&isPlainPrimaryClick(e,scrollLink)){e.preventDefault();closeMenus();if(location.pathname!=="/")router.navigate("/");document.querySelector("#tools").scrollIntoView({behavior:"smooth"});}
});
filters.addEventListener("click",e=>{const b=e.target.closest("button[data-category]");if(!b)return;activeCategory=b.dataset.category;renderTools()});
const desktopMenuTrigger=document.querySelector("#all-tools-trigger");
const mobileMenuTrigger=document.querySelector("#mobile-menu-button");
desktopMenuTrigger.addEventListener("click",()=>{const open=menu.hidden;closeMenus();if(open){menu.hidden=false;desktopMenuTrigger.setAttribute("aria-expanded","true")}});
mobileMenuTrigger.addEventListener("click",()=>{const open=mobileNav.hidden;closeMenus();if(open){mobileNav.hidden=false;mobileMenuTrigger.setAttribute("aria-expanded","true");mobileMenuTrigger.setAttribute("aria-label","Close navigation")}});
document.addEventListener("click",e=>{if(!e.target.closest(".site-header"))closeMenus()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&(!menu.hidden||!mobileNav.hidden)){e.preventDefault();closeMenus({restoreFocus:true})}});
window.addEventListener("error",e=>showError(e.error||new Error(e.message)));
window.addEventListener("unhandledrejection",e=>showError(e.reason));
renderNavigation();renderTools();document.querySelector("#year").textContent=new Date().getFullYear();router.start();
toast("ExamGati clean build loaded");
