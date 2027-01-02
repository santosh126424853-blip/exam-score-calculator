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
let hasRenderedRoute=false;

const toolIconPaths=Object.freeze({"score-check":"M9 12l2 2 4-4 M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z","image-resize":"M4 4h16v16H4z M8 9h.01 M20 15l-5-5-7 7","pdf-merge":"M7 3h7l4 4v14H7z M14 3v5h5 M4 8v13 M2 10l2-2 2 2","pdf-compress":"M7 3h7l4 4v14H7z M14 3v5h5 M10 13h4 M12 11v4 M10 13l2-2 2 2","image-pdf":"M4 4h10l6 6v10H4z M14 4v6h6 M8 15l2-2 2 2 2-2 2 2","pdf-image":"M7 3h7l4 4v14H7z M14 3v5h5 M9 15l2-2 2 2 2-2","pdf-split":"M7 3h10v18H7z M10 8h4 M10 12h4 M10 16h4 M4 8v8 M2 10l2-2 2 2 M2 14l2 2 2-2","image-compress":"M4 4h16v16H4z M8 9h.01 M20 15l-5-5-7 7 M2 2l4 4 M2 2v4 M2 2h4","age-calendar":"M7 3v4 M17 3v4 M4 7h16v14H4z M4 11h16 M12 14v3l2 1","typing-keyboard":"M3 6h18v12H3z M7 10h.01 M11 10h.01 M15 10h.01 M19 10h.01 M7 14h.01 M11 14h.01 M15 14h.01 M19 14h.01 M9 16h6","qr-code":"M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 14h2v2h-2z M14 18h2v2h-2z M18 18h2v2h-2z","gst-percent":"M19 5L5 19 M7 7h.01 M17 17h.01 M5 5h4v4H5z M15 15h4v4h-4z","emi-calculator":"M5 3h14v18H5z M8 7h8 M8 11h2 M14 11h2 M8 15h2 M14 15h2 M8 18h8","percentage":"M4 4h16v16H4z M8 16l8-8 M8 8h.01 M16 16h.01","word-counter":"M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5"});
function card(tool){
 const a=document.createElement("a"); a.className="tool-card"; a.href=tool.path; a.dataset.route=tool.path;
 const icon=document.createElement("span"); icon.className="tool-icon tone-"+tool.tone; icon.setAttribute("aria-hidden","true");
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("width","22");svg.setAttribute("height","22");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.8");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("focusable","false");
 const glyph=toolIconPaths[tool.icon];if(glyph){const path=document.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("d",glyph);svg.append(path)}icon.append(svg);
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
 categories.forEach(c=>{const b=document.createElement("button");b.className="mobile-category-link";b.type="button";b.textContent=c.name;b.addEventListener("click",()=>{activeCategory=c.id;renderTools();closeMenus();focusToolsHeading()});mobileCats.append(b)});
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
function focusToolsHeading(){
 const heading=document.querySelector("#tools .section-heading h2");
 if(!heading)return;
 heading.setAttribute("tabindex","-1");
 document.querySelector("#tools").scrollIntoView({behavior:"auto"});
 heading.focus({preventScroll:true});
}
function focusRouteHeading(shouldFocus){
 if(!shouldFocus)return;
 const heading=document.querySelector("#route-view h1")||document.querySelector("#home-hero h1");
 if(!heading)return;
 heading.setAttribute("tabindex","-1");
 heading.focus({preventScroll:true});
}
function renderRoute(path){
 const shouldFocus=hasRenderedRoute;
 hasRenderedRoute=true;
 const thisRoute=++routeVersion;
 document.querySelector("#route-prerender")?.remove();
 disposeActiveTool();
 const tool=tools.find(t=>t.path===path);
 const hero=document.querySelector("#home-hero"),section=document.querySelector("#tools"),privacy=document.querySelector(".privacy-strip");
 if(path==="/"||path==="/index.html"){hero.hidden=false;section.hidden=false;privacy.hidden=false;document.querySelector("#route-view")?.remove();setPageMetadata("ExamGati — Free Online Tools","Free browser-based PDF, image and everyday utility tools.");focusRouteHeading(shouldFocus);return}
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
  setPageMetadata("Privacy Policy — ExamGati","Learn how ExamGati handles files and information when you use its browser-based tools.");focusRouteHeading(shouldFocus);return;
 }
 if(!tool){view.className="tool-page not-found";view.innerHTML='<h1>Page not found</h1><p>The page you are looking for does not exist.</p><a class="primary-button" href="/" data-route="/">Back to home</a>';setPageMetadata("Page not found — ExamGati");focusRouteHeading(shouldFocus);return}
 view.className="tool-page";view.replaceChildren();
 const category=categories.find(item=>item.id===tool.category);
 const intro=document.createElement("div");intro.className="tool-page-heading";
 const crumb=document.createElement("nav");crumb.className="tool-breadcrumbs";crumb.setAttribute("aria-label","Breadcrumb");
 const homeCrumb=document.createElement("a");homeCrumb.href="/";homeCrumb.dataset.route="/";homeCrumb.textContent="Home";
 const separator=document.createElement("span");separator.setAttribute("aria-hidden","true");separator.textContent="/";
 const categoryCrumb=document.createElement("span");categoryCrumb.textContent=category?.name||"Tools";
 crumb.append(homeCrumb,separator,categoryCrumb);
 const eyebrow=document.createElement("p");eyebrow.className="tool-page-eyebrow";eyebrow.textContent=(category?.name||"Free tool").toUpperCase();
 const h=document.createElement("h1");h.textContent=tool.name;
 const p=document.createElement("p");p.className="tool-page-description";p.textContent=tool.description;
 intro.append(crumb,eyebrow,h,p);
 const workspace=document.createElement("div");workspace.className="tool-workspace";
 view.append(intro,workspace);
 const related=tools.filter(item=>item.category===tool.category&&item.id!==tool.id).slice(0,4);
 if(related.length){const more=document.createElement("section");more.className="related-tools";const heading=document.createElement("h2");heading.textContent="More "+(category?.name||"tools");const copy=document.createElement("p");copy.textContent="Explore other useful tools in this category.";const links=document.createElement("div");links.className="related-tool-links";related.forEach(item=>{const link=document.createElement("a");link.href=item.path;link.dataset.route=item.path;link.textContent=item.name;const arrow=document.createElement("span");arrow.setAttribute("aria-hidden","true");arrow.textContent="↗";link.append(arrow);links.append(link)});more.append(heading,copy,links);view.append(more)}
 setPageMetadata(tool.name+" — ExamGati",tool.description+" Free online tool.");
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
 focusRouteHeading(shouldFocus);
}
const router=createRouter(renderRoute);
document.addEventListener("click",e=>{
 const routeLink=e.target.closest("[data-route]");if(routeLink&&isPlainPrimaryClick(e,routeLink)){e.preventDefault();closeMenus();router.navigate(routeLink.dataset.route);return}
 const scrollLink=e.target.closest("[data-scroll-tools]");if(scrollLink&&isPlainPrimaryClick(e,scrollLink)){e.preventDefault();closeMenus();if(location.pathname!=="/")router.navigate("/");activeCategory="all";renderTools();focusToolsHeading();}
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
