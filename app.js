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

function card(tool){
 const a=document.createElement("a"); a.className="tool-card"; a.href=tool.path; a.dataset.route=tool.path;
 const icon=document.createElement("span"); icon.className="tool-icon tone-"+tool.tone; icon.setAttribute("aria-hidden","true"); icon.textContent=tool.icon;
 const title=document.createElement("h3"); title.textContent=tool.name;
 const desc=document.createElement("p"); desc.textContent=tool.description;
 const arrow=document.createElement("span"); arrow.className="card-arrow"; arrow.textContent="Open tool →";
 a.append(icon,title,desc,arrow); return a;
}
function renderTools(){
 const visible=activeCategory==="all"?tools:tools.filter(t=>t.category===activeCategory);
 grid.replaceChildren(...visible.map(card));
 document.querySelector("#tool-count").textContent=visible.length+" tools";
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
 categories.forEach(c=>{const b=document.createElement("button");b.className="mobile-category-link";b.type="button";b.textContent=c.name;b.addEventListener("click",()=>{activeCategory=c.id;renderTools();mobileNav.hidden=true;document.querySelector("#mobile-menu-button").setAttribute("aria-expanded","false");document.querySelector("#tools").scrollIntoView({behavior:"smooth"})});mobileCats.append(b)});
}
function closeMenus(){menu.hidden=true;document.querySelector("#all-tools-trigger").setAttribute("aria-expanded","false");mobileNav.hidden=true;document.querySelector("#mobile-menu-button").setAttribute("aria-expanded","false")}
function renderRoute(path){
 if(activeToolCleanup){activeToolCleanup();activeToolCleanup=null;}
 const tool=tools.find(t=>t.path===path);
 const hero=document.querySelector("#home-hero"),section=document.querySelector("#tools"),privacy=document.querySelector(".privacy-strip");
 if(path==="/"||path==="/index.html"){hero.hidden=false;section.hidden=false;privacy.hidden=false;document.querySelector("#route-view")?.remove();setPageMetadata("ExamGati — Free Online Tools","Free browser-based PDF, image and everyday utility tools.");return}
 hero.hidden=true;section.hidden=true;privacy.hidden=true;
 let view=document.querySelector("#route-view");if(!view){view=document.createElement("section");view.id="route-view";document.querySelector("main").prepend(view)}
 if(!tool){view.className="tool-page not-found";view.innerHTML='<h1>Page not found</h1><p>The page you are looking for does not exist.</p><a class="primary-button" href="/" data-route="/">Back to home</a>';setPageMetadata("Page not found — ExamGati");return}
 view.className="tool-page";view.replaceChildren();
 const back=document.createElement("a");back.className="back-link";back.href="/";back.dataset.route="/";back.textContent="← All tools";
 const h=document.createElement("h1");h.textContent=tool.name;
 const p=document.createElement("p");p.textContent=tool.description;
 const workspace=document.createElement("div");workspace.className="tool-workspace";
 view.append(back,h,p,workspace);setPageMetadata(tool.name+" — ExamGati",tool.description+" Free online tool.");
 if(tool.id==="age-calculator"){
  import("./tools/age-calculator.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountAgeCalculator(workspace)}).catch(showError);
 }else if(tool.id==="typing-test"){
  import("./tools/typing-test.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountTypingTest(workspace)}).catch(showError);
 }else if(tool.id==="score-calculator"){
  import("./tools/score-calculator.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountScoreCalculator(workspace)}).catch(showError);
 }else if(tool.id==="percentage-calculator"){
  import("./tools/percentage-calculator.js").then(module=>{if(workspace.isConnected)module.mountPercentageCalculator(workspace)}).catch(showError);
 }else if(tool.id==="gst-calculator"){
  import("./tools/gst-calculator.js").then(module=>{if(workspace.isConnected)module.mountGSTCalculator(workspace)}).catch(showError);
 }else if(tool.id==="emi-calculator"){
  import("./tools/emi-calculator.js").then(module=>{if(workspace.isConnected)module.mountEMICalculator(workspace)}).catch(showError);
 }else if(tool.id==="word-counter"){
  import("./tools/word-counter.js").then(module=>{if(workspace.isConnected)module.mountWordCounter(workspace)}).catch(showError);
 }else if(tool.id==="qr-code-generator"){
  import("./tools/qr-generator-ui.js").then(module=>{if(workspace.isConnected)module.mountQRGenerator(workspace)}).catch(showError);
 }else if(tool.id==="photo-signature-resizer"){
  import("./tools/photo-resizer.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountPhotoResizer(workspace)}).catch(showError);
 }else if(tool.id==="image-compressor"){
  import("./tools/image-compressor.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountImageCompressor(workspace)}).catch(showError);
 }else if(tool.id==="pdf-merger"){
  import("./tools/pdf-merger.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountPdfMerger(workspace)}).catch(showError);
 }else if(tool.id==="pdf-compressor"){
  import("./tools/pdf-compressor.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountPdfCompressor(workspace)}).catch(showError);
 }else if(tool.id==="pdf-to-jpg"){
  import("./tools/pdf-to-jpg.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountPdfToJpg(workspace)}).catch(showError);
 }else if(tool.id==="split-pdf"){
  import("./tools/split-pdf.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountSplitPdf(workspace)}).catch(showError);
 }else if(tool.id==="image-to-pdf"){
  import("./tools/image-to-pdf.js").then(module=>{if(workspace.isConnected)activeToolCleanup=module.mountImageToPdf(workspace)}).catch(showError);
 }else{
  const note=document.createElement("div");note.className="tool-note";note.textContent="This tool is being built on the new ExamGati processing engine. It will be marked ready only after functionality and edge-case tests pass.";workspace.append(note);
 }
}
const router=createRouter(renderRoute);
document.addEventListener("click",e=>{
 const routeLink=e.target.closest("[data-route]");if(routeLink){e.preventDefault();closeMenus();router.navigate(routeLink.dataset.route);return}
 const scrollLink=e.target.closest("[data-scroll-tools]");if(scrollLink){e.preventDefault();closeMenus();if(location.pathname!=="/")router.navigate("/");document.querySelector("#tools").scrollIntoView({behavior:"smooth"});}
});
filters.addEventListener("click",e=>{const b=e.target.closest("button[data-category]");if(!b)return;activeCategory=b.dataset.category;renderTools()});
document.querySelector("#all-tools-trigger").addEventListener("click",()=>{const open=menu.hidden;menu.hidden=!open;document.querySelector("#all-tools-trigger").setAttribute("aria-expanded",String(open))});
document.querySelector("#mobile-menu-button").addEventListener("click",()=>{const open=mobileNav.hidden;mobileNav.hidden=!open;document.querySelector("#mobile-menu-button").setAttribute("aria-expanded",String(open))});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenus()});
window.addEventListener("error",e=>showError(e.error||new Error(e.message)));
window.addEventListener("unhandledrejection",e=>showError(e.reason));
renderNavigation();renderTools();document.querySelector("#year").textContent=new Date().getFullYear();router.start();
toast("ExamGati clean build loaded");
