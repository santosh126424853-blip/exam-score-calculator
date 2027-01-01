import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {tools} from "../tools/catalog.js";

const read=path=>readFile(new URL("../"+path,import.meta.url),"utf8");

test("every tool route has a lazy-loaded implementation in the app router",async()=>{
 const app=await read("app.js");
 const missing=tools.filter(tool=>!app.includes('tool.id==="'+tool.id+'"'));
 assert.deepEqual(missing.map(tool=>tool.id),[]);
});

test("every tool module referenced by the app exists",async()=>{
 const app=await read("app.js");
 const modules=[...app.matchAll(/import\("\.\/tools\/([^"]+\.js)"\)/g)].map(match=>match[1]);
 assert.ok(modules.length>=tools.length);
 for(const module of modules)await read("tools/"+module);
});

test("sitemap includes the homepage, every tool and the privacy policy",async()=>{
 const sitemap=await read("sitemap.xml");
 const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
 const expected=["https://examgati.pages.dev/",...tools.map(tool=>"https://examgati.pages.dev"+tool.path),"https://examgati.pages.dev/privacy-policy"];
 for(const url of expected)assert.ok(urls.includes(url),"Missing sitemap URL: "+url);
 assert.equal(new Set(urls).size,urls.length,"Sitemap must not contain duplicate URLs");
});

test("robots.txt points crawlers to the published sitemap",async()=>{
 const robots=await read("robots.txt");
 assert.match(robots,/User-agent:\s*\*/);
 assert.match(robots,/Sitemap:\s*https:\/\/examgati\.pages\.dev\/sitemap\.xml/);
});

test("homepage does not load third-party font stylesheets",async()=>{
 const html=await read("index.html");
 assert.doesNotMatch(html,/fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test("preview pages retain production canonical URLs and mobile navigation controls are connected",async()=>{
 const seo=await read("core/seo-manager.js");
 const html=await read("index.html");
 assert.match(seo,/const pageUrl=new URL\(window\.location\.pathname,"https:\/\/examgati\.pages\.dev"\)\.href/);
 assert.ok(seo.includes('setMeta(\'meta[property="og:url"]\',["property","og:url"],pageUrl);'));
 assert.match(seo,/canonical\.href=pageUrl/);
 assert.match(html,/id="mobile-menu-button"[^>]*aria-controls="mobile-nav"/);
 assert.match(html,/rel="icon" type="image\/svg\+xml"/);
});


test("homepage visual styles provide catalog icon tones and compact responsive hero spacing",async()=>{
 const css=await read("styles.css");
 for(const tone of ["blue","orange","purple","green"])assert.match(css,new RegExp("\\.tool-icon\\.tone-"+tone+"\\s*\\{"),"Missing "+tone+" tool icon styling");
 assert.match(css,/@media\(min-width:681px\)\s*\{\s*\.hero\{min-height:390px/);
 assert.match(css,/@media\(max-width:680px\)\s*\{\s*\.hero\{padding-top:42px/);
 assert.ok(css.includes(".hero-art{display:none}"),"Hero art should be hidden on small screens");
 assert.match(css,/\.tool-card:focus-visible\{/);
});


test("visual system uses available system fonts and preserves responsive tool-grid layout",async()=>{
 const css=await read("styles.css");
 const html=await read("index.html");
 assert.doesNotMatch(css,/"DM Sans"|"Plus Jakarta Sans"/,"Do not reference font families that are not loaded locally");
 assert.ok(css.includes(':root{font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'));
 assert.ok(css.includes(".tools-grid{grid-template-columns:repeat(2,minmax(0,1fr))"));
 assert.ok(css.includes(".tools-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))"));
 assert.ok(html.includes('id="tool-count" aria-live="polite"></div>'));
});


test("homepage footer exposes useful tool categories, privacy and Telegram links",async()=>{
 const html=await read("index.html");
 assert.ok(html.includes('class="footer-main"'));
 for(const path of ["/pdf-merger","/pdf-compressor","/split-pdf","/photo-signature-resizer","/image-compressor","/score-calculator","/age-calculator","/qr-code-generator","/privacy-policy","https://t.me/examgati"])assert.ok(html.includes(path),"Missing footer destination: "+path);
});

test("tool cards use consistent larger icon sizing and responsive footer layout",async()=>{
 const css=await read("styles.css");
 assert.ok(css.includes(".tool-icon{width:46px;height:46px;flex:0 0 46px"));
 assert.ok(css.includes(".tool-card{min-height:166px"));
 assert.ok(css.includes(".footer-main{max-width:1144px"));
 assert.ok(css.includes("@media(max-width:680px)"));
 assert.ok(css.includes(".footer-main{padding:34px 20px 28px;grid-template-columns:repeat(2,minmax(0,1fr))"));
});


test("all 15 tools use named vector icons with a matching SVG path definition",async()=>{
 const catalog=await read("tools/catalog.js");
 const app=await read("app.js");
 const icons=[...catalog.slice(catalog.indexOf("export const tools = [")).matchAll(/icon:"([^"]+)"/g)].map(match=>match[1]);
 assert.equal(icons.length,15);
 assert.equal(new Set(icons).size,15,"Tool icons should be individually named");
 for(const icon of icons)assert.ok(app.includes('"'+icon+'":'),"Missing vector icon path: "+icon);
 assert.ok(app.includes('createElementNS("http://www.w3.org/2000/svg","svg")'));
 assert.ok(app.includes('setAttribute("aria-hidden","true")'));
});

test("footer includes a direct navigation link for every catalog tool",async()=>{
 const html=await read("index.html");
 for(const tool of tools)assert.ok(html.includes('href="'+tool.path+'" data-route="'+tool.path+'"'),"Footer or site navigation is missing "+tool.path);
});


test("individual tool routes render category breadcrumbs and related-tool navigation",async()=>{
 const app=await read("app.js");
 assert.ok(app.includes('className="tool-page-heading"'));
 assert.ok(app.includes('className="tool-breadcrumbs"'));
 assert.ok(app.includes('setAttribute("aria-label","Breadcrumb")'));
 assert.ok(app.includes('className="related-tools"'));
 assert.ok(app.includes('className="related-tool-links"'));
 assert.ok(app.includes('item.category===tool.category&&item.id!==tool.id'));
});

test("tool page controls receive consistent focus, touch and responsive styling",async()=>{
 const css=await read("styles.css");
 assert.ok(css.includes(".tool-page-eyebrow{"));
 assert.ok(css.includes(".tool-workspace :where(button:not(:disabled)){min-height:40px}"));
 assert.ok(css.includes(".related-tool-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))"));
 assert.ok(css.includes(".related-tool-links{grid-template-columns:1fr}"));
});


test("PDF and image file pickers share consistent accessible upload-zone styling",async()=>{
 const css=await read("styles.css");
 const uploadClasses=["pdf-merge-drop","pdf-compress-upload","pdf-jpg-upload","split-pdf-upload","image-to-pdf-upload","image-compressor-upload","photo-upload"];
 const shared=css.slice(css.indexOf("/* Shared upload-zone treatment across PDF and image tools */"));
 assert.ok(shared.includes("border:2px dashed"),"Upload zones should share a visible dashed boundary");
 assert.ok(shared.includes(":focus-within"),"Upload zones should show keyboard focus");
 assert.ok(shared.includes(":hover"),"Upload zones should have a hover state");
 for(const name of uploadClasses)assert.ok(shared.includes("."+name),"Missing shared upload styling for "+name);
});


test("tool result and error feedback has consistent readable visual treatment",async()=>{
 const css=await read("styles.css");
 assert.ok(css.includes('.tool-workspace :where([role="status"])'));
 assert.ok(css.includes('.tool-workspace :where([role="alert"])'));
 assert.ok(css.includes('overflow-wrap:anywhere'));
 assert.ok(css.includes(':where([role="status"],[role="alert"]):empty{display:none}'));
});
